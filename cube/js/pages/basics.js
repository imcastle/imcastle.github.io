import { demo, demos, register, pretty } from '../ui.js';

export const name = '基礎';

const FACES = [['R', '右'], ['L', '左'], ['U', '上'], ['D', '下'], ['F', '前'], ['B', '後']];
const face = (alg, title, note) => ({ title, note, alg, base: '', setup: '' });
const btn = (a, t, n) => `<button type="button" data-demo="${register(face(a, t, n))}">${pretty(a)}</button>`;
const group = (list) => `<div class="moves">${list.map(([a, t, n]) => btn(a, t, n)).join('')}</div>`;

export const html = () => `
<h1>先認識方塊</h1>
<p class="lead">搞懂三種方塊和六個字母，後面所有教學都看得懂。</p>

<h2 data-s="三種塊">方塊不是 54 張貼紙，是 26 塊</h2>
<p>解方塊是把「塊」放回家，不是一張一張對顏色。</p>
${demos([
    demo({ title: '6 個中心塊', note: '只會原地自轉。中心是什麼顏色，那一面最後就是什麼顏色。', base: '', setup: "R U R' U'", alg: '', mask: 'centers', play: false }, { sub: '位置永遠不變，決定每一面的顏色' }),
    demo({ title: '12 個邊塊', note: '每塊兩個顏色，永遠待在邊的位置。', base: '', setup: "R U R' U'", alg: '', mask: 'edges', play: false }, { sub: '每塊兩個顏色' }),
    demo({ title: '8 個角塊', note: '每塊三個顏色。2×2 就是只剩角塊的 3×3。', base: '', setup: "R U R' U'", alg: '', mask: 'corners', play: false }, { sub: '每塊三個顏色' }),
  ])}
<p>標準配色中，<b>白對黃、紅對橙、綠對藍</b>。白色朝上、綠色朝前時，紅色在右手邊。</p>

<h2 data-s="六個字母">六個字母代表六個面</h2>
<p>字母是英文的第一個字：Right、Left、Up、Down、Front、Back。單寫字母是<b>順時針 90°</b>，加一撇（′）是<b>逆時針</b>，加 2 是<b>轉半圈</b>。順逆時針是「正對著那一面看」的方向。</p>
<div class="moves six">${FACES.flatMap(([f, z]) => [[f, `${f}：${z}面順時針`, `正對著${z}面看，順時針 90°。`], [f + "'", `${f}′：${z}面逆時針`, `正對著${z}面看，逆時針 90°。`], [f + '2', `${f}2：${z}面半圈`, '180°，往哪邊轉都一樣。']]).map((x) => btn(...x)).join('')}</div>

<h3>中間層、寬轉與整顆轉</h3>
<p>M 跟著 L 的方向，E 跟著 D，S 跟著 F。小寫字母是連中間層一起轉兩層，也有人寫成 Rw。x、y、z 是把整顆方塊轉向，分別跟著 R、U、F。</p>
${group([['M', 'M：中間直層', '跟 L 同方向。'], ["M'", 'M′', '用右手無名指往上撥，最常用。'], ['M2', 'M2', '連撥兩次。'], ['E', 'E：中間橫層', '跟 D 同方向。'], ['S', 'S：前後夾層', '跟 F 同方向。']])}
${group([['r', 'r：右邊兩層', 'R 加上中間層。'], ['l', 'l：左邊兩層', 'L 加上中間層。'], ['u', 'u：上面兩層', 'U 加上中間層。'], ['f', 'f：前面兩層', 'F 加上中間層。'], ['d', 'd：下面兩層', 'D 加上中間層。']])}
${group([['x', 'x：整顆往後翻', '跟 R 同方向。'], ['y', 'y：整顆水平轉', '跟 U 同方向。'], ['z', 'z：整顆側翻', '跟 F 同方向。']])}

<h2 data-s="讀公式">公式就是把代號連起來</h2>
<p>從左讀到右，一次一個代號。括號只是幫你分段，方便記憶與連續出手；括號後面寫 ×3，就是整段重複三次。</p>
${demo({ title: '最重要的四步', note: '幾乎所有公式都看得到它。連做六次會回到原點，拿真方塊試試看。', alg: "(R U R' U')6", base: '', setup: '' }, { sub: '做六次就會復原，用來練手感最剛好' })}

<h2 data-s="手法">常用手法</h2>
<p>左手固定方塊，右手拇指在前、其他手指在後。R 用手腕，U 用右手食指往左撥，U′ 用左手食指往右撥。把下面幾組練成一口氣做完，公式就不用一個字一個字背。</p>
${demos([
    demo({ title: '右手四步', note: '英文叫 sexy move。', alg: "R U R' U'", base: '', setup: '' }, { sub: '層先法、OLL、PLL 都會用到' }),
    demo({ title: '反四步', note: '上一組的反向。', alg: "U R U' R'", base: '', setup: '' }, { sub: '右手四步倒著做' }),
    demo({ title: '大槌', note: '英文叫 sledgehammer。', alg: "R' F R F'", base: '', setup: '' }, { sub: '右手食指或拇指推 F' }),
    demo({ title: '插入', note: 'F2L 的基本動作。', alg: "R U R'", base: '', setup: '' }, { sub: 'F2L 的基本動作' }),
  ])}

<h2 data-s="操作方塊">怎麼操作旁邊的方塊</h2>
<ul>
<li>拖曳方塊的某一層會轉動那一層；拖曳空白處會轉視角，雙擊空白處回到預設角度。</li>
<li>右上角的小方塊是背面。點一下，大方塊就會翻過去。</li>
<li>按「下一步」可以一次轉一步，方塊下方會用文字說明這一步怎麼轉。</li>
<li>點任何一個代號，方塊會跳到那一步。示範途中自己轉對下一步，也會跟著前進；轉錯了就按「回到示範」。</li>
<li>「更多」裡面可以隨機打亂、顯示盲解字母、把視角歸位。</li>
<li>鍵盤：<span class="alg">R L U D F B M E S x y z</span>，加 Shift 是逆時針；左右方向鍵逐步，空白鍵播放。</li>
</ul>
<div class="pager"><span></span><a class="btn pri" href="#beginner">開始學 3×3</a></div>`;

export function init(el, stage) {
  stage.load({ title: '復原的方塊', note: '白色朝上、綠色朝前。拖曳它轉轉看。', base: '', setup: '', alg: '', free: true });
}
