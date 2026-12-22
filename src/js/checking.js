import {example,fitNormal,check,normalRecords} from './model-checks.js';
import {el,chart,bind,stats,line,orange,teal,fmt} from './practice-ui.js';
let seed=22,count=250,records,key,nextRecord;
const redraw=bind('checkLab',()=>{
  const name=el('checkData').value;
  const machine=name==='machine';
  const data=example(name),fit=fitNormal(data);
  const refreshTrace=key!==name || records.length!==count;
  if(key!==name){
    nextRecord=normalRecords(data,seed);
    records=[];
    key=name;
  }
  while(records.length<count) records.push(nextRecord());
  const statInput=el('discrepancy');
  statInput.querySelector('[value="lag"]').disabled=machine;
  if(machine&&statInput.value==='lag')statInput.value='max';
  const stat=statInput.value,obs=check(data,fit,stat);
  const refit=el('refitModel').checked;
  const scores=records.map(a=>check(a,refit?fitNormal(a):fit,stat));
  const unit={rod:'pA',machine:'s',rhythm:'°C'}[name];
  if(refreshTrace){
    const latest=records.at(-1);
    const sort=a=>machine?a.slice().sort((a,b)=>a-b):a;
    chart('checkTrace',machine?'Sorted position':'Sample index',unit,
      [1,data.length],[Math.min(...data,...latest),Math.max(...data,...latest)],(x,y,s)=>
        s(sort(data),teal,1,1)+s(sort(latest),orange,1,1));
  }
  let lo=obs,hi=obs,tail=0;
  for(const score of scores){
    lo=Math.min(lo,score);
    hi=Math.max(hi,score);
    if(score>=obs)tail++;
  }
  lo-=.01;
  hi+=.01;
  const bins=Array(24).fill(0);
  for(const v of scores) bins[Math.floor(24*(v-lo)/(hi-lo))]++;
  const peak=Math.max(...bins);
  chart('checkDist',statInput.selectedOptions[0].text,'Replicates',[lo,hi],[0,peak],(x,y)=>
    bins.map((n,i)=>'<rect x="'+x(lo+i*(hi-lo)/24)+'" y="'+y(n)+'" width="15" height="'+(213-y(n))+'" fill="'+teal+'"/>').join('')+
    line(x(obs),41,x(obs),213,orange).replace('<line','<line stroke-width="3"'));
  stats('checkLabStats',[['Fitted mean',(Math.abs(fit.mu)<Number.EPSILON*fit.sd?'≈ 0':fmt(fit.mu))+' '+unit],['Fitted SD',fmt(fit.sd)+' '+unit],['Observed score',fmt(obs)],['At or above',tail+' / '+count]]);
});
el('newChecks').onclick=()=>{seed++;key=null;redraw();};
el('addChecks').onclick=()=>{count+=250;redraw();};
