// 左上角那一行小字：現在要做什麼。大字的提示收掉以後才出現，一直留著
import { S, el } from './state';
import { hinting, talking } from './ui';
import { nut } from './beasts/peanut';
import { dug, wax } from './beasts/wax';
import { ALL, MUD, kite } from './beasts/kite';
import { sheet } from './soar';
import { cast } from './state';

export function goal(): string {
  switch (S.step) {
    case 'seek': return '去草叢看看，誰在發抖';
    case 'calm': return '葉子豎起來，就幫牠撐傘擋風';
    case 'chase': return '順著風追，接住旺來仔';
    case 'cross': return nut.pal ? '到斷橋旁邊撐傘，等風來' : S.told.hush ? '木頭人：牠探頭就停，風來再靠近' : '去看看草地上會動的土';
    case 'paper': return '去土地公廟前面撿作業';
    case 'drain': return S.told.dig || !S.told.rain ? '' : S.told.askdig ? '叫土豆仔來挖洞放水' : '去左邊的田埂看看';
    case 'shop': return '走田埂，去柑仔店找阿伯';
    case 'water': return !dug() ? (wax.digging ? '' : '叫土豆仔挖一條小溝') : S.carry && S.water > 0.9 ? '把水端到左邊的小溝倒' : '去滴水的屋簷下接水';
    case 'grove': return cast.hero.p.x > -26 ? '沿著路往左，去竹林找風箏' : kite.knots < MUD ? `趁風撐傘飛起來，碰線上的結（${kite.knots}／${ALL}）` : kite.wash >= 1 ? '去解開最後一個結' : wax.job ? '' : '走到泥巴旁邊，叫蓮霧仔吐水';
    case 'lift': return S.soar <= 0 ? '撐傘，抓緊風吹仔' : sheet.got ? '' : sheet.out ? '圈圈變綠就衝，抓住作業' : '穿過風圈，去找另一張作業';
    default: return '';
  }
}
const box = el('goal'), txt = box.querySelector('span')!; let was = '';
export function goalTick() { const g = goal(), on = !!g && !talking() && !hinting(); if (on && g !== was) txt.textContent = was = g; box.classList.toggle('on', on); }
