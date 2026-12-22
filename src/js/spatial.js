import {get,num,listen} from './study-ui.js';
import {nearest,catchment} from './study-model.js';
import {dot,line,label,orange,teal} from './plot.js';

async function init(){
  const {marks,pumps}=await (await fetch('src/data/soho.json')).json();
  const project=([x,y])=>[20+(x-500)*.29,22+y*.29];
  const sites=pumps.map(project),points=marks.map(project);
  const original=points.map(p=>nearest(p,sites));
  const name=i=>i===8?'9 · Broad Street':'Pump '+(i+1);
  sites.forEach((_,i)=>get('focus').add(new Option(name(i),i)));
  function draw(){
    const f=num('focus'),off=get('remove').checked;
    const active=sites.filter((_,i)=>!off||i!==f);
    const affected=points.filter((_,i)=>original[i]===f);
    const counts=new Map();
    const polygon=(list,i,style)=>'<polygon points="'+catchment(list,i,460,510).join(' ')+'" '+style+'/>';
    let ink=active.map((_,i)=>polygon(active,i,'stroke="var(--grid)" fill="none"')).join('');
    ink+=polygon(sites,f,'stroke="'+orange+'" stroke-dasharray="5 4" fill="'+orange+'" fill-opacity=".08"');
    for(const p of affected){
      const q=active[nearest(p,active)],j=sites.indexOf(q);
      counts.set(j,(counts.get(j)||0)+1);
      if(get('routes').checked) ink+='<g opacity=".18">'+line(...p,...q,orange)+'</g>';
    }
    points.forEach((p,i)=>ink+=dot(...p,2,original[i]===f?orange:'var(--muted)'));
    sites.forEach(([x,y],i)=>{
      ink+=dot(x,y,8,off&&i===f?orange:teal)+label(x+11,y-7,i+1,'start');
      if(off&&i===f) ink+=line(x-8,y+8,x+8,y-8);
    });
    get('district').innerHTML=ink;
    get('total').textContent=name(f)+' · '+affected.length+' of '+points.length+' marks';
    get('destinations').innerHTML=[...counts].sort((a,b)=>b[1]-a[1]).map(([j,n])=>
      '<div>'+name(j)+' · '+n+'</div><meter min="0" max="'+affected.length+'" value="'+n+'"></meter>').join('');
    get('interpret').textContent=off?'These pumps inherit the orange marks. '+(points.length-affected.length)+' other assignments stay the same.':'Which pumps would divide this region if the selected pump were unavailable?';
  }
  get('district').onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('district').getScreenCTM().inverse());
    get('focus').value=nearest([p.x,p.y],sites);
    draw();
  };
  listen('focus remove routes',draw);
  get('restore').onclick=()=>{
    get('focus').value=8;
    get('remove').checked=get('routes').checked=false;
    draw();
  };
  get('restore').onclick();
}
init().catch(()=>get('total').textContent='Unable to load the Soho map. Reload through the book server.');
