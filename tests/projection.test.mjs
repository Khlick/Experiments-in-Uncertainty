import test from 'node:test'
import assert from 'node:assert/strict'
import { calibration } from '../src/js/projection-fit.js'

const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-10, a + ' vs ' + b)

for (const intercept of [true, false]) {
  test('Projection across all readings, intercept = ' + intercept, () => {
    for (let m = 1; m <= 8; m += .25) {
      const fit = calibration(m, intercept)
      // The departure from (2,4,6) lies entirely in the second coordinate.
      const d = m - 4
      const expected = intercept ? [-d/3,2*d/3,-d/3] : [-d/7,5*d/7,-3*d/7]
      expected.forEach((v,i) => close(fit.residual[i],v))
      close(fit.sum, intercept ? 0 : d/7)
      close(fit.inputDot, 0)
      close(fit.fitDot, 0)
      close(fit.length ** 2 + fit.sse, 40 + m*m)
      if (!intercept) close(fit.offset, 0)
      if (m === 4) assert.equal(fit.sse, 0)
    }
  })
}
