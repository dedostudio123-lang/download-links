const $=id=>document.getElementById(id);let activeCategory="All",timer=null,lastQuery="";
const icons={Apps:"▣",Files:"▤",Images:"▧",Other:"↗"};
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function request(url){const r=await fetch(url);const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Request failed");return d}
function render(items,q=""){
  $("count").textContent=`${items.length} ${items.length===1?"link":"links"}`;
  $("links").innerHTML=items.length?items.map(x=>`<article class="link-card"><div class="link-icon">${x.has_image?`<img src="/api/links/${x.id}/image" alt="${safe(x.title)} icon" loading="lazy">`:icons[x.category]||"↗"}</div><div class="link-info"><div class="category">${safe(x.category)}</div><h3>${safe(x.title)}</h3><p>${safe(x.description||"Open the link to view or download.")}</p></div><a class="download" href="${safe(x.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a></article>`).join(""):`<div class="empty">${q?`No results for “${safe(q)}”. Try another app or story name.`:"No links found. Check back soon."}</div>`;
}
async function search(){
  const q=$("search").value.trim();lastQuery=q;
  $("count").textContent="Searching...";
  try{
    const params=new URLSearchParams();if(q)params.set("q",q);if(activeCategory!=="All")params.set("category",activeCategory);
    const items=await request("/api/links?"+params.toString());
    if(lastQuery===q)render(items,q);
  }catch(e){$("links").innerHTML='<div class="empty">Search is temporarily unavailable. Please try again.</div>';$("count").textContent="Unavailable"}
}
$("search").addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(search,180)});
$("filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));search()});
$("year").textContent=new Date().getFullYear();search();
