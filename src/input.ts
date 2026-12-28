// 鍵盤、觸控、手把。這裡只管鍵有沒有按著；按一下留著開、按住才開，在 brella.ts
/** 撐傘的鍵叫什麼：手機是畫面上的「傘」，電腦是空白鍵 */
export const umbKey = () => (input.touch ? '「傘」' : '空白鍵');
/** 說話、叫夥伴的鍵 */
export const actKey = () => (input.touch ? 'A' : 'Z');
export const keyHelp = () => (input.touch ? '拖左邊走路・「傘」撐傘、收傘\nA 說話、叫夥伴' : '方向鍵走路・空白鍵撐傘、收傘\nZ 說話、叫夥伴');
export const input = { x: 0, y: 0, umb: false, a: false, touch: false };
const keys = new Set<string>(); let sx = 0, sy = 0, sid = -1, ox = 0, oy = 0, tu = false, ta = false, ku = false, ka = false, ga = false, pu = false;   // pu：按得很快，一格之內就放開也要算
const el = (i: string) => document.getElementById(i)!;
export function initInput() {
  const nav = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  addEventListener('keydown', (e) => { if (nav.includes(e.code) && !(e.target instanceof HTMLButtonElement && e.code === 'Space')) e.preventDefault(); if (!e.repeat && ['KeyZ', 'Enter', 'KeyE'].includes(e.code) && !(e.target instanceof HTMLButtonElement)) ka = true; if (!e.repeat && ['Space', 'KeyX'].includes(e.code) && !(e.target instanceof HTMLButtonElement)) pu = true; keys.add(e.code); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); tu = false; sid = -1; sx = sy = 0; });
  const ui = el('ui'), st = el('stick'), kn = el('knob'), show = () => { if (!input.touch) { input.touch = true; document.body.classList.add('touch'); } };
  document.addEventListener('touchstart', (e) => { show(); if (e.touches.length > 1 || !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || sid >= 0 || e.clientX > innerWidth * 0.5 || (e.target instanceof Element && e.target.closest('button,#talk.on'))) return; sid = e.pointerId; ox = e.clientX; oy = e.clientY; const r = 62; st.style.left = `${Math.max(8, ox - r)}px`; st.style.top = `${Math.min(innerHeight - r * 2 - 8, oy - r)}px`; st.style.bottom = 'auto'; });
  document.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let dx = (e.clientX - ox) / 52, dy = (e.clientY - oy) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } sx = l < 0.16 ? 0 : dx; sy = l < 0.16 ? 0 : dy; kn.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; });
  const end = (e: PointerEvent) => { if (e.pointerId !== sid) return; sid = -1; sx = sy = 0; kn.style.transform = ''; st.style.left = st.style.top = st.style.bottom = ''; }; document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  const hold = (b: HTMLElement, f: (v: boolean) => void) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* 模擬的手指沒有這個編號 */ } f(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('down'); f(false); }); };
  hold(el('bU'), (v) => { tu = v; if (v) pu = true; }); hold(el('bA'), (v) => { if (v) ta = true; }); ui.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function readInput() {
  const k = (...c: string[]) => c.some((q) => keys.has(q)); let x = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0) + sx, y = (k('ArrowDown', 'KeyS') ? 1 : 0) - (k('ArrowUp', 'KeyW') ? 1 : 0) + sy; ku = k('Space', 'KeyX');
  const p = navigator.getGamepads?.()[0]; let gu = false; if (p) { if (Math.hypot(p.axes[0], p.axes[1]) > 0.2) { x += p.axes[0]; y += p.axes[1]; } x += (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0); y += (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0); gu = !!p.buttons[2]?.pressed || !!p.buttons[7]?.pressed; const a = !!p.buttons[0]?.pressed; if (a && !ga) ka = true; ga = a; }
  const l = Math.hypot(x, y); input.x = l > 1 ? x / l : x; input.y = l > 1 ? y / l : y; input.umb = ku || tu || gu || pu; input.a = ka || ta; ka = ta = pu = false; return input;
}
