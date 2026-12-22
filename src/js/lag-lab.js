import {mathMarkup} from './math.js';
import {axes,get,num,results} from './spectral-ui.js';
import {dot,line,label,path,teal,orange,grid} from './plot.js';
import {normal} from './sampling.js';
import {lagSpectrum,lagSignal,correlogram} from './autocorrelation.js';

const [trace,pairs,acf]=document.querySelectorAll('#lagLab svg');
const sample=()=>Array.from({length:120},normal);
let draws=sample(), timer, data, spectrum;
const [termsPlot,powerPlot]=document.querySelectorAll('#lagPower svg');
get('powerModel').innerHTML=get('lagModel').innerHTML;
const fmt=v=>Number(v.toFixed(3));
const ring=(x,y)=>dot(x,y,8,'currentColor')+dot(x,y,6,'var(--paper)')+dot(x,y,4,orange);
function change(){
  const model=get('lagModel').value;
  get('freshLag').disabled=['daily','mix'].includes(model);
  get('powerModel').value=model;
  get('powerNoise').disabled=get('freshLag').disabled;
  const values=lagSignal(model,draws);
  data=correlogram(values,48);
  spectrum=lagSpectrum(values,24);
  drawPower();
  draw();
}
function draw(){
  const {centered:z,energy,correlations:r}=data;
  const k=num('lagHours'), n=z.length-k;
  get('pairTime').max=n-1;
  const t=num('pairTime');
  for(const id of ['lagSpeed','lagHours','pairTime']) get(id+'Out').value=num(id);
  const limit=Math.max(1,Math.ceil(2*Math.max(...z.map(Math.abs)))/2);
  const x=i=>56+720*i/119, y=v=>88-61*v/limit;
  const ink=label(56,17,'Deviation (°C)','start')+label(416,190,'First hour')+
    [-limit,0,limit].map(v=>line(56,y(v),776,y(v),'var(--grid)')+label(48,y(v)+5,v,'end')).join('')+
    [0,24,48,72,96,119].map(i=>label(x(i),168,i)).join('');
  trace.innerHTML=ink+'<rect x="'+x(n-1)+'" y="27" width="'+(776-x(n-1))+'" height="122" fill="currentColor" opacity=".08"/>'+
    path(z.map((v,i)=>[x(i),y(v)]),teal)+
    path(z.slice(k).map((v,i)=>[x(i),y(v)]),orange).replace('<polyline','<polyline stroke-dasharray="6 3"')+
    line(x(t),27,x(t),149,'currentColor','3 3')+dot(x(t),y(z[t]),6,teal)+dot(x(t),y(z[t+k]),4,orange);
  const X=v=>260+94*v/limit,Y=v=>124-94*v/limit;
  pairs.innerHTML=label(260,18,'Later (°C)')+label(260,266,'Earlier (°C)')+
    grid(-limit,limit,4).map(v=>{
      const color=v?'var(--grid)':'var(--muted)';
      return line(X(v),30,X(v),218,color)+line(166,Y(v),354,Y(v),color)+
        label(X(v),239,v)+label(157,Y(v)+5,v,'end');
    }).join('')+
    '<g opacity=".65">'+z.slice(k).map((v,i)=>dot(X(z[i]),Y(v),3.4)).join('')+'</g>'+
    ring(X(z[t]),Y(z[t+k]));
  const a=axes(48,-1,1,'Sample autocorrelation','Lag (h)',4);
  acf.innerHTML=a.ink+r.map((v,i)=>line(a.x(i),a.y(0),a.x(i),a.y(v),teal)+dot(a.x(i),a.y(v),3)).join('')+
    ring(a.x(k),a.y(r[k]));
  const work='Hours '+t+' and '+(t+k)+' give '+fmt(z[t])+' × '+fmt(z[t+k])+' ≈ '+fmt(z[t]*z[t+k])+' °C².';
  get('pairWork').innerHTML='Hours '+t+' and '+(t+k)+' give '+
    mathMarkup(fmt(z[t])+' × '+fmt(z[t+k])+' ≈ '+fmt(z[t]*z[t+k]))+' °C².';
  trace.setAttribute('aria-label','Centered signal with lag '+k+' h. '+work);
  pairs.setAttribute('aria-label',n+' pairs. '+work);
  acf.setAttribute('aria-label','Lag '+k+' hours, autocorrelation '+fmt(r[k]));
  results('lagResults',[['Pairs',n],['Sum of products',fmt(energy*r[k])+' °C²'],
    ['Full sum of squares',fmt(energy)+' °C²'],['Autocorrelation',fmt(r[k])]]);
}

function stop(){
  clearInterval(timer);
  timer=null;
  get('playLag').textContent='Play';
}
function advance(){
  get('lagHours').value=(num('lagHours')+1)%49;
  if(num('lagHours')===48) stop();
  draw();
}
function play(){
  stop();
  if(num('lagHours')===48) advance();
  get('playLag').textContent='Pause';
  timer=setInterval(advance,1000/num('lagSpeed'));
}
get('stepLag').onclick=()=>{stop();advance();};
get('playLag').onclick=()=>timer?stop():play();
get('freshLag').onclick=()=>{draws=sample();change();};
get('resetLag').onclick=()=>{
  stop();
  get('lagModel').value='daily';
  for(const input of get('lagLab').querySelectorAll('input')) input.value=input.defaultValue;
  change();
};
get('lagLab').oninput=e=>{
  if(e.target.id==='lagModel') return change();
  if(e.target.id==='lagHours') stop();
  if(e.target.id==='lagSpeed'&&timer) play();
  draw();
};
for(const svg of [trace,acf]){
  const select=e=>{
    const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if(svg===trace) get('pairTime').value=Math.round((x-56)*119/720);
    else {
      stop();
      get('lagHours').value=Math.round((x-60)*48/435);
    }
    draw();
  };
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);select(e);};
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId)) select(e);};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
change();

function drawPower(){
  const {bins,df,meanSquare}=spectrum;
  const k=num('powerBin'), {terms,fromLags,direct}=bins[k];
  const clean=v=>Number(v.toFixed(6));
  const frequency=clean(k*df)+' cycles/day';
  get('powerFrequency').value=frequency;
  const scale=Math.max(.001,...terms.map(Math.abs));
  const left=axes(120,-scale,scale,'Contribution (°C² per cycle/day)','Lag (h)',5);
  termsPlot.innerHTML=left.ink+terms.map((v,h)=>
    line(left.x(h),left.y(0),left.x(h),left.y(v),v<0?orange:teal)).join('');
  const right=axes(12,0,1.05*Math.max(.001,...bins.map(b=>b.direct)),'Density (°C² per cycle/day)','Frequency (cycles/day)',6);
  powerPlot.innerHTML=right.ink+bins.map((b,i)=>{
    const x=right.x(i*df),y=right.y(b.direct);
    return line(x,215,x,y,teal)+(i===k?ring(x,y):dot(x,y,2));
  }).join('');
  const area=df*bins.reduce((sum,b)=>sum+b.direct,0);
  results('densityStats',[['Lag sum',clean(fromLags)],['DFT density',clean(direct)],
    ['Bin width',df+' cycles/day'],['Bin power',clean(df*direct)+' °C²']]);
  get('densityNote').textContent='Across all bins, density × bin width sums to '+clean(area)+
    ' °C². The mean square of the centered readings is '+clean(meanSquare)+' °C².';
  termsPlot.setAttribute('aria-label','Lag contributions at '+frequency+' sum to '+clean(fromLags));
  powerPlot.setAttribute('aria-label','Periodogram at '+frequency+' has density '+clean(direct));
}
get('powerModel').oninput=()=>{get('lagModel').value=get('powerModel').value;change();};
get('powerNoise').onclick=()=>get('freshLag').click();
get('powerBin').oninput=drawPower;
powerPlot.onclick=e=>{
  const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(powerPlot.getScreenCTM().inverse());
  get('powerBin').value=Math.round((x-60)*60/435);
  drawPower();
};
