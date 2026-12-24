const statusByCase={"base": "合成快照：核心 53 °C，外氣 22 °C。跨印 9 條。", "core": "合成快照：核心 70.3 °C，外氣 22 °C。跨印 12 條。", "ambient": "合成快照：核心 53 °C，外氣 34.5 °C。跨印 12 條。", "both": "合成快照：核心 70.3 °C，外氣 34.5 °C。跨印 15 條。", "cold": "合成快照：核心 35.2 °C，外氣 14.8 °C。跨印 0 條。", "zero": "合成快照：核心 0 °C，外氣 22 °C。跨印 0 條。", "missing": "合成快照：核心 未記錄，外氣 22 °C。跨印 0 條。", "zeroambient": "合成快照：核心 53 °C，外氣 0 °C。跨印 0 條。"};
const xs=[...document.querySelectorAll('[data-case]')], im=document.getElementById('heat-img'), live=document.getElementById('heat-state');
for(const bn of xs)bn.addEventListener('click',()=>{const k=bn.dataset.case;if(!Object.hasOwn(statusByCase,k))return;
im.src=k+'.webp';im.alt=statusByCase[k]+' 兩塊灰階印面，紙白在中段分開。';live.textContent=statusByCase[k];
for(const other of xs)other.setAttribute('aria-pressed',String(other===bn));});
