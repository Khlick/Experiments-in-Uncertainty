export function calibration(middle, intercept) {
  const x = [1, 2, 3]
  const y = [2, middle, 6]
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  // Symmetric positions leave the free-intercept slope determined by the endpoints.
  const slope = intercept ? (y[2] - y[0]) / 2 : dot(x, y) / dot(x, x)
  const offset = intercept ? (8 + middle) / 3 - slope * 2 : 0
  const fitted = x.map(v => offset + slope * v)
  const residual = y.map((v, i) => v - fitted[i])
  return {
    x, y, fitted, residual, slope, offset,
    sum: residual.reduce((a, b) => a + b),
    inputDot: dot(x, residual), fitDot: dot(fitted, residual),
    length: Math.hypot(...fitted), sse: dot(residual, residual)
  }
}
