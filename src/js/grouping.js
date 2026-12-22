import {get,num,fmt,results,listen,axes} from './study-ui.js';
import {batches,regression} from './study-model.js';
import {dragCenter,localSummary} from './conditional.js';
import {path,dot,line,orange,teal} from './plot.js';
function render(){
  const sets=batches(num('separation')),all=sets.flat(),pooled=regression(all);
  const {x,y,ink}=axes([0,10],[0,28],'Response (mV)','Input (V)');
  const segment=(data,fit,color)=>path([Math.min(...data.map(p=>p[0])),Math.max(...data.map(p=>p[0]))].map(t=>[x(t),y(fit.at(t))]),color);
  const split=get('split').checked;
  const active=get('slice').checked,center=num('benchCenter');
  const lo=center-.5,hi=center+.5;
  const slices=[all,...sets].map(group=>localSummary(group,lo,hi));
  get('sliceControls').hidden=get('benchSummary').hidden=!active;
  const shade=active?'<rect x="'+x(lo)+'" y="40" width="39" height="205" fill="'+teal+'" opacity=".12"/>':'';
  let marks=get('pooled').checked?segment(all,pooled,'currentColor'):'';
  sets.forEach((data,j)=>{
    const color=split?[teal,orange][j]:teal;
    marks+=data.map(([a,b])=>dot(x(a),y(b),4,active&&(a<lo||a>hi)?'var(--grid)':color)).join('');
    if(split) marks+=segment(data,regression(data),color);
  });
  if(active){
    slices.forEach(({mean},i)=>{
      if(mean===null||(!split&&i>0)) return;
      marks+=line(x(lo),y(mean),x(hi),y(mean),['currentColor',teal,orange][i]);
    });
    const [pooled,first,second]=slices;
    const entries=(split?slices:[pooled]).map(({count,mean},i)=>[
      ['Pooled','Bench 1','Bench 2'][i]+' mean · n = '+count,count?fmt(mean)+' mV':'—'
    ]);
    results('benchStats',entries);
    const weights=split&&pooled.count?' · Bench shares '+[first,second].map(s=>(100*s.count/pooled.count).toFixed(1)+'%').join(' and '):'';
    get('benchNote').textContent=lo+' to '+hi+' V'+weights+(pooled.count?'':' · No observations in this window.');
  }
  get('groupPlot').innerHTML=ink+shade+marks;
  results('groupStats',[['Pooled slope',fmt(pooled.slope)],...sets.map((data,i)=>['Bench '+(i+1)+' slope',split?fmt(regression(data).slope):'Hidden'])]);
  get('groupNote').textContent=(pooled.slope<0?'The pooled slope is negative. ':'The pooled slope is nonnegative. ')+(split?'Both bench slopes stay positive. Check how much of the input range the benches share.':'Reveal the benches. Does the direction hold within each one?');
}
listen('separation split pooled slice benchCenter',render);
function slide(){
  get('slice').checked=true;
  get('benchCenterOut').value=num('benchCenter');
  render();
}
dragCenter(get('groupPlot'),get('benchCenter'),v=>(v-66)/39,slide);
render();
