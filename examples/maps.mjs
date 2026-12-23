// Optional: node examples/maps.mjs. All data below is fictional. No profile access.
import {writeFileSync} from 'node:fs';

const maps = [
  {file:'knowledge',title:'知识图谱',id:'01',accent:'#4753bd',pale:'#eef0ff',
   labels:['天文','地理','物理','摄影','气象','生态'],values:[4,2,3,5,2,3],unit:'知识点',
   path:'天文   /   月球   /   月相与时间',
   rows:[['S12','为什么白天也能看见月亮？','能解释'],['S17','上弦月在什么时候升起？','能判断'],['S21','用月相选择拍摄时段','待复习']],
   next:'换成满月，傍晚该往哪里看？'},
  {file:'ability',title:'能力图谱',id:'02',accent:'#007465',pale:'#def6ee',
   labels:['观测','选址','构图','曝光','整理','复盘'],values:[3,4,2,5,3,2],unit:'实践记录',
   path:'观测   /   月亮拍摄   /   现场记录',
   rows:[['S09','查本地月出时间和方位','有记录'],['S14','提前选好无遮挡的机位','已实践'],['S23','对照预测与实际拍摄时间','已实践']],
   next:'下次同时记下云量，解释观测差异。'}
];

for(const m of maps){
  const {accent:a,pale:p}=m;
  const text=(x,y,s,size=18,c='#172a43',weight=500,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`;
  const point=(i,r)=>[260+Math.sin(i*Math.PI/3)*r,308-Math.cos(i*Math.PI/3)*r].map(Math.round);
  const shape=values=>values.map((v,i)=>point(i,v*28).join(',')).join(' ');
  const total=m.values.reduce((s,v)=>s+v,0);
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="580" viewBox="0 0 1080 580" role="img" aria-labelledby="title desc" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif">
  <title id="title">${m.title} · 虚构案例</title><desc id="desc">${m.labels.map((t,i)=>t+m.values[i]).join('，')}。${m.path}。数量不代表评分。</desc>
  <rect width="1080" height="580" rx="26" fill="#f5f7fb"/>
  <rect x="30" y="26" width="52" height="52" rx="15" fill="${a}"/>
  ${text(56,60,m.id,22,'white',700,'middle')}${text(100,64,m.title,33,'#172a43',700)}
  ${text(1044,59,'SELFMATE   /   小禾的观星笔记    ·    虚构示例',18,'#52627a',600,'end')}
  <rect x="28" y="102" width="464" height="450" rx="20" fill="white"/>
  <rect x="508" y="102" width="544" height="450" rx="20" fill="white"/>`;
  for(let k=5;k>=1;k--) svg+=`<polygon points="${shape(Array(6).fill(k))}" fill="${k%2?'#f7f9fc':'white'}" stroke="#d9e1eb"/>`;
  m.labels.forEach((t,i)=>{
    const [x,y]=point(i,140),[lx,ly]=point(i,177);
    svg+=`<path d="M260 308 L${x} ${y}" stroke="#d9e1eb"/>`+text(lx,ly+7,`${t} ${m.values[i]}`,20,i===0?a:'#35465e',700,'middle');
  });
  svg+=`<polygon points="${shape(m.values)}" fill="${a}" fill-opacity=".17" stroke="${a}" stroke-width="3"/>`;
  m.values.forEach((v,i)=>{const [x,y]=point(i,v*28);svg+=`<circle cx="${x}" cy="${y}" r="6" stroke="white" stroke-width="2" fill="${a}"/>`;});
  svg+=text(260,526,`共 ${total} 条${m.unit} · 每圈 1 条，非评分`,17,'#52627a',500,'middle');
  svg+=text(540,148,'选中分支',17,a,700)+text(540,190,m.path,25,'#172a43',700);
  svg+=`<path d="M552 248 V392" stroke="${a}" stroke-opacity=".35" stroke-width="2"/>`;
  m.rows.forEach(([id,label,status],i)=>{
    const y=248+i*72;
    svg+=`<circle cx="552" cy="${y}" r="7" fill="${a}"/><rect x="928" y="${y-18}" width="92" height="36" rx="18" fill="${p}"/>`;
    svg+=text(574,y+6,id,16,'#60728a',600)+text(622,y+7,label,19)+text(974,y+6,status,17,a,600,'middle');
  });
  svg+=`<rect x="534" y="447" width="492" height="84" rx="14" fill="${p}"/>`+text(552,476,'下一步',16,a,700)+text(552,510,m.next,21,'#172a43',600)+'</svg>\n';
  writeFileSync(new URL(`./${m.file}.svg`,import.meta.url),svg);
}
