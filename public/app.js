const $ = (id) => document.getElementById(id);
let allLinks = [];
let activeCategory = "All";
let isAdmin = false;

const icons = { Apps: "▣", Files: "▤", Images: "▧", Other: "↗" };
const safe = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2400);
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function render() {
  const q = $("search").value.trim().toLowerCase();
  const shown = allLinks.filter(item => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const haystack = `${item.title} ${item.description || ""} ${item.category}`.toLowerCase();
    return matchesCategory && haystack.includes(q);
  });
  $("count").textContent = `${shown.length} ${shown.length === 1 ? "link" : "links"}`;
  $("links").innerHTML = shown.length ? shown.map(item => `
    <article class="link-card">
      <div class="link-icon">${icons[item.category] || "↗"}</div>
      <div class="link-info">
        <div class="category">${safe(item.category)}</div>
        <h3>${safe(item.title)}</h3>
        <p>${safe(item.description || "Open the link to view or download.")}</p>
      </div>
      <a class="download" href="${safe(item.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
    </article>`).join("") : `<div class="empty">No links found. Check back soon.</div>`;
  if (isAdmin) renderAdminList();
}

async function loadLinks() {
  try {
    allLinks = await request("/api/links");
    render();
  } catch (e) {
    $("links").innerHTML = `<div class="empty">Could not load links. Please refresh later.</div>`;
    $("count").textContent = "Unavailable";
  }
}

function renderAdminList() {
  $("adminList").innerHTML = allLinks.length ? allLinks.map(item => `
    <div class="admin-row"><span>${safe(item.title)}</span><button class="delete" data-delete="${item.id}">Delete</button></div>
  `).join("") : `<p class="muted">No links added yet.</p>`;
}

function openModal() {
  $("adminModal").classList.remove("hidden");
}
function closeModal() {
  $("adminModal").classList.add("hidden");
}
async function checkSession() {
  try {
    const data = await request("/api/admin/session");
    isAdmin = data.authenticated;
    $("loginPanel").classList.toggle("hidden", isAdmin);
    $("managePanel").classList.toggle("hidden", !isAdmin);
    if (isAdmin) renderAdminList();
  } catch {}
}

$("search").addEventListener("input", render);
$("filters").addEventListener("click", e => {
  const btn = e.target.closest("[data-category]");
  if (!btn) return;
  activeCategory = btn.dataset.category;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn));
  render();
});
$("adminOpen").addEventListener("click", async () => { openModal(); await checkSession(); });
$("closeModal").addEventListener("click", closeModal);
$("adminModal").addEventListener("click", e => { if (e.target === $("adminModal")) closeModal(); });

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await request("/api/admin/login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
    $("password").value = "";
    await checkSession();
    toast("Signed in successfully.");
  } catch (err) { $("adminMessage").textContent = err.message; }
});

$("addForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await request("/api/links", {
      method: "POST",
      body: JSON.stringify({
        title: $("title").value,
        url: $("url").value,
        description: $("description").value,
        category: $("category").value
      })
    });
    $("addForm").reset();
    $("adminMessage").textContent = "";
    await loadLinks();
    toast("Link published.");
  } catch (err) { $("adminMessage").textContent = err.message; }
});

$("adminList").addEventListener("click", async e => {
  const btn = e.target.closest("[data-delete]");
  if (!btn || !confirm("Delete this link?")) return;
  try {
    await request(`/api/links/${btn.dataset.delete}`, { method: "DELETE" });
    await loadLinks();
    toast("Link deleted.");
  } catch (err) { toast(err.message); }
});

$("logout").addEventListener("click", async () => {
  await request("/api/admin/logout", { method: "POST" });
  isAdmin = false;
  await checkSession();
  toast("Signed out.");
});

$("year").textContent = new Date().getFullYear();
loadLinks();
