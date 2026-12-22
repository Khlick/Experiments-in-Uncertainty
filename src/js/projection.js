import {mathMarkup} from './math.js';
import { calibration } from './projection-fit.js'
import { line, dot, label, path, teal, orange } from './plot.js'

const lab = document.querySelector('#projectionLab')
const middle = lab.querySelector('#middleReading')
const intercept = lab.querySelector('#freeOffset')
const [scatter, triangle] = lab.querySelectorAll('svg')
const [readings, vectors] = lab.querySelectorAll('figcaption')
const fmt = v => Number(v.toFixed(2))
const triple = values => '(' + values.map(fmt).join(', ') + ')'

function draw() {
  const fit = calibration(Number(middle.value), intercept.checked)
  const { x, y, fitted, residual, slope, offset, length, sse } = fit
  lab.querySelector('output').textContent = middle.value + ' mV'
  const X = v => 48 + 98 * v
  const Y = v => 184 - 19 * v
  scatter.innerHTML = label(14, 19, 'mV', 'start') +
    [0, 2, 4, 6, 8].map(v => line(48,Y(v),360,Y(v),'var(--grid)') + label(34,Y(v)+6,v)).join('') +
    line(48,26,48,207) + label(48,230,0) + label(195,249,'Position (mm)') +
    path([[48,Y(offset)], [342,Y(fitted[2])]], teal) +
    x.map((v,i) => label(X(v),230,v) +
      path([[X(v),Y(y[i])], [X(v),Y(fitted[i])]], orange) +
      dot(X(v),Y(fitted[i]),4,teal) + dot(X(v),Y(y[i]),6,'currentColor')).join('')
  readings.innerHTML = mathMarkup('y = ' + triple(y)) + ' mV'
  scatter.setAttribute('aria-label', readings.textContent + '. Slope ' + fmt(slope) + ' mV/mm, intercept ' + fmt(offset) + ' mV.')

  // Rotate the slice so the fitted vector runs right and the residual runs up.
  const end = 28 + 30 * length
  const top = 178 - 30 * Math.sqrt(sse)
  const corner = Math.min(12, (178 - top) / 2)
  triangle.innerHTML = path([[28,178],[end,top]], 'currentColor') +
    path([[28,178],[end,178]], teal) +
    path([[end,178],[end,top]], orange) +
    path([[end-corner,178],[end-corner,178-corner],[end,178-corner]],'currentColor') +
    dot(28,178,4,'currentColor') + dot(end,178,4,teal) + dot(end,top,4,'currentColor') +
    label(28,204,'0') + label(end,top-15,sse ? 'y' : 'y = ŷ') +
    label(end,204,'ŷ') + (sse ? label(end+18,(top+178)/2+5,'e') : '') +
    label(190,237,'Squared error = ' + fmt(sse) + ' mV²')
  vectors.innerHTML = mathMarkup('ŷ = ' + triple(fitted)) + '<br>' + mathMarkup('e = ' + triple(residual)) + ' mV'
  triangle.setAttribute('aria-label', 'Fitted and residual vectors in mV. ' + vectors.innerText)
  const metrics = lab.querySelectorAll('.metrics output')
  metrics[0].textContent = fmt(fit.sum) + ' mV'
  metrics[1].textContent = fmt(fit.inputDot) + ' mm·mV'
  metrics[2].textContent = fmt(fit.fitDot) + ' mV²'
  lab.querySelector('.source').textContent = !sse ? 'All three readings lie on y = 2x. The residual has zero length, so there is no angle to draw.' :
    intercept.checked ? 'The slope stays at 2 mV/mm. Moving the middle reading by 1 mV shifts all three predictions by ⅓ mV.' :
    'The intercept stays at zero. The slope adjusts to ' + slope.toFixed(3) + ' mV/mm. Dot products use unrounded values.'
}
lab.addEventListener('input', draw)
lab.querySelector('#projectionReset').onclick = () => {
  middle.value = 6
  intercept.checked = true
  draw()
}
draw()
