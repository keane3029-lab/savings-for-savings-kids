const dashDb = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let rows = [];            // one object per goal, built from the database
let monthTotals = {};    // "yyyy-mm" -> { sum, count }, the last six months
let selectedMonth = null; // the month bar the reader tapped
let openGoalId = null;    // the goal row that is expanded

// the sort options, each one a comparison over the goal rows
const SORTERS = {
  closest: (a, b) => b.pct - a.pct,
  most: (a, b) => b.saved - a.saved,
  togo: (a, b) => b.remaining - a.remaining,
  deadline: (a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0;
  },
};

// small helper: make an element with text, never with innerHTML, so saved names stay plain text
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

// deadlines are plain yyyy-mm-dd dates, so compare them as local calendar days
function daysUntil(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const due = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due - today) / 86400000);
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

async function loadDashboard() {
  const status = $("dash-status");
  const { data, error } = await dashDb
    .from("goals")
    .select("id, name, emoji, target, deadline, created_at, deposits(amount, created_at)")
    .order("created_at", { ascending: true });

  if (error) {
    status.textContent = "couldn't load goals. check the console";
    console.error(error);
    return;
  }

  rows = data.map((g) => {
    const deposits = (g.deposits || [])
      .map((d) => ({ amount: Number(d.amount), date: new Date(d.created_at) }))
      .sort((a, b) => b.date - a.date);
    const target = Number(g.target);
    const saved = deposits.reduce((sum, d) => sum + d.amount, 0);
    return {
      id: g.id,
      name: g.name,
      emoji: g.emoji || "🎯",
      target,
      saved,
      pct: target > 0 ? Math.min(100, (saved / target) * 100) : 0,
      remaining: Math.max(0, target - saved),
      hit: saved >= target,
      deadline: g.deadline || null,
      deposits,
    };
  });

  status.textContent = rows.length ? "all your goals, combined" : "no goals yet. add one on the goals page";
  renderTotals();
  renderMonths();
  renderGoals();
}

function renderTotals() {
  const saved = rows.reduce((sum, r) => sum + r.saved, 0);
  const target = rows.reduce((sum, r) => sum + r.target, 0);
  const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0;

  $("total-saved").textContent = fmt(saved);
  $("total-target").textContent = fmt(target);
  $("total-left").textContent = fmt(Math.max(0, target - saved));
  $("total-pct").textContent = `${pct.toFixed(1)}%`;
  $("total-fill").style.width = `${pct}%`;
  $("goal-count").textContent = rows.length;
  $("goals-hit").textContent = rows.filter((r) => r.hit).length;
}

// the list: filter, sort, and expand each goal to see its details
function visibleRows() {
  const filter = $("dash-filter").value;
  const sorter = SORTERS[$("dash-sort").value] || SORTERS.closest;
  return rows
    .filter((r) => filter === "all" || (filter === "hit" ? r.hit : !r.hit))
    .sort(sorter);
}

function goalDetails(r) {
  const box = el("div", "dash-details");

  const facts = el("ul", "dash-facts");
  facts.append(
    el("li", "", `remaining: ${fmt(r.remaining)}`),
    el("li", "", `deposits: ${r.deposits.length}`)
  );
  if (r.deadline) {
    const d = daysUntil(r.deadline);
    const text = d >= 0 ? `${plural(d, "day")} until ${r.deadline}` : `${plural(-d, "day")} past ${r.deadline}`;
    facts.append(el("li", "", text));
  }
  box.append(facts);

  const recent = el("ul", "dash-recent");
  if (!r.deposits.length) {
    recent.append(el("li", "", "no deposits yet"));
  } else {
    r.deposits.slice(0, 5).forEach((d) => {
      recent.append(el("li", "", `${d.date.toLocaleDateString()}   +${fmt(d.amount)}`));
    });
  }
  box.append(recent);

  const link = el("a", "", "open this goal on the goals page");
  link.href = "goals.html";
  box.append(link);
  return box;
}

function renderGoals() {
  const list = $("dash-goals");
  list.replaceChildren();

  if (!rows.length) {
    list.append(el("li", "dash-empty", "no goals yet."));
    return;
  }

  const shown = visibleRows();
  if (!shown.length) {
    list.append(el("li", "dash-empty", "nothing matches this filter."));
    return;
  }

  shown.forEach((r) => {
    const item = el("li", "dash-goal" + (r.hit ? " hit" : ""));

    const toggle = el("button", "goal-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(openGoalId === r.id));

    const head = el("span", "goal-head");
    head.append(
      el("span", "goal-name", `${r.emoji} ${r.name}`),
      el("span", "goal-pct", r.hit ? "goal hit" : `${r.pct.toFixed(1)}%`)
    );

    const bar = el("span", "bar");
    const fill = el("span", "bar-fill");
    fill.style.width = `${r.pct}%`;
    bar.append(fill);

    toggle.append(head, bar, el("span", "percent-line", `${fmt(r.saved)} / ${fmt(r.target)}`));
    toggle.addEventListener("click", () => {
      openGoalId = openGoalId === r.id ? null : r.id;
      renderGoals();
    });

    item.append(toggle);
    if (openGoalId === r.id) item.append(goalDetails(r));
    list.append(item);
  });
}

// the chart: six months, one bar each. tap a bar to read it below
function renderMonths() {
  const wrap = $("dash-months");
  wrap.replaceChildren();

  const now = new Date();
  const keys = [];
  for (let i = 5; i >= 0; i--) keys.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));

  monthTotals = Object.fromEntries(keys.map((k) => [k, { sum: 0, count: 0 }]));
  rows.forEach((r) =>
    r.deposits.forEach((d) => {
      const k = monthKey(d.date);
      if (monthTotals[k]) {
        monthTotals[k].sum += d.amount;
        monthTotals[k].count += 1;
      }
    })
  );

  const max = Math.max(1, ...keys.map((k) => monthTotals[k].sum));

  keys.forEach((k) => {
    const isSelected = selectedMonth === k;
    const btn = el("button", "month-bar" + (isSelected ? " selected" : ""));
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(isSelected));
    btn.title = `${monthLabel(k)}: ${fmt(monthTotals[k].sum)}`;

    const col = el("span", "month-col");
    const fill = el("span", "month-fill");
    fill.style.height = `${(monthTotals[k].sum / max) * 100}%`;
    col.append(fill);

    btn.append(col, el("span", "month-label", monthLabel(k)));
    btn.addEventListener("click", () => {
      selectedMonth = selectedMonth === k ? null : k;
      renderMonths();
    });
    wrap.append(btn);
  });

  renderReadout();
}

function renderReadout() {
  const out = $("month-readout");
  if (!selectedMonth) {
    out.textContent = "tap a month to see what you put in that month";
    return;
  }
  const t = monthTotals[selectedMonth];
  out.textContent = `${monthLabel(selectedMonth)}: ${fmt(t.sum)} saved across ${plural(t.count, "deposit")}`;
}

$("dash-sort").addEventListener("change", renderGoals);
$("dash-filter").addEventListener("change", renderGoals);

loadDashboard();
