import S from '../ayarlar.js';
import { clamp, smooth, K, mix } from './util.js';
const FONT = 'Instrument, Georgia, serif', ASK = S.soru;
export const NOTE = S.not;
const CAP = [[22.8, 25.7, S.kahve], [28, 31.2, S.dag], [33.4, 36.6, S.kadeh], [41.8, 44.8, S.buket]];
/** Yılbaşına kalan süre; ocağın ilk haftasında karşılama */
export function countdown(d = new Date()) {
  if (d.getMonth() === 0 && d.getDate() < 8) return `hoş geldin ${d.getFullYear()}`;
  const s = Math.max(0, Math.floor((new Date(d.getFullYear() + 1, 0, 1) - d) / 1000)), p = n => String(n).padStart(2, '0'), g = Math.floor(s / 86400);
  return `yeni yıla ${g ? g + ' gün ' : ''}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
/** 2B katman: kalemle yazılan ışıklı metinler + cam şekillerin ekran yerleşimi */
export function makeInk(cv) {
  const x = cv.getContext('2d'); let W = 1, H = 1, dpr = 1, dirty = true;
  const L = {};
  function resize(w, h, d) {
    W = w; H = h; dpr = d; cv.width = w * d; cv.height = h * d;
    const bw = Math.min(w * .72, Math.max(236, Math.min(h * .306, 420))), bh = bw * .66, pw = Math.min(w * .42, h * .234, 260), ph = pw * .41, gap = pw * .12;
    L.bub = [w / 2, h * .386, bw / 2, bh / 2]; L.fs = bw * .143;
    L.pills = [[w / 2 - pw / 2 - gap / 2, h * .92, pw / 2, ph / 2], [w / 2 + pw / 2 + gap / 2, h * .92, pw / 2, ph / 2]]; L.pfs = ph * .56;
    const fit = (txt, base) => { x.font = `italic ${base}px ${FONT}`; const m = x.measureText(txt).width; return Math.min(base, base * w * .84 / m); };
    L.nfs = Math.min(...S.hayirCevaplari.map(t => fit(t, h * .046))); L.efs = fit(S.final, h * .062); L.cfs = Math.min(...CAP.map(c => fit(c[2], h * .042))); L.tfs = fit(NOTE, h * .042);
  }
  const lineW = (s, fs) => { x.font = `italic ${fs}px ${FONT}`; return x.measureText(s).width; };
  /** satırı soldan sağa yazar; p: 0..1 ilerleme. Kalem ucunu döndürür. */
  function line(s, cx, cy, fs, p, a = 1, col = null) {
    if (p <= 0 || a <= 0) return null;
    x.font = `italic ${fs}px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left';
    const w = x.measureText(s).width, x0 = cx - w / 2, head = p * (s.length + 4); dirty = true;
    for (let i = 0; i < s.length; i++) {
      const k = clamp((head - i) / 4); if (k <= 0) break; if (s[i] === ' ') continue;
      const px = x0 + x.measureText(s.slice(0, i + 1)).width - x.measureText(s[i]).width, hot = 1 - smooth(.3, 1, k);
      x.globalAlpha = a * smooth(0, .5, k); x.shadowColor = `rgba(255,${190 - 50 * hot | 0},${120 - 60 * hot | 0},${.55 + .45 * hot})`; x.shadowBlur = fs * dpr * (.16 + .4 * hot);
      x.fillStyle = col || `rgb(255,${mix(246, 196, hot) | 0},${mix(230, 130, hot) | 0})`;
      x.fillText(s[i], px, cy + (1 - k) * fs * .07);
    }
    x.globalAlpha = 1; x.shadowBlur = 0; return [x0 + w * Math.min(1, p * 1.05), cy];
  }
  const ASK0 = 15.7, DUR = .95;
  /** Kuyruklu yıldızın yazı yazarken bulunduğu ekran noktası */
  function pen(T) {
    if (T >= 47) { const w = lineW(S.final, L.efs), p = clamp((T - 47) / 1.9); return [W / 2 - w / 2 + w * p, H * .115 + Math.sin(p * 30) * L.efs * .16]; }
    const i = Math.min(2, Math.max(0, Math.floor((T - ASK0) / DUR))), p = clamp((T - ASK0 - i * DUR) / DUR), w = lineW(ASK[i], L.fs);
    const q = clamp(p / .84), nx = i < 2 ? W / 2 - lineW(ASK[i + 1], L.fs) / 2 : W / 2 + w / 2 + L.fs * .6, b = smooth(.84, 1, p);
    return [mix(W / 2 - w / 2 + w * q, nx, b), L.bub[1] + (i - 1 + b * (i < 2 ? 1 : 0)) * L.fs * 1.12 + Math.sin(p * 26) * L.fs * .18];
  }
  function draw(T, noP, noA, no) {
    if (dirty) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); dirty = false; }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (T > ASK0 && T < 21.5) {
      const c = smooth(20.1, 21.2, T), a = 1 - smooth(20.7, 21.3, T); x.save(); x.translate(L.bub[0], L.bub[1]); x.rotate(-c * 1.6); x.scale(1 - c * .75, 1 - c * .75); x.translate(-L.bub[0], -L.bub[1]);
      ASK.forEach((s, i) => line(s, L.bub[0], L.bub[1] + (i - 1) * L.fs * 1.12, L.fs, (T - ASK0 - i * DUR) / DUR, a)); x.restore();
      const pa = smooth(18.8, 19.5, T) * (1 - smooth(20, 20.5, T)); L.pills.forEach((p, i) => line(i ? S.hayir : S.evet, p[0], p[1], L.pfs, 1, pa));
    }
    if (noA > 0) line(S.hayirCevaplari[no % S.hayirCevaplari.length], W / 2, H * .912, L.nfs, noP, noA);
    for (const [a, b, t] of CAP) if (T > a && T < b) line(t, W / 2, H * .925, L.cfs, (T - a) / 1.3, 1 - smooth(b - .5, b, T));
    if (T > 47) line(S.final, W / 2, H * .115, L.efs, (T - 47) / 1.9);
    if (T > 50) line(NOTE, W / 2, H * .895, L.tfs, (T - 50) / 1.3);
    if (T > 51.4) line(countdown(), W / 2, H * .95, L.tfs * .56, 1, .8 * smooth(51.4, 52.6, T), 'rgb(255,226,186)');
  }
  return { L, resize, pen, draw };
}
