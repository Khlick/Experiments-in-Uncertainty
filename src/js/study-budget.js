// Equal group sizes. One reading costs one credit in addition to the animal cost.
export function design(a,m,sd,cost){
  const between=sd**2/a,within=16/(a*m);
  return {a,m,between,within,variance:between+within,se:Math.sqrt(between+within),spent:a*(cost+m)};
}

export function allocations(budget,sd,cost){
  const choices=[];
  // At fixed a, greater m always reduces the within-animal term.
  for(let a=3;a<=12;a++){
    const m=Math.min(100,Math.floor(budget/a)-cost);
    if(m>=10) choices.push(design(a,m,sd,cost));
  }
  return choices;
}
