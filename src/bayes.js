import {beta} from './probability.js';
import './expand.js';
import './monty.js';
import {get,render,slider} from './experiment-plots.js';
import {grid,line,label,path,teal,orange} from './plot.js';

function screen() {
  const defective=Math.round(slider('faults','%')*1000);
  const good=100000-defective;
  const hit=Math.round(.99*defective), falseAlarm=Math.round(.01*good);
  const share=hit/(hit+falseAlarm);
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
  render('screening',ink,hit+' / '+(hit+falseAlarm)+' = '+(100*share).toFixed(2)+'% defective among flags');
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
