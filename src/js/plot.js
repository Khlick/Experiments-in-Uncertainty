export const teal = 'var(--teal)', orange = 'var(--orange)';
export function dot(x, y, r, fill = teal) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
}
export function line(x, y, endX, endY, stroke = 'currentColor', dash = '') {
  return `<line x1="${x}" y1="${y}" x2="${endX}" y2="${endY}" stroke="${stroke}" stroke-dasharray="${dash}"/>`;
}
export function label(x, y, text, anchor = 'middle', style = '') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${style}">${text}</text>`;
}
export function path(points, stroke = orange) {
  return `<polyline points="${points.join(' ')}" fill="none" stroke="${stroke}" stroke-width="2.4"/>`;
}
export function grid(start, end, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => start + i * (end - start) / steps);
}

export function histogram(svg, {domain, bars, color, symbol, mean, curve, emptyPeak = 0, marks = [], population, highlight}) {
  const [lo, hi] = domain;
  const x = value => 55 + 360 * (value - lo) / (hi - lo);
  const points = curve ? grid(lo, hi, 180) : [];
  const peak = Math.max(emptyPeak, ...bars, population ? population.pdf(0) : 0, ...points.map(curve || Number), 0.01);
  const step = 10 ** Math.floor(Math.log10(peak / 5));
  const interval = step * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(v => v >= peak / (5 * step));
  const top = interval * 5;
  const y = value => 254 - value / top * 228;
  let drawing = '<text class="axis" transform="translate(14 138) rotate(-90)" text-anchor="middle">Density</text>';
  for (const tick of grid(0, top, 5)) {
    drawing += line(55,y(tick),415,y(tick),'var(--grid)') + label(49,y(tick)+4,+tick.toPrecision(3),'end');
  }
  if (population) {
    const coords = population.bounds
      ? [[55,254],[x(0),254],[x(0),y(1)],[x(1),y(1)],[x(1),254],[415,254]]
      : grid(lo,hi,320).map(v => [x(v),y(population.pdf(v))]);
    drawing += '<polygon fill="var(--teal)" opacity=".15" points="55,254 '+coords.join(' ')+' 415,254"/>';
    drawing += path(coords,teal);
  }
  const width = 360 / (bars.length || 1);
  const active = Math.floor((highlight-lo)/(hi-lo)*bars.length);
  bars.forEach((height,i) => {
    if (!height) return;
    drawing += `<rect x="${55+i*width}" y="${y(height)}" width="${width-.8}" height="${254-y(height)}" fill="${color}" opacity="${i===active || highlight===undefined ? 1 : .78}"/>`;
  });
  if (curve) drawing += path(points.map(v => [x(v), y(curve(v))]), teal);
  if (mean !== undefined) drawing += line(x(mean),16,x(mean),254,'currentColor','5 4');
  drawing += line(55,26,55,254) + line(55,254,415,254);
  for (const tick of grid(lo,hi,hi-lo === 8 ? 8 : hi-lo === 5 ? 5 : 6)) {
    drawing += line(x(tick),254,x(tick),259) + label(x(tick),274,+tick.toFixed(2));
  }
  for (const v of marks) {
    if (v < lo || v >= hi) continue;
    drawing += population
      ? `<line class="rug" x1="${x(v)}" x2="${x(v)}" y1="236" y2="253" stroke="${orange}" stroke-width="2.5" opacity=".58"/>`
      : dot(x(v),9,4,orange);
  }
  svg.innerHTML = drawing + label(235,295,symbol,'middle','axis');
  return v => {
    const index = Math.floor((v-lo)/(hi-lo)*bars.length);
    const horizontal = population ? x(v) : 55 + (index+.5)*width;
    return new DOMPoint(horizontal,population ? 244.5 : y(bars[index] || 0))
      .matrixTransform(svg.getScreenCTM());
  };
}
