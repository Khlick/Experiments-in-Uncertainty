// Read the actual IEEE representation using big-endian byte order.
export function inspect(value,width){
  const buffer=new DataView(new ArrayBuffer(width/8));
  if(width===32) buffer.setFloat32(0,value);
  else buffer.setFloat64(0,value);
  const stored=width===32?buffer.getFloat32(0):buffer.getFloat64(0);
  const bits=Array.from(new Uint8Array(buffer.buffer),v=>v.toString(2).padStart(8,'0')).join('');
  const places=width===32?23:52;
  const exponent=bits.slice(1,width-places),fraction=bits.slice(-places);
  const field=parseInt(exponent,2),bias=width===32?127:1023;
  const e=Math.max(1,field)-bias;
  return {stored,sign:bits[0],exponent,fraction,e,normal:field!==0,
    spacing:2**(e-places),mantissa:Number(field!==0)+parseInt(fraction,2)/2**places};
}

export function increments(exponent,n,width){
  const round=width===32?Math.fround:x=>x;
  const start=2**exponent;
  let running=start;
  for(let i=0;i<n;i++) running=round(running+1);
  return {running:running-start,grouped:round(start+n)-start};
}

// Smaller positive root of x² − Bx + 1 = 0.
// Scale the rationalized expression for the independent binary64 reference.
export function roots(B,width){
  const round=width===32?Math.fround:x=>x;
  const radical=round(Math.sqrt(round(round(B*B)-4)));
  const direct=round((B-radical)/2);
  const stable=round(2/round(B+radical));
  const reference=(2/B)/(1+Math.sqrt(1-(2/B)**2));
  return {direct,stable,reference};
}
