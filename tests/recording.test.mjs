import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const cells=JSON.parse(readFileSync(new URL('../src/data/calcium/g3.json',import.meta.url)));

test('G3 cell outlines fit the recorded field and traces share a pre-stimulus baseline',()=>{
  assert.deepEqual(cells.map(c=>c.id),Array.from({length:128},(_,i)=>i+1));
  for(const {outline,values} of cells){
    assert.ok(outline.length>=3 && outline.every(p=>p.length===2 && p.every(x=>x>=0&&x<=512)));
    assert.equal(values.length,320);
    assert.ok(values.every(v=>v>=-.5&&v<=4));
    assert.ok(Math.abs(values.slice(0,32).reduce((a,b)=>a+b)/32)<.000005);
  }
});

test('G3 introductory peaks use the workbook event clock',()=>{
  const peak=id=>{
    const values=cells.find(c=>c.id===id).values;
    return (96+values.indexOf(Math.max(...values))-128)*2;
  };
  assert.deepEqual([peak(62),peak(100),peak(22)],[234,378,70]);
  for(const id of [62,100]){
    const {values}=cells.find(c=>c.id===id);
    const j=(306+64)/2;
    assert.ok(values[j]>values[j-1] && values[j]>values[j+1]);
  }
});
