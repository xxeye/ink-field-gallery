const CASES={"base": ["基準", "合成 56°C，9 組霜。兩塊字壁共享鑄面，右腹留一個短白口。"], "heat": ["只升溫", "56→72°C。鉛模從 56 改成 72，墨可接的外形也跟著變。"], "frost": ["只增加霜量", "9→19 組霜。仍是 56 的字壁，但附近較多格子能連續附著成黑面。"], "rest": ["只增加休止", "休止 2.4→5.6 小時。右側白口向左挖進共享鑄面。"], "rule": ["只改相消間隔", "兩組種子從相距 28 格改為 44 格，內腹的實際退墨位置移動。"], "seeds": ["只增加步數", "3,280→6,280 步。種位更多，前沿沿較密的根長厚，不變更溫度。"], "zero": ["霜量為零", "合成霜量 0，不增加任何後續黏附格。"], "missing": ["霜量未記錄", "形體用零附著作參考，不把沒有讀數寫成實際 0。"]};
const bs=[...document.querySelectorAll('[data-case]')], im=document.querySelector('#cast-img'), st=document.querySelector('#cast-state');
for(const b of bs)b.addEventListener('click',()=>{
 const k=b.dataset.case,item=CASES[k];if(!item)return;
 for(const a of bs)a.setAttribute('aria-pressed',String(a===b));
 im.src=k+'.webp';im.alt=item[1];st.textContent=item[1];
});