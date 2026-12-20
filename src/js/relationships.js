import './expand.js';
import {fit,calibration,crossValidation,information,shuffle} from './association.js';
import {dot,line,label,grid,teal,orange} from './plot.js';

const get = id => document.getElementById(id);
const set = (id,value) => { get(id).textContent=value; };
const value = id => Number(get(id).value);
const fmt = v => v===null ? 'Undefined' : Number(v.toFixed(3)).toFixed(3);
const rect = (x,y,w,h,color,opacity=1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" opacity="${opacity}"/>`;
function display(id,drawing,description) {
  get(id).innerHTML=drawing;
  get(id).setAttribute('aria-label',description);
}

function sensor() {
  const menu=get('point');
  const readings=()=>calibration.map(pair=>pair.slice());
  let points=readings();
  points.forEach(([x],i)=>menu.add(new Option(x.toFixed(2)+' mm',i)));
  const X=x=>60+50*x, Y=y=>278-25*y;
  function update() {
    const index=value('point'), position=value('position');
    const model=fit(points);
    slopeUpdate(points,model);
    const cv=crossValidation(points);
    const [low,high]=[Math.min(...points.map(p=>p[0])),Math.max(...points.map(p=>p[0]))];
    const prediction=model.predict(position);
    const extrapolate=position<low || position>high;
    set('voltageOut',fmt(points[index][1]));
    set('positionOut',position.toFixed(2));
    set('prediction',(extrapolate?'Extrapolated':'Fitted')+' output · '+fmt(prediction)+' mV');
    set('fitR2',fmt(model.r2));
    set('rmse',fmt(model.rmse)+' mV');
    set('cv',fmt(cv)+' mV');
    const modified=points.some((p,i)=>p[1]!==calibration[i][1]);
    set('checkFit',(modified?'Edited':'Original')+' pairs · Fitting error '+fmt(model.rmse)+' mV. Leave-one-out error '+fmt(cv)+' mV. The largest absolute fitted residual is '+fmt(Math.max(...model.residuals.map(Math.abs)))+' mV.');
    set('equation',(modified?'Edited':'Original')+' pairs · ŷ = '+fmt(model.intercept)+(model.slope<0?' − ':' + ')+fmt(Math.abs(model.slope))+'x · Selected residual '+fmt(model.residuals[index])+' mV');
    const maxError=Math.max(1,Math.ceil(Math.max(...model.residuals.map(Math.abs))));
    const E=e=>78-48*e/maxError;
    let svg=label(60,17,'Output (mV)','start'), errors=label(60,16,'Residual (mV)','start');
    for (let i=0;i<=10;i+=2) {
      svg+=line(X(i),28,X(i),278,'var(--grid)')+label(X(i),298,i)
        +line(60,Y(i),560,Y(i),'var(--grid)')+label(49,Y(i)+5,i,'end');
      errors+=line(X(i),30,X(i),126,'var(--grid)')+label(X(i),148,i);
    }
    for (const e of [-maxError,0,maxError]) errors+=line(60,E(e),560,E(e),e?'var(--grid)':'currentColor')+label(49,E(e)+5,e,'end');
    svg+=label(310,320,'Displacement (mm)','middle','axis');
    svg+='<defs><clipPath id="sensorFrame"><rect x="60" y="28" width="500" height="250"/></clipPath></defs><g clip-path="url(#sensorFrame)" stroke-width="2.5">';
    for (const [a,b,dash] of [[0,low,'6 5'],[low,high,''],[high,10,'6 5']]) {
      svg+=line(X(a),Y(model.predict(a)),X(b),Y(model.predict(b)),orange,dash);
    }
    svg+='</g>'+line(X(position),278,X(position),Y(prediction),'currentColor','4 4')+dot(X(position),Y(prediction),5,orange);
    points.forEach(([x,y],i)=>{
      const color=i===index?'currentColor':teal;
      if(get('segments').checked) svg+=line(X(x),Y(y),X(x),Y(model.predict(x)),color);
      svg+=dot(X(x),Y(y),i===index?7:5,color);
      errors+=dot(X(x),E(model.residuals[i]),i===index?7:5,color);
    });
    display('sensor',svg,get('equation').textContent);
    display('errors',errors,'Residuals against displacement, ranging from '+fmt(Math.min(...model.residuals))+' to '+fmt(Math.max(...model.residuals))+' millivolts.');
    get('values').innerHTML=points.map(([x,y],i)=>
      '<tr><td>'+x.toFixed(2)+'</td><td>'+fmt(y)+'</td><td>'+fmt(model.predict(x))+'</td><td>'+fmt(model.residuals[i])+'</td></tr>').join('');
  }
  menu.onchange=()=>{get('voltage').value=points[value('point')][1];update();};
  get('voltage').oninput=()=>{points[value('point')][1]=value('voltage');update();};
  get('position').oninput=get('segments').onchange=update;
  get('restore').onclick=()=>{points=readings();menu.onchange();};
  menu.value='6';
  menu.onchange();
}

import {association,ranked} from './dependence.js';
import {inference} from './association-lab.js';
import {studentDensity,cutoff} from './sampling.js';
import {tTail} from './two-sample.js';
const correlationTest=inference('correlationTest'),slopeTest=inference('slopeTest');
let previous;
function slopeUpdate(points,model) {
  const key=JSON.stringify(points);
  if(key===previous) return;
  previous=key;
  const n=points.length,df=n-2,mse=model.sse/df,se=Math.sqrt(mse/model.xx);
  const t=model.slope/se,c=cutoff(studentDensity(df),.95);
  set('slopeResult','MSE '+mse.toFixed(4)+' · SE '+se.toFixed(4)+' · t('+df+') = '+fmt(t)+' · p = '+tTail(t,df).toPrecision(3)+' · 95% t interval ['+fmt(model.slope-c*se)+', '+fmt(model.slope+c*se)+'] mV/mm');
  slopeTest(points.map(p=>p.slice()),row=>association(row,'Slope'),'slope');
}
function scatter(id,row,residual=false) {
  const model=fit(row);
  const xs=row.map(p=>p[0]),ys=residual?model.residuals:row.map(p=>p[1]);
  const a=Math.min(...xs),b=Math.max(...xs);
  const x=u=>48+350*(u-a)/(b-a);
  const extent=Math.max(4,Math.ceil(Math.max(...ys.map(Math.abs))));
  const lo=residual?-extent:Math.min(0,...ys,model.predict(a),model.predict(b)),hi=residual?extent:Math.max(10,...ys,model.predict(a),model.predict(b));
  const y=v=>216-190*(v-lo)/(hi-lo);
  let ink='';
  for(const v of grid(lo,hi,4)) ink+=line(43,y(v),407,y(v),'var(--grid)')+label(35,y(v)+4,+v.toFixed(1),'end');
  for(const u of grid(a,b,4)) ink+=label(x(u),238,+u.toFixed(1));
  ink+=line(x(a),y(residual?0:model.predict(a)),x(b),y(residual?0:model.predict(b)),orange);
  display(id,ink+xs.map((u,i)=>dot(x(u),y(ys[i]),4)).join(''),residual?'Residual versus x':'Response versus x');
}
// Fixed random stream keeps the same inputs and noise across the four patterns.
let seed=2026;
function uniform() {
  seed=seed*16807%2147483647;
  return seed/2147483647;
}
const observations=Array.from({length:90},()=>[
  1+8*uniform(),Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())
]);
function example() {
  const kind=get('example').value;
  const row=kind==='Order' ? grid(1,9,24).map(x=>[x,1+8*(x/9)**4])
    : observations.map(([x,e])=>{
      const y=kind==='Fan'?1.4+.7*x+(.1+.16*x)*e:
        kind==='Curve'?1.5+.4*(x-5)**2+.58*e:kind==='Flat'?5+1.2*e:1.4+.7*x+.78*e;
      return [x,y];
    });
  scatter('raw',row);
  scatter('rankView',ranked(row));
  scatter('spread',row,true);
  set('coefficients','Pearson r = '+fmt(association(row,'Pearson'))+' · Spearman ρₛ = '+fmt(association(row,'Spearman')));
  const kindR=get('kindR').value;
  correlationTest(row,row=>association(row,kindR),kindR);
}
get('example').onchange=get('kindR').onchange=example;
example();
sensor();
