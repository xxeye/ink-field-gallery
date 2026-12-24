const names={a:"基準｜記憶體 28%／磁碟 12%",memory:"只改記憶體｜38.6%／磁碟 12%",disk:"只改磁碟｜記憶體 28%／磁碟 18.2%",zero:"記憶體 0%｜有記錄",missing:"記憶體未記錄｜不推估濃度差"};
const plate=document.getElementById("plate"),cap=document.getElementById("caption"),b=[...document.querySelectorAll("[data-case]")];
for(const x of b)x.addEventListener("click",()=>{plate.src=x.dataset.case+".jpg";cap.textContent=names[x.dataset.case];for(const y of b)y.setAttribute("aria-pressed",String(y===x));});
