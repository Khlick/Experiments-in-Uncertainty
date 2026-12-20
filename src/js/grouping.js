import {get,num,fmt,results,listen,axes} from './study-ui.js';
import {batches,regression} from './study-model.js';
import {path,dot,orange,teal} from './plot.js';
function render(){
  const sets=batches(num('separation')),all=sets.flat(),pooled=regression(all);
  const {x,y,ink}=axes([0,10],[0,28],'Response (mV)','Input (V)');
  const segment=(data,fit,color)=>path([Math.min(...data.map(p=>p[0])),Math.max(...data.map(p=>p[0]))].map(t=>[x(t),y(fit.at(t))]),color);
  const split=get('split').checked;
  let marks=get('pooled').checked?segment(all,pooled,'currentColor'):'';
  sets.forEach((data,j)=>{
    const color=split?[teal,orange][j]:teal;
    marks+=data.map(([a,b])=>dot(x(a),y(b),4,color)).join('');
    if(split) marks+=segment(data,regression(data),color);
  });
  get('groupPlot').innerHTML=ink+marks;
  results('groupStats',[['Pooled slope',fmt(pooled.slope)],...sets.map((data,i)=>['Bench '+(i+1)+' slope',split?fmt(regression(data).slope):'Hidden'])]);
  get('groupNote').textContent=(pooled.slope<0?'The pooled slope is negative. ':'The pooled slope is nonnegative. ')+(split?'Both bench slopes stay positive. Check how much of the input range the benches share.':'Reveal the benches. Does the direction hold within each one?');
}
listen('separation split pooled',render);render();
