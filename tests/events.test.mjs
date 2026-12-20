import test from 'node:test';
import assert from 'node:assert/strict';
import {conditionalShares,overlap,probabilities,initial,change,allowed,width,height} from '../src/js/events.js';

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7);
test('circle lens, tangency, equality and containment',()=>{
  const a = {x:100,y:100,r:60};
  near(overlap(a,{...a,x:160}),3600*(2*Math.PI/3-Math.sqrt(3)/2));
  near(overlap(a,{...a,x:220}),0);
  near(overlap(a,a),3600*Math.PI);
  near(overlap(a,{...a,x:130,r:30}),900*Math.PI);
  const p = probabilities([a,a]);
  near(p[1],3600*Math.PI/(width*height));
  near(p[0]+p[2],0);
});

test('movement and resizing preserve the event space and selected relationship',()=>{
  for (const rule of ['inside','outside','apart','independent',undefined]) {
    let pair = initial(rule);
    for (let i=0;i<200;i++) {
      pair = change(pair,i%2,i%3 ? {x:90*Math.sin(i),y:60*Math.cos(i)} : {r:75*Math.sin(i)},rule);
      assert.ok(allowed(pair,rule));
      for (const {x,y,r} of pair) {
        assert.ok(x>=r-1e-6 && x+r<=width+1e-6 && y>=r-1e-6 && y+r<=height+1e-6);
      }
      const p = probabilities(pair);
      near(p.reduce((a,b)=>a+b),1);
      if (rule==='inside') near(p[2],0);
      if (rule==='outside') assert.ok(p[2]>0);
      if (rule==='apart') near(p[1],0);
    }
  }
});

test('independence preserves both conditional probabilities across radius limits',()=>{
  let pair = initial('independent');
  for (const a of [25,65,111,135]) for (const b of [135,99,25]) {
    pair = change(pair,0,{r:a-pair[0].r},'independent');
    pair = change(pair,1,{r:b-pair[1].r},'independent');
    const [onlyA,both,onlyB] = probabilities(pair);
    const pa = Math.PI*a*a/(width*height), pb = Math.PI*b*b/(width*height);
    near(both,pa*pb);
    near(both/(both+onlyB),pa);
    near(both/(both+onlyA),pb);
  }
});

test('conditioning rescales only the two eligible regions',()=>{
  const p = [.125,.125,.375,.375];
  assert.deepEqual(conditionalShares(p,0),[.5,.5,null,null]);
  assert.deepEqual(conditionalShares(p,1),[null,.25,.75,null]);
  assert.deepEqual(conditionalShares(probabilities(initial('apart')),0),[1,0,null,null]);
  assert.deepEqual(conditionalShares(probabilities(initial('inside')),1),[null,1,0,null]);
});
