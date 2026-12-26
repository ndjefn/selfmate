import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {check,current,day,insert,search,today,visible,totals} from './records.mjs';
import {render} from './render.mjs';
import {wiki} from './wiki.mjs';

const usage=`Selfmate 0.3.0 | Node 22+
  node local/cli.mjs init [Asia/Shanghai]
  node local/cli.mjs add TYPE TEXT [YYYY-MM-DD]
  node local/cli.mjs import FILE.json  (use - for stdin)
  node local/cli.mjs capture SELECTED.json
  node local/cli.mjs diary [YYYY-MM-DD] | index | get S1
  node local/cli.mjs search TYPE QUESTION | report [YYYY-MM]
  node local/cli.mjs build | backup | check
  node local/cli.mjs review FROM TO
  node local/cli.mjs wiki DIRECTORY [QUESTION]
Private vault: SELFMATE_HOME or ~/.selfmate. See local/README.md.`;
const [cmd,...args]=process.argv.slice(2);
const print=value=>console.log(typeof value==='string'?value:JSON.stringify(value));
function run(){
  if(!cmd||['help','--help','-h'].includes(cmd))return print(usage);
  if(cmd==='wiki')return print(wiki(args[0],args.slice(1).join(' ')));
  const dir=process.env.SELFMATE_HOME??path.join(os.homedir(),'.selfmate');
  check(path.isAbsolute(dir),'SELFMATE_HOME 必须为独立私有目录的绝对路径');
  if(cmd==='init')fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const home=fs.realpathSync(dir),repo=fs.realpathSync(fileURLToPath(new URL('..',import.meta.url)));
  for(let p=home;;p=path.dirname(p)){
    check(p!==repo&&!fs.existsSync(path.join(p,'.git')),'请把私人数据保存在源码库和 Git 目录之外');
    if(p===path.dirname(p))break;
  }
  const file=path.join(home,'records.json'),lock=path.join(home,'.writing');
  const write=(file,text)=>fs.writeFileSync(file,text,{flag:'wx',mode:0o600});
  if(cmd==='init'){
    const zone=args[0]??Intl.DateTimeFormat().resolvedOptions().timeZone;
    today(zone);check(!fs.readdirSync(home).length,'初始化仅允许空目录，已有档案不会覆盖');
    write(file,JSON.stringify({version:1,zone,rows:[]},null,2));return print(home);
  }
  check(fs.lstatSync(file).isFile(),'拒绝读取链接或非文件');
  const mutating=['add','import','capture','backup','build'].includes(cmd);
  if(mutating)write(lock,String(process.pid));
  try{
    const raw=fs.readFileSync(file,'utf8'),db=JSON.parse(raw);
    check(db.version===1&&Array.isArray(db.rows)&&typeof db.zone==='string','不支持的档案');
    const date=today(db.zone);
    if(cmd==='add'||cmd==='import'||cmd==='capture'){
      let data=cmd==='add'?{type:args[0],text:args[1],date:args[2]}:JSON.parse(fs.readFileSync(args[0]==='-'?0:args[0],'utf8').replace(/^\uFEFF/,''));
      if(cmd==='capture'){
        check(Array.isArray(data),'请选择消息数组');
        data=data.filter(m=>m?.role==='user' && m.include===true).map(m=>{
          check(typeof m.id==='string'&&/^[a-zA-Z0-9:_-]{1,140}$/.test(m.id),'需要稳定、无个人信息的片段编号');
          check(typeof m.text==='string'&&!/^\s*<(background-result|system-update|conversation-checkpoint)\b/.test(m.text),'请移除系统内容');
          return {type:'diary',text:m.text,date:day(m.date),source:'capture:'+m.id,private:m.private??false};
        });
      }
      const before=db.rows.length;
      const ids=(Array.isArray(data)?data:[data]).map(obj=>insert(db,obj).id);
      if(db.rows.length>before){
        const temp=file+'.'+process.pid+'.tmp';
        write(temp,JSON.stringify(db,null,2)+'\n');
        check(fs.readFileSync(file,'utf8')===raw,'文件已变更，停止覆盖');fs.renameSync(temp,file);
      }
      return print({ids,added:db.rows.length-before});
    }
    if(cmd==='check'){
      const copy={zone:db.zone,rows:[]};
      for(const {id,created,...input} of db.rows){
        check(Number.isFinite(Date.parse(created))&&insert(copy,input,created).id===id,'编号、时间或引用异常');
      }
      check(copy.rows.length===db.rows.length,'重复来源');return print({valid:db.rows.length});
    }
    if(cmd==='backup'||cmd==='build'){
      const out=fs.mkdtempSync(path.join(home,cmd+'-'));
      if(cmd==='backup')write(path.join(out,'records.json'),raw);
      else for(const [name,text] of render(db))write(path.join(out,name),text);
      return print(out);
    }
    if(cmd==='search')return print(search(db.rows,args[0],args.slice(1).join(' ')));
    const live=current(db.rows),usable=visible(db.rows);
    if(cmd==='review'){
      const from=day(args[0]),to=day(args[1]);check(from<=to,'起始日期不能晚于结束日期');
      const items=usable.filter(r=>r.date>=from&&r.date<=to);
      const covered=new Set(items.filter(r=>r.type==='summary').flatMap(r=>r.refs));
      return print({from,to,days:[...new Set(items.filter(r=>r.type==='diary').map(r=>r.date))].sort(),
        pending:items.filter(r=>r.type==='diary'&&!covered.has(r.id)).map(r=>r.id),
        records:Object.fromEntries([...Map.groupBy(items,r=>r.type)].map(([k,v])=>[k,v.map(r=>r.id)]))});
    }
    if(cmd==='get'){
      const item=db.rows.find(r=>r.id===args[0]);check(item,'没有此记录');
      return print({current:live.includes(item),usable:usable.includes(item),item});
    }
    if(cmd==='diary'){
      const d=day(args[0]??date);
      return print(live.filter(r=>r.type==='diary'&&r.date===d));
    }
    if(cmd==='index')return print([...Map.groupBy(live.filter(r=>r.type==='diary'),r=>r.date)].map(([date,items])=>({date,count:items.length})).sort((a,b)=>b.date.localeCompare(a.date)));
    if(cmd==='report'){
      const month=args[0]??date.slice(0,7);day(month+'-01');
      return print({month,totals:totals(usable,month),open:usable.filter(r=>r.type==='task'&&!['完成','取消'].includes(r.status)).map(r=>r.id),review:live.filter(r=>!r.private&&!usable.includes(r)).map(r=>r.id)});
    }
    throw Error(usage);
  }finally{if(mutating)fs.unlinkSync(lock)}
}
try{run()}catch(e){console.error(e instanceof SyntaxError?'JSON 格式错误，请检查输入':e.message);process.exitCode=1}
