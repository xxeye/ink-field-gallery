(() => {
const bs=[...document.querySelectorAll("button[data-case]")];
const pic=document.getElementById("fold-img"), status=document.getElementById("case-state");
for(const btn of bs)btn.addEventListener("click",()=>{
 for(const other of bs)other.setAttribute("aria-pressed",String(other===btn));
 pic.src="cases/"+btn.dataset.case+".webp";
 status.textContent=btn.textContent;
});
})();
