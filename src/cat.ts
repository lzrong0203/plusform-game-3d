// 橘貓：平常跟在後面；擋風的時候站到前面去；有了朋友就走另一邊，不擠在一起
import * as L from './land';
import * as A from './rig';
import { WIND } from './wind';
import { S, cast } from './state';
import { apart, beside, dist, path, toward, trail, turn, walk } from './actors';
import { wang } from './beasts/wanglai';
import { nut } from './beasts/peanut';
import { wax } from './beasts/wax';

let idle = 0;
export function cat(dt: number) {
  const { hero: h, cat: c, wl, pn } = cast; if (S.flyT < 2) { S.flyT += dt / 2.3; if (path.on && !S.air) path.now += dt; }
  const far = dist(c.p, h.p) > 9, fly = S.flyT < 1.07, gh = S.gh; let v = 0;
  if (S.flyT > 1.2 && !wang.roll && S.step !== 'joined') {
    apart(c, wl, 0.95, dt); apart(c, h, 0.7, dt); if (wang.follow) apart(wl, h, 0.95, dt);
    if (wax.follow && !wax.job) { const x = cast.wax; apart(x, h, 0.9, dt); apart(x, c, 0.85, dt); apart(x, wl, 0.9, dt); apart(x, pn, 0.9, dt); }
    if (nut.pal) { apart(pn, h, 0.85, dt); apart(c, pn, 0.85, dt); apart(pn, wl, 0.9, dt); }
  }
  if (fly) trail(c, 0.02, 0.27, 0.36, -0.20, -0.75, 0.45, dt);
  else {
    const guard = S.step === 'calm' && S.open > 0.5, slot = wang.follow || guard, cs = Math.cos(h.yaw), sn = Math.sin(h.yaw), side = S.step === 'joined' ? -1.1 : 0.95;
    let gx = guard ? h.p.x - WIND.x * 1.25 : wang.follow ? h.p.x - cs * side - sn * 0.35 : h.p.x, gz = guard ? h.p.z - WIND.y * 1.25 + 0.4 : wang.follow ? h.p.z + sn * side - cs * 0.35 : h.p.z;
    const ex = gx - wl.p.x, ez = gz - wl.p.z + 0.01, e = Math.hypot(ex, ez), m = slot ? 1.05 : 2.2; if (e < m && (wang.follow || S.step === 'calm')) { gx = wl.p.x + ex / e * m; gz = wl.p.z + ez / e * m; }      // 目標先避開旺來仔
    const wet = !walk(gx, gz); if (wet) { gx = h.p.x; gz = h.p.z; }                       // 位子在水田或水圳裡：改成靠到主角身邊
    const dx = gx - c.p.x, dz = gz - c.p.z, d = Math.hypot(dx, dz) || 1e-3, bad = !walk(c.p.x, c.p.z);
    if (bad || d > (wet ? 1.0 : slot ? (idle > 0 ? 0.7 : 0.2) : 1.25)) { v = toward(c, dx, dz, d, Math.min(4.8, (d - (slot && !wet ? 0 : 0.8)) * 3), dt); turn(c, Math.atan2(dx, dz), dt * 9); }
    if (far) beside(c, -1, 0); c.p.y += (L.height(c.p.x, c.p.z) + (walk(c.p.x, c.p.z) ? 0 : 0.5) - c.p.y) * Math.min(1, dt * 16);      // 從水田跳回來的時候在半空中
  }
  c.sp += (v - c.sp) * dt * 8; c.rig.root.position.copy(c.p); c.rig.root.rotation.set(fly ? -1.0 : 0, c.yaw, 0, 'YXZ'); idle = c.sp > 0.2 || gh > 0.2 || fly ? 0 : idle + dt;
  c.rig.look = fly || gh > 0.45 || wang.roll > 1 ? 'worry' : idle > 5 && idle % 9 > 5 ? 'grin' : 'smile'; A.cat(c.rig, dt, S.t, c.sp, gh);
}
