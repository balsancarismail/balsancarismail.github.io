import S from '../ayarlar.js?v=5';
import { clamp, smooth, K, mix } from './util.js';
const FONT = 'Instrument, Georgia, serif', ASK = S.soru;
export const NOTE = S.not;
const CAP = [[22.8, 25.7, S.kahve], [28, 31.2, S.dag], [33.4, 36.6, S.kadeh], [41.8, 44.8, S.buket]];
/** 2B katman: kalemle yazılan ışıklı metinler + cam şekillerin ekran yerleşimi */
export function makeInk(cv) {
  const x = cv.getContext('2d'); let W = 1, H = 1, dpr = 1, dirty = true, sig = '';
  const L = {};
  function resize(w, h, d) {
    if (w !== W || h !== H || d !== dpr) sprites.clear();
    W = w; H = h; dpr = d; cv.width = w * d; cv.height = h * d; sig = '';
    const bw = Math.min(w * .72, Math.max(236, Math.min(h * .306, 420))), bh = bw * .66, pw = Math.min(w * .42, h * .234, 260), ph = pw * .41, gap = pw * .12;
    L.bub = [w / 2, h * .386, bw / 2, bh / 2]; L.fs = bw * .143;
    L.pills = [[w / 2 - pw / 2 - gap / 2, h * .92, pw / 2, ph / 2], [w / 2 + pw / 2 + gap / 2, h * .92, pw / 2, ph / 2]]; L.pfs = ph * .56;
    const fit = (txt, base) => { x.font = `italic ${base}px ${FONT}`; const m = x.measureText(txt).width; return Math.min(base, base * w * .84 / m); };
    L.nfs = Math.min(...S.hayirCevaplari.map(t => fit(t, h * .046))); L.efs = fit(S.final, h * .062); L.cfs = Math.min(...CAP.map(c => fit(c[2], h * .042))); L.tfs = fit(NOTE, h * .042); L.hfs = Math.min(fit(S.ipucuKar, h * .038), fit(S.ipucuKutu, h * .038));
  }
  const widths = new Map(), lineW = (s, fs) => { const k = s + fs; if (widths.has(k)) return widths.get(k); x.font = `italic ${fs}px ${FONT}`; const w = x.measureText(s).width; widths.set(k, w); return w; };
  // Parıltı (shadowBlur) özellikle Safari'de pahalı: her satır bir kez soğuk ve sıcak hâliyle bitmap'e çizilir
  const sprites = new Map();
  function sprite(s, fs) {
    const key = s + '|' + fs + '|' + dpr; let o = sprites.get(key); if (o) return o;
    const w = lineW(s, fs), pad = fs * .75, h = fs * 2.1, mk = hot => {
      const c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
      g.font = `italic ${fs}px ${FONT}`; g.textBaseline = 'middle'; g.shadowColor = hot ? 'rgba(255,140,60,1)' : 'rgba(255,190,120,.55)'; g.shadowBlur = fs * dpr * (hot ? .5 : .16); g.fillStyle = hot ? 'rgb(255,196,130)' : 'rgb(255,246,230)'; g.fillText(s, pad, h / 2); return c; };
    x.font = `italic ${fs}px ${FONT}`; const cut = [0]; for (let k = 1; k < s.length; k++) cut.push(pad + x.measureText(s.slice(0, k)).width); cut.push(w + pad * 2);
    o = { w, pad, h, cold: mk(false), hot: mk(true), cut }; sprites.set(key, o); return o;
  }
  const slice = (img, o, a, b, X, Y, al) => { if (al <= .004 || b <= a) return; const l = Math.round(a * dpr), r = Math.round(b * dpr); x.globalAlpha = al; x.drawImage(img, l, 0, r - l, img.height, X + l / dpr, Y, (r - l) / dpr, img.height / dpr); };
  /** satırı soldan sağa yazar; p: 0..1 ilerleme */
  function line(s, cx, cy, fs, p, a = 1) {
    if (p <= 0 || a <= 0) return; dirty = true;
    const o = sprite(s, fs), X = cx - o.w / 2 - o.pad, Y = cy - o.h / 2, head = p * (s.length + 4), done = Math.min(s.length, Math.max(0, Math.floor(head - 3)));
    slice(o.cold, o, 0, o.cut[done], X, Y, a);
    for (let i = done; i < s.length; i++) { const k = clamp((head - i) / 4); if (k <= 0) break; const hot = 1 - smooth(.3, 1, k), v = a * smooth(0, .5, k); slice(o.cold, o, o.cut[i], o.cut[i + 1], X, Y, v * (1 - hot)); slice(o.hot, o, o.cut[i], o.cut[i + 1], X, Y, v * hot); }
    x.globalAlpha = 1;
  }
  /** Bütün satırları önceden hazırla */
  function warm() { ASK.forEach(s => sprite(s, L.fs)); [S.evet, S.hayir].forEach(s => sprite(s, L.pfs)); S.hayirCevaplari.forEach(s => sprite(s, L.nfs)); CAP.forEach(c => sprite(c[2], L.cfs)); sprite(S.final, L.efs); sprite(NOTE, L.tfs); [S.ipucuKar, S.ipucuKutu].forEach(s => sprite(s, L.hfs)); }
  const ASK0 = 15.7, DUR = .95;
  /** Kuyruklu yıldızın yazı yazarken bulunduğu ekran noktası */
  function pen(T) {
    if (T >= 47) { const w = lineW(S.final, L.efs), p = clamp((T - 47) / 1.9); return [W / 2 - w / 2 + w * p, H * .115 + Math.sin(p * 30) * L.efs * .16]; }
    const i = Math.min(2, Math.max(0, Math.floor((T - ASK0) / DUR))), p = clamp((T - ASK0 - i * DUR) / DUR), w = lineW(ASK[i], L.fs);
    const q = clamp(p / .84), nx = i < 2 ? W / 2 - lineW(ASK[i + 1], L.fs) / 2 : W / 2 + w / 2 + L.fs * .6, b = smooth(.84, 1, p);
    return [mix(W / 2 - w / 2 + w * q, nx, b), L.bub[1] + (i - 1 + b * (i < 2 ? 1 : 0)) * L.fs * 1.12 + Math.sin(p * 26) * L.fs * .18];
  }
  const HINT = [S.ipucuKar, S.ipucuKutu], HY = [.8, .87];
  function draw(T, noP, noA, no, hi = 0, ha = 0) {
    // gölgeli yazı pahalı: görüntü değişmediyse yeniden çizme
    const moving = (a, b) => T > a && T < b ? T.toFixed(3) : T >= b ? 1 : 0;
    const now = [cv.width, cv.height, moving(ASK0, 19.5), moving(20, 21.5), ...CAP.flatMap(([a, b]) => [moving(a, a + 1.3), moving(b - .5, b)]), moving(47, 49), moving(50, 51.4), noA > 0 ? noP.toFixed(3) + noA.toFixed(3) : 0, ha > .01 ? hi + ha.toFixed(2) : 0].join();
    if (now === sig) return; sig = now; cv.style.visibility = (T > ASK0 && T < 21.5) || noA > 0 || ha > .01 || T > 47 || CAP.some(([a, b]) => T > a && T < b) ? 'visible' : 'hidden';
    if (dirty) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); dirty = false; }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (T > ASK0 && T < 21.5) {
      const c = smooth(20.1, 21.2, T), a = 1 - smooth(20.7, 21.3, T); x.save(); x.translate(L.bub[0], L.bub[1]); x.rotate(-c * 1.6); x.scale(1 - c * .75, 1 - c * .75); x.translate(-L.bub[0], -L.bub[1]);
      ASK.forEach((s, i) => line(s, L.bub[0], L.bub[1] + (i - 1) * L.fs * 1.12, L.fs, (T - ASK0 - i * DUR) / DUR, a)); x.restore();
      const pa = smooth(18.8, 19.5, T) * (1 - smooth(20, 20.5, T)); L.pills.forEach((p, i) => line(i ? S.hayir : S.evet, p[0], p[1], L.pfs, 1, pa));
    }
    if (ha > .01) line(HINT[hi], W / 2, H * HY[hi], L.hfs, 1, ha);
    if (noA > 0) line(S.hayirCevaplari[no % S.hayirCevaplari.length], W / 2, H * .912, L.nfs, noP, noA);
    for (const [a, b, t] of CAP) if (T > a && T < b) line(t, W / 2, H * .925, L.cfs, (T - a) / 1.3, 1 - smooth(b - .5, b, T));
    if (T > 47) line(S.final, W / 2, H * .115, L.efs, (T - 47) / 1.9);
    if (T > 50) line(NOTE, W / 2, H * .915, L.tfs, (T - 50) / 1.3);
  }
  return { L, resize, pen, draw, warm };
}
