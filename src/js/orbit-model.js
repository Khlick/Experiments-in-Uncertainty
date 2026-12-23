// Heliocentric position in km, velocity in km/s. Velocity Verlet.
export const mu = 132712440041.27942;
export const au = 149597870.7;
export const difference = (a,b)=>a.map((v,i)=>v-b[i]);
export const length = v=>Math.hypot(...v);
export const position = state=>state.slice(0,3);
const acceleration = r=>{
  const factor=-mu/length(r)**3;
  return r.map(v=>factor*v);
};
export function step(state,h){
  const r=position(state), a=acceleration(r);
  const half=state.slice(3).map((v,i)=>v+h*a[i]/2);
  const next=r.map((v,i)=>v+h*half[i]);
  return next.concat(acceleration(next).map((v,i)=>half[i]+h*v/2));
}
export function integrate(state,seconds,h){
  const points=[position(state)];
  for(let t=0;t<seconds;t+=h){
    state=step(state,Math.min(h,seconds-t));
    points.push(position(state));
  }
  return points;
}
export function scenarios(data,i,spread){
  // Translate sun-only deviations onto the nominal path so zero spread
  // reproduces Horizons even near a maneuver.
  const state=data.clipper[i], days=Math.min(90,Math.floor((data.clipper.length-i-1)/4));
  const base=integrate(state,days*86400,86400);
  return Array.from({length:24},(_,k)=>{
    const perturbed=state.slice();
    const theta=2*Math.PI*k/24;
    perturbed[3]+=spread*Math.cos(theta);
    perturbed[4]+=spread*Math.sin(theta);
    return integrate(perturbed,days*86400,86400).map((r,d)=>
      difference(r,base[d]).map((v,j)=>v+data.clipper[i+4*d][j]));
  });
}
