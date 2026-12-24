const CASES={"base": ["基準", "合成氣溫 22°C，17 封未讀。黑岸與右下較小的墨塊分開。"], "cold": ["只降氣溫", "合成氣溫 10.2°C，17 封未讀。右側鉛行抬起，氣溫值在較低的白處。"], "warm": ["只升氣溫", "合成氣溫 32.8°C，17 封未讀。次肩向右下探，氣溫值換到上方。"], "quiet": ["只減少未讀", "合成氣溫 22°C，5 封未讀。右側印壓變弱，墜向次肩的黑邊後退。"], "busy": ["只增加未讀", "合成氣溫 22°C，37 封未讀。更多鄰格著墨，兩塊間伸出一座窄橋。"], "both": ["升溫與增加未讀", "合成氣溫 32.8°C，37 封未讀。拉開的次肩收到由主岸伸出的共墨。"], "zero": ["兩值為零", "合成氣溫 0°C，0 封未讀；零有明確讀數。"], "missing": ["未記錄", "兩項都未記錄。保留零案例的參考地形，不把未知寫成零。"]};
const buttons = Array.from(document.querySelectorAll('button[data-case]'));
const img=document.querySelector('#press-img'), status=document.querySelector('#press-state');
for (const b of buttons) b.addEventListener('click', () => {
  const k=b.dataset.case, meta=CASES[k];
  if (!meta) return;
  for (const other of buttons) other.setAttribute('aria-pressed', String(other===b));
  img.src=k+'.webp'; img.alt=meta[1]; status.textContent=meta[1];
});
