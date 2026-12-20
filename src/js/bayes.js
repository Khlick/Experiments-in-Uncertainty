import {maize,maizeUpdate,positiveShare} from './bayes-model.js';
import {beta} from './probability.js';
import './expand.js';
import './monty.js';
import {get,render,slider} from './experiment-plots.js';
import {grid,line,label,path,teal,orange} from './plot.js';

function screen() {
  const defective=Math.round(slider('faults','%')*1000);
  const good=100000-defective;
  const sensitivity=slider('sensitivity','%')/100;
  const falseRate=(100-slider('specificity','%'))/100;
  const hit=Math.round(sensitivity*defective), falseAlarm=Math.round(falseRate*good);
  const share=positiveShare(defective/100000,sensitivity,falseRate);
  let ink=label(240,23,'100,000 chips');
  for(const [x,count,flagged,name,color] of [
    [120,defective,hit,'Defective',teal],[360,good,falseAlarm,'Working',orange]
  ]) {
    ink+=line(240,32,x,56,color)+label(x,73,name+' · '+count)
      +line(x,83,x-55,105,color)+line(x,83,x+55,105,color)
      +label(x-55,122,'Flagged')+label(x+55,122,'Passed')
      +label(x-55,143,flagged)+label(x+55,143,count-flagged);
  }
  ink+=label(240,189,'Among flagged chips')
    +line(35,214,445,214,orange).replace('<line','<line stroke-width="16"')
    +line(35,214,35+410*share,214,teal).replace('<line','<line stroke-width="16"')
    +label(35,249,hit+' defective','start')+label(445,249,falseAlarm+' working','end');
  render('screening',ink,'PPV = '+hit+' / '+(hit+falseAlarm)+' = '+(100*share).toFixed(2)+'% defective among flags');
}

function update() {
  const a=+get('prior').value, n=slider('records','');
  get('successes').max=n;
  const k=slider('successes',''), A=a+k, B=a+n-k;
  const prior=beta(a,a), posterior=beta(A,B);
  const points=grid(0,1,400);
  const top=Math.max(...points.map(prior),...points.map(posterior));
  const x=p=>45+p*400;
  let ink=line(45,222,445,222)+label(245,268,'Probability of a female pup')
    +label(45,22,'Density','start');
  for(const p of grid(0,1,5)) ink+=label(x(p),242,p.toFixed(1));
  for(const [pdf,color] of [[prior,teal],[posterior,orange]]) {
    ink+=path(points.map(p=>[x(p),222-180*pdf(p)/top]),color);
  }
  ink+=label(39,46,top.toFixed(1),'end')+line(x(A/(A+B)),40,x(A/(A+B)),222,orange,'4 4');
  render('updating',ink,'Posterior Beta('+A+', '+B+') · Predictive probability '+(100*A/(A+B)).toFixed(1)+'%');
}
get('screening').oninput=screen;
get('updating').oninput=update;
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
