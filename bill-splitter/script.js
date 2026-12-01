// Bill Splitter — all money math is done in whole cents to avoid floating-point errors.

const $ = (id) => document.getElementById(id);

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const fmt = (cents) => money.format(cents / 100);

const els = {
  subtotal: $("subtotal"),
  tax: $("tax"),
  tip: $("tip"),
  people: $("people"),
  peopleList: $("people-list"),
  rowTemplate: $("person-row"),
  presets: document.querySelectorAll(".preset"),
  toggles: document.querySelectorAll(".toggle-btn"),
};

let mode = "even";

/**
 * Parse a text field. Returns:
 *   { empty: true }            when blank
 *   { value: number }          when it's a valid number
 *   { invalid: true }          otherwise
 */
function parseNumber(text) {
  const t = text.trim().replace(/[$,%\s]/g, "");
  if (t === "") return { empty: true };
  if (!/^-?\d*\.?\d*$/.test(t) || t === "." || t === "-") return { invalid: true };
  return { value: Number(t) };
}

const toCents = (n) => Math.round(n * 100);

function setError(input, errorEl, message) {
  input.classList.toggle("invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");
  if (errorEl) errorEl.textContent = message || "";
}

/* ---------- Reading and validating inputs ---------- */

function readBill() {
  let ok = true;

  // Subtotal: required, > 0. Blank shows no error (just no results yet).
  const s = parseNumber(els.subtotal.value);
  let subCents = null;
  if (s.empty) {
    setError(els.subtotal, $("subtotal-error"), "");
    ok = false;
  } else if (s.invalid || s.value <= 0) {
    setError(els.subtotal, $("subtotal-error"), "Enter a subtotal greater than $0.");
    ok = false;
  } else {
    setError(els.subtotal, $("subtotal-error"), "");
    subCents = toCents(s.value);
  }

  // Tax: optional, >= 0.
  const t = parseNumber(els.tax.value);
  let taxCents = 0;
  if (t.invalid || (!t.empty && t.value < 0)) {
    setError(els.tax, $("tax-error"), t.invalid ? "Enter a dollar amount, like 8.25." : "Tax can't be negative.");
    ok = false;
  } else {
    setError(els.tax, $("tax-error"), "");
    taxCents = t.empty ? 0 : toCents(t.value);
  }

  // Tip %: optional, >= 0.
  const p = parseNumber(els.tip.value);
  let tipPct = 0;
  if (p.invalid || (!p.empty && p.value < 0)) {
    setError(els.tip, $("tip-error"), p.invalid ? "Enter a percent, like 18." : "Tip can't be negative.");
    ok = false;
  } else {
    setError(els.tip, $("tip-error"), "");
    tipPct = p.empty ? 0 : p.value;
  }

  if (!ok) return null;

  // Tip is calculated on the subtotal, before tax, rounded to the nearest cent.
  const tipCents = Math.round((subCents * tipPct) / 100);
  return { subCents, taxCents, tipCents, grandCents: subCents + taxCents + tipCents };
}

function readPeopleCount() {
  const n = parseNumber(els.people.value);
  if (n.empty || n.invalid || !Number.isInteger(n.value) || n.value < 1) {
    setError(els.people, $("people-error"), "Enter a whole number of people (1 or more).");
    return null;
  }
  setError(els.people, $("people-error"), "");
  return n.value;
}

function readPeopleRows() {
  const rows = [...els.peopleList.querySelectorAll(".person-row")];
  let ok = true;
  const people = rows.map((row, i) => {
    const nameInput = row.querySelector(".person-name");
    const itemsInput = row.querySelector(".person-items");
    const v = parseNumber(itemsInput.value);
    let itemsCents = 0;
    if (v.invalid || (!v.empty && v.value < 0)) {
      setError(itemsInput, null, "invalid");
      ok = false;
    } else {
      setError(itemsInput, null, "");
      itemsCents = v.empty ? 0 : toCents(v.value);
    }
    return { name: nameInput.value.trim() || `Person ${i + 1}`, itemsCents };
  });
  return ok ? people : null;
}

/* ---------- Rendering ---------- */

function showSummary(bill) {
  $("out-subtotal").textContent = bill ? fmt(bill.subCents) : "—";
  $("out-tax").textContent = bill ? fmt(bill.taxCents) : "—";
  $("out-tip").textContent = bill ? fmt(bill.tipCents) : "—";
  $("out-grand").textContent = bill ? fmt(bill.grandCents) : "—";
}

function showExtra(extraCents) {
  const el = $("out-extra");
  if (extraCents > 0) {
    el.textContent = `Rounded up: +${fmt(extraCents)} added to tip`;
    el.hidden = false;
  } else {
    el.textContent = "";
    el.hidden = true;
  }
}

function renderEven(bill) {
  const people = readPeopleCount();
  if (!bill || !people) {
    $("out-each").textContent = "—";
    showExtra(0);
    return;
  }
  // Round each share UP to the next cent; the leftover goes to the tip.
  const eachCents = Math.ceil(bill.grandCents / people);
  $("out-each").textContent = fmt(eachCents);
  showExtra(eachCents * people - bill.grandCents);
}

function renderUneven(bill) {
  const list = $("uneven-result");
  const status = $("unassigned");
  const people = readPeopleRows();
  list.innerHTML = "";
  showExtra(0);

  if (!bill || !people) {
    status.textContent = "";
    status.className = "status";
    return;
  }

  const assigned = people.reduce((sum, p) => sum + p.itemsCents, 0);
  const unassigned = bill.subCents - assigned;
  if (unassigned === 0) {
    status.textContent = "Unassigned: $0.00 ✓ everything is covered";
    status.className = "status ok";
  } else if (unassigned > 0) {
    status.textContent = `Unassigned: ${fmt(unassigned)} — items don't add up to the subtotal yet`;
    status.className = "status warn";
  } else {
    status.textContent = `Over by ${fmt(-unassigned)} — items add up to more than the subtotal`;
    status.className = "status warn";
  }

  // Each person pays their items plus a proportional share of tax + tip, rounded up.
  const extrasCents = bill.taxCents + bill.tipCents;
  let totalOwed = 0;
  for (const p of people) {
    const shareCents = (p.itemsCents * extrasCents) / bill.subCents;
    const owes = Math.ceil(p.itemsCents + shareCents);
    totalOwed += owes;

    const li = document.createElement("li");
    const who = document.createElement("span");
    who.className = "who";
    who.textContent = p.name;
    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = `${fmt(p.itemsCents)} items + ${fmt(owes - p.itemsCents)} tax & tip`;
    who.appendChild(detail);
    const amt = document.createElement("span");
    amt.className = "amt";
    amt.textContent = fmt(owes);
    li.append(who, amt);
    list.appendChild(li);
  }

  if (unassigned === 0) showExtra(totalOwed - bill.grandCents);
}

function update() {
  const bill = readBill();
  showSummary(bill);
  if (mode === "even") renderEven(bill);
  else renderUneven(bill);
}

/* ---------- Tip presets ---------- */

function syncPresetHighlight() {
  const p = parseNumber(els.tip.value);
  els.presets.forEach((btn) => {
    btn.classList.toggle("active", !p.empty && !p.invalid && Number(btn.dataset.tip) === p.value);
  });
}

els.presets.forEach((btn) => {
  btn.addEventListener("click", () => {
    els.tip.value = btn.dataset.tip;
    syncPresetHighlight();
    update();
  });
});

els.tip.addEventListener("input", syncPresetHighlight);

/* ---------- Split mode toggle ---------- */

function setMode(newMode) {
  mode = newMode;
  els.toggles.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  $("even-section").hidden = mode !== "even";
  $("even-result").hidden = mode !== "even";
  $("uneven-section").hidden = mode !== "uneven";
  $("uneven-result").hidden = mode !== "uneven";
  update();
}

els.toggles.forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.mode)));

/* ---------- People stepper (even) ---------- */

function stepPeople(delta) {
  const n = parseNumber(els.people.value);
  const current = n.value && Number.isInteger(n.value) ? n.value : 1;
  els.people.value = Math.max(1, current + delta);
  update();
}
$("people-minus").addEventListener("click", () => stepPeople(-1));
$("people-plus").addEventListener("click", () => stepPeople(1));

/* ---------- People list (uneven) ---------- */

function refreshRemoveButtons() {
  const buttons = els.peopleList.querySelectorAll(".remove-btn");
  buttons.forEach((b) => (b.disabled = buttons.length <= 1));
}

function addPersonRow() {
  const row = els.rowTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector(".remove-btn").addEventListener("click", () => {
    if (els.peopleList.children.length > 1) {
      row.remove();
      refreshRemoveButtons();
      update();
    }
  });
  els.peopleList.appendChild(row);
  refreshRemoveButtons();
  return row;
}

$("add-person").addEventListener("click", () => {
  const row = addPersonRow();
  row.querySelector(".person-name").focus();
  update();
});

/* ---------- Reset ---------- */

function reset() {
  els.subtotal.value = "";
  els.tax.value = "";
  els.tip.value = "";
  els.people.value = "2";
  els.peopleList.innerHTML = "";
  addPersonRow();
  addPersonRow();
  syncPresetHighlight();
  setMode("even");
}

$("reset").addEventListener("click", reset);

/* ---------- Dark mode ---------- */

// Starts from the device's light/dark setting; the button overrides it for this visit.
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const themeBtn = $("theme-toggle");

function isDark() {
  const forced = document.documentElement.dataset.theme;
  return forced ? forced === "dark" : systemDark.matches;
}

function syncThemeButton() {
  const dark = isDark();
  themeBtn.textContent = dark ? "☀️" : "🌙";
  themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}

themeBtn.addEventListener("click", () => {
  document.documentElement.dataset.theme = isDark() ? "light" : "dark";
  syncThemeButton();
});
systemDark.addEventListener("change", syncThemeButton);
syncThemeButton();

/* ---------- Live updates ---------- */

// One listener covers every input, including people rows added later.
document.querySelector(".card").addEventListener("input", update);

reset();
