/* Vitaplan core logic: validation, BMI, calories, plan content, link encoding.
   Port of the Python version; tests/test_calc.js checks the numbers. */
(function (root) {
  "use strict";

  const ACTIVITY_KEYS = ["sedentary", "light", "moderate", "active", "very_active"];
  const ACTIVITY_FACTOR = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  const ACTIVITY_LABELS = {
    sedentary: "Mostly sitting, little exercise",
    light: "Light: 1 to 3 workouts a week",
    moderate: "Moderate: 3 to 5 workouts a week",
    active: "Active: 6 to 7 workouts a week",
    very_active: "Very active: physical job or two sessions a day",
  };
  const GOAL_ADJUSTMENT = { Underweight: 500, Normal: 0, Overweight: -500, Obese: -750 };
  const GOAL_LABEL = { Underweight: "Gain weight", Normal: "Maintain weight", Overweight: "Lose weight", Obese: "Lose weight" };
  const MACRO_SPLIT = { Underweight: [20, 50, 30], Normal: [20, 50, 30], Overweight: [30, 40, 30], Obese: [30, 40, 30] };
  const MEALS = [["Breakfast", 0.25], ["Lunch", 0.35], ["Snack", 0.10], ["Dinner", 0.30]];
  const GAUGE_MIN = 15, GAUGE_MAX = 40;

  const SUMMARY = {
    Underweight: "Your BMI is below the healthy range. This plan adds about 500 kcal to your maintenance level so you can gain weight steadily.",
    Normal: "Your BMI is in the healthy range. This plan keeps you at your maintenance level so you can stay where you are.",
    Overweight: "Your BMI is above the healthy range. This plan trims about 500 kcal from your maintenance level for a steady, sustainable loss.",
    Obese: "Your BMI is well above the healthy range. This plan trims about 750 kcal from your maintenance level, a moderate deficit you can keep up.",
  };
  const TIPS = {
    Underweight: [
      "Add two or three calorie-dense snacks a day: nuts, yogurt with honey, dates, or a peanut butter sandwich.",
      "Eat every three to four hours, so reaching your target never means one huge plate.",
      "Strength train two to three times a week so the extra calories build muscle.",
      "Drink some of your calories: a milk and banana smoothie adds about 300 kcal.",
    ],
    Normal: [
      "Keep portions steady and fill half of your plate with vegetables.",
      "Sleep seven to nine hours; it keeps your appetite hormones in balance.",
      "Mix cardio and strength training across the week.",
      "Weigh yourself once a week at the same time of day, not daily.",
    ],
    Overweight: [
      "Swap sugary drinks for water or unsweetened tea. It can save 150 kcal or more a day.",
      "Build each meal around protein and vegetables so you stay full longer.",
      "Walk 30 minutes a day. It is the easiest habit to keep.",
      "Aim to lose 0.3 to 0.5 kg per week; faster loss is hard to sustain.",
    ],
    Obese: [
      "Change one thing per week, such as cutting sugary drinks, before adding the next change.",
      "Choose low-impact movement like walking or swimming and build up slowly.",
      "Plan your meals ahead. Cooking at home makes the calorie target easier to hit.",
      "Talk to a doctor or dietitian before you start. They can check for conditions that affect weight and set a safe pace.",
    ],
  };

  // Round half to even, like Python's round(), so results match the Python version exactly.
  function round0(x) {
    const f = Math.floor(x), d = x - f;
    if (d > 0.5) return f + 1;
    if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }
  // One decimal, with the same tie-breaking as Python's round(x, 1).
  function round1(x) {
    if (x < 0) return -round1(-x);
    const q = x * 4;
    if (Number.isInteger(q) && q % 2 !== 0) {      // exact tie such as 8.25 or 8.75
      const n = Math.floor(x * 10);
      return (n % 2 === 0 ? n : n + 1) / 10;
    }
    return Number(x.toFixed(1));
  }

  function calculateBmi(w, h) { return round1(w / ((h / 100) ** 2)); }
  function bmiCategory(bmi) {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    return "Obese";
  }
  function calculateBmr(w, h, age, gender) {
    const base = 10 * w + 6.25 * h - 5 * age; // Mifflin-St Jeor
    return gender === "male" ? base + 5 : base - 161;
  }
  function dailyCalories(w, h, age, gender, activity, category) {
    const maintenance = calculateBmr(w, h, age, gender) * ACTIVITY_FACTOR[activity];
    const target = maintenance + GOAL_ADJUSTMENT[category];
    const floor = gender === "male" ? 1500 : 1200; // never recommend below this
    return [round0(maintenance), round0(Math.max(target, floor))];
  }
  function gaugePercent(bmi) {
    const pct = ((bmi - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN)) * 100;
    return round1(Math.max(0, Math.min(100, pct)));
  }

  function analyze(w, h, age, gender, activity) {
    const bmi = calculateBmi(w, h);
    const category = bmiCategory(bmi);
    const [maintenance, target] = dailyCalories(w, h, age, gender, activity, category);
    const h2 = (h / 100) ** 2;
    const low = 18.5 * h2, high = 24.9 * h2;
    let toGoal = 0;
    if (w < low) toGoal = round1(low - w);        // positive = gain
    else if (w > high) toGoal = round1(high - w); // negative = lose
    const [p, c, f] = MACRO_SPLIT[category];
    return {
      bmi, category,
      goal: GOAL_LABEL[category],
      summary: SUMMARY[category],
      maintenance, target,
      gaugePct: gaugePercent(bmi),
      healthyMin: round1(low), healthyMax: round1(high),
      toGoal,
      waterL: round1(w * 0.033),
      macros: {
        protein: { pct: p, grams: round0(target * p / 100 / 4) },
        carbs: { pct: c, grams: round0(target * c / 100 / 4) },
        fat: { pct: f, grams: round0(target * f / 100 / 9) },
      },
      meals: MEALS.map(([name, share]) => ({ name, pct: round0(share * 100), kcal: round0(target * share) })),
      tips: TIPS[category],
    };
  }

  /* ---------- validation (same rules for the form and for opened links) ---------- */
  function validate(raw, needContact) {
    const errors = {}, clean = {};
    function num(key, lo, hi, label, integer, hint) {
      const text = String(raw[key] == null ? "" : raw[key]).trim().replace(",", ".");
      const v = text === "" ? NaN : Number(text);
      if (!Number.isFinite(v)) { errors[key] = "Enter " + label.toLowerCase() + " as a number."; return; }
      if (v < lo || v > hi) { errors[key] = label + " must be between " + lo + " and " + hi + "." + (hint || ""); return; }
      clean[key] = integer ? Math.trunc(v) : v;
    }
    num("age", 18, 100, "Age", true, " BMI categories for under 18s use a different chart.");
    num("height", 120, 230, "Height");
    num("weight", 30, 300, "Weight");
    const g = String(raw.gender || "").toLowerCase();
    if (g === "male" || g === "female") clean.gender = g; else errors.gender = "Choose male or female.";
    if (ACTIVITY_KEYS.includes(raw.activity)) clean.activity = raw.activity; else errors.activity = "Choose an activity level.";
    if (needContact) {
      const name = String(raw.name || "").split(/\s+/).filter(Boolean).join(" ");
      if (name.length >= 2 && name.length <= 60) clean.name = name; else errors.name = "Enter a name between 2 and 60 characters.";
      const phone = normalizePhone(raw.phone);
      if (phone) clean.phone = phone; else errors.phone = "Enter a WhatsApp number with country code, like +20 100 123 4567.";
    }
    return { clean, errors };
  }

  function normalizePhone(raw, defaultCc) {
    defaultCc = defaultCc || ((root.VITAPLAN_CONFIG || {}).defaultCountryCode) || "20";
    const text = String(raw == null ? "" : raw).trim();
    let digits = text.replace(/\D/g, "");
    if (!digits) return null;
    if (text.startsWith("+")) { /* already international */ }
    else if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.startsWith("0")) digits = defaultCc + digits.slice(1);
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  }

  /* ---------- the plan lives inside the link ---------- */
  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  function todayNumber() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  // [name, age, gender(f/m), height, weight, activityIndex, yyyymmdd]
  function encodePlan(c) {
    return b64urlEncode(JSON.stringify([c.name, c.age, c.gender === "male" ? "m" : "f", c.height, c.weight,
      ACTIVITY_KEYS.indexOf(c.activity), todayNumber()]));
  }
  function decodePlan(token) {
    try {
      const a = JSON.parse(b64urlDecode(token));
      if (!Array.isArray(a) || a.length < 6) return null;
      const raw = { name: a[0], age: a[1], gender: a[2] === "m" ? "male" : "female", height: a[3], weight: a[4],
        activity: ACTIVITY_KEYS[a[5]], phone: "0" };
      const { clean, errors } = validate(raw, false);
      const name = String(a[0] || "").trim();
      if (Object.keys(errors).length || name.length < 2 || name.length > 60) return null;
      clean.name = name;
      clean.date = a[6] ? String(a[6]) : "";
      return clean;
    } catch (_) { return null; }
  }

  function buildMessage(name, a, url) {
    return "Hi " + name.split(" ")[0] + "! Your personal health plan is ready.\n" +
      "BMI " + a.bmi + " (" + a.category + "). Daily target: " + a.target.toLocaleString("en-US") + " kcal.\n" +
      "Open your page: " + url;
  }
  function waLink(phone, text) { return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text); }

  root.VP = {
    ACTIVITY_KEYS, ACTIVITY_LABELS, round0, round1,
    calculateBmi, bmiCategory, dailyCalories, analyze, validate, normalizePhone,
    encodePlan, decodePlan, buildMessage, waLink,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.VP;
})(typeof window !== "undefined" ? window : globalThis);
