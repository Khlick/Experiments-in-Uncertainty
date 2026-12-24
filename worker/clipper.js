import {WorkflowEntrypoint} from 'cloudflare:workers';
import {metadata,vectors,publish,serve} from './horizons.js';

export class RefreshClipper extends WorkflowEntrypoint {
  async run(event,step){
    const date=event.timestamp.toISOString().slice(0,10);
    const retry={retries:{limit:2,delay:'1 minute',backoff:'exponential'}};
    const info=await step.do('Check tracking cutoff',retry,()=>metadata(date));
    const series={};
    // Horizons requires serial requests. Retry only the failed series.
    for(const key of Object.keys(info.targets)){
      series[key]=await step.do('Download '+key,retry,()=>vectors(key,date));
    }
    await step.do('Publish validated snapshot',()=>publish(this.env.TRAJECTORIES,info,series));
    return info;
  }
}

export default {
  fetch(request,env){return serve(request,env.TRAJECTORIES);},
  async scheduled(event,env){
    await env.REFRESH.create({id:'daily-'+new Date(event.scheduledTime).toISOString().slice(0,10)});
  }
};
