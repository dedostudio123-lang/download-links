const $=id=>document.getElementById(id);let links=[];
async function api(url,options={}){const r=await fetch(url,{credentials:"same-origin",...options});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Request failed");return d}
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showAdmin(on){$("loginPanel").classList.toggle("hidden",on);$("managePanel").classList.toggle("hidden",!on)}
async function refresh(){links=await api("/api/links");$("adminCount").textContent=`${links.length} links`;$("adminList").innerHTML=links.length?links.map(x=>`<div class="admin-row">${x.has_image?`<img class="admin-thumb" src="/api/links/${x.id}/image" alt="">`:""}<span><strong>${safe(x.title)}</strong><br><small>${safe(x.category)} · ${safe(x.url)}</small></span><button class="delete" data-id="${x.id}">Delete</button></div>`).join(""):`<p class="muted">No links published yet.</p>`}
async function check(){try{const s=await api("/api/admin/session");showAdmin(s.authenticated);if(s.authenticated)await refresh()}catch(e){$("loginMessage").textContent=e.message}}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="";try{await api("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("password").value})});$("password").value="";showAdmin(true);await refresh()}catch(err){$("loginMessage").textContent=err.message}});
$("imageFile").addEventListener("change",()=>{
  const file=$("imageFile").files[0], box=$("iconPreview");
  box.innerHTML="";
  if(!file){box.textContent="App icon preview";return}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){box.textContent="Choose a JPG, PNG or WebP image.";return}
  if(file.size>3*1024*1024){box.textContent="Image must be 3 MB or smaller.";return}
  const img=document.createElement("img");img.alt="Selected app icon";img.src=URL.createObjectURL(file);box.appendChild(img);
});
$("addForm").addEventListener("submit",async e=>{
  e.preventDefault();$("adminMessage").textContent="Publishing...";
  try{
    const data=new FormData();
    data.append("title",$("title").value);data.append("url",$("url").value);
    data.append("description",$("description").value);data.append("category",$("category").value);
    const file=$("imageFile").files[0];if(file)data.append("image",file);
    await api("/api/links",{method:"POST",body:data});
    $("addForm").reset();$("iconPreview").textContent="App icon preview";
    await refresh();$("adminMessage").textContent="Link published successfully.";
  }catch(err){$("adminMessage").textContent=err.message;if(err.message.toLowerCase().includes("sign in"))showAdmin(false)}
});
$("adminList").addEventListener("click",async e=>{const b=e.target.closest("[data-id]");if(!b)return;if(!confirm("Delete this link?"))return;try{await api(`/api/links/${b.dataset.id}`,{method:"DELETE"});await refresh()}catch(err){alert(err.message)}});
$("logout").addEventListener("click",async()=>{await api("/api/admin/logout",{method:"POST"});showAdmin(false)});check();
