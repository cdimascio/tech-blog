// A projected, layered wave field for the portfolio's decorative hero.
export function fieldArt() {
  const project = (u, v) => {
    const z = Math.sin(u * 3.15 + v * 1.8) * .36 + Math.cos(v * 3.8 - u * 1.4) * .18;
    return [220 + u * 119 - v * 72, 142 + u * 30 + v * 40 - z * 71];
  };
  const line = points => points.map(([x,y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  const range = n => Array.from({ length: n + 1 }, (_, i) => -1 + 2 * i / n);
  const rows = range(26).map(v => '<path d="' + line(range(56).map(u => project(u,v))) + '"/>').join('');
  const cols = range(34).map(u => '<path d="' + line(range(44).map(v => project(u,v))) + '"/>').join('');
  return '<svg class="field-art" viewBox="0 0 440 270" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="field-ink" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#557da1"/><stop offset=".48" stop-color="#81bcb0"/><stop offset="1" stop-color="#d1f58a"/></linearGradient>' +
    '<radialGradient id="field-glow"><stop stop-color="#a5e6a0" stop-opacity=".17"/><stop offset="1" stop-color="#a5e6a0" stop-opacity="0"/></radialGradient>' +
    '<pattern id="field-dots" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#728c91" opacity=".36"/></pattern></defs>' +
    '<rect width="440" height="270" fill="url(#field-dots)"/><ellipse cx="220" cy="135" rx="205" ry="130" fill="url(#field-glow)"/>' +
    '<g fill="none" stroke="url(#field-ink)" stroke-width=".85" opacity=".88">' + rows + '</g>' +
    '<g fill="none" stroke="url(#field-ink)" stroke-width=".7" opacity=".52">' + cols + '</g></svg>';
}
