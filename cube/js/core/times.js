// 成績計算，依 WCA 規則 9f、A4d、A7b（2026-04 與 2027-01 兩版相同）
// 一次成績 = { ms, i, p }：ms 計時器時間、i 觀察判罰、p 解完後的判罰；判罰是 ''、'+2' 或 'dnf'
export const LIMIT = 600000;

// 單次無條件捨去到百分之一秒；十分鐘以上只算到秒
export const cut = (ms) => (ms >= LIMIT ? Math.floor(ms / 1000) * 1000 : Math.floor(ms / 10) * 10);
const round = (ms) => (ms >= LIMIT ? Math.round(ms / 1000) * 1000 : Math.round(ms / 10) * 10);

// 觀察滿 15 秒才開始 +2，滿 17 秒 DNF
export const inspection = (ms) => (ms >= 17000 ? 'dnf' : ms >= 15000 ? '+2' : '');

export const extra = (t) => 2000 * ((t.i === '+2') + (t.p === '+2'));
export const val = (t) => (t.i === 'dnf' || t.p === 'dnf' ? Infinity : cut(t.ms) + extra(t));
export const best = (list) => { const v = list.map(val).filter((x) => x !== Infinity); return v.length ? Math.min(...v) : list.length ? Infinity : null; };

// 去掉最好與最差各一次再平均；DNF 算最差，兩次以上就沒有平均
const trim = (v) => { const m = [...v].sort((a, b) => a - b).slice(1, -1); return m.includes(Infinity) ? Infinity : round(m.reduce((a, b) => a + b, 0) / m.length); };
export const avg = (list, n) => (list.length < n ? null : trim(list.slice(-n).map(val)));

// 四次之後，第五次能讓平均落在哪個範圍
export const range = (list) => { const v = list.map(val); return [trim([...v, 0]), trim([...v, Infinity])]; };

export const fmt = (ms) => {
  if (ms === null || ms === undefined) return '–';
  if (ms === Infinity) return 'DNF';
  const c = Math.floor(ms / 10);
  const m = Math.floor(c / 6000);
  if (ms >= LIMIT) return `${m}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}`;
  const s = ((c % 6000) / 100).toFixed(2);
  return m ? `${m}:${s.padStart(5, '0')}` : s;
};
// 成績單寫法：12.34 + 2 = 14.34
export const sheet = (t) => {
  if (val(t) === Infinity) return `DNF（${fmt(cut(t.ms))}）`;
  return extra(t) ? `${fmt(cut(t.ms))} + ${extra(t) / 1000} = ${fmt(val(t))}` : '';
};
