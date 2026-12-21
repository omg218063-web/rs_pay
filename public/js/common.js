/* Shared helpers: API client, escaping, theme, toast, formatting */
(function () {
  "use strict";

  // ---- theme (applied immediately from cache to avoid a flash) ----
  function applyTheme(t) {
    if (!t) return;
    const root = document.documentElement;
    root.setAttribute("data-theme", t.preset || "royal");
    if (t.brand) root.style.setProperty("--brand", t.brand);
    if (t.accent) root.style.setProperty("--accent", t.accent);
  }
  try { applyTheme(JSON.parse(localStorage.getItem("rs_theme"))); } catch (_) {}
  if (!document.documentElement.getAttribute("data-theme")) {
    document.documentElement.setAttribute("data-theme", "royal");
  }

  function setSite(site) {
    try { localStorage.setItem("rs_theme", JSON.stringify(site.theme)); } catch (_) {}
    applyTheme(site.theme);
    document.querySelectorAll("[data-brand-name]").forEach((el) => (el.textContent = site.brand.name));
    document.querySelectorAll("[data-logo]").forEach((el) => {
      if (site.brand.logoId) {
        el.innerHTML = "";
        const img = document.createElement("img");
        img.src = "/api/media/" + site.brand.logoId;
        img.alt = site.brand.name;
        el.appendChild(img);
      } else {
        el.textContent = site.brand.name.replace(/[^A-Za-z0-9ঀ-৿]/g, "").slice(0, 2).toUpperCase();
      }
    });
  }

  // ---- escaping ----
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---- API ----
  async function api(url, opts = {}) {
    const init = { method: opts.method || "GET", headers: { "X-Requested-With": "rspay" }, credentials: "same-origin" };
    if (opts.body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(opts.body);
    }
    let res;
    try { res = await fetch(url, init); }
    catch (_) { throw Object.assign(new Error("ইন্টারনেট সংযোগ চেক করুন"), { status: 0 }); }
    let data = {};
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw Object.assign(new Error(data.error || "কিছু একটা সমস্যা হয়েছে"), { status: res.status });
    return data;
  }

  // ---- toast ----
  function toast(msg, type) {
    let box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; }, 3200);
    setTimeout(() => t.remove(), 3600);
  }

  // ---- formatting ----
  const taka = (n) => "৳" + (Math.round(Number(n || 0) * 100) / 100).toLocaleString("en-IN");
  const dt = (d) => new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
  const STATUS = {
    processing: ["প্রসেসিং", "warn"], success: ["সফল", "ok"], failed: ["ব্যর্থ", "bad"],
    refunded: ["ফেরত", "bad"], pending: ["পেন্ডিং", "warn"], approved: ["অনুমোদিত", "ok"], rejected: ["বাতিল", "bad"]
  };
  const badge = (s) => { const [t, c] = STATUS[s] || [s, ""]; return `<span class="badge ${c}">${t}</span>`; };

  // ---- sheet (bottom modal) ----
  function sheet(html, onMount) {
    const ov = document.createElement("div");
    ov.className = "overlay";
    ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
    const close = () => ov.remove();
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    if (onMount) onMount(ov.querySelector(".sheet"), close);
    return close;
  }

  function btnBusy(btn, busy, label) {
    if (busy) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>'; }
    else { btn.disabled = false; btn.innerHTML = label || btn.dataset.label; }
  }

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast("কপি হয়েছে", "ok"); }
    catch (_) { toast("কপি করা যায়নি", "err"); }
  };

  // ---- অ্যাপ ইনস্টল (PWA) ----
  let deferred = null;
  const isStandalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  const flagInstalled = () => { try { return localStorage.getItem("rs_installed") === "1"; } catch (_) { return false; } };
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inAppBrowser = () => /FBAN|FBAV|Messenger|Instagram|Line\/|; wv\)/i.test(navigator.userAgent);
  const installed = () => isStandalone() || flagInstalled();

  function installSync() {
    const hide = installed();
    document.querySelectorAll(".js-install").forEach((b) => { b.hidden = hide; });
  }
  function howTo() {
    let steps;
    if (inAppBrowser()) steps = ["এই লিংকটা <b>Chrome</b> (অ্যান্ড্রয়েড) বা <b>Safari</b> (আইফোন) ব্রাউজারে খুলুন — Facebook/Messenger-এর ভেতর থেকে ইনস্টল হয় না।"];
    else if (isIOS()) steps = ["<b>Safari</b> ব্রাউজারে সাইটটি খুলুন।", "নিচের <b>Share (⬆️)</b> বাটন চাপুন।", "<b>‘Add to Home Screen’</b> চাপুন, তারপর <b>Add</b>।"];
    else steps = ["Chrome-এর উপরে ডানের <b>⋮ মেনু</b> চাপুন।", "<b>‘Install app’</b> বা <b>‘Add to Home screen’</b> চাপুন।", "<b>Install</b> দিন — হোম স্ক্রিনে RS PAY আইকন চলে আসবে।"];
    sheet(`<h3 style="margin-bottom:6px">📲 অ্যাপ ইনস্টল করুন</h3><p class="muted" style="margin-bottom:10px">হোম স্ক্রিনে RS PAY আইকন — ফুল স্ক্রিন অ্যাপের মতো খুলবে।</p>
      <ol style="padding-left:20px;line-height:1.9">${steps.map((t) => `<li>${t}</li>`).join("")}</ol>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" data-x>ঠিক আছে</button>`, (el, close) => el.querySelector("[data-x]").addEventListener("click", close));
  }
  async function installClick() {
    if (deferred) {
      const p = deferred; deferred = null;
      try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === "accepted") { try { localStorage.setItem("rs_installed", "1"); } catch (_) {} } } catch (_) {}
      installSync();
    } else howTo();
  }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; installSync(); });
  window.addEventListener("appinstalled", () => { deferred = null; try { localStorage.setItem("rs_installed", "1"); } catch (_) {} installSync(); toast("অ্যাপ ইনস্টল হয়েছে ✓", "ok"); });
  document.addEventListener("click", (e) => { const b = e.target.closest(".js-install"); if (b) { e.preventDefault(); installClick(); } });
  if (window.matchMedia) { try { matchMedia("(display-mode: standalone)").addEventListener("change", installSync); } catch (_) {} }
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  document.addEventListener("DOMContentLoaded", installSync);
  // আগে ইনস্টল হয়ে থাকলে (Chrome) বাটন লুকাতে
  if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then((a) => { if (a && a.length) { try { localStorage.setItem("rs_installed", "1"); } catch (_) {} installSync(); } }).catch(() => {});

  window.RS = { api, esc, toast, taka, dt, badge, sheet, btnBusy, copy, setSite, applyTheme, installSync };
})();
