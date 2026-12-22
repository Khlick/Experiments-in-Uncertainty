import {showMath} from './math.js';
import {initial,independent,allowed,change,conditionalShares,probabilities,width,height} from './events.js';

const get = id => document.getElementById(id);
const svg = get('space');
const circles = [get('eventA'),get('eventB')];
const sizes = [get('radiusA'),get('radiusB')];
const percent = p => (100*p).toFixed(2)+'%';
// Regions are ordered A only, both, B only, neither.
const operations = [
  ['All outcomes','Ω','0123','P(Ω) = 1','The universal set is the whole rectangle. Every point lands somewhere in it.'],
  ['A','A','01','P(A) = area(A) / area(Ω)','The point lands in A, including any part shared with B.'],
  ['B','B','12','P(B) = area(B) / area(Ω)','The point lands in B, including any part shared with A.'],
  ['Outside A','Aᶜ','23','P(Aᶜ) = 1 − P(A)','The complement includes everything outside A, even points that fall in B alone.'],
  ['Both','A ∩ B','1','P(A ∩ B) = P(A) P(B | A)','The intersection requires both events. Multiply the individual probabilities only when the events are independent.'],
  ['Not both','(A ∩ B)ᶜ','023','1 − P(A ∩ B) = P(Aᶜ ∪ Bᶜ)','At least one event fails. This includes points outside both circles.'],
  ['Either or both','A ∪ B','012','P(A) + P(B) − P(A ∩ B)','The union includes both circles. Subtract the overlap once because adding the two areas counts it twice.'],
  ['Neither','(A ∪ B)ᶜ','3','1 − P(A ∪ B) = P(Aᶜ ∩ Bᶜ)','Only points outside both events belong to the complement of their union.'],
  ['Outside A or in B','Aᶜ ∪ B','123','P(Aᶜ) + P(B) − P(Aᶜ ∩ B)','Every point outside A qualifies, along with all of B. Only A alone is excluded.'],
  ['A only','A ∩ Bᶜ','0','P(A) − P(A ∩ B)','Remove B from A. This is the set difference A ∖ B.'],
  ['B only','Aᶜ ∩ B','2','P(B) − P(A ∩ B)','Remove A from B. This is the set difference B ∖ A.'],
  ['Exclusive OR','A ⊕ B','02','P(A) + P(B) − 2P(A ∩ B)','Exactly one event occurs. Here we hold the circles apart to illustrate the special case of mutually exclusive events. The overlap term vanishes.','apart'],
  ['Symmetric difference','A △ B','02','P(A) + P(B) − 2P(A ∩ B)','This is XOR with free movement. Overlap is counted twice in the sum and must be removed twice.'],
  ['A contains B','B ⊆ A','12','P(A ∩ B) = P(B) ≤ P(A)','Every point of B is in A. The highlighted probability is P(B). Drag A to carry B with it, or move B within A.','inside'],
  ['A does not contain B','B ⊈ A','2','P(B ∖ A) = P(B) − P(A ∩ B)','Some of B must extend outside A. The highlighted area measures that part. Overlap is still allowed.','outside'],
  ['A given B','A | B','1','P(A | B) = P(A ∩ B) / P(B)','Restrict the denominator to B. The card gives the fraction of B shared with A. The two regions inside B now sum to 100%.'],
  ['B given A','B | A','1','P(B | A) = P(A ∩ B) / P(A)','Restrict the denominator to A. The card gives the fraction of A shared with B. The two regions inside A now sum to 100%.']
];

const lock = get('keepIndependent');
let pair = initial(), current, drag;
const placement = () => lock.checked ? 'independent' : current[5];
const buttons = operations.map((op,i) => {
  const button = document.createElement('button');
  button.textContent = op[0];
  button.onclick = () => select(i);
  get('operations').append(button);
  return button;
});

function select(i) {
  current = operations[i];
  const [title,symbol,,formula,note,rule] = current;
  if (!lock.checked && !allowed(pair,rule)) pair = initial(rule);
  buttons.forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
  get('eventTitle').textContent = title+' · '+symbol;
  showMath(get('eventMath'),formula.startsWith('P('+symbol+') =') || current[5]==='inside' || current[5]==='outside'
    ? formula : 'P('+symbol+') = '+formula);
  get('reason').textContent = lock.checked && rule==='apart'
    ? 'Exactly one event occurs. Independence allows overlap, so subtract it twice. Turn off independence to try disjoint circles.'
    : note;
  draw();
}

// Find usable space inside each region. The key also shows very narrow regions.
function regionLabels(values) {
  const [a,b] = pair;
  const best = values.map(()=>({room:0}));
  for (let x=32;x<=width-32;x+=6) {
    for (let y=16;y<=height-16;y+=6) {
      const da = a.r-Math.hypot(x-a.x,y-a.y);
      const db = b.r-Math.hypot(x-b.x,y-b.y);
      const index = da>0 ? (db>0 ? 1 : 0) : (db>0 ? 2 : 3);
      const room = Math.min(Math.abs(da),Math.abs(db),x,width-x,y,height-y);
      if (room>best[index].room) best[index] = {x,y,room};
    }
  }
  return best.map(({x,y,room},i)=>values[i]===null || room<31 ? '' :
    `<text x="${x}" y="${y+5}" text-anchor="middle">${percent(values[i])}</text>`).join('');
}

function draw() {
  const values = probabilities(pair);
  const active = current[2];
  const given = current[1]==='A | B' ? 1 : current[1]==='B | A' ? 0 : null;
  const shares = given===null ? values : conditionalShares(values,given);
  const value = shares.reduce((sum,p,i)=>sum+(active.includes(i)?p:0),0);
  get('eventValue').textContent = percent(value);
  const names = given===null ? ['A only','Both','B only','Neither']
    : given===1 ? ['', 'A given B', 'Outside A given B', '']
    : ['Outside B given A', 'B given A', '', ''];
  get('regionKey').innerHTML = shares.map((p,i)=>p===null ? '' :
    `<div>${names[i]}<strong>${percent(p)}</strong></div>`).join('');
  // Keep a fully enclosed circle reachable without disturbing pointer capture.
  const front = circles[pair[0].r<pair[1].r ? 0 : 1];
  if (!drag && front.nextElementSibling!==get('regionText')) svg.insertBefore(front,get('regionText'));
  const masks = pair.map(({x,y,r},i)=>{
    const attrs = `cx="${x}" cy="${y}" r="${r}"`;
    const circle = circles[i];
    for (const [attr,v] of Object.entries({cx:x,cy:y,r})) circle.setAttribute(attr,v);
    sizes[i].value = r;
    const name = i ? 'B' : 'A';
    const text = 'P('+name+') · '+percent(values[1]+values[i*2]);
    get('prob'+name).textContent = text;
    circle.setAttribute('aria-label','Event '+text);
    return `<clipPath id="inside${i}"><circle ${attrs}/></clipPath>
      <mask id="outside${i}"><rect width="480" height="280" fill="white"/><circle ${attrs} fill="black"/></mask>`;
  });
  const areas = ['10','11','01','00'].map((bits,i)=>{
    if (!active.includes(i)) return '';
    const clip = j=>bits[j]==='1' ? `clip-path="url(#inside${j})"` : `mask="url(#outside${j})"`;
    return `<g ${clip(0)}><rect width="480" height="280" ${clip(1)}/></g>`;
  });
  get('regions').innerHTML = '<defs>'+masks.join('')+'</defs><g fill="var(--teal)" opacity=".29">'+areas.join('')+'</g><rect width="480" height="280" fill="none" stroke="currentColor"/>';
  const shade = given===null ? '' :
    `<rect width="480" height="280" fill="#85888d" opacity=".52" mask="url(#outside${given})"/>`;
  get('regionText').innerHTML = shade+regionLabels(shares);
}

function adjust(i,delta) {
  pair = change(pair,i,delta,placement());
  draw();
}
function position(e) {
  return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
}
circles.forEach((circle,i)=>{
  sizes[i].oninput = ()=>adjust(i,{r:+sizes[i].value-pair[i].r});
  circle.onpointerdown = e=>{
    if (e.button!==0) return;
    circle.setPointerCapture(e.pointerId);
    drag = position(e);
  };
  circle.onpointermove = e=>{
    if (!drag || !circle.hasPointerCapture(e.pointerId)) return;
    const p = position(e);
    adjust(i,{x:p.x-drag.x,y:p.y-drag.y});
    drag = p;
  };
  circle.onlostpointercapture = ()=>{ drag = null; };
  circle.addEventListener('wheel',e=>{
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    adjust(i,{r:-Math.sign(e.deltaY)*4});
  },{passive:false});
  circle.onkeydown = e=>{
    const step = e.shiftKey ? 12 : 3;
    const delta = {ArrowLeft:{x:-step},ArrowRight:{x:step},ArrowUp:{y:-step},ArrowDown:{y:step},
      '+':{r:step},'=':{r:step},'-':{r:-step}}[e.key];
    if (delta) { e.preventDefault(); adjust(i,delta); }
  };
});
get('resetSpace').onclick = ()=>{ pair=initial(placement()); draw(); };
lock.onchange = () => {
  if (lock.checked) pair = independent(pair);
  get('independentNote').hidden = !lock.checked;
  buttons.forEach((button,i) => {
    button.disabled = lock.checked && operations[i][5]==='inside';
  });
  // Containment is impossible for independent events with probabilities in (0,1).
  select(lock.checked && current[5]==='inside' ? operations.findIndex(op=>op[0]==='Both') : operations.indexOf(current));
};
select(6);
