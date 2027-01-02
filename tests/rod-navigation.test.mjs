import test from 'node:test';
import assert from 'node:assert/strict';
import {depth,neighbor,limits,wheelGate} from '../src/js/rod/navigation.js';
import {field} from '../src/js/rod/field.js';
import {photonGuide,guideIndex} from '../src/js/rod/cascade.js';
import {discState} from '../src/js/rod/disc-state.js';

test('zoom follows adjacent scales and leaves the atlas independent',()=>{
  const modes=['retina','whole','discs','photon'];
  modes.forEach((mode,i)=>{
    assert.equal(depth(mode),i);
    assert.equal(neighbor(mode,1),modes[i+1]);
    assert.equal(neighbor(mode,-1),modes[i-1]);
    const [min,max]=limits(mode);
    assert.ok(min<1&&max>1);
  });
  assert.equal(neighbor('structures',1),undefined);
  assert.equal(neighbor('stack',1),'discs');
  assert.equal(neighbor('ribbon',1),undefined);
});

test('wheel inertia cannot cross another scale without a break',()=>{
  const start=wheelGate();
  assert.deepEqual([0,16,45,150,340,610,950,1450].map(start),
    [true,false,false,false,false,false,false,true]);
});

test('the second hit uses its own disc and calcium minimum on the shared recording',()=>{
  const trace=field({seed:450,mean:.3}).select(25);
  assert.equal(trace.captures.length,2);
  const guide=photonGuide(trace,1);
  const ca=guide.find(s=>s.key==='feedback');
  const sample=trace.frames.find(f=>f.time===ca.time);
  const local=discState(sample,trace,1);
  assert.equal(local.disc,511);
  assert.equal(local.calcium,Math.min(...trace.frames.filter(f=>f.time>=0).map(f=>f.calcium[local.bin])));
  assert.equal(guide[guideIndex(guide,0)].key,'capture');
});
