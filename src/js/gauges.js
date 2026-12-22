export function gauges(d,error){
  const trace=1+(1-d)**2+d*d;
  const large=Math.sqrt((trace+Math.sqrt(Math.max(0,trace**2-4*d*d)))/2);
  return {large,small:d/large,shift:d?error/d:null};
}
