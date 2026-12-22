// The input table uses x columns first, then y rows, as in association.js.
export function mixTable({ joint, cols, rows }, t) {
  const n = cols.reduce((sum, count) => sum + count, 0)
  let positive = 0, negative = 0
  const cells = joint.flatMap((column, i) => column.map((count, j) => {
    const q = cols[i] * rows[j] / (n * n)
    const p = count / n + t * (q - count / n)
    const mass = t === 1 ? q : p
    const bits = mass ? mass * Math.log2(mass / q) : 0
    if (bits > 0) positive += bits
    else negative += bits
    return { i, j, mass, q, bits }
  }))
  return { cells, positive, negative, total: Math.max(0, positive + negative) }
}

export function gaussianBits(meanGap, sigma) {
  return (meanGap / sigma) ** 2 / (2 * Math.LN2)
}
