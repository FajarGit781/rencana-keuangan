// Grafik SVG kecil tanpa library. Semua teks lewat textContent.
const NS = 'http://www.w3.org/2000/svg';

export function s(tag, attrs = {}, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}
function svg(w, h, cls, title) {
  const g = s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'chart ' + cls, role: 'img' });
  g.append(s('title', {}, title));
  return g;
}

// 4.683.000 → "4,7 jt", 683.000 → "683 rb"
export function singkat(n) {
  const a = Math.abs(n), sg = n < 0 ? '-' : '';
  if (a >= 1e6) return sg + (a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: a >= 1e8 ? 0 : 1 }) + ' jt';
  if (a >= 1e3) return sg + Math.round(a / 1e3).toLocaleString('id-ID') + ' rb';
  return sg + Math.round(a);
}

// Cincin progres. persen 0..100
export function ring(persen, cls = 'ring', r = 36, label = true) {
  const size = (r + 6) * 2, c = 2 * Math.PI * r;
  const g = s('svg', { viewBox: `0 0 ${size} ${size}`, class: cls, 'aria-hidden': 'true' });
  g.append(s('circle', { cx: size / 2, cy: size / 2, r, class: 'bgc' }));
  const fg = s('circle', { cx: size / 2, cy: size / 2, r, class: 'fg', 'stroke-dasharray': c, 'stroke-dashoffset': c,
    transform: `rotate(-90 ${size / 2} ${size / 2})` });
  g.append(fg);
  if (label) g.append(s('text', { x: size / 2, y: size / 2 + 7, 'text-anchor': 'middle' }, Math.round(persen) + '%'));
  requestAnimationFrame(() => requestAnimationFrame(() => fg.setAttribute('stroke-dashoffset', c * (1 - Math.min(100, Math.max(0, persen)) / 100))));
  return g;
}

// Progres tabungan per bulan. points: [{label, rencana, nyata|null}]
export function tabunganChart(points, target) {
  const W = 340, H = 180, L = 6, R = 6, T = 24, B = 24;
  const max = Math.max(target, ...points.map((p) => Math.max(p.rencana, p.nyata || 0))) * 1.06;
  const x = (i) => L + (i * (W - L - R)) / Math.max(1, points.length - 1);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const g = svg(W, H, 'chart-tab', 'Progres tabungan DP');
  const ty = y(target);
  g.append(s('line', { x1: L, x2: W - R, y1: ty, y2: ty, class: 'c-target' }));
  g.append(s('text', { x: L, y: ty - 7 }, 'Target ' + singkat(target)));
  g.append(s('polyline', { points: points.map((p, i) => `${x(i)},${y(p.rencana)}`).join(' '), class: 'c-plan' }));
  const nyata = points.map((p, i) => (p.nyata == null ? null : [x(i), y(p.nyata), p.nyata])).filter(Boolean);
  if (nyata.length) {
    g.append(s('polyline', { points: nyata.map((p) => p[0] + ',' + p[1]).join(' '), class: 'c-real' }));
    const [lx, ly, lv] = nyata.at(-1);
    g.append(s('circle', { cx: lx, cy: ly, r: 6, class: 'c-dot' }));
    g.append(s('text', { x: lx, y: ly - 12, 'text-anchor': lx < 40 ? 'start' : 'middle', class: 'c-now' }, singkat(lv)));
  }
  points.forEach((p, i) => {
    if (points.length > 7 && i % 2 && i !== points.length - 1) return;
    g.append(s('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle' }, p.label));
  });
  return g;
}

// Masuk vs keluar per bulan. months: [{label, masuk, keluar, key}]; ketuk bulan → onPick(key)
export function arusKas(months, selKey, onPick) {
  const W = 340, H = 150, L = 2, R = 2, T = 8, B = 22;
  const max = Math.max(1, ...months.flatMap((m) => [m.masuk, m.keluar])) * 1.08;
  const gw = (W - L - R) / months.length;
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const g = svg(W, H, 'chart-arus', 'Uang masuk dan keluar per bulan');
  months.forEach((m, i) => {
    const x0 = L + i * gw, bw = gw * 0.28;
    const grp = s('g', { style: `cursor:pointer;opacity:${!selKey || selKey === m.key ? 1 : .35};transition:opacity .2s` });
    grp.append(s('rect', { x: x0, y: 0, width: gw, height: H, fill: 'transparent' }));
    for (const [v, cls, dx] of [[m.masuk, 'c-in', gw * 0.2], [m.keluar, 'c-out', gw * 0.52]]) {
      const hgt = Math.max(v > 0 ? 3 : 0, y(0) - y(v));
      grp.append(s('rect', { x: x0 + dx, y: y(0) - hgt, width: bw, height: hgt, rx: 4, class: cls, style: `animation-delay:${i * 70}ms` }));
    }
    grp.append(s('text', { x: x0 + gw / 2, y: H - 5, 'text-anchor': 'middle', 'font-weight': selKey === m.key ? 800 : 600 }, m.label));
    grp.addEventListener('click', () => onPick && onPick(m.key));
    g.append(grp);
  });
  return g;
}
