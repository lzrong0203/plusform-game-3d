// 撐傘的按法：按一下就一直開著，再按一下收起來；一直按住也可以，放開就收
export const TAP = 0.25;
export class Brella {
  /** 傘現在是不是開著 */
  on = false;
  /** 按一下留著開的 */
  lock = false;
  private was = false; private skip = false; private again = false; private t = 0;
  /** down 鍵有沒有按著；busy 對話、過場（這時候按的不算撐傘）；ground 站在地上才能「按一下留著」，飛的時候放開就收 */
  step(down: boolean, dt: number, busy: boolean, ground: boolean) {
    if (busy) { this.lock = false; this.skip = down; }
    else if (down && !this.was) { this.t = 0; this.again = this.lock; this.lock = false; }           // 已經開著又按：先不收，放開才收，按住就繼續開（空中多按一下不會摔）
    if (down) this.t += dt;
    else { if (this.was && !this.skip && !this.again && !busy && ground && this.t <= TAP) this.lock = true; this.skip = false; }
    this.was = down; this.on = !busy && (this.lock || (down && !this.skip)); return this.on;
  }
  /** 落地、開始端水：留著開的先收起來，按住的不變 */
  release() { this.lock = false; }
}
