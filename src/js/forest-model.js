import {training,validation,grow,leaf} from './tree-model.js?v=8';
import {sequence} from './sequence.js';

export const inclusion=(n,m=n)=>1-(1-1/n)**m;
export const varianceRatio=(count,rho)=>rho+(1-rho)/count;
export const votesFault=(tree,r)=>leaf(tree,r).p>.5;
export const side=36;

// Every cut is a multiple of half a sensor unit in stored coordinates.
// Evaluating the middle of each rectangle recovers the entire vote map.
const grid=Array.from({length:side*side},(_,i)=>({
  t:(i%side+.5)/2,v:(Math.floor(i/side)+.5)/2
}));

export function makeForest({randomize=false,depth=4,size=16}={}){
  // Separate streams keep the resamples paired when changing the split search.
  const sample=sequence(3040),features=sequence(731);
  const choose=randomize?()=>[features()<.5?'t':'v']:undefined;
  const votes=new Uint32Array(grid.length);
  const oob=training.map(()=>({eligible:0,votes:0}));
  const checks=validation.map(()=>0);
  const state={votes,oob,checks,count:0,distinct:0,last:null};
  function draw(){
    const ids=Array.from({length:size},()=>Math.floor(sample()*training.length));
    const counts=training.map(()=>0);
    ids.forEach(i=>counts[i]++);
    const tree=grow(ids.map(i=>training[i]),depth,'entropy',null,choose);
    return {ids,counts,tree};
  }
  function add(item=draw()){
    state.last=item;
    state.count++;
    state.distinct+=item.counts.filter(Boolean).length;
    grid.forEach((r,i)=>{votes[i]+=votesFault(item.tree,r);});
    validation.forEach((r,i)=>{checks[i]+=votesFault(item.tree,r);});
    training.forEach((r,i)=>{
      if(item.counts[i])return;
      oob[i].eligible++;
      oob[i].votes+=votesFault(item.tree,r);
    });
  }
  return {state,draw,add};
}
export function performance({oob,count,checks}){
  const eligible=oob.filter(r=>r.eligible).length;
  const wrong=oob.filter((r,i)=>r.eligible && Number(2*r.votes>r.eligible)!==training[i].fault).length;
  const misses=checks.filter((v,i)=>Number(2*v>count)!==validation[i].fault).length;
  return {eligible,wrong:eligible?wrong:null,misses:count?misses:null};
}
