// Vibration is stored in tenths of a millimetre per second.
const outcomes='0100010101010111';
export const training=[3,15,14,9,2,16,12,13,1,10,5,8,6,11,7,4]
  .map((v,i)=>({t:i+1,v,fault:Number(outcomes[i])}));
export const validation=Array.from({length:16},(_,i)=>{
  const t=2+4*(i%4),v=2+4*Math.floor(i/4);
  return {t,v,fault:Number(t+v>=16)};
});

export function impurity(p,rule='entropy'){
  if(p===0||p===1)return 0;
  return rule==='gini'?2*p*(1-p):-p*Math.log2(p)-(1-p)*Math.log2(1-p);
}

function group(rows,rule){
  const faults=rows.reduce((n,r)=>n+r.fault,0);
  const p=faults/rows.length;
  return {rows,faults,p,loss:impurity(p,rule)};
}

export function split(rows,key,cut,rule='entropy'){
  const left=[],right=[];
  for(const r of rows)(r[key]<cut?left:right).push(r);
  if(!left.length||!right.length)return null;
  const children=[group(left,rule),group(right,rule)];
  const remaining=children.reduce((sum,c)=>sum+c.rows.length*c.loss,0)/rows.length;
  return {key,cut,children,remaining,gain:group(rows,rule).loss-remaining};
}

export function candidates(rows,rule,keys=['t','v']){
  const options=[];
  for(const key of keys){
    const levels=[...new Set(rows.map(r=>r[key]))].sort((a,b)=>a-b);
    for(let i=1;i<levels.length;i++)options.push(split(rows,key,(levels[i]+levels[i-1])/2,rule));
  }
  return options;
}

export function best(rows,rule,keys){
  return candidates(rows,rule,keys).reduce((a,b)=>!a||b.gain>a.gain+1e-12?b:a,null);
}

// A manually chosen first cut is allowed even if its immediate gain is zero.
export function grow(rows,depth,rule='entropy',root=null,chooseKeys){
  const node=group(rows,rule);
  if(!depth||!node.loss)return node;
  const choice=root?split(rows,root.key,root.cut,rule):best(rows,rule,chooseKeys?.());
  if(!choice||(!root&&choice.gain<=1e-12))return node;
  node.key=choice.key;
  node.cut=choice.cut;
  node.children=choice.children.map(c=>grow(c.rows,depth-1,rule,null,chooseKeys));
  return node;
}

export function leaf(tree,row){
  while(tree.children)tree=tree.children[Number(row[tree.key]>=tree.cut)];
  return tree;
}

export function errors(tree,rows){
  return rows.filter(r=>Number(leaf(tree,r).p>.5)!==r.fault).length;
}
