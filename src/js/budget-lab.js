import {bind,el,val,fmt,stats,chart,orange,line,dot} from './practice-ui.js';
import {budget} from './simulation-checks.js';
import {hotChance} from './monte-model.js';
let seed=311;
const render=bind('equalCost',()=>{
  const n=val('budgetN');
  const {rates,probes,mid}=budget(n,val('proposal'),seed);
  chart('rareCost','Temperature evaluations','Alarm probability',[0,n],[0,Math.max(.06,...rates.flat(),mid)],(x,y,s)=>
    line(x(0),y(hotChance),x(n),y(hotChance),'currentColor','4 4')+
    s(rates.map(a=>a[0]),undefined,1,1)+s(rates.map(a=>a[1]),orange,1,1)+dot(x(n),y(mid),5,'currentColor'));
  chart('traceCost','Matrix products','Estimated trace',[0,n],[0,64],(x,y,s)=>line(x(0),y(32),x(n),y(32),'currentColor','4 4')+s(probes,undefined,1,1));
  stats('equalCostStats',[['Exact',fmt(hotChance)],['Midpoint',fmt(mid)],['Uniform',fmt(rates.at(-1)[0])],['Weighted',fmt(rates.at(-1)[1])],['Trace',fmt(probes.at(-1))]]);
});
el('nextBudget').onclick=()=>{seed++;render();};
