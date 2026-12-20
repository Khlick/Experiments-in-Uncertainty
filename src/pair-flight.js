import {fit,shuffle} from './association.js';
import {dot,line,label,teal,orange} from './plot.js';

// Keep row identities, including repeated selections of the same observation.
export function pairDraw(points,random=Math.random) {
  const order=shuffle(points.map((_,i)=>i),random);
  const picks=points.map(()=>Math.floor(random()*points.length));
  return [
    {indices:order,rows:points.map(([x],i)=>[x,points[order[i]][1]])},
    {indices:picks,rows:picks.map(i=>points[i])}
  ];
}

const mix=(a,b,t)=>a+(b-a)*t;
function ease(t) {
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

export function flight(points,draw,paired,name,landing,bins,local=false,discrete=false) {
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=bins?-1:Math.min(...xs),bottom=bins?-2:Math.min(...ys);
  const w=bins?2:Math.max(...xs)-left||1,h=bins?4:Math.max(...ys)-bottom||1;
  const x=v=>28+138*(v-left)/w,y=v=>-6-98*(v-bottom)/h;
  const shift=244, r=points.length>100?2.2:3.4;
  function guide(row,dx) {
    let ink='';
    for(let i=0;!local && bins && i<=bins;i++) {
      const u=28+dx+138*i/bins,v=-6-98*i/bins;
      ink+=line(u,-104,u,-6,'var(--grid)')+line(28+dx,v,166+dx,v,'var(--grid)');
    }
    if(name==='slope' && row.some(p=>p[0]!==row[0][0])) {
      const model=fit(row);
      let min=Math.min(...row.map(p=>p[0])),max=Math.max(...row.map(p=>p[0]));
      if(model.slope) {
        const bounds=[bottom,bottom+h].map(v=>(v-model.intercept)/model.slope);
        min=Math.max(min,Math.min(...bounds));
        max=Math.min(max,Math.max(...bounds));
      }
      ink+=line(x(min)+dx,y(model.predict(min)),x(max)+dx,y(model.predict(max)),orange);
    }
    return ink;
  }
  if(discrete) {
    points=points.map(([i,j])=>[-1+2*(i+.5)/bins,-2+4*(j+.5)/bins]);
    if(draw) draw={...draw,rows:draw.rows.map(([i,j])=>[-1+2*(i+.5)/bins,-2+4*(j+.5)/bins])};
  }
  const tally=row=>{
    const frequencies=new Map();
    for(const pair of row) {
      const key=pair.join(',');
      frequencies.set(key,(frequencies.get(key)||0)+1);
    }
    return frequencies;
  };
  const first=discrete?tally(points):null, second=discrete && draw?tally(draw.rows):null;
  const maximum=discrete?Math.max(...first.values(),...(second?.values()??[])):1;
  function tiles(freq,offset) {
    let svg='';
    for(const [key,n] of freq) {
      const [u,v]=key.split(',').map(Number);
      svg+='<rect x="'+(offset+x(u)-69/bins)+'" y="'+(y(v)-49/bins)+'" width="'+138/bins+'" height="'+98/bins+'" fill="'+teal+'" opacity="'+Math.sqrt(n/maximum)+'"><title>'+n+' pairs</title></rect>';
    }
    return svg;
  }
  const original=guide(points,0)+label(97,-125,'Original')+label(341,-125,paired?'Resampled':'Shuffled')
    +[0,shift].map(dx=>line(20+dx,2,174+dx,2,'var(--grid)')+
      line(20+dx,2,20+dx,-112,'var(--grid)')).join('')
    +(discrete?tiles(first,0):'<g opacity=".72">'+points.map(([u,v])=>dot(x(u),y(v),r)).join('')+'</g>');
  if(!draw) return ()=>original+label(220,54,'Choose One draw');
  const seen=new Map();
  const marks=draw.rows.map(([u,v],i)=>{
    const j=draw.indices[i],n=seen.get(j)||0;
    seen.set(j,n+1);
    return {ax:x(u),ay:y(v),sourceY:y(points[i][1]),sourceX:x(points[j][0]),n};
  });
  const text=draw.value===null?'Undefined · omitted':name+' = '+Number(draw.value.toPrecision(4));
  let result=guide(draw.rows,shift);
  if(discrete) result+=tiles(second,shift);
  else for(const {ax,ay,n} of marks) {
    result+=n && paired
      ? '<circle cx="'+(ax+shift)+'" cy="'+ay+'" r="'+(r+2*n)+'" fill="none" stroke="'+teal+'"/>'
      : dot(ax+shift,ay,r);
  }
  if(local && draw.window) {
    const {dx,dy}=draw.window;
    const [u,v]=draw.rows[0];
    const a=shift+Math.max(28,x(u-dx)),b=shift+Math.min(166,x(u+dx));
    const c=Math.max(-104,y(v+dy)),d=Math.min(-6,y(v-dy));
    result+='<rect x="'+a+'" y="'+c+'" width="'+(b-a)+'" height="'+(d-c)+'" stroke="'+orange+'" fill="none"/>'
      +dot(shift+x(u),y(v),4,orange);
  }
  const maxFlights= Math.min(50,marks.length);
  return t=>{
    let ink=original;
    if(t<.52) {
      // Keep the full sample visible. Limit simultaneous moving glyphs in dense clouds.
      for(let i=0;i<marks.length;i++) {
        const {ax,ay,sourceX,sourceY,n}=marks[i];
        const progress=ease((t-.29*i/marks.length)/.22);
        if(!progress) continue;
        if(progress===1) {
          ink+=dot(ax+shift,ay,r+n*.6);
        } else if(i%Math.ceil(marks.length/maxFlights)===0) {
          const arc=Math.sin(Math.PI*progress)*12;
          if(paired) {
            const cx=ax+progress*shift;
            ink+=line(cx-4,ay-arc,cx+4,ay-arc,'currentColor')
              +dot(cx-4,ay-arc,3,teal)+dot(cx+4,ay-arc,3,orange);
          } else {
            ink+=dot(ax+shift*progress,mix(sourceY,ay,progress)-arc,3,teal)
              +dot(mix(sourceX,ax+shift,progress),ay+arc,3,orange);
          }
        }
      }
      return ink+label(220,44,discrete?(paired?'Resample joint cells':'Shuffle y-bin labels'):(paired?'Copy x and y together':'Keep x · reassign y'));
    }
    ink+=result;
    if(t<.76 && draw.value!==null) {
      const p=ease((t-.55)/.2);
      for(let i=0;i<marks.length;i+=Math.ceil(marks.length/maxFlights)) {
        const {ax,ay}=marks[i];
        ink+=dot(mix(ax+shift,220,p),mix(ay,30,p),r,orange);
      }
    }
    if(t>=.72) ink+=label(220,56,text);
    if(t>=.76 && t<1 && draw.value!==null) {
      const p=(t-.76)/.24;
      ink+=dot(mix(220,landing[0],ease(p)),mix(68,landing[1],p*p),5,orange);
    }
    return ink;
  };
}
