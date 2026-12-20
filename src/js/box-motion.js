import {dot,label,orange,teal} from './plot.js';
import {center} from './two-sample.js';

const colors=[teal,orange];
const groupX=i=>120+240*i;
const clamp=t=>Math.max(0,Math.min(1,t));
function ease(t) {
  t=clamp(t);
  return t*t*(3-2*t);
}
function mix(a,b,t) {return a+(b-a)*t;}

// Each source record has its own seat, even if two yields coincide.
function seat(i,n,x,y,columns=12) {
  const rows=Math.ceil(n/columns), row=Math.floor(i/columns);
  const width=Math.min(columns,n-row*columns);
  return [x+13*(i%columns-(width-1)/2),y+13*(row-(rows-1)/2)];
}
function moving(from,to,t,color,r=5) {
  return dot(mix(from[0],to[0],t),mix(from[1],to[1],t),r,color);
}
function frame(x,width) {
  return '<rect x="'+x+'" y="-109" width="'+width+'" height="66" rx="9" fill="var(--panel)" stroke="var(--grid)"/>';
}

export function stage(model,stat,isNull) {
  const pooled=isNull && model.sources[0]===model.sources[1];
  const originals=model.originals;
  const sources=isNull?model.sources:originals;
  const positions=sources.map((row,i)=>row.map((_,j)=>pooled
    ?seat(j,row.length,240,-64,20):seat(j,row.length,groupX(i),-64)));
  const heading=pooled?'Pool both groups':isNull?'Shift to a common '+stat.toLowerCase():'Keep original yields';
  const boxes=pooled?frame(28,424)+label(240,-89,'One pool · '+sources[0].length+' records'):
    sources.map((row,i)=>frame(13+i*240,214)+label(groupX(i),-89,
      (i?'B':'A')+' · '+stat.toLowerCase()+' '+center(row,stat).toFixed(2))).join('');
  const origins=originals.flatMap((row,i)=>row.map((v,j)=>({
    from:seat(j,row.length,groupX(i),-134),
    to:positions[i][pooled && i?originals[0].length+j:j],
    color:colors[i]
  })));
  function setup(t) {
    return boxes+origins.map(({from,to,color})=>moving(from,to,t,color)).join('')
      +label(240,t===1?-132:-16,heading);
  }
  function draw(rows,value,target) {
    const centers=rows.map(row=>center(row,stat).toFixed(2));
    const result=centers[1]+' − '+centers[0]+' ≈ '+value.toFixed(2)+' mol';
    const copies=rows.flatMap((row,i)=>row.map((v,j)=>{
      const k=sources[i].indexOf(v);
      return {from:positions[i][k],to:seat(j,row.length,groupX(i),22),
        color:colors[pooled?Number(k>=originals[0].length):i],
        delay:j/row.length,group:i};
    }));
    const settled=setup(1);
    const samples=copies.map(p=>dot(...p.to,5,p.color)).join('');
    return function render(t) {
      let ink=settled;
      if(t<0) return setup(ease(t+1));
      if(t>=.48) ink+='<g opacity=".4">'+samples+'</g>';
      if(t<.72) {
        for(const p of copies) {
          const travel=(t-.29*p.delay)/.18;
          if(travel<0) continue;
          const dest=[groupX(p.group),60];
          ink+=t<.48?moving(p.from,p.to,ease(travel),p.color):
            moving(p.to,dest,ease((t-.48)/.18),p.color);
        }
      }
      for(let i=0;i<2;i++) {
        ink+=label(groupX(i),83,(i?'B*':'A*')+(t>=.62?' = '+centers[i]:''));
        if(t>=.66 && t<.84) ink+=moving([groupX(i),60],[240,96],ease((t-.72)/.12),colors[i],6);
      }
      if(t>=.84 && t<1) ink+=moving([240,96],target,clamp((t-.84)/.16)**2,'currentColor',5);
      return ink+label(240,t>=.72?51:116,t>=.72?result:'Draw with replacement');
    };
  }
  return {setup,draw};
}

export function pairStage({before,matched,differences},isNull) {
  const x=i=>42+i*36;
  function pair(i,cx,y) {
    return '<rect x="'+(cx-15)+'" y="'+(y-21)+'" width="30" height="45" rx="6" fill="var(--panel)" stroke="var(--grid)"/>'
      +'<g fill="'+teal+'">'+label(cx,y-4,before[i])+'</g>'
      +'<g fill="'+orange+'">'+label(cx,y+16,matched[i])+'</g>';
  }
  const signed=d=>d>0?'+'+d:String(d);
  function setup(t) {
    return label(240,-141,isNull?'Second − first · flip signs independently':'Draw whole machines with replacement')
      +before.map((_,i)=>pair(i,x(i),-103)+label(x(i),-53,signed(differences[i]))).join('');
  }
  const base=setup();
  function draw([row],value,target,indices) {
    return t=>{
      if(t<0) return base;
      let ink=base;
      row.forEach((d,i)=>{
        const p=ease((t-i*.024)/.24);
        if(!p) return;
        if(isNull) {
          const flip=d!==differences[i];
          const y=mix(-53,13,p);
          ink+='<g transform="translate('+x(i)+' '+y+') scale('+(flip?Math.abs(1-2*p):1)+' 1)">'
            +label(0,0,signed(p<.5?differences[i]:d))+'</g>';
          if(flip && p>.5) ink+=label(x(i),-17,'−1×');
        } else {
          ink+=pair(indices[i],mix(x(indices[i]),x(i),p),mix(-103,0,p));
          if(p===1) ink+=label(x(i),44,signed(d));
        }
        if(t>.52 && t<.8) ink+=moving([x(i),isNull?26:51],[240,80],ease((t-.52)/.24),d<0?orange:teal,4);
      });
      if(t>=.76) ink+=label(240,70,'Mean change = '+value.toFixed(3)+' s');
      if(t>=.8 && t<1) ink+=moving([240,83],target,((t-.8)/.2)**2,'currentColor',5);
      return ink;
    };
  }
  return {setup,draw};
}
