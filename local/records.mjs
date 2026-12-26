// The agent supplies structured, authorized facts. No automatic collection.
export const labels = {task:'待办',expense:'支出',income:'收入',idea:'灵感',contact:'人脉',
  diary:'日记',summary:'日记整理',profile:'个人资料',decision:'决策',review:'复盘',
  knowledge:'知识',practice:'实践',observation:'行为观察',lesson:'每日学习',quiz:'自测'};
export function check(ok, message) { if (!ok) throw Error(message); }
export function day(s) {
  check(typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10)===s,'日期须为有效的 YYYY-MM-DD');
  return s;
}
export function today(zone) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
export function current(rows) {
  const old=new Set(rows.map(r=>r.replaces));
  return rows.filter(r=>!old.has(r.id));
}
export function visible(rows) {
  const live=current(rows), ids=new Set(live.filter(r=>!r.private).map(r=>r.id));
  // References point backwards. Withhold derived entries until all evidence is current.
  for(const r of live) if(r.refs.some(id=>!ids.has(id))) ids.delete(r.id);
  return live.filter(r=>ids.has(r.id));
}
const str=(v,n)=>typeof v==='string' && v.trim() && v.length<=n;
const fields={task:['status','due','priority'],expense:['amount','currency'],income:['amount','currency'],
  diary:['private'],quiz:['answers','key','hint']};
export function insert(db,input,now=new Date().toISOString()) {
  check(input && typeof input==='object' && typeof input.type==='string' && Object.hasOwn(labels,input.type),'未知类型');
  const {type,text,replaces,refs=[],tags=[],source}=input;
  const allowed=['type','text','date','tags','source','refs','replaces',...(fields[type]??[])];
  check(Object.keys(input).every(k=>allowed.includes(k)),'字段不适用于该类型，请检查输入');
  check(str(text,200000),'正文为空或超长');
  check(Array.isArray(tags)&&tags.length<=12&&tags.every(t=>str(t,40)&&!/[\r\n]/.test(t)),'标签无效');
  check(source===undefined||str(source,160),'来源无效');
  const previous=source&&db.rows.find(x=>x.source===source);
  const date=day(input.date??previous?.date??today(db.zone));
  const row={...input,date,tags,refs};
  if(previous){
    const {id,created,...saved}=previous;
    const same=Object.keys({...row,...saved}).every(k=>JSON.stringify(row[k])===JSON.stringify(saved[k]));
    check(same,'同一来源内容冲突；更正请使用新来源和 replaces');return previous;
  }
  const live=current(db.rows), prior=live.find(r=>r.id===replaces);
  if(replaces!==undefined) check(prior?.type===type,'只能替换同类型当前记录');
  const permitted=refs?.length?visible(live.filter(r=>r.id!==replaces)):[];
  check(Array.isArray(refs)&&refs.every(id=>id!==replaces&&permitted.some(r=>r.id===id)),'引用须指向可用的当前记录');
  if(type==='task') {
    check(['待办','进行中','等待','完成','取消'].includes(row.status??'待办'),'状态无效');
    check(['高','中','低'].includes(row.priority??'中'),'优先级无效');
    if(row.due!==undefined) day(row.due);
  }
  if(type==='expense'||type==='income') {
    check(typeof row.amount==='string'&&/^(0|[1-9]\d{0,11})(\.\d{1,2})?$/.test(row.amount)&&Number(row.amount)>0,'金额须为正数文本，最多两位小数');
    check(typeof row.currency==='string'&&/^[A-Z]{3}$/.test(row.currency),'请指定三位币种');
  }
  if(type==='diary')check(row.private===undefined||typeof row.private==='boolean','private 仅接受布尔值');
  if(prior?.private)check(row.private===true,'只记不分析的原件不可自动解除限制');
  const linked=permitted.filter(r=>refs.includes(r.id));
  if(type==='summary')check(linked.length&&linked.every(r=>r.type==='diary'&&r.date===date),'整理须引用当天日记');
  if(type==='quiz') {
    check(linked.length===1&&linked[0].type==='lesson','请关联一篇有效学习记录');
    check([row.answers,row.key].every(x=>typeof x==='string' && /^[A-Z]{3}$/.test(x)),'三题答案与正解各需三个大写字母');
    check(typeof row.hint==='boolean','请标记是否使用提示');
  }
  if(type==='lesson')check(!live.some(r=>r.type==='lesson'&&r.date===date&&r.id!==replaces),'当日已有学习记录');
  row.id=`S${db.rows.length+1}`;row.created=now;
  db.rows.push(row);return row;
}
export function totals(rows,month){
  const sums=new Map();
  for(const r of rows){
    if(!['expense','income'].includes(r.type)||!r.date.startsWith(month))continue;
    const [a,b='']=r.amount.split('.');
    const bucket=sums.get(r.currency)??{income:0n,expense:0n};
    bucket[r.type]+=BigInt(a)*100n+BigInt(b.padEnd(2,'0'));sums.set(r.currency,bucket);
  }
  const money=n=>`${n/100n}.${String(n%100n).padStart(2,'0')}`;
  return [...sums].map(([currency,s])=>`${currency} 收入 ${money(s.income)} · 支出 ${money(s.expense)}`);
}
const segmenter=new Intl.Segmenter('zh',{granularity:'word'});
const aliases=[[/西服|西装|尺码|穿搭|多高/,'身高'],[/健身|增肌|锻炼/,'训练'],[/昵称|喊我|叫我/,'称呼'],[/作息|早睡/,'睡眠']];
export function search(rows,type,q){
  check(Object.hasOwn(labels,type)&&type!=='diary'&&str(q,500),'请指定一个可检索类型和关键词；日记原文单独按日期查看');
  q=q.toLowerCase();
  const terms=new Set([q,...Array.from(segmenter.segment(q)).filter(x=>x.isWordLike&&x.segment.length>=2).map(x=>x.segment)]);
  for(const [re,term] of aliases)if(re.test(q))terms.add(term);
  const results=[];
  for(const r of visible(rows)){
    if(r.type!==type)continue;
    const hay=[r.text,...r.tags].join(' ').toLowerCase();
    let score=0;
    for(const t of terms)if(hay.includes(t))score+=t===q?50:t.length;
    if(score)results.push({id:r.id,date:r.date,score,excerpt:r.text.length<=160?r.text:r.text.slice(0,159)+'…'});
  }
  const out=results.reverse().sort((a,b)=>b.score-a.score||b.date.localeCompare(a.date)).slice(0,3);
  while(JSON.stringify(out).length>1198)out.pop();return out;
}
