// 25 locations one centimetre apart, with diffusivity 1 cm²/s.
export const end=24, ambient=20;
export function initialRod(site,temperature,ends={}){

  const row=Array(end+1).fill(ambient);
  row[site]=temperature;
  for(const i of [0,end]) if(ends[i]?.mode==='fixed') row[i]=ends[i].temp;
  return row;
}
export function advanceRod(row,site,held,dt,ends={}){
  const r=dt; // α Δt / Δx² in these units
  if(!(r>0 && r<=(Object.values(ends).some(b=>b.mode==='air') ? .5/1.1 : .5))) throw RangeError('Time step outside the explicit stability bound');
  return row.map((value,i)=>{
    if(ends[i]?.mode==='fixed') return ends[i].temp;
    if(held && i===site) return value;
    if(i===0||i===end){
      // Half a cell at each boundary. Exchange with air at 10% of neighbor conductance.
      const loss=ends[i]?.mode==='air' ? .1*(ambient-value) : 0;
      return value+2*r*(row[i===0?1:end-1]-value+loss);
    }
    return value+r*(row[i-1]-2*value+row[i+1]);
  });
}
