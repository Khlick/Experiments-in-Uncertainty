// Run from the repository root. Wrangler owns authentication and token storage.
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {stripVTControlCharacters} from 'node:util';
import {setTimeout as wait} from 'node:timers/promises';
import {validate} from '../src/js/clipper-data.js';

function wrangler(...args){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{
      stdio:['inherit','pipe','inherit'],env:{...process.env,WRANGLER_HIDE_BANNER:'true'}
    });
    let output='';
    child.stdout.on('data',chunk=>{output+=chunk;process.stdout.write(chunk);});
    child.on('error',reject);
    child.on('close',code=>code===0?resolve(stripVTControlCharacters(output)):
      reject(Error('Wrangler failed. Check your Cloudflare login and permissions.')));
  });
}

const deployed=await wrangler('deploy');
const origin=deployed.match(/https:\/\/uncertainty-clipper\.[a-z0-9-]+\.workers\.dev\b/i)?.[0];
if(!origin)throw Error('No workers.dev URL in deployment output. Enable workers.dev for this account and retry.');
const url=origin+'/clipper.json';
await wrangler('workflows','trigger','refresh-clipper');
console.log('Waiting for the first verified snapshot at '+url);
const local=validate(JSON.parse(await readFile('src/data/clipper.json','utf8')));
let verified=false;
for(let attempt=0;attempt<36;attempt++){
  await wait(5000);
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(6000),cache:'no-store'});
    if(!response.ok || response.headers.get('access-control-allow-origin')!=='*')continue;
    const data=validate(await response.json());
    if(data.tracking<local.tracking || data.retrieved<local.retrieved ||
        Date.now()-Date.parse(data.retrieved)>2*86400000)continue;
    console.log('Verified '+data.clipper.length+' states per body. Tracking through '+data.tracking);
    verified=true;
    break;
  }catch(error){console.log('Waiting for cache propagation:',error.message);}
}
if(!verified)throw Error('Check refresh-clipper in Cloudflare Workflows. Site and GitHub schedule unchanged.');
const workflow='.github/workflows/update-clipper.yml';
const yaml=await readFile(workflow,'utf8');
const manual=yaml.replace(/  schedule:\r?\n    - cron: '37 5 \* \* \*'\r?\n/,'');
if(manual.includes('  schedule:'))throw Error('Unexpected GitHub schedule. Review before switching.');
await writeFile('src/js/clipper-endpoint.js',
  '// Verified public Cloudflare cache. No credentials belong here.\nexport const endpoint = '+JSON.stringify(url)+';\n');
await writeFile(workflow,manual);
console.log('Local switch complete. Publish the site changes to activate the cache and make the GitHub fallback workflow manual-only.');
