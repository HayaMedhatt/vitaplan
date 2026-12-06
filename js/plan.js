(() => {
  "use strict";
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const fmt = (n) => Number(n).toLocaleString("en-US");

  window.addEventListener("hashchange", () => location.reload());

  const token = location.hash.startsWith("#p=") ? location.hash.slice(3) : "";
  const plan = token ? VP.decodePlan(token) : null;
  if (!plan) {
    $("#missing").hidden = false;
    return;
  }

  const a = VP.analyze(plan.weight, plan.height, plan.age, plan.gender, plan.activity);
  const first = plan.name.split(" ")[0];
  document.title = first + "'s health plan | Vitaplan";
  $("#plan").hidden = false;

  /* hero */
  $("#hero-title").textContent = first + ", here is your plan";
  $("#hero-summary").textContent = a.summary;
  $("#hero-goal").textContent = a.toGoal > 0
    ? "To reach the healthy range for your height, aim to gain about " + a.toGoal + " kg."
    : a.toGoal < 0
      ? "To reach the healthy range for your height, aim to lose about " + VP.round1(-a.toGoal) + " kg."
      : "Your weight is inside the healthy range for your height.";

  /* gauge */
  $("#gauge").dataset.cat = a.category;
  $("#tips-section").dataset.cat = a.category;
  $("#g-bmi").textContent = a.bmi;
  $("#g-cat").textContent = a.category;
  $("#g-marker-text").textContent = a.bmi;
  $("#g-marker").style.setProperty("--pos", a.gaugePct + "%");

  /* numbers */
  $("#n-target").textContent = fmt(a.target);
  $("#n-target-note").textContent = "Your target (" + a.goal.toLowerCase() + ")";
  $("#n-maint").textContent = fmt(a.maintenance);
  $("#n-water").textContent = a.waterL;
  $("#n-range").textContent = Math.round(a.healthyMin) + "\u2013" + Math.round(a.healthyMax);

  /* plate */
  const m = a.macros;
  $("#plate-sub").textContent = "How your " + fmt(a.target) + " kcal splits between protein, carbs and fat.";
  const bar = $("#macrobar");
  bar.setAttribute("aria-label", "Protein " + m.protein.pct + " percent, carbs " + m.carbs.pct + " percent, fat " + m.fat.pct + " percent");
  [["protein", "m-protein"], ["carbs", "m-carbs"], ["fat", "m-fat"]].forEach(([key, cls]) => {
    const seg = el("div", cls, m[key].pct + "%");
    seg.style.flex = m[key].pct;
    bar.appendChild(seg);
  });
  const legend = $("#macro-legend");
  [["protein", "m-protein", "protein"], ["carbs", "m-carbs", "carbs"], ["fat", "m-fat", "fat"]].forEach(([key, cls, label]) => {
    const item = el("div");
    item.appendChild(el("span", "dot " + cls));
    item.appendChild(el("strong", null, m[key].grams + " g"));
    item.appendChild(document.createTextNode(" " + label));
    legend.appendChild(item);
  });

  /* meals */
  a.meals.forEach((meal) => {
    const row = el("div", "meal");
    row.appendChild(el("span", null, meal.name));
    const barWrap = el("span", "bar");
    const fill = document.createElement("i");
    fill.style.setProperty("--w", meal.pct + "%");
    barWrap.appendChild(fill);
    row.appendChild(barWrap);
    row.appendChild(el("span", "k", meal.kcal + " kcal"));
    $("#meals").appendChild(row);
  });

  /* tips */
  a.tips.forEach((t) => $("#tips").appendChild(el("li", null, t)));

  /* keep this page: QR of this very link */
  const qr = VPQR.makeCanvas(location.href, 640);
  $("#qr").src = qr.toDataURL("image/png");
  const d = plan.date;
  $("#created").textContent =
    "Scan this code on any phone to reopen your plan." +
    (d && d.length === 8 ? " Created on " + d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6) + "." : "") +
    " Your details are stored only inside this link, so only share it with people you trust.";
  $("#save-pdf").addEventListener("click", () => window.print());
  $("#save-qr").addEventListener("click", () => VPQR.download(qr, "health-plan-qr.png"));
})();
