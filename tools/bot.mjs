// 自動玩的人：play.mjs（試玩檢查）和 rec.mjs（錄影）共用。用鍵盤事件玩，走真的遊戲邏輯；反應時間照人的 0.25–0.35 秒
// 模式：good 照規則玩｜stay 站著不撐傘等｜noumb 從頭到尾不撐傘｜late 風到了 1.5 秒才撐傘｜walk 追旺來仔不撐傘｜greedy 木頭人一直衝｜skip 不理土豆仔｜spill 端水時不護住｜hold 端水和竹林裡一直按著傘｜slow 竹林裡飛起來都不放傘｜nocall 不叫夥伴幫忙｜still 飛在天上不動｜rush 飛在天上一直衝、不對準｜tap 傘都用按一下的，不按住
export function installBot({ mode, wait }) {
  const P = window.__p, held = new Set(), key = (c, on) => { if (on === held.has(c)) return; on ? held.add(c) : held.delete(c); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })); }, tap = (c) => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
  const to = (x, z, r = 0.25) => { const dx = x - P.hero.p.x, dz = z - P.hero.p.z; key('ArrowRight', dx > r); key('ArrowLeft', dx < -r); key('ArrowDown', dz > r); key('ArrowUp', dz < -r); return Math.abs(dx) <= r && Math.abs(dz) <= r; }, stop = () => ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].forEach((k) => key(k, false)), umb = (on) => { if (mode !== 'tap') return key('Space', on && mode !== 'noumb'); if (P.air > 0 && !P.brella.lock) return key('Space', on); key('Space', false); if (on !== P.brella.on) tap('Space'); };
  let i = 0, talk = 0, callT = 0, tellAt = -9, tellWas = false, safeWas = false, safeAt = 0, go = false, rollAt = 0, rollWas = 0; const T = () => i / 30;
  window.__bot = (draw) => { const st = P.step; if (i === wait) document.getElementById('go').click(); if (P.tell && !tellWas) tellAt = T(); tellWas = P.tell; if (P.roll !== rollWas) { rollWas = P.roll; rollAt = T(); }
    if (P.call && mode !== 'nocall') { if (++callT === 40) tap('KeyZ'); } else callT = 0;
    if (P.talking) { stop(); key('Space', false); if (++talk % 50 === 0) tap('KeyZ'); }
    else if (st === 'seek') { umb(false); to(P.wl.p.x - 1.3, P.wl.p.z + 0.5); }
    else if (st === 'calm') { to(P.wl.p.x - 1.0, P.wl.p.z + 0.5, 1.1); const d = T() - tellAt, on = mode === 'late' ? 2.5 : 0.3; if (mode !== 'stay') umb(d > on && d < 3.6); if (d < 4) stop(); }
    else if (st === 'chase') { if (P.roll < 2 || T() - rollAt < 0.3) { stop(); umb(false); } else { umb(P.roll === 2 && mode !== 'walk'); to(P.wl.p.x, P.wl.p.z, 0.2); } }
    else if (st === 'cross' && P.hush && mode !== 'skip' && !(mode === 'greedy' && P.caught > 5)) { umb(false); const safe = P.pnUp < 0.5; if (safe !== safeWas) { safeWas = safe; safeAt = T(); } if (T() - safeAt > 0.27) go = safe; if (go || mode === 'greedy') to(P.pn.p.x, P.pn.p.z, 0.15); else stop(); }
    else if (st === 'cross') { if (P.air > 0) stop(); else if (!P.pal && mode !== 'skip') stop(); else if (P.hero.p.z < 9.4 && P.hero.p.x > 3) to(2.4, 10.4); else if (to(0.1, 11.9)) umb(true); }
    else if (st === 'paper') { umb(false); to(-6.2, 12.55); }
    else if (st === 'drain') { umb(false); if (P.S.told.dig) stop(); else if (P.S.told.rain) to(-8.9, 13.1); else stop(); }
    else if (st === 'shop') { umb(false); if (P.hero.p.x > -9.7 && P.hero.p.z > 4) to(-10.1, P.hero.p.z); else to(-10.2, 4.4); }
    else if (st === 'water') { const S = P.S, h = P.hero.p, windy = S.gh > 0.2 || (P.tell && T() - tellAt > 0.3);
      umb(mode === 'hold' ? S.carry : mode === 'spill' ? false : S.carry && S.water > 0.9 && windy && h.x > -12.4);
      if (!S.carry || S.water < 0.1 || (S.water < 0.99 && Math.hypot(h.x + 6.05, h.z + 2.78) < 0.8)) { if (h.z > 1.6) to(h.x < -10 || h.z > 2 ? -9.0 : h.x, 1.0); else if (P.wax.flowing) stop(); else to(-6.05, h.x > -7 ? -2.5 : -1.4); } else if (h.x > -7 && h.z < -1.9) to(h.x, -1.4); else to(-13.1, -1.15); }
    else if (st === 'grove') { const S = P.S, h = P.hero.p, n = P.kite.knots, z = 0.9 * Math.sin(h.x * 0.11 + 0.4) + 0.2, start = n === 2 && h.x < -42 ? -44.6 : [-28.6, -32.7, -38.6, -53.6][n], tie = [-31.2, -35.4, -50.0, -56.4][n], windy = S.gh > 0.5;
      if (P.air > 0) { const off = n === 1 && mode !== 'slow' && h.x < tie + 0.75; umb(!off); key('ArrowLeft', false); key('ArrowRight', false); const dz = n < 3 ? 0.9 * Math.sin(tie * 0.11 + 0.4) + 0.2 + [-0.35, -0.75, -0.3][n] - h.z : 0; key('ArrowUp', dz < -0.2); key('ArrowDown', dz > 0.2); }
      else if (mode === 'hold') { umb(true); const back = n < 3 && h.x < tie - 1.2; if (back) window.__back = true; if (h.x > start + 1.5) window.__back = false; to(window.__back && n < 3 ? 0 : n === 3 && P.kite.wash >= 1 ? -56.2 : n === 3 ? -54.6 : -60, z + (n < 2 && h.x < -33.2 && h.x > -38 ? 1.5 : 0), 0.3); }
      else if (n === 3) { umb(false); if (P.call || P.wax.job) stop(); else if (P.kite.wash >= 1 ? to(-56.2, z + 0.2, 0.3) : to(-54.6, z, 0.4)) stop(); }
      else if (h.x < -33.2 && h.x > -39.5 && n < 2) { umb(false); to(start, z + 1.4, 0.3); }
      else if (to(start, z, 0.3)) { stop(); umb(windy && T() - (window.__w ??= T()) > 0.27); if (!windy) window.__w = undefined; } else umb(false); }
    else if (st === 'lift') { const s = P.cast.sheet; umb(P.S.soar <= 0 || (i % 30 < 6 && ((P.sheet.on && mode !== 'still') || (P.S.soar > 8 && P.S.soar < 9 && mode !== 'still') || (mode === 'rush' && P.S.soar > 2.2)))); const nx = P.rings.find((r) => r.s > P.fly.s); if (P.S.soar < 2 || P.sheet.got || (!nx && !P.sheet.out) || mode === 'still' || mode === 'rush') stop(); else { const dz = P.sheet.out ? s.position.z - P.hero.p.z : nx.lat - P.fly.lat, dy = P.sheet.out ? s.position.y - P.hero.p.y - 2.1 : nx.y - P.hero.p.y - 0.9; key('ArrowRight', dz > 0.35); key('ArrowLeft', dz < -0.35); key('ArrowUp', dy > 0.4); key('ArrowDown', dy < -0.4); } }
    else { stop(); umb(false); }
    i++; draw ? P.frame(1 / 30) : P.sim(1 / 30); return st; };
}
