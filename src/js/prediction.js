import {gaussianBits} from './information-geometry.js';
import {get,num,fmt,results,listen,axes} from './study-ui.js';
import {fit,response,crossValidation,mse} from './study-model.js';
import {normal,cutoff,gaussian} from './sampling.js';
import {path,line,dot,grid,orange,teal} from './plot.js';
const models=['1','3','9','exp','hill'];
let train,test,validation;
function sample(){
  const readings=n=>Array.from({length:n},(_,i)=>{
    const x=10*(i+.5)/n;
    return [x,response(x)+num('noise')*normal()];
  });
  train=readings(25);test=readings(100);
  validation=models.map(id=>crossValidation(train,id));
  get('reveal').checked=false;
  render();
}
function render(){
  const model=get('model').value,index=models.indexOf(model),curve=fit(train,model),show=get('reveal').checked;
  const low=Math.min(-4,...train.map(p=>p[1]),...(show?test.map(p=>p[1]):[]));
  const high=Math.max(20,...train.map(p=>p[1]),...(show?test.map(p=>p[1]):[]));
  const {x,y,ink}=axes([0,10],[Math.floor(low),Math.ceil(high)],'Response (mV)','Input (V)');
  const domain=grid(0,10,160),z=cutoff(gaussian,num('level')/100);
  const extent=(v,extra)=>z*num('noise')*Math.sqrt(curve.leverage(v)+extra);
  let marks='<defs><clipPath id="bounds"><rect x="66" y="40" width="390" height="205"/></clipPath></defs><g clip-path="url(#bounds)">';
  for(const extra of [1,0]){
    if(!get(extra?'prediction':'confidence').checked) continue;
    const side=sign=>domain.map(v=>[x(v),y(curve.at(v)+sign*extent(v,extra))]);
    marks+='<polygon points="'+side(1).concat(side(-1).reverse()).join(' ')+'" fill="'+(extra?orange:teal)+'" fill-opacity=".18"/>';
  }
  marks+=path(domain.map(t=>[x(t),y(curve.at(t))]),teal);
  if(get('truth').checked) marks+=path(domain.map(t=>[x(t),y(response(t))]),'currentColor').replace('<polyline','<polyline stroke-dasharray="5 4"');
  if(show) marks+=test.map(([a,b])=>dot(x(a),y(b),2.8,orange)).join('');
  marks+=train.map(([a,b])=>dot(x(a),y(b),4,teal)).join('');
  const v=num('probe');
  marks+=line(x(v),40,x(v),245,'currentColor','4 4')+dot(x(v),y(curve.at(v)),5,'currentColor')+'</g>';
  get('fitPlot').innerHTML=ink+marks;
  get('fitNote').textContent='At '+v+' V the fitted response is '+fmt(curve.at(v))+' mV. Half-width for the mean ±'+fmt(extent(v,0))+' mV. For one new reading ±'+fmt(extent(v,1))+' mV.';
  get('fitBits').hidden=!get('truth').checked;
  const gap=Math.abs(response(v)-curve.at(v));
  get('fitBits').textContent='Mean gap at '+v+' V · '+fmt(gap/num('noise'))+' noise SD · Expected extra surprise '+fmt(gaussianBits(gap,num('noise')))+' bits per reading';
  results('fitStats',[['Training RMSE',fmt(Math.sqrt(mse(train,curve.at)))],['Five-fold RMSE',fmt(validation[index])],['Test RMSE',show?fmt(Math.sqrt(mse(test,curve.at))):'Hidden']]);
  get('scores').innerHTML=validation.map((v,i)=>'<div>'+get('model').options[i].text+'<strong>'+fmt(v)+(i===validation.indexOf(Math.min(...validation))?' · lowest':'')+'</strong></div>').join('');
}
listen('noise',sample);listen('model probe truth confidence prediction reveal level',render);
get('newData').onclick=sample;
sample();
