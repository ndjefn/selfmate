import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {insert,search,visible,totals} from '../local/records.mjs';
import {render} from '../local/render.mjs';
const empty=()=>({zone:'UTC',rows:[]});
const base=fileURLToPath(new URL('../',import.meta.url));
test('portable CLI, duplicate import, atomic rejection, backup and wiki',t=>{
  const dir=mkdtempSync(join(tmpdir(),'selfmate-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  function cli(args,status=0,input=''){
    const r=spawnSync(process.execPath,[join(base,'local/cli.mjs'),...args],{encoding:'utf8',input,env:{...process.env,SELFMATE_HOME:dir}});
    assert.equal(r.status,status,r.stderr);return r.stdout.trim();
  }
  cli(['init','Asia/Shanghai']);cli(['init'],1);
  const sample=['import',join(base,'examples/sample.json')];
  assert.equal(JSON.parse(cli(sample)).added,7);assert.equal(JSON.parse(cli(sample)).added,0);
  cli(['import','-'],1,JSON.stringify([{type:'idea',text:'skip'},{type:'unknown'}]));
  assert.equal(JSON.parse(cli(['check'])).valid,7);
  assert.equal(JSON.parse(cli(['index']))[0].count,2);
  assert.equal(JSON.parse(cli(['diary','2026-05-01'])).length,2);
  assert.deepEqual(JSON.parse(cli(['review','2026-05-01','2026-05-07'])).pending,[]);
  assert.match(cli(['report','2026-05']),/4\.50/);
  const out=cli(['build']);assert(readdirSync(out).includes('dashboard.html'));
  assert.deepEqual(JSON.parse(cli(['wiki',out])).missing,[]);
  assert.equal(JSON.parse(cli(['wiki',out,'调整曝光']))[0].file,'day-2026-05-01.md');
  assert.match(readFileSync(join(out,'day-2026-05-01.md'),'utf8'),/S1/);
  const backup=cli(['backup']);assert.equal(readFileSync(join(backup,'records.json'),'utf8'),readFileSync(join(dir,'records.json'),'utf8'));
  cli(['add','task','买一本书']);assert.match(cli(['get','S8']),/买一本书/);
  const m={role:'user',id:'a:1',include:true,date:'2026-05-03',text:'新增口述'};
  const selected=JSON.stringify([m,{...m,role:'assistant',id:'a:2'},{...m,include:false,id:'a:3'}]);
  assert.equal(JSON.parse(cli(['capture','-'],0,selected)).added,1);
  assert.equal(JSON.parse(cli(['capture','-'],0,selected)).added,0);
  cli(['capture','-'],1,JSON.stringify([{...m,text:'冲突'}]));
  assert.equal(JSON.parse(cli(['check'])).valid,9);
});
test('corrections invalidate dependent notes; private diary omitted',()=>{
  const db=empty(),put=o=>insert(db,o);
  put({type:'diary',text:'old'});put({type:'summary',text:'derived',refs:['S1']});
  put({type:'idea',text:'inferred',refs:['S2']});put({type:'diary',text:'new',replaces:'S1'});
  put({type:'diary',text:'private-note',private:true});
  assert.throws(()=>put({type:'summary',text:'no',refs:['S5']}));
  assert.deepEqual(visible(db.rows).map(r=>r.id),['S4']);
  assert.doesNotMatch([...render(db).values()].join(''),/private-note|derived|inferred/);
  assert.deepEqual(search(db.rows,'summary','derived'),[]);
});
test('bounded Chinese search and scoped results',()=>{
  const db=empty();for(let i=0;i<7;i++)insert(db,{type:'profile',text:'身高'+i+'。'.repeat(300)});
  const result=search(db.rows,'profile','我买西装要参考什么尺码');
  assert.equal(result.length,3);assert(JSON.stringify(result).length<=1200);
  assert.deepEqual(search(db.rows,'task','身高'),[]);assert.throws(()=>search(db.rows,'diary','身高'));
});
test('exact money by currency, explicit correction, real dates only',()=>{
  const db=empty(),expense={type:'expense',text:'coffee',date:'2026-02-01',currency:'CNY',amount:'0.10'};
  for(const amount of ['0.10','0.20'])insert(db,{...expense,amount});
  insert(db,{...expense,currency:'EUR'});insert(db,{...expense,replaces:'S1',amount:'0.11'});
  assert.deepEqual(totals(visible(db.rows),'2026-02'),['CNY 收入 0.00 · 支出 0.31','EUR 收入 0.00 · 支出 0.10']);
  assert.throws(()=>insert(db,{...expense,amount:'1.011'}));assert.throws(()=>insert(db,{...expense,date:'2026-02-29'}));
});
test('lesson dedup, attempts and HTML escaping',()=>{
  const db=empty(),lesson={type:'lesson',text:'light'};insert(db,lesson);assert.throws(()=>insert(db,lesson));
  const q={type:'quiz',text:'test',refs:['S1'],key:'ABC',answers:'AAC',hint:false};
  assert.throws(()=>insert(db,{...q,answers:'AA'}));insert(db,q);insert(db,{type:'task',text:'<script>alert(1)</script>'});
  const page=render(db).get('dashboard.html');assert.match(page,/2\/3/);assert.doesNotMatch(page,/<script>/);
  assert(!render(db).has('practice.md'));
});
