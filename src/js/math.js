// Flat expressions in live readouts. Use explicit MathML for fractions and matrices.
function expressionNode(expression){
  const math=document.createElementNS('http://www.w3.org/1998/Math/MathML','math');
  function token(tag,text){
    const el=document.createElementNS(math.namespaceURI,tag);
    if(text!==undefined) el.textContent=text;
    return el;
  }
  for(const value of expression.match(/\d+(?:,\d{3})*(?:\.\d+)?(?:[eE][+-]?\d+)?|[a-zA-Z]+|\S/gu) || []){
    if(['ᶜ','²','₂'].includes(value) && math.lastChild){
      const power=token(value==='₂'?'msub':'msup');
      power.append(math.lastChild,value==='ᶜ'?token('mi','c'):token('mn','2'));
      math.append(power);
    }else if(value==='ŷ'){
      const hat=token('mover'),accent=token('mo','ˆ');
      hat.setAttribute('class','hat');
      hat.setAttribute('accent','true');
      accent.setAttribute('stretchy','false');
      hat.append(token('mi','y'),accent);
      math.append(hat);
    }else{
      const tag=/^\d/.test(value)?'mn':/^[a-zA-ZΩ]$/.test(value)?'mi':value.length>1?'mtext':'mo';
      math.append(token(tag,tag==='mtext'&&math.lastChild?' '+value:value));
    }
  }
  return math;
}

export function showMath(target,expression){
  const parts=expression.split(/ (?=[=≈] )/);
  target.replaceChildren();
  for(const part of parts){
    if(target.hasChildNodes()) target.append(' ');
    target.append(expressionNode(part));
  }
}

// Keep surrounding explanations as prose and allow breaks between calculations.
export function readout(target,text){
  const parts=text.split(' · ');
  target.replaceChildren();
  parts.forEach((part,i)=>{
    if(i) target.append(' · ');
    target.append(/[=≈]/.test(part)?expressionNode(part):part);
  });
}

export function mathMarkup(expression){
  return expressionNode(expression).outerHTML;
}
