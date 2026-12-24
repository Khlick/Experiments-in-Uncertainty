export const start='2024-10-14T16:14:00+00:00';
export const step=21600;
export const targets={clipper:-159,earth:399,moon:301,mars:499,jupiter:599,europa:502};
export const arrival=Date.parse("2030-04-11T23:59:59Z");
const day=86400000;
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0,10)===s;

export function validate(data){
  if(data.start!==start || data.step!==step || !validDate(data.retrieved) ||
     !validDate(data.tracking) || data.tracking>data.retrieved ||
     Date.parse(data.tracking)<Date.parse(start)) throw Error('Invalid mission dates');
  const n=data.clipper.length;
  if(n<361 || Date.parse(start)+(n-1)*step*1000<arrival+90*day)
    throw Error('Incomplete forecast');
  for(const [key,id] of Object.entries(targets)){
    const series=data[key];
    if(data.targets[key]!==id || !Array.isArray(series) || series.length!==n ||
       !series.every(r=>Array.isArray(r) && r.length===(key==='clipper'?6:3) && r.every(Number.isFinite)))
      throw Error('Invalid '+key+' ephemeris');
  }
  return data;
}

export async function loadTrajectory(endpoint,request=fetch,now=Date.now()){
  const local=new URL('../data/clipper.json',import.meta.url);
  if(endpoint){
    try{
      const response=await request(endpoint,{signal:AbortSignal.timeout(5000)});
      if(!response.ok)throw Error('Cache unavailable');
      const data=validate(await response.json());
      const age=now-Date.parse(data.retrieved);
      if(age>=0 && age<3*day)return {data,source:'Cloudflare cache'};
      if(age>=0){
        // Prefer the more recent valid copy if the scheduled refresh stalls.
        try{
          const fallback=validate(await (await request(local)).json());
          if(fallback.retrieved>data.retrieved)return {data:fallback,source:'Repository snapshot'};
        }catch{ /* The older cache is still useful for historical playback. */ }
        return {data,source:'Older Cloudflare cache'};
      }
    }catch(error){console.warn('Using the Europa Clipper snapshot.',error.message);}
  }
  const response=await request(local);
  if(!response.ok)throw Error('Repository snapshot unavailable');
  return {data:validate(await response.json()),source:'Repository snapshot'};
}
