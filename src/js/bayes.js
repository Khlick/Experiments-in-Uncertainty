import {showMath,readout} from './math.js';
import {screeningModel,predictiveCounts,maize,maizeUpdate,positiveShare} from './bayes-model.js';
import {beta,binomial} from './probability.js';
import './expand.js';
import './monty.js';
import {get,render,slider} from './experiment-plots.js';
import {dot,grid,line,label,path,teal,orange} from './plot.js';

function showRate(){
  const prior=slider('basePrevalence','%')/100;
  const sensitivity=slider('baseSensitivity','%')/100;
  const falseRate=(100-slider('baseSpecificity','%'))/100;
  const infected=100000*prior, healthy=100000-infected;
  const hit=infected*sensitivity, miss=healthy*falseRate;
  const count=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
  showMath(get('trueWork'),'100,000 × '+count(prior*100)+'% = '+count(infected)+' infected');
  showMath(get('trueGroup'),count(infected)+' × '+count(sensitivity*100)+'% = '+count(hit));
  showMath(get('falseWork'),'100,000 − '+count(infected)+' = '+count(healthy)+' uninfected');
  showMath(get('falseGroup'),count(healthy)+' × (100% − '+count(100-falseRate*100)+'%) = '+count(miss));
  get('numerator').textContent=count(hit);
  get('positiveHits').textContent=count(hit);
  get('positiveMisses').textContent=count(miss);
  const share=hit+miss>0?positiveShare(prior,sensitivity,falseRate):null;
  const pct=v=>Number((100*v).toPrecision(4))+'%';
  showMath(get('posteriorAnswer'),share===null?'P(D | +) undefined':'P(D | +) ≈ '+pct(share));
  get('rateNote').textContent=share===null?'No positive results are expected.':
    'Among '+count(hit+miss)+' expected positives, '+count(miss)+' are false positives ('+pct(1-share)+').';
}
function revealRate(open){
  get('rateBody').hidden=!open;
  get('resetRate').hidden=!open;
  get('baseRate').querySelector('.expand').hidden=!open;
  get('revealRate').setAttribute('aria-expanded',open);
  get('revealRate').textContent=open?'Hide the counts':'Reveal the counts';
  if(open) showRate();
}
const answers=[...get('guesses').querySelectorAll('button')];
const hints=['That is the prevalence before testing.', 'Yes. Count everyone with a positive result.', 'That is sensitivity. It starts with infected people.', 'That is specificity. It starts with uninfected people.'];
function resetRates(){
  for(const input of get('rateBody').querySelectorAll('input')) input.value=input.defaultValue;
  for(const button of answers) button.setAttribute('aria-pressed','false');
  get('feedback').textContent='';
}
answers.forEach((button,i)=>button.onclick=()=>{
  resetRates();
  button.setAttribute('aria-pressed','true');
  get('feedback').textContent=hints[i]+' See the worked calculation below.';
  if(!get('rateBody').hidden) showRate();
});
get('baseRate').oninput=showRate;
get('revealRate').onclick=()=>revealRate(get('rateBody').hidden);
get('resetRate').onclick=()=>{resetRates();revealRate(true);};
resetRates();

let group='symptoms', changes={};
function screen(){
  const model=screeningModel(group,changes);
  const {n,cases,others,hit,falseAlarm,ppv}=model;
  const observed=!Object.keys(changes).length;
  const count=v=>observed?Math.round(v):Number(v.toPrecision(4));
  for(const key of ['prevalence','sensitivity','specificity']){
    get(key).value=(model[key]*100).toFixed(2);
    slider(key,'%');
  }
  for(const button of document.querySelectorAll('[data-cohort]')){
    button.setAttribute('aria-pressed',button.dataset.cohort===group);
  }
  get('studyMode').textContent=observed?'Observed · Study counts':'Hypothetical · Expected counts';
  let ink=label(240,23,n+' visits '+(group==='symptoms'?'with':'without')+' symptoms');
  for(const [x,size,positive,name,color] of [
    [120,cases,hit,'PCR positive',teal],[360,others,falseAlarm,'PCR negative',orange]
  ]) {
    ink+=line(240,32,x,56,color)+label(x,73,count(size)+' '+name)
      +line(x,83,x-55,105,color)+line(x,83,x+55,105,color)
      +label(x-55,122,'Antigen +')+label(x+55,122,'Antigen −')
      +label(x-55,143,count(positive))+label(x+55,143,count(size-positive));
  }
  if(ppv===null) ink+=label(240,210,'No positive antigen tests');
  else ink+=label(240,189,'Among positive antigen tests')
    +line(35,214,445,214,orange).replace('<line','<line stroke-width="16"')
    +line(35,214,35+410*ppv,214,teal).replace('<line','<line stroke-width="16"')
    +label(35,249,count(hit)+' PCR positive','start')+label(445,249,count(falseAlarm)+' PCR negative','end');
  render('screening',ink,ppv===null?'PPV undefined': 'PPV = '+count(hit)+' of '+count(hit+falseAlarm)+' ≈ '+(100*ppv).toFixed(1)+'%');
}
for(const button of document.querySelectorAll('[data-cohort],#restoreStudy')){
  button.onclick=()=>{group=button.dataset.cohort||group;changes={};screen();};
}
get('screening').oninput=e=>{changes[e.target.id]=+e.target.value/100;screen();};

function update() {
  const a=+get('prior').value, n=slider('records',''), p=slider('trialRate','');
  get('successes').max=n;
  const k=slider('successes',''), A=a+k, B=a+n-k;
  const mass=binomial(n,p), prior=beta(a,a), posterior=beta(A,B);
  const before=predictiveCounts(n,a,a), after=predictiveCounts(n,A,B);
  const likelihood=u=>binomial(n,u)[k];
  const pct=v=>v>0 && v<.0001?'<0.01%':(100*v).toFixed(2)+'%';
  const tail=values=>pct(values.slice(k).reduce((x,y)=>x+y,0));
  const figures=get('updating').querySelectorAll('figure');
  function chart(index,peak,draw,caption){
    const discrete=index===0||index===3;
    const x=u=>48+332*(discrete?(u+.5)/(n+1):u);
    const y=v=>168-140*v/peak;
    const ticks=discrete?[...new Set(grid(0,n,4).map(Math.round))]:grid(0,1,4);
    const svg=figures[index].querySelector('svg');
    svg.setAttribute('viewBox','0 0 400 222');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',caption);
    svg.innerHTML=label(48,19,index===2?'Density':'Probability','start')+
      line(48,28,380,28,'var(--grid)')+label(44,34,Number(peak.toPrecision(2)),'end')+
      line(48,168,380,168)+label(44,172,0,'end')+
      ticks.map(t=>label(x(t),189,t)).join('')+
      label(214,215,discrete?'Female pups':'Female probability p')+draw(x,y);
    readout(svg.nextElementSibling,caption);
  }
  function bars(values,x,y,color,offset,width){
    const step=332/(n+1);
    return values.map((v,j)=>'<rect x="'+(x(j)+offset*step)+'" y="'+y(v)+'" width="'+width*step+'" height="'+(168-y(v))+'" fill="'+color(j)+'"/>').join('');
  }
  chart(0,Math.max(...mass),(x,y)=>bars(mass,x,y,j=>j===k?orange:teal,-.42,.84)+
    line(x(k),28,x(k),168,'currentColor','3 4'),
    'P(K = '+k+' | p = '+p+') = '+pct(mass[k])+' · P(K ≥ '+k+') = '+tail(mass));
  const points=grid(0,1,300);
  chart(1,likelihood(k/n),(x,y)=>path(points.map(u=>[x(u),y(likelihood(u))]),teal)+
    dot(x(p),y(mass[k]),5,orange),'Likelihood at '+p+' · '+pct(mass[k])+' · Peak at '+(k/n).toFixed(3));
  chart(2,Math.max(...points.map(prior),...points.map(posterior)),(x,y)=>
    path(points.map(u=>[x(u),y(prior(u))]),teal)+path(points.map(u=>[x(u),y(posterior(u))]),orange),
    'Prior Beta('+a+', '+a+') → Posterior Beta('+A+', '+B+')');
  chart(3,Math.max(...before,...after),(x,y)=>bars(before,x,y,()=>teal,-.44,.42)+
    bars(after,x,y,()=>orange,.02,.42)+line(x(k),28,x(k),168,'currentColor','4 3'),
    'At least '+k+' of '+n+' · Before '+tail(before)+' · After '+tail(after));
  get('updating').querySelector('.result').textContent='Next pup · '+pct(A/(A+B))+' chance of a female. Teal shows the prior and orange the posterior in the last two plots.';
}
get('updating').oninput=update;
get('restorePups').onclick=()=>{
  get('records').value=28;
  get('successes').max=28;
  get('successes').value=19;
  get('trialRate').value=.5;
  get('prior').value=1;
  update();
};
screen();
update();

const percent=p=>(100*p).toFixed(2)+'%';
function match(){
  const pool=Number(get('pool').value)*1000000;
  const share=positiveShare(1/pool,1,1/12000000);
  const size=get('pool').value+' million';
  get('poolOut').textContent=size;
  get('pool').setAttribute('aria-valuetext',size+' couples');
  get('matchShare').style.width=100*share+'%';
  get('matchCounts').textContent='Expected matches · 1 true match + '+((pool-1)/12000000).toFixed(2)+' by chance';
  get('matchResult').textContent='Chance of being responsible · Before checking: 1 in '+size+' → With a match: '+percent(share);
}
get('pool').oninput=match;
for(const button of document.querySelectorAll('[data-pool]')){
  button.onclick=()=>{get('pool').value=button.dataset.pool;match();};
}
match();

function plants(){
  const n=slider('pairs',''), strength=Number(get('plantPrior').value);
  const {wins,a,b,above,mean,low,high}=maizeUpdate(n,strength);
  const prior=beta(strength,strength),post=beta(a,b);
  const ps=grid(0,1,400), peak=Math.max(...ps.map(prior),...ps.map(post));
  const x=p=>46+400*p,y=d=>214-174*d/peak;
  let ink=label(46,22,'Density','start')+label(39,46,peak.toFixed(1),'end')
    +line(46,40,46,214)+line(46,214,446,214)+line(x(.5),36,x(.5),214,'currentColor','3 4');
  for(const p of grid(0,1,4)) ink+=label(x(p),235,p);
  ink+=label(246,262,'Probability crossed plant is taller');
  const area=ps.filter(p=>p>=.5).map(p=>[x(p),y(post(p))]);
  ink+='<polygon points="246,214 '+area.join(' ')+' 446,214" fill="'+orange+'" opacity=".22"/>';
  for(const [pdf,color] of [[prior,teal],[post,orange]]) ink+=path(ps.map(p=>[x(p),y(pdf(p))]),color);
  ink+=line(x(low),204,x(high),204,orange).replace('<line','<line stroke-width="5"');
  const latest=n?maize[n-1]:null;
  const sample=n?'Pair '+n+' · '+latest[1]+' − '+latest[2]+' = '+(latest[1]-latest[2])+' in. · '+wins+' of '+n+' crossed taller':'Prior only';
  render('maize',ink,sample+' · Beta('+a+', '+b+')');
  get('plantSummary').innerHTML=[['P(p > ½)',percent(above)],['Crossed taller next pair',percent(mean)],['95% credible interval',percent(low)+' – '+percent(high)]]
    .map(([title,v])=>'<div>'+title+'<strong>'+v+'</strong></div>').join('');
  get('plantRows').innerHTML=maize.map(([pot,c,s],i)=>'<tr'+(i<n?'':' class="unused"')+'><td>'+(i+1)+'</td><td>'+pot+'</td><td>'+c+'</td><td>'+s+'</td><td>'+(c-s)+'</td></tr>').join('');
  get('plantStrip').innerHTML=maize.map(([pot,c,s],i)=>'<span class="'+(i>=n?'':c>s?'win':'loss')+'" title="Pair '+(i+1)+', pot '+pot+'">'+(i<n?c>s?'+':'−':'·')+'</span>').join('');
  get('pairNext').disabled=n===15;
  get('pairBack').disabled=n===0;
}
get('maize').oninput=plants;
for(const [id,value] of [['pairNext',1],['pairBack',-1],['pairAll',15],['pairReset',-15]]){
  get(id).onclick=()=>{get('pairs').value=Number(get('pairs').value)+value;plants();};
}
plants();
