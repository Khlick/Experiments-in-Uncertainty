import test from 'node:test';
import assert from 'node:assert/strict';
import {field} from '../src/js/rod/field.js';
import {recoveryTime} from '../src/js/rod/trial.js';

test('recovery comparisons preserve the flash and prolong the opening rod response',()=>{
  const simulate=variant=>field({seed:450,mean:.3,variant}).select(7,4);
  const control=simulate('control');
  const peak=t=>Math.max(...t.frames.map(f=>f.suppression));
  const flat=simulate('flat'),slow=simulate('slow');
  for(const trace of [flat,slow]){
    assert.deepEqual(trace.captures,control.captures);
    assert.ok(recoveryTime(trace)>recoveryTime(control));
  }
  assert.ok(peak(flat)>peak(slow)&&peak(slow)>peak(control));
});
