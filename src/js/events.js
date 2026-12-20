export const width = 480, height = 280;
const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const area = c => Math.PI*c.r*c.r;

// Each half of the lens is a circular sector minus its triangle.
export function overlap(a,b) {
  const d = distance(a,b);
  if (d>=a.r+b.r) return 0;
  if (d<=Math.abs(a.r-b.r)) return Math.min(area(a),area(b));
  function segment(r,s) {
    const angle = Math.acos(clamp((d*d+r*r-s*s)/(2*d*r),-1,1));
    return r*r*(angle-Math.sin(angle)*Math.cos(angle));
  }
  return segment(a.r,b.r)+segment(b.r,a.r);
}

export function probabilities([a,b]) {
  const both = overlap(a,b);
  return [area(a)-both,both,area(b)-both,width*height-area(a)-area(b)+both]
    .map(v => Math.max(0,v)/(width*height));
}

// For fixed radii the overlap decreases continuously with center distance.
export function independent([a,b]) {
  const target = area(a)*area(b)/(width*height);
  let lo = Math.abs(a.r-b.r), hi = a.r+b.r;
  for (let i=0;i<48;i++) {
    const d = (lo+hi)/2;
    if (overlap(a,{...b,x:a.x+d,y:a.y})>target) lo = d;
    else hi = d;
  }
  const d = (lo+hi)/2;
  // Preserve the direction where possible. Tilt toward horizontal if the
  // two circles would otherwise be too tall for the sample space.
  const limit = height-a.r-b.r;
  const dy = clamp((b.y-a.y)*d/(distance(a,b)||1),-limit,limit);
  const dx = (b.x<a.x ? -1 : 1)*Math.sqrt(Math.max(0,d*d-dy*dy));
  const x = clamp((a.x+b.x-dx)/2,Math.max(a.r,b.r-dx),Math.min(width-a.r,width-b.r-dx));
  const y = clamp((a.y+b.y-dy)/2,Math.max(a.r,b.r-dy),Math.min(height-a.r,height-b.r-dy));
  return [{...a,x,y},{...b,x:x+dx,y:y+dy}];
}

export function initial(rule) {
  if (rule==='inside') return [{x:225,y:140,r:123},{x:254,y:140,r:66}];
  if (rule==='apart') return [{x:120,y:140,r:99},{x:360,y:140,r:93}];
  const pair = [{x:170,y:140,r:111},{x:302,y:140,r:100}];
  return rule==='independent' ? independent(pair) : pair;
}

export function allowed([a,b],rule) {
  const d = distance(a,b);
  if (rule==='independent') return Math.abs(overlap(a,b)-area(a)*area(b)/(width*height))<1e-7;
  if (rule==='inside') return d+b.r<=a.r+1e-8;
  if (rule==='outside') return d+b.r>=a.r+1;
  if (rule==='apart') return d>=a.r+b.r;
  return true;
}

// Limit each gesture to the last legal position. A carries B when nested.
export function change(pair,index,delta,rule) {
  const start = pair[index];
  if (rule==='independent') {
    const moved = pair.map((c,i)=>({
      x:c.x+(delta.x||0), y:c.y+(delta.y||0),
      r:i===index ? clamp(c.r+(delta.r||0),25,135) : c.r
    }));
    return independent(moved);
  }
  function attempt(t) {
    const r = clamp(start.r+(delta.r||0)*t,25,135);
    const x = clamp(start.x+(delta.x||0)*t,r,width-r);
    const y = clamp(start.y+(delta.y||0)*t,r,height-r);
    const result = pair.slice();
    result[index] = {x,y,r};
    if (rule==='inside' && index===0) {
      const b = pair[1];
      result[1] = {...b,x:b.x+x-start.x,y:b.y+y-start.y};
    }
    return result;
  }
  const end = attempt(1);
  if (allowed(end,rule)) return end;
  let lo = 0, hi = 1;
  for (let i=0;i<32;i++) {
    const mid = (lo+hi)/2;
    if (allowed(attempt(mid),rule)) lo = mid;
    else hi = mid;
  }
  return attempt(lo);
}

// Null marks a region outside the conditioning event. A zero remains visible.
export function conditionalShares(values,given) {
  const only = 2*given;
  const denominator = values[only]+values[1];
  return values.map((p,i)=>i===only || i===1 ? p/denominator : null);
}
