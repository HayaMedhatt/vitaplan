(() => {
  "use strict";
  const $ = (sel) => document.querySelector(sel);
  const form = $("#plan-form");
  const gauge = $("#gauge");
  const marker = $("#g-marker");
  let qrCanvas = null, lastMessage = "";

  const fmt = (n) => Number(n).toLocaleString("en-US");

  /* ---------- activity dropdown ---------- */
  const select = $("#activity");
  VP.ACTIVITY_KEYS.forEach((key) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = VP.ACTIVITY_LABELS[key];
    if (key === "light") opt.selected = true;
    select.appendChild(opt);
  });

  const readForm = () => Object.fromEntries(new FormData(form).entries());

  /* ---------- live preview ---------- */
  function clearGauge() {
    gauge.dataset.cat = "";
    $("#g-bmi").textContent = "\u2013";
    $("#g-cat").textContent = "Add height and weight";
    $("#g-target").textContent = $("#g-maint").textContent = $("#g-goal").textContent = "\u2013";
    marker.classList.add("is-hidden");
  }
  function showGauge(a) {
    gauge.dataset.cat = a.category;
    $("#g-bmi").textContent = a.bmi;
    $("#g-cat").textContent = a.category;
    $("#g-marker-text").textContent = a.bmi;
    marker.style.setProperty("--pos", a.gaugePct + "%");
    marker.classList.remove("is-hidden");
    $("#g-target").textContent = fmt(a.target);
    $("#g-maint").textContent = fmt(a.maintenance);
    $("#g-goal").textContent = a.goal;
  }
  function preview() {
    const { clean, errors } = VP.validate(readForm(), false);
    if (Object.keys(errors).length) return clearGauge();
    showGauge(VP.analyze(clean.weight, clean.height, clean.age, clean.gender, clean.activity));
  }
  form.addEventListener("input", (e) => {
    e.target.classList.remove("invalid");
    const err = form.querySelector('[data-err="' + e.target.name + '"]');
    if (err) err.textContent = "";
    preview();
  });

  /* ---------- links ---------- */
  function planBase() {
    const cfg = (window.VITAPLAN_CONFIG || {}).baseUrl;
    if (cfg) return cfg.endsWith("/") ? cfg : cfg + "/";
    return new URL("./", location.href).href;
  }
  function isPublicBase(url) {
    try {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol)) return false;
      const h = u.hostname;
      if (h === "localhost" || h.endsWith(".local")) return false;
      return !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h);
    } catch (_) { return false; }
  }

  /* ---------- submit ---------- */
  function showErrors(errors) {
    Object.entries(errors).forEach(([key, msg]) => {
      const slot = form.querySelector('[data-err="' + key + '"]');
      if (slot) slot.textContent = msg;
      const input = form.elements[key];
      if (input && input.classList) input.classList.add("invalid");
    });
    const first = form.querySelector(".invalid");
    if (first) first.focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { clean, errors } = VP.validate(readForm(), true);
    if (Object.keys(errors).length) return showErrors(errors);

    const a = VP.analyze(clean.weight, clean.height, clean.age, clean.gender, clean.activity);
    const base = planBase();
    const url = base + "plan.html#p=" + VP.encodePlan(clean);
    lastMessage = VP.buildMessage(clean.name, a, url);

    qrCanvas = VPQR.makeCanvas(url, 720);
    $("#result-qr").src = qrCanvas.toDataURL("image/png");
    $("#result-title").textContent = "Plan ready for " + clean.name.split(" ")[0];
    const link = $("#result-link");
    link.href = url;
    $("#result-wa").href = VP.waLink(clean.phone, lastMessage);
    $("#result-wa-hint").textContent =
      "Tap Send on WhatsApp to open a chat with +" + clean.phone +
      ". The message and link are already written; just press send in WhatsApp.";

    const warn = $("#result-warning");
    warn.hidden = isPublicBase(base);
    warn.textContent = warn.hidden ? "" :
      "This QR points to your own computer, so it only opens here. Put the site online first (README, step 3), " +
      "or set baseUrl in js/config.js to your online address.";

    VPQR.canShareImage(qrCanvas).then((ok) => { $("#result-share").hidden = !ok; }).catch(() => {});

    showGauge(a);
    $("#intake").hidden = true;
    $("#result").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- result actions ---------- */
  $("#result-copy").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText($("#result-link").href); btn.textContent = "Copied"; }
    catch (_) { btn.textContent = "Select the link and copy it"; }
    setTimeout(() => (btn.textContent = "Copy link"), 1800);
  });
  $("#result-download").addEventListener("click", () => {
    if (qrCanvas) VPQR.download(qrCanvas, "health-plan-qr.png");
  });
  $("#result-share").addEventListener("click", async () => {
    try { await VPQR.shareImage(qrCanvas, lastMessage); } catch (_) { /* cancelled */ }
  });
  $("#result-reset").addEventListener("click", () => {
    form.reset();
    clearGauge();
    $("#result").hidden = true;
    $("#intake").hidden = false;
    $("#name").focus();
  });
})();
