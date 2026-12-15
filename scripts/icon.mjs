// The icons, drawn from their geometry: a snake on a circle, tapering to its tail, whose head
// takes the tail's tip; inside it, ∈, membership, the language's first symbol.
//   node scripts/icon.mjs   writes images/icon.svg, images/icon.png (256 px, the Marketplace's),
//                           images/publisher-128.png (the publisher's logo)
//                           and the file icons images/file-dark.svg, images/file-light.svg
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const dir = join(import.meta.dirname, '..', 'images');
mkdirSync(dir, { recursive: true });
const f = (x) => +x.toFixed(2);
const rad = (deg) => (deg * Math.PI) / 180;

// The body: the band between r ± w(θ)/2 for θ from the tail's tip to the head, clockwise in
// the picture's coordinates. The width rises from `tip` to `full` over the tail's `taper`.
function body({ cx, cy, r, full, tip, tail, head, taper }) {
  const steps = 160;
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const t = tail + ((head - tail) * i) / steps;
    const u = Math.min(1, (t - tail) / taper);
    const w = tip + (full - tip) * Math.sin((u * Math.PI) / 2);
    const [c, s] = [Math.cos(rad(t)), Math.sin(rad(t))];
    outer.push([cx + (r + w / 2) * c, cy + (r + w / 2) * s]);
    inner.push([cx + (r - w / 2) * c, cy + (r - w / 2) * s]);
  }
  const pts = [...outer, ...inner.reverse()];
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
}

// The head: an ellipse on the circle at angle `at`, its long axis the tangent.
function head({ cx, cy, r, at, long, wide }) {
  const x = cx + r * Math.cos(rad(at));
  const y = cy + r * Math.sin(rad(at));
  return { x: f(x), y: f(y), rx: long, ry: wide, rot: f(at + 90) };
}

function snake(o) {
  const h = head({ cx: o.cx, cy: o.cy, r: o.r, at: o.head + o.reach, long: o.headLong, wide: o.headWide });
  const eyeAt = o.head + o.reach + 4;
  const ex = f(o.cx + (o.r + o.headWide * 0.35) * Math.cos(rad(eyeAt)));
  const ey = f(o.cy + (o.r + o.headWide * 0.35) * Math.sin(rad(eyeAt)));
  return { d: body(o), h, eye: { x: ex, y: ey } };
}

// ---------------------------------------------------------------- the Marketplace icon
{
  const s = snake({ cx: 128, cy: 128, r: 74, full: 26, tip: 5, tail: -62, head: 268, taper: 120, reach: 13, headLong: 24, headWide: 18 });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#13283C"/>
      <stop offset="1" stop-color="#0B1622"/>
    </linearGradient>
    <linearGradient id="skin" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#2DD4BF"/>
      <stop offset="1" stop-color="#8B5CF6"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#bg)"/>
  <path d="${s.d}" fill="url(#skin)"/>
  <ellipse cx="${s.h.x}" cy="${s.h.y}" rx="${s.h.rx}" ry="${s.h.ry}" transform="rotate(${s.h.rot} ${s.h.x} ${s.h.y})" fill="url(#skin)"/>
  <circle cx="${s.eye.x}" cy="${s.eye.y}" r="4" fill="#0B1622"/>
  <path d="M152 102H130a26 26 0 0 0 0 52H152M106 128H148" fill="none" stroke="#E6EDF3" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  writeFileSync(join(dir, 'icon.svg'), svg);
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 256 } }).render().asPng();
  writeFileSync(join(dir, 'icon.png'), png);
  // the Marketplace publisher's logo, which it takes at 128 px (not shipped)
  writeFileSync(join(dir, 'publisher-128.png'), new Resvg(svg, { fitTo: { mode: 'width', value: 128 } }).render().asPng());
}

// ---------------------------------------------------------------- the file icons, 16 px
for (const [name, color] of [['file-dark', '#2DD4BF'], ['file-light', '#0F766E']]) {
  const s = snake({ cx: 8, cy: 8, r: 5.4, full: 2.6, tip: 0.6, tail: -62, head: 268, taper: 120, reach: 13, headLong: 2.3, headWide: 1.8 });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
  <path d="${s.d}" fill="${color}"/>
  <ellipse cx="${s.h.x}" cy="${s.h.y}" rx="${s.h.rx}" ry="${s.h.ry}" transform="rotate(${s.h.rot} ${s.h.x} ${s.h.y})" fill="${color}"/>
</svg>
`;
  writeFileSync(join(dir, `${name}.svg`), svg);
}
console.log(`wrote ${dir}`);
