import {impurity,leaf} from './tree-model.js';
import {sequence} from './sequence.js';

const keys=['temperature','vibration'];
// Keep each sensor sorted through the recursion. Bootstrap copies contribute
// their multiplicity to both the entropy and the minimum leaf size.
function grow(sorted,weight,depth,random){
  let n=0,hits=0;
  for(const r of sorted.temperature){
    n+=weight[r.day];
    hits+=weight[r.day]*r.fault;
  }
  const node={p:hits/n};
  if(!depth||!hits||hits===n||n<40)return node;
  let loss=n*impurity(node.p);
  for(const key of random?[keys[Math.floor(random()*2)]]:keys){
    const rows=sorted[key];
    let left=0,faults=0;
    for(let i=1;i<rows.length;i++){
      const r=rows[i-1];
      left+=weight[r.day];
      faults+=weight[r.day]*r.fault;
      if(left<20||n-left<20||r[key]===rows[i][key])continue;
      const next=left*impurity(faults/left)+(n-left)*impurity((hits-faults)/(n-left));
      if(next<loss-1e-10){
        loss=next;
        node.key=key;
        node.cut=(r[key]+rows[i][key])/2;
      }
    }
  }
  if(node.key){
    const sides=[{temperature:[],vibration:[]},{temperature:[],vibration:[]}];
    for(const key of keys)for(const r of sorted[key])sides[Number(r[node.key]>=node.cut)][key].push(r);
    node.children=sides.map(side=>grow(side,weight,depth-1,random));
  }
  return node;
}

export function fleetScores(training,validation,method){
  const sample=sequence(491),feature=sequence(815);
  const days=[...new Set(training.map(r=>r.day))];
  const sorted=Object.fromEntries(keys.map(key=>[key,[...training].sort((a,b)=>a[key]-b[key])]));
  const totals=new Float64Array(validation.length);
  for(let i=0;i<100;i++){
    const weight={};
    for(let j=0;j<days.length;j++){
      const day=days[Math.floor(sample()*days.length)];
      weight[day]=(weight[day]||0)+1;
    }
    const bag=Object.fromEntries(keys.map(k=>[k,sorted[k].filter(r=>weight[r.day])]));
    const tree=grow(bag,weight,4,method==='forest'?feature:null);
    validation.forEach((r,j)=>totals[j]+=leaf(tree,r).p);
  }
  return validation.map((r,i)=>({...r,score:totals[i]/100}));
}
