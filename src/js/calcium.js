import {bind,chart,el,val,fmt,stats,dot,teal,orange,line,label,path} from './practice-ui.js';
import {ids,kind,types,records,prepare,magnitude} from './calcium-model.js';
const raw=records();
let shown=false;
const processed=()=>raw.map(a=>prepare(a,val('baselineN'),val('cellStart'),val('cellLength'),el('cellTrend').value==='yes'));
const drawCells=bind('cellLab',()=>{
  const i=val('cellID')-1,t=val('cellTime'),start=val('cellStart'),length=val('cellLength');
  const series=processed(),p=series[i],m=magnitude(p);
  const peak=m.indexOf(Math.max(...m))+1;
  el('cellSketch').innerHTML=ids.map(j=>{
    const v=raw[j][t]/(100+2*j);
    return '<button data-cell="'+j+'" aria-pressed="'+(i===j)+'" style="--level:'+Math.max(8,Math.min(85,10+(v-1)*110))+'%">'+(j+1)+'</button>';
  }).join('');
  chart('cellTrace','Time from stimulus (s)','Relative fluorescence',[-64,448],[-.6,1],(x,y,s)=>
    '<rect x="'+x(2*start-64)+'" y="41" width="'+(400*length/256)+'" height="172" fill="'+teal+'" opacity=".12"/>'+
    s(prepare(raw[i],val('baselineN'),0,256,false),'currentColor',2,-64)+s(p,teal,2,2*start-64)+
    line(x(0),41,x(0),213,'currentColor','4 3')+line(x(2*t-64),41,x(2*t-64),213,orange));
  chart('cellFFT','Frequency (mHz)','Amplitude',[0,250],[0,Math.max(.04,...m)*1.05],(x,y)=>
    m.map((v,k)=>line(x((k+1)*500/length),y(0),x((k+1)*500/length),y(v),teal)+dot(x((k+1)*500/length),y(v),k+1===peak?4:2,k+1===peak?orange:teal)).join(''));
  stats('cellLabStats',[['Time',2*t-64+' s'],['Strongest nonzero bin',fmt(peak*500/length)+' mHz'],['Generator',shown?types[kind(i)]:'Hidden']]);
});
el('cellSketch').onclick=e=>{
  if(!e.target.dataset.cell)return;
  el('cellID').value=1+Number(e.target.dataset.cell);
  el('cellID').dispatchEvent(new Event('input',{bubbles:true}));
  el('cellSketch').children[val('cellID')-1].focus();
};
el('revealType').onclick=()=>{shown=!shown;el('revealType').textContent=shown?'Hide type':'Reveal type';drawCells();};

import {distances,tree} from './calcium-model.js';
let matrix,steps,stage=75,clock;
const comparisons=ids.flatMap(i=>ids.slice(i+1).map(j=>[i,j]));
function metric(){
  const data=processed(),a=data[1],shift=val('shiftCell');
  data[1]=a.slice(shift).concat(a.slice(0,shift));
  return data;
}
function refresh(){
  el('classes').disabled=!['mi','combined'].includes(el('metric').value);
  matrix=distances(metric(),el('metric').value,val('classes'));
  steps=tree(matrix,el('linkage').value);
  showTree();
}
function showTree(){
  const groups=steps[Math.max(0,stage-66)];
  const order=stage<66?ids:steps.at(-1)[0].members;
  const pos=i=>41+18*order.indexOf(i);
  const max=Math.max(1e-8,...matrix.flat());
  const [a,b]=comparisons[Math.min(65,Math.max(0,stage-1))];
  let heat='',branches='';
  for(const i of order){
    heat+=label(pos(i),26,i+1)+label(24,pos(i)+5,i+1,'end');
    branches+=label(32,pos(i)+5,i+1,'end');
    for(const j of order){
      const done=i===j||comparisons.slice(0,stage).some(([x,y])=>x===Math.min(i,j)&&y===Math.max(i,j));
      if(done) heat+='<rect x="'+(pos(j)-8)+'" y="'+(pos(i)-8)+'" width="16" height="16" fill="'+(stage<=66&&i===a&&j===b?orange:teal)+'" opacity="'+(i===j?1:.12+.88*(1-Math.log1p(matrix[i][j])/Math.log1p(max)))+'"/>';
    }
  }
  function branch(node){
    if(!node.left)return [40,pos(node.members[0])];
    const l=branch(node.left),r=branch(node.right);
    const x=40+410*Math.log1p(node.height)/Math.log1p(max);
    branches+=path([l,[x,l[1]],[x,r[1]],r],teal);
    return [x,(l[1]+r[1])/2];
  }
  groups.forEach(branch);
  const h=groups.at(-1).height;
  el('cellMatrix').innerHTML=heat+label(360,100,Math.min(stage,66)+' / 66 pairs')+
    label(360,135,stage<=66?'Cells '+(a+1)+' and '+(b+1):groups.length+' groups');
  el('cellTree').innerHTML=branches+label(235,265,'Merge dissimilarity → log(1 + d)');
  const merged=stage>66?groups.at(-1):null;
  const data=metric(),i=merged?merged.left.members[0]:a,j=merged?merged.right.members[0]:b;
  chart('pairCells','Frame in window','Relative fluorescence',[0,data[0].length],[-.7,1],(x,y,s)=>s(data[i])+s(data[j],orange));
  const members=g=>g.members.map(k=>k+1).join(', ');
  const pair='Cells '+(i+1)+' and '+(j+1);
  el('pairLabel').textContent=pair+(stage?' · Pair distance '+fmt(matrix[i][j]):' · Ready')+
    (merged?'. One example from each incoming group. The linkage rule sets the merge height.':'');
  const progress=merged
    ? 'Merge '+(stage-66)+' joins ['+members(merged.left)+'] and ['+members(merged.right)+'] at height '+fmt(h)+'. '
    : stage+' of 66 distances calculated. '+(stage?pair+' · '+fmt(matrix[i][j])+'. ':'');
  el('groupLabStats').textContent=progress+(stage>=66
    ? groups.length+' groups · Cell IDs by group · '+groups.map(members).join(' / '):'');
  el('mergeStep').value=stage;
  el('mergeOut').value=stage;
}

function stopTree(){
  clearInterval(clock);
  clock=null;
  el('groupLabStats').setAttribute('aria-live','polite');
  el('buildTree').textContent='Play';
}
function advanceTree(){
  stage=(stage+1)%78;
  showTree();
  if(stage===77)stopTree();
}
el('buildTree').onclick=()=>{
  if(clock)return stopTree();
  if(stage===77)stage=0;
  el('groupLabStats').setAttribute('aria-live','off');
  el('buildTree').textContent='Pause';
  clock=setInterval(advanceTree,750/val('treeSpeed'));
};
el('clearTree').onclick=()=>{stopTree();stage=0;showTree();};
el('mergeOne').onclick=()=>{stopTree();advanceTree();};
el('cellLab').addEventListener('input',refresh);
el('groupLab').addEventListener('input',e=>{
  if(e.target.id==='treeSpeed'){
    e.target.nextElementSibling.value=e.target.value;
    if(clock){stopTree();el('buildTree').click();}
    return;
  }
  stopTree();
  stage=val('mergeStep');
  if(e.target.type==='range')el('groupLab').querySelector('output[for="'+e.target.id+'"]').value=e.target.value;
  refresh();
});
document.addEventListener('visibilitychange',stopTree);
refresh();

import {regroup} from './calcium-model.js';
const counts=ids.map(()=>ids.map(()=>[0,0]));
let reps=0;
function stability(){
  const k=val('cutGroups');
  const i=val('compareA')-1,j=val('compareB')-1;
  const [same,total]=counts[i][j];
  const groups=steps[12-k];
  el('consensus').innerHTML=counts.map((row,a)=>row.map(([hits,n],b)=>
    '<rect x="'+(130+20*b)+'" y="'+(26+20*a)+'" width="19" height="19" stroke="'+(a===i&&b===j?orange:'none')+'" fill="'+(n?teal:'var(--grid)')+'" fill-opacity="'+(n ? .05+.95*hits/n:1)+'"/>').join('')).join('')+
    ids.map(a=>label(139+a*20,19,a+1)+label(123,41+a*20,a+1,'end')).join('');
  el('metadata').innerHTML=ids.map(a=>{
    const dish=Math.floor(a/3);
    return label(60,30+a*21,'Cell '+(a+1),'start')+label(160,30+a*21,'Group '+(1+groups.findIndex(g=>g.members.includes(a))))+
      (el('showDish').checked?label(360,30+a*21,'Dish '+(dish+1)+' / '+(dish%2?'IL-1β':'control')+' / '+(dish<2?'sparse':'dense')):'');
  }).join('');
  stats('stableLabStats',[['Replicates',reps],['Seen together',total],['Grouped together',same],['Conditional fraction',total?fmt(same/total):'—']]);
}
function clearStability(){
  reps=0;
  counts.flat().forEach(pair=>pair.fill(0));
  stability();
}
el('repeatGroups').onclick=()=>{
  const data=metric();
  for(let b=0;b<25;b++){
    const g=regroup(data,el('resampling').value,el('metric').value,val('classes'),el('linkage').value,val('cutGroups'),Math.random);
    for(const i of ids)for(const j of ids)if(g[i]>=0&&g[j]>=0){
      counts[i][j][1]++;
      if(g[i]===g[j])counts[i][j][0]++;
    }
  }
  reps+=25;
  stability();
};
el('clearGroups').onclick=clearStability;
for(const id of ['groupLab','cellLab','stableLab']) el(id).addEventListener('input',e=>{
  if(['metric','classes','shiftCell','linkage','baselineN','cellStart','cellLength','cellTrend','cutGroups','resampling'].includes(e.target.id)) clearStability();
});
bind('stableLab',stability);
