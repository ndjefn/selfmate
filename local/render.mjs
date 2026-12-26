import {labels,current,visible,totals,today} from './records.mjs';
const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const inline=s=>html(s).replace(/[\r\n]/g,' ').replace(/([\\`*_{}\[\]()#!|>~])/g,'\\$1');
const group=(rows,key)=>Map.groupBy(rows,key);
export function describe(r){
  const fields=[r.id,r.date];
  if(r.amount)fields.push(r.currency,r.amount);
  if(r.type==='task')fields.push(r.status??'待办',r.priority??'中',r.due??'未定期');
  if(r.type==='quiz')fields.push(`${[...r.answers].filter((v,i)=>r.key[i]===v).length}/3`,r.hint?'有提示':'无提示');
  if(r.refs.length)fields.push('关联 '+r.refs.join(' '));
  return fields.join(' · ');
}
export function render(db){
  const pages=new Map(),rows=visible(db.rows).reverse().sort((a,b)=>b.date.localeCompare(a.date));
  const live=current(db.rows),month=today(db.zone).slice(0,7);
  const links=['# Selfmate · 私人索引','','仅收录当前可用记录。只记不分析的片段保留在本地原件。',''];
  const block=r=>`### ${describe(r)}\n\n${r.tags.map(inline).join(' · ')}\n\n${r.text.split(/\r?\n/).map(l=>'> '+inline(l)).join('\n')}`;
  for(const [type,items] of group(rows.filter(r=>!['summary','diary'].includes(r.type)),r=>r.type)){
    links.push(`- [${labels[type]} · ${items.length}](${type}.md)`);
    const content=[`# ${labels[type]}`];
    for(const [tag,list] of group(items,r=>r.tags[0]??'未分类'))content.push(`## ${inline(tag)}`,...list.map(block));
    pages.set(type+'.md',content.join('\n\n'));
  }
  // Diary originals stay outside the shareable views, including unsummarized records.
  for(const [date,items] of group(rows.filter(r=>r.type==='diary'),r=>r.date)){
    const notes=rows.filter(r=>r.type==='summary'&&r.date===date);
    const pending=items.filter(r=>!notes.some(s=>s.refs.includes(r.id)));
    links.push(`- [${date} · ${items.length} 段 · 待整理 ${pending.length}](day-${date}.md)`);
    pages.set(`day-${date}.md`,[`# ${date}`,`片段：${items.map(r=>r.id).join('、')}`,...notes.map(block)].join('\n\n'));
  }
  pages.set('index.md',links.join('\n'));
  const tasks=rows.filter(r=>r.type==='task'&&!['完成','取消'].includes(r.status));
  const card=(title,parts)=>`<section><h2>${html(title)}</h2>${parts.map(s=>`<p>${html(s)}</p>`).join('')||'<p>暂无记录</p>'}</section>`;
  const cards=[card(`${month} · 已记录收支`,totals(rows,month)),card(`进行中的任务 · ${tasks.length}`,tasks.map(r=>describe(r)+' '+r.text)),
    ...['knowledge','practice'].map(t=>card(labels[t]+' · 按首个标签分组',[...group(rows.filter(r=>r.type===t),r=>r.tags[0]??'未分类')].map(([k,v])=>`${k} · ${v.length} 条证据`))),
    card('最近自测',rows.filter(r=>r.type==='quiz').slice(0,8).map(describe)),
    card('需复核的关联',live.filter(r=>!r.private&&!rows.includes(r)).map(r=>r.id))];
  pages.set('dashboard.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'"><title>Selfmate · 本地快照</title><style>body{font:16px/1.7 system-ui;color:#183434;background:#f4f5ef;margin:5%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:18px}section{background:white;border-radius:16px;padding:1.4em;overflow-wrap:anywhere}h2{font-size:1.1rem;color:#146859}p{border-top:1px solid #e4e7df;padding-top:.7em}</style><h1>Selfmate / ${today(db.zone)}</h1><p>私人快照 · 记录数量不代表能力水平</p><main>${cards.join('')}</main></html>`);
  return pages;
}
