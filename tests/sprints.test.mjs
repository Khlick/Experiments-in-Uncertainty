import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sprintFits} from '../src/js/sprints.js';

test('Olympic crossover by edition agrees with independent least squares fits',()=>{
  const html=readFileSync(new URL('../relationships.html',import.meta.url),'utf8');
  const table=html.split('id="sprintResults"')[1].split('</tbody>')[0];
  const updates=[...table.matchAll(/<tr><th>(\d{4})<\/th>(.*?)<\/tr>/g)].map(([,year,row])=>
    [+year,...Array.from(row.matchAll(/<span hidden>([\d.]+)<\/span>/g),m=>Number(m[1]))]);
  assert.equal(updates.length,5);
  [2158,2191,2232,2247,2246,2273].forEach((expected,i)=>{
    const {series,crossing}=sprintFits(updates.slice(0,i));
    assert.equal(Math.round(crossing),expected);
    assert.ok(Math.abs(series[0].predict(crossing)-series[1].predict(crossing))<1e-10);
  });
});
