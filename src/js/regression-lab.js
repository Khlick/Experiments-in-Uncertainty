import {confidence,acceleration,omitEach,effectDomain} from './effect-ci.js';
import {fit} from './association.js';
import {replicate} from './regression-bootstrap.js';
import {get} from './experiment-plots.js';
import {line,label,dot,grid,path,orange,teal} from './plot.js';

const x=v=>44+42*v, y=v=>350-32*v;
const red='#ef4545';
const panels=['pairs','residuals'];
let data,model,history,latest,rejected,timer;
const speed=()=>Number(get('fitSpeed').value);
const duration=ms=>(ms/speed())+'ms';
const inFlight=new Set();
const fmt=v=>v.toFixed(2);
const fitted=(b,v)=>b.intercept+b.slope*v;
const ci=confidence(get('regLab'),()=>{pause();render();});
let deletions;
function interval(lines,stat) {
  return ci.bounds(lines.map(stat),stat(model),()=>{
    if(!deletions) deletions=omitEach(data,row=>{
      if(row.every(([u])=>u===row[0][0])) return null;
      const {slope,intercept}=fit(row);
      return {slope,intercept};
    });
    return acceleration([deletions.map(b=>b && stat(b))]);
  });
}
function draw(id,animate=false) {
  let unavailable=false;
  const svg=get(id+'Plot'), lines=history[id], last=latest[id];
  let ink='<defs><clipPath id="clip-'+id+'"><rect x="43" y="29" width="422" height="322"/></clipPath></defs>';
  for(const v of grid(0,10,5)) {
    ink+=line(x(v),30,x(v),350,'var(--grid)')+label(x(v),371,v)
      +line(44,y(v),464,y(v),'var(--grid)')+label(35,y(v)+5,v,'end');
  }
  ink+=label(254,392,'x')+label(18,19,'y')+'<g clip-path="url(#clip-'+id+')">';
  const segment=(b,c)=>line(x(0),y(b.intercept),x(10),y(fitted(b,10)),c);
  if(model) {
    if(get('showLines').checked) {
      ink+='<g stroke-opacity=".045">'+lines.map(b=>segment(b,orange)).join('')+'</g>';
    }
    ink+='<g style="stroke-width:2.3">'+segment(model,teal)+'</g>';
    if(get('showBands').checked && lines.length>=ci.minimum) {
      const xs=data.map(p=>p[0]), lo=Math.min(...xs),hi=Math.max(...xs);
      for(const [a,b,dashed] of [[0,lo,true],[lo,hi,false],[hi,10,true]]) {
        if(a===b) continue;
        const values=grid(a,b,Math.ceil((b-a)*9)).map(v=>[v,interval(lines,b=>fitted(b,v))]);
        if(values.some(([,q])=>!q)) {unavailable=true;continue;}
        for(let k=0;k<2;k++) {
          ink+='<g stroke-dasharray="'+(dashed?'6 4':'none')+'">'
            +path(values.map(([v,q])=>[x(v),y(q[k])]),red)+'</g>';
        }
      }
    }
    if(last && get('showDraw').checked) {
      ink+=segment(last,orange);
      const multiplicity=new Map();
      last.sample.forEach(([u,v],i)=>{
        const j=last.indices[i], [a,b]=data[j];
        const n=multiplicity.get(j)||0;
        multiplicity.set(j,n+1);
        if(id==='residuals') {
          const dx=x(a)-x(u),dy=y(b)-y(v);
          ink+='<g>'+line(x(u),y(model.predict(u)),x(u),y(v),orange,'3 2')
            +(animate?'<animateTransform attributeName="transform" type="translate" from="'+dx+' '+dy+'" to="0 0" dur="'+duration(550)+'"/>':'')+'</g>';
        }
        const radius=id==='pairs'?6+n*3:5;
        ink+='<circle cx="'+x(u)+'" cy="'+y(v)+'" r="'+radius+'" stroke="'+orange+'" stroke-width="2" fill="none">';
        if(animate) {
          ink+='<animate attributeName="cx" from="'+x(a)+'" to="'+x(u)+'" dur="'+duration(550)+'"/>'
            +'<animate attributeName="cy" from="'+y(b)+'" to="'+y(v)+'" dur="'+duration(550)+'"/>'
            +'<animate attributeName="r" from="2" to="'+radius+'" dur="'+duration(550)+'"/>';
        }
        ink+='</circle>';
      });
    }
  }
  ink+=data.map(([u,v])=>dot(x(u),y(v),3.5,teal)).join('')+'</g>';
  svg.innerHTML=ink;
  get(id+'Fit').textContent=lines.length+' fits'+(unavailable?' · BCa unavailable on part or all of this range':'')+(last?' · Latest β₀ = '+fmt(last.intercept)+' · β₁ = '+fmt(last.slope):'')
    +(id==='pairs' && rejected?' · '+rejected+' singular draws omitted':'');
}
// Share bin edges and count scales across methods, separately for each coefficient.
function drawCoefficients(animated) {
  for(const id of panels) get(id+'Coefficients').replaceChildren();
  const show=get('showBands').checked;
  for(const [key,title] of [['slope','Slope β₁'],['intercept','Intercept β₀']]) {
    const samples=panels.map(id=>history[id].map(b=>b[key]));
    const values=samples.flat();
    if(!values.length) continue;
    const estimate=model[key];
    const intervals=panels.map(id=>show?interval(history[id],b=>b[key]):null);
    const [lo,hi]=effectDomain(values,estimate,intervals.flat());
    const span=hi-lo;
    const x=v=>44+420*(v-lo)/(hi-lo);
    const counts=samples.map(row=>{
      const bins=Array(35).fill(0);
      for(const v of row) bins[Math.floor(35*(v-lo)/(hi-lo))]++;
      return bins;
    });
    const peak=Math.max(5,...counts.flat());
    const digits=Math.max(2,Math.min(6,Math.ceil(-Math.log10(span))+2));
    const number=v=>v.toFixed(digits);
    panels.forEach((id,i)=>{
      const row=samples[i];
      const limits=intervals[i];
      const summary=limits?ci.title+' ['+limits.map(number).join(', ')+']':
        show?ci.message(row.length):'';
      let ink=line(44,84,464,84,'var(--grid)')+line(44,18,464,18,'var(--grid)')
        +label(36,23,peak,'end')+label(36,88,0,'end');
      const newest=row.at(-1);
      const bin=Math.floor(35*(newest-lo)/(hi-lo));
      const falling=animated && inFlight.has(id);
      counts[i].forEach((n,j)=>{
        if(!n) return;
        const h=66*(n-Number(falling && j===bin))/peak;
        ink+='<rect x="'+(45+12*j)+'" y="'+(84-h)+'" width="10" height="'+h+'" fill="'+teal+'" opacity=".5"><title>'+n+' fits</title></rect>';
      });
      if(falling) {
        const top=84-66*counts[i][bin]/peak;
        const start=duration(key==='slope'?550:730);
        const fall=duration(650);
        ink+='<rect x="'+(45+12*bin)+'" y="'+top+'" width="10" height="'+66/peak+'" fill="'+teal+'" opacity="0">'
          +'<set attributeName="opacity" to=".5" begin="'+duration(key==='slope'?1200:1380)+'" fill="freeze"/></rect>'
          +'<circle cx="'+x(newest)+'" cy="6" r="4.5" fill="'+orange+'">'
          +'<animate attributeName="cy" values="6;'+(6+(top-6)*.25)+';'+top+'" begin="'+start+'" dur="'+fall+'" fill="freeze"/>'
          +'<animate attributeName="cx" to="'+(50+12*bin)+'" begin="'+start+'" dur="'+fall+'" fill="freeze"/></circle>';
      }
      for(const t of grid(lo,hi,4)) ink+=label(x(t),104,+t.toFixed(digits));
      ink+='<g stroke-width="2">'+line(x(estimate),12,x(estimate),86,teal);
      if(limits) for(const t of limits) ink+=line(x(t),12,x(t),86,red,'5 3');
      ink+='</g>';
      if(!falling && row.length && get('showDraw').checked) ink+=dot(x(row.at(-1)),7,4,orange);
      const block=document.createElement('div');
      block.className='coefficient';
      block.innerHTML='<div class="summary"><strong>'+title+' · '+number(estimate)+'</strong><span>'+summary+'</span></div>'
        +'<svg viewBox="0 0 500 112" role="img" aria-label="'+title+' bootstrap counts, '+row.length+' fits. '+summary+'">'+ink+'</svg>';
      get(id+'Coefficients').append(block);
    });
  }
}
function render(animate=false) {
  drawCoefficients(animate);
  panels.forEach(id=>draw(id,animate && inFlight.has(id)));
  get('baseFit').textContent=model?'n = '+data.length+' · β₀ = '+fmt(model.intercept)+' · β₁ = '+fmt(model.slope)
    :'Add at least three points with two distinct x values.';
  for(const button of document.querySelectorAll('#regLab [data-fits],#playFits')) button.disabled=!model || history.residuals.length>=2000;
}
function pause() {
  clearTimeout(timer);
  timer=null;
  get('playFits').textContent='Play';
}
function reset() {
  deletions=null;
  pause();
  model=data.length>=3 && data.some(([u])=>u!==data[0][0])?fit(data):null;
  history={pairs:[],residuals:[]};
  latest={};
  rejected=0;
  render();
}
function add(count) {
  inFlight.clear();
  const n=Math.min(count,2000-history.residuals.length);
  for(let i=0;i<n;i++) for(const id of panels) {
    const b=replicate(data,model,id==='residuals');
    if(!b) {rejected++; continue;}
    inFlight.add(id);
    latest[id]=b;
    history[id].push({intercept:b.intercept,slope:b.slope});
  }
  if(history.residuals.length===2000) pause();
  render(count===1);
}
for(const id of panels) {
  const svg=get(id+'Plot');
  svg.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const u=(p.x-44)/42,v=(350-p.y)/32;
    if(u<0 || v<0 || u>10 || v>10) return;
    data.push([+fmt(u),+fmt(v)]);
    reset();
  };
}
for(const button of document.querySelectorAll('[data-fits]')) button.onclick=()=>{pause();add(+button.dataset.fits);};
for(const id of ['showLines','showBands','showDraw']) get(id).onchange=()=>render();
function play() {
  timer=setTimeout(play,1750/speed());
  add(1);
}
get('playFits').onclick=()=>{
  if(timer) return pause();
  get('playFits').textContent='Pause';
  play();
};
get('fitSpeed').oninput=()=>{
  get('fitRate').value=speed()+'x';
  if(timer) {
    clearTimeout(timer);
    timer=setTimeout(play,1750/speed());
  }
};
get('undoFit').onclick=()=>{data.pop();reset();};
get('clearFit').onclick=()=>{data=[];reset();};
get('resetFits').onclick=reset;
get('fanFit').onclick=()=>{
  // Keep the same cloud on reset so the bootstrap methods are easy to compare.
  let seed=10248;
  const uniform=()=> (seed=seed*16807%2147483647)/2147483647;
  data=Array.from({length:64},()=>{
    const u=1+8*uniform();
    const spread=.12+.5*(u-1);
    return [u,2.3+.4*u+spread*(2*uniform()-1)];
  });
  reset();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
get('fanFit').click();
get('revealTimes').onclick=()=>{
  const cells=document.querySelectorAll('#sprintResults td span');
  const reveal=cells[0].hidden;
  cells.forEach(cell=>cell.hidden=!reveal);
  get('revealTimes').textContent=reveal?'Hide winning times':'Reveal winning times';
};
