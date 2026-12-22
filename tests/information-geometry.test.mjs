import test from 'node:test'
import assert from 'node:assert/strict'
import { information } from '../src/js/association.js'
import { mixTable, gaussianBits } from '../src/js/information-geometry.js'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-12, a+' vs '+b)

test('Balanced binary copy has one bit and its halfway blend is a binary channel',()=>{
  const table=information([[0,0],[1,1]],2)
  near(mixTable(table,0).total,1)
  near(mixTable(table,.5).total,1+.75*Math.log2(.75)+.25*Math.log2(.25))
  near(mixTable(table,1).total,0)
})

test('Every blend preserves both margins, including empty rows and columns',()=>{
  const table=information([[0,0],[0,0],[0,1],[1,1],[2,0]],4)
  let previous=table.bits
  for(let k=0;k<=100;k++) {
    const {cells,total,positive,negative}=mixTable(table,k/100)
    assert.ok(total<=previous+1e-12)
    near(total,positive+negative)
    for(let a=0;a<4;a++) {
      for(const [key,counts] of [['i',table.cols],['j',table.rows]]) {
        near(cells.filter(c=>c[key]===a).reduce((s,c)=>s+c.mass,0),counts[a]/5)
      }
    }
    previous=total
  }
  near(previous,0)
})

test('Exact independence stays fixed and Gaussian log loss scales quadratically',()=>{
  const table=information([[0,0],[0,1],[1,0],[1,1]],2)
  for(const t of [0,.35,1]) near(mixTable(table,t).total,0)
  near(gaussianBits(0,1),0)
  near(gaussianBits(-2,2),.7213475204444817)
  near(gaussianBits(4,2),4*gaussianBits(2,2))
})
