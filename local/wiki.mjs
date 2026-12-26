import fs from 'node:fs';
import path from 'node:path';
import {check} from './records.mjs';

// Read only the explicitly selected theme folder. Never follow symbolic links.
export function wiki(dir,q='') {
  check(dir && fs.lstatSync(dir).isDirectory(),'请选择一个真实的主题目录');
  const root=fs.realpathSync(dir), pages=new Map(), segmenter=new Intl.Segmenter('zh',{granularity:'word'});
  function visit(folder){
    for(const e of fs.readdirSync(folder,{withFileTypes:true})){
      if(e.name.startsWith('.')||e.isSymbolicLink())continue;
      const f=path.join(folder,e.name);
      if(e.isDirectory()&&!/^(raw|sources|node_modules|backup.*)$/i.test(e.name))visit(f);
      if(!e.isFile()||!e.name.endsWith('.md'))continue;
      const rel=path.relative(root,f).split(path.sep).join('/');
      pages.set(rel,fs.readFileSync(f,'utf8').replace(/```[\s\S]*?```/g,s=>s.replace(/[^\n]/g,' ')));
    }
  }
  visit(root);
  if(q){
    q=q.toLowerCase().trim();check(q&&q.length<=500,'请提供 1–500 字符的问句');
    const terms=new Set([q,...Array.from(segmenter.segment(q)).filter(t=>t.isWordLike&&t.segment.length>=2).map(t=>t.segment)]);
    const results=[];
    for(const [file,body] of pages){
      let best=0,line=0;
      for(const [i,s] of body.toLowerCase().split('\n').entries()){
        let score=0;
        for(const t of terms)if(s.includes(t))score+=t===q?50:t.length;
        if(score>best){best=score;line=i+1}
      }
      if(best)results.push({file,line,score:best});
    }
    const out=results.sort((a,b)=>b.score-a.score).slice(0,3);
    while(JSON.stringify(out).length>1198)out.pop();return out;
  }
  const inbound=new Set(),missing=[],ambiguous=[];
  const names=Map.groupBy([...pages.keys()],k=>path.posix.basename(k));
  for(const [file,body] of pages){
    for(const m of body.matchAll(/\[\[([^#|\]]+)[^\]]*\]\]|\[[^\]]*\]\(([^)#]+\.md)(?:#[^)]*)?\)/g)){
      const key=(m[1]??m[2]).trim().replace(/\.md$/,'')+'.md';
      if(/^[a-z]+:/i.test(key))continue;
      const candidates=m[1]&&!key.includes('/')?names.get(key)??[]:[m[1]?key:path.posix.join(path.posix.dirname(file),key)];
      if(candidates.length>1)ambiguous.push({file,key});
      else if(!pages.has(candidates[0]))missing.push({file,key});
      else if(candidates[0]!==file)inbound.add(candidates[0]);
    }
  }
  return {pages:pages.size,missing,ambiguous,noInbound:[...pages.keys()].filter(k=>k!=='index.md'&&!inbound.has(k))};
}
