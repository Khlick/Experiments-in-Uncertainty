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
export function scenarios(data,i,spread,heading=0){
  // Translate sun-only deviations onto the nominal path so zero spread
  // reproduces Horizons even near a maneuver.
  const state=data.clipper[i], days=Math.min(90,Math.floor((data.clipper.length-i-1)/4));
  const base=integrate(state,days*86400,86400);
  return Array.from({length:24},(_,k)=>{
    const perturbed=state.slice();
    const theta=2*Math.PI*k/24;
    // Vary speed and rotate the velocity about ecliptic north.
    const v=state.slice(3), factor=1+spread*Math.cos(theta)/length(v);
    const angle=heading*Math.sin(theta)*Math.PI/180;
    const c=Math.cos(angle),s=Math.sin(angle);
    perturbed[3]=factor*(v[0]*c-v[1]*s);
    perturbed[4]=factor*(v[0]*s+v[1]*c);
    perturbed[5]=factor*v[2];
    return integrate(perturbed,days*86400,86400).map((r,d)=>
      difference(r,base[d]).map((v,j)=>v+data.clipper[i+4*d][j]));
  });
}

// Integrate the difference in solar acceleration along two nearby paths.
// All non-solar accelerations are assumed identical and cancel.
export function correctedPath(data,end,burns){
  const h=data.step, nominal=data.clipper;
  const result=nominal.slice(0,end+1).map(position);
  const unit=v=>v.map(x=>x/length(v));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const deltaA=i=>difference(acceleration(result[i]),acceleration(position(nominal[i])));
  let dv=[0,0,0], a=[0,0,0];
  for(let i=Math.min(...burns.keys());i<end;i++){
    const burn=burns.get(i);
    if(burn){
      const forward=unit(nominal[i].slice(3));
      const normal=unit(cross(position(nominal[i]),forward));
      const axis={forward,normal,side:cross(forward,normal)}[burn.axis];
      dv=dv.map((v,k)=>v+axis[k]*burn.amount/1000);
    }
    const half=dv.map((v,k)=>v+a[k]*h/2);
    result[i+1]=result[i].map((x,k)=>nominal[i+1][k]+(x-nominal[i][k])+h*half[k]);
    a=deltaA(i+1);
    dv=half.map((v,k)=>v+a[k]*h/2);
  }
  return result;
}
