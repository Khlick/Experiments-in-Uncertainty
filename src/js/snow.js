import {get,num,results,listen} from './study-ui.js';
import {water,nearest,catchment} from './study-model.js';
import {dot,line,label,orange,teal} from './plot.js';

function compare(){
  const scaled=get('scale').checked;
  const values=water.map(([,d,h])=>scaled?10000*d/h:d);
  let ink=label(20,25,scaled?'Deaths per 10,000 houses':'Recorded deaths','start');
  water.forEach(([name,d,h],i)=>{
    const y=70+i*78;
    ink+=label(20,y,name+' · '+h.toLocaleString('en-US')+' houses','start')+
      '<rect x="20" y="'+(y+10)+'" height="21" width="'+(368*values[i]/Math.max(...values))+'" fill="'+[orange,teal,'var(--muted)'][i]+'"/>'+
      label(465,y+27,scaled?values[i].toFixed(1):d,'end');
  });
  get('suppliers').innerHTML=ink;
  get('waterNote').textContent='Southwark & Vauxhall ÷ Lambeth ≈ '+(values[0]/values[1]).toFixed(2)+' using '+(scaled?'deaths per house. The size of the service area no longer drives the comparison.':'raw counts. How many houses contributed to each total?');
}
listen('scale',compare);compare();

async function map(){
  const response=await fetch('src/data/soho.json');
  if(!response.ok) throw Error('Missing map data');
  const {marks,pumps}=await response.json();
  const plot=get('soho'),coords=([x,y])=>[20+(x-500)*.29,22+y*.29];
  const points=marks.map(coords),sites=pumps.map(coords);
  const groups=points.map(p=>nearest(p,sites));
  function render(){
    const focus=num('pump'),region=get('nearest').checked;
    let ink=region?'<polygon points="'+catchment(sites,focus,460,510).join(' ')+'" stroke="'+teal+'" stroke-dasharray="5 4" fill="'+teal+'" fill-opacity=".1"/>':'';
    points.forEach(([x,y],i)=>{
      if(region&&groups[i]===focus&&get('spokes').checked) ink+=line(x,y,...sites[focus],'var(--grid)');
    });
    points.forEach(([x,y],i)=>ink+=dot(x,y,1.9,!region||groups[i]===focus?orange:'var(--muted)'));
    sites.forEach(([x,y],i)=>{
      ink+=dot(x,y,i===focus?8:5,teal)+label(x+10,y-6,i===8?'Broad St':i+1,'start');
    });
    plot.innerHTML=ink;
    get('spokes').disabled=!region;
    const count=groups.filter(i=>i===focus).length;
    results('mapStats',[['Map symbols',marks.length],['Pumps',sites.length],['Closest to selection',region?count:'Hidden']]);
  }
  sites.forEach((_,i)=>get('pump').add(new Option('Pump '+(i+1)+(i===8?' · Broad Street':''),i)));
  get('pump').value='8';
  plot.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse());
    get('pump').value=nearest([p.x,p.y],sites);
    get('nearest').checked=true;render();
  };
  listen('nearest pump spokes',render);render();
}
map().catch(()=>{get('mapStats').textContent='Could not load the Soho coordinates. Open this page through the book server.';});
