import test from 'node:test';
import assert from 'node:assert/strict';
import {photonGuide,guidePosition,guideIndex,guideOffset,ionLocation} from '../src/js/rod/cascade.js';
import {discState} from '../src/js/rod/disc-state.js';
import {field} from '../src/js/rod/field.js';
import {response} from '../src/js/rod/physiology.js';

test('the photon guide uses landmarks from the original recording',()=>{
  const t=field({seed:450,mean:.3}).select(7);
  const steps=photonGuide(t);
  const at=key=>steps.find(s=>s.key===key).time;
  assert.equal(at('capture'),0);
  assert.equal(at('enzyme'),.085);
  assert.equal(at('channel'),.1);
  assert.equal(at('current'),.115);
  assert.ok(at('arrestin')>=t.captures[0].off);
  assert.ok(at('arrestin')-t.captures[0].off<.005);
  assert.equal(steps.at(-1).id,'7rhh');
  assert.equal(guideIndex(steps,0),1);
  for(let i=0;i<steps.length;i++){
    const {time}=guidePosition(steps,i+.3);
    assert.ok(time>steps[i].time);
    assert.ok(Math.abs(guideOffset(steps,time)-i-.3)<1e-5);
  }
});

test('CNG examples follow local conductance through closure, peak and recovery',()=>{
  const t=field({seed:450,mean:.3}).select(7);
  const path=photonGuide(t);
  const steps=Object.fromEntries(path.map(step=>[step.key,step]));
  const at=time=>t.frames.find(f=>f.time===time);
  const states=t.frames.map(f=>discState(f,t).pores);
  const switches=states.filter((state,i)=>!i||state.some((v,j)=>v!==states[i-1][j]));
  assert.deepEqual(switches.map(state=>state.filter(Boolean).length),[3,2,1,0,1,2,3]);
  assert.ok(states.findIndex(p=>!p[0])>=t.frames.indexOf(at(steps.exchange.time)));
  assert.ok(!discState(at(steps.kinase.time),t).pores[1]);
  assert.equal(steps.current.id,'7rh9');
  assert.equal(steps.reopen.id,'7rhh');
  assert.ok(steps.reopen.time>steps.current.time&&steps.reopen.time<steps.restored.time);
  const peak=at(steps.current.time);
  assert.ok(peak.inward>0&&discState(peak,t).conductance>.6);
  assert.ok(at(steps.feedback.time).voltage<peak.voltage);
  for(const step of path.filter(s=>s.id.startsWith('7rh'))){
    assert.equal(step.id,discState(at(step.time),t).pores[1]?'7rhh':'7rh9');
  }
});

test('ions move inward along the open CNG axis and stay outside a closed pore',()=>{
  for(let lane=0;lane<9;lane++){
    let last=Infinity;
    for(let i=0;i<=400;i++){
      const u=i/400;
      const [x,y,z]=ionLocation(u,false,lane);
      assert.ok(y<last);
      last=y;
      if(Math.abs(y)<2)assert.ok(Math.hypot(x,z)<.4);
      assert.ok(ionLocation(u,true,lane)[1]>3.4);
    }
    assert.ok(last< -8);
  }
});

test('a miss stays silent and multiple captures share only the whole-cell landmarks',()=>{
  assert.deepEqual(photonGuide(response([],{baseline:.4})),[]);
  const t=response([0,719],{seed:450,baseline:.4});
  const steps=t.captures.map((_,i)=>photonGuide(t,i));
  const times=key=>steps.map(path=>path.find(s=>s.key===key).time);
  assert.equal(...times('current'));
  assert.notEqual(...times('arrestin'));
  for(const [i,path] of steps.entries()){
    const f=path.find(s=>s.key==='channel');
    const bin=i?47:0;
    assert.equal(t.frames.find(r=>r.time===f.time).cGMP[bin],Math.min(...t.frames.map(r=>r.cGMP[bin])));
    let last=-Infinity;
    for(let j=0;j<=path.length*100;j++){
      const p=guidePosition(path,j/100);
      assert.ok(p.time>=last);
      assert.ok(p.i<path.length);
      last=p.time;
    }
    assert.equal(last,t.frames.at(-1).time);
  }
});
