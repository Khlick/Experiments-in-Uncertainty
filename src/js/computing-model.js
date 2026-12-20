export function windRecord(csv){
  const [head,...lines]=csv.trim().split(/\r?\n/);
  if(head!=='t,v') throw Error('Expected time and speed columns t,v.');
  return lines.map((line,i)=>{
    const fields=line.split(',');
    const [t,v]=fields.map(Number);
    if(fields.length!==2||fields.some(f=>!f.trim())||t!==i||!Number.isFinite(v)||v<0)
      throw Error('Check wind record at row '+(i+1));
    return {t,v,p:.5*1.225*2*v**3};
  });
}

// Each loop iteration consumes a pair of consecutive readings.
export function integrateWind(data,first,last,bug){
  const trace=[{i:first,energy:0,area:0}];
  let energy=0;
  for(let i=first+1;i<=last-(bug==='skip'?1:0);i++){
    const a=data[i-1],b=data[i];
    const area=(b.t-a.t)*(a.p+(bug==='repeat'?a.p:b.p))/2;
    energy+=area;
    trace.push({i,area,energy});
  }
  return trace;
}

export function deck(ranks,seed){
  const cards=Array.from({length:ranks*4},(_,i)=>i);
  for(let i=cards.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor((i+1)*seed/2**32);
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}
export const rank=id=>Math.floor(id/4);

export function traceDeck(cards,limit=1000){
  let stock=cards.slice(),piles=[[],[],[],[]],round=1,action='Start';
  const seen=new Map([[stock.join(','),1]]),trace=[];
  while(true){
    const state={stock:stock.slice(),piles:piles.map(p=>p.slice()),round,action};
    trace.push(state);
    const byRank=new Map();
    piles.forEach((pile,i)=>{
      if(!pile.length) return;
      const r=rank(pile.at(-1));
      if(!byRank.has(r)) byRank.set(r,[]);
      byRank.get(r).push(i);
    });
    const groups=[...byRank.values()].filter(g=>g.length>1);
    if(!byRank.size && !stock.length){state.next='All discarded';break;}
    if(trace.length>limit){state.next='Move limit reached';break;}
    if(groups[0]?.length===4){
      piles.forEach(p=>p.pop());
      action='Discard four';
    }else if(groups.length){
      for(const [left,...others] of groups){
        for(const i of others) piles[left].push(piles[i].pop());
      }
      action='Merge matching tops';
    }else if(stock.length){
      piles.forEach(p=>p.push(stock.shift()));
      action='Deal four';
    }else{
      stock=piles.flat();
      piles=[[],[],[],[]];
      round++;
      action='Collect in order';
      const key=stock.join(',');
      if(seen.has(key)){
        state.next=action;
        trace.push({stock,piles,round,action,first:seen.get(key),next:'Cycle · repeats round '+seen.get(key)});
        break;
      }
      seen.set(key,round);
    }
    state.next=action;
  }
  return trace;
}
