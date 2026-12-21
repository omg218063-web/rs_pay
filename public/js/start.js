/* লোডিং স্ক্রিন: সার্ভার জাগলে পেজ নিজে রিলোড হয় */
(function () {
  var msg = document.getElementById("msg"), sub = document.getElementById("sub"), bar = document.getElementById("bar"),
    retry = document.getElementById("retry"), ring = document.getElementById("ring");
  var t0 = Date.now(), done = false, MAX = 90000;

  function up() { if (!done) { done = true; msg.innerHTML = "<b>প্রস্তুত! ✓</b>"; bar.style.width = "100%"; setTimeout(function () { if (location.pathname === "/start.html") location.replace("/app"); else location.reload(); }, 250); } }
  function ping() {
    if (done) return;
    if (navigator.onLine === false) { msg.innerHTML = "<b>ইন্টারনেট সংযোগ নেই</b>"; sub.textContent = "ইন্টারনেট চালু করুন, নিজে থেকেই চালু হবে।"; return schedule(); }
    msg.innerHTML = "<b>অ্যাপ চালু হচ্ছে…</b>";
    var c = typeof AbortController === "function" ? new AbortController() : null;
    var tm = setTimeout(function () { if (c) c.abort(); }, 8000);
    fetch("/health?t=" + Date.now(), { cache: "no-store", signal: c ? c.signal : undefined })
      .then(function (r) { clearTimeout(tm); return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) { if (j && j.ok) up(); else schedule(); })
      .catch(function () { clearTimeout(tm); schedule(); });
  }
  function schedule() {
    if (done) return;
    if (Date.now() - t0 > MAX) { ring.style.display = "none"; msg.innerHTML = "<b>সময় একটু বেশি লাগছে</b>"; sub.textContent = "ইন্টারনেট ঠিক আছে কিনা দেখে আবার চেষ্টা করুন।"; retry.hidden = false; return; }
    setTimeout(ping, 2000);
  }
  setInterval(function () { bar.style.width = Math.min(95, ((Date.now() - t0) / 45000) * 100) + "%"; }, 1000);
  retry.addEventListener("click", function () { retry.hidden = true; ring.style.display = ""; t0 = Date.now(); ping(); });
  window.addEventListener("online", ping);
  ping();
})();
