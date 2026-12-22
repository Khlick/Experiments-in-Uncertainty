// Largest null score that still fails the test. Ties at this boundary stay out.
export function boundary(values,twoSided,plusOne=true,percent=5) {
  if(values.length<99) return null;
  const scores=values.map(v=>twoSided?Math.abs(v):v).sort((a,b)=>b-a);
  const correction=Number(plusOne);
  return scores[Math.floor((scores.length+correction)*percent/100)-correction];
}

export function hatch(id,regions,top,bottom) {
  const color='var(--reject)';
  let ink='<defs><pattern id="'+id+'" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V7" stroke="'+color+'" stroke-width="3" opacity=".56"/></pattern></defs>';
  for(const [a,b,edge] of regions) {
    if(b<=a) continue;
    ink+='<rect x="'+a+'" width="'+(b-a)+'" y="'+top+'" height="'+(bottom-top)+'" fill="url(#'+id+')"/>'
      +'<path d="M'+edge+' '+top+'V'+bottom+'" stroke="'+color+'" stroke-width="2"/>';
  }
  return ink;
}

export function alphaControl(anchor,refresh,id='',initial=5) {
  const label=document.createElement('label');
  label.className='alphaControl';
  label.innerHTML='Significance α <output>0.05</output><input type="range" min="1" max="20" step="1" value="5">';
  const input=label.querySelector('input');
  if(id) label.htmlFor=input.id=id;
  else input.setAttribute('aria-label','Significance α');
  function display(){
    const value=(input.value/100).toFixed(2);
    label.querySelector('output').value=value;
    input.setAttribute('aria-valuetext',value);
  }
  input.value=initial;
  display();
  anchor.before(label);
  input.oninput=()=>{
    display();
    refresh();
  };
  return input;
}

export function criticalLabel(x,y,text) {
  return '<text text-anchor="middle" x="'+x+'" y="'+y+'" style="fill:var(--reject);font-size:14px;font-weight:600">'+text+'</text>';
}

// Keep the decision overlay independent of the simulation and any pending draw.
export function markNull(svg,control,values,twoSided,x,lo,hi,top,bottom,plusOne=true) {
  const layer=document.createElementNS('http://www.w3.org/2000/svg','g');
  svg.append(layer);
  const id=control.id+svg.id+'Hatch';
  function update() {
    const c=boundary(values,twoSided,plusOne,+control.value);
    if(c===null) {
      layer.innerHTML=values.length?criticalLabel((x(lo)+x(hi))/2,top-9,'Critical values after 99 draws'):'';
      return;
    }
    const regions=[[x(c),x(hi),x(c)]];
    if(twoSided) regions.push([x(lo),x(-c),x(-c)]);
    const value=Number(c.toPrecision(4));
    const text=twoSided?'Reject beyond ±'+value:'Reject above '+value;
    layer.innerHTML=hatch(id,regions,top,bottom)+criticalLabel((x(lo)+x(hi))/2,top-9,text);
  }
  svg.refreshAlpha=update;
  update();
}

export function correlationDomain(effects,row,observed,pending) {
  if(!effects || (!row.length && pending==null)) return [-1,1];
  let a=observed,b=observed;
  for(const v of row.concat(pending??[])) {a=Math.min(a,v);b=Math.max(b,v);}
  const margin=Math.max(.005,(b-a)*.1);
  return [Math.max(-1,a-margin),Math.min(1,b+margin)];
}
