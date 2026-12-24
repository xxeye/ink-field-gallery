const names={a:"基準｜睡眠 7.2 小時／行程 6.5 小時／3,840 步",b:"行程 8.1 小時｜同一段 13:09 的步行讓開",sleep:"睡眠 8.4 小時｜左端墨區延長",steps:"3,901 步｜同一時段的短刻加密",zero:"行程 0 小時｜有記錄、不開白腔",missing:"行程未記錄｜不推算時長"};
const plate=document.getElementById("plate"),cap=document.getElementById("caption"),b=[...document.querySelectorAll("[data-case]")];
for(const x of b)x.addEventListener("click",()=>{plate.src=x.dataset.case+".png";cap.textContent=names[x.dataset.case];for(const y of b)y.setAttribute("aria-pressed",String(y===x));});
