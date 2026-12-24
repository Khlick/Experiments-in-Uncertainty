import {start,step,targets} from '../src/js/clipper-data.js';

const api='https://ssd.jpl.nasa.gov/api/horizons.api';
const day=86400000;
const contact='Experiments-in-Uncertainty/1.0 (+https://github.com/Khlick/Experiments-in-Uncertainty/issues)';
async function horizons(params){
  const query=new URLSearchParams({format:'text',...params});
  const response=await fetch(api+'?'+query,{headers:{'User-Agent':contact},signal:AbortSignal.timeout(90000)});
  if(!response.ok)throw Error('Horizons returned '+response.status);
  const text=await response.text();
  if(!/^API VERSION: 1\.2\s/.test(text))throw Error('Review the Horizons API version');
  return text;
}
export async function metadata(date){
  const report=await horizons({COMMAND:targets.clipper,MAKE_EPHEM:'NO'});
  const match=report.match(/tracking data through\s+(\d{4}-[A-Za-z]{3}-\d{2})/);
  if(!match)throw Error('No tracking cutoff in Horizons response');
  const tracking=new Date(match[1].replaceAll('-',' ')+' 00:00 UTC').toISOString().slice(0,10);
  if(tracking>date || tracking<start.slice(0,10))throw Error('Unexpected tracking cutoff');
  return {start,step,tracking,retrieved:date,targets};
}

export function parseVectors(text,key,stop){
  const begin=text.indexOf('$$SOE'), end=text.indexOf('$$EOE');
  const head=text.slice(0,begin);
  if(begin<0 || end<=begin || !head.includes('Ecliptic of J2000.0') || !head.includes('KM-S') ||
     !head.includes('GEOMETRIC') || !head.includes('JDUT'))throw Error('Unexpected vector format');
  const rows=[],epoch=Date.parse(start)/1000;
  for(const line of text.slice(begin+5,end).trim().split('\n')){
    const fields=line.split(',');
    const seconds=(Number(fields[0])-2440587.5)*86400;
    if(!Number.isFinite(seconds) || Math.abs(seconds-epoch-rows.length*step)>.5)
      throw Error('Unexpected epoch spacing');
    const row=[];
    for(let j=2;j<(key==='clipper'?8:5);j++){
      const value=parseFloat(fields[j]);
      if(!Number.isFinite(value))throw Error('Invalid state');
      row.push(j<5?Math.round(value):Math.round(value*1e6)/1e6);
    }
    rows.push(row);
  }
  if(rows.length!==Math.floor((Date.parse(stop)/1000-epoch)/step)+1)throw Error('Incomplete coverage');
  return JSON.stringify(rows);
}
export async function vectors(key,date){
  const stop=new Date(Date.parse(date)+94*day).toISOString().slice(0,10);
  const raw=await horizons({COMMAND:targets[key],CENTER:'500@10',EPHEM_TYPE:'VECTORS',
    VEC_TABLE:2,CSV_FORMAT:'YES',TIME_TYPE:'UT',OUT_UNITS:'KM-S',REF_PLANE:'ECLIPTIC',
    VEC_CORR:'NONE',START_TIME:"'2024-10-14 16:14'",STOP_TIME:stop,STEP_SIZE:'6h'});
  return parseVectors(raw,key,stop);
}

export const cacheKey='clipper-v1';
export async function publish(kv,info,series){
  const previous=await kv.getWithMetadata(cacheKey,'stream');
  if(previous.value)await previous.value.cancel();
  if(previous.metadata && (previous.metadata.tracking>info.tracking || previous.metadata.retrieved>info.retrieved))
    throw Error('Refusing an older trajectory');
  // Each validated series is already JSON. Publish all five in one KV write.
  const payload=JSON.stringify(info).slice(0,-1)+Object.keys(targets).map(key=>{
    if(!series[key])throw Error('Missing series: '+key);
    return ',"'+key+'":'+series[key];
  }).join('')+'}';
  await kv.put(cacheKey,payload,{metadata:{tracking:info.tracking,retrieved:info.retrieved}});
}

export async function serve(request,kv){
  const headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'};
  if(new URL(request.url).pathname!=='/clipper.json')return new Response(null,{status:404,headers});
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers});
  const body=await kv.get(cacheKey,'stream');
  if(!body)return new Response('Awaiting initial refresh',{status:503,headers});
  headers['Content-Type']='application/json';
  headers['Cache-Control']='public, max-age=3600';
  if(request.method==='HEAD')await body.cancel();
  return new Response(request.method==='HEAD'?null:body,{headers});
}
