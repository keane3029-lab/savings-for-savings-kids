const { url, publishableKey } = window.SUPABASE_CONFIG;
const db = window.supabase.createClient(url, publishableKey);

let goals = [];
const ledgerFilters = {};   // goal id -> { from, to } date filter, kept across re-renders
let editingDepositId = null; // the deposit row currently open for editing

async function loadGoals() {
  const { data, error } = await db
    .from("goals")
    .select("id, name, emoji, target, created_at, deadline, deposits(id, amount, note, created_at), schedules(id, frequency, weekday, amount, created_at)")
    .order("created_at", { ascending: true });

  if (error) {
    console.error(error);
    return;
  }

  goals = data.map((g) => {
    const raw = Array.isArray(g.schedules) ? g.schedules[0] : g.schedules;
    return {
      id: g.id,
      name: g.name,
      emoji: g.emoji || "🎯",
      target: Number(g.target),
      created_at: g.created_at,
      deadline: g.deadline || null,
      deposits: (g.deposits || [])
        .map((d) => ({ id: d.id, amount: Number(d.amount), note: d.note || "", date: d.created_at }))
        .sort((a, b) => new Date(a.date) - new Date(b.date)),
      plan: raw
        ? { id: raw.id, frequency: raw.frequency, weekday: raw.weekday, amount: Number(raw.amount), created_at: raw.created_at }
        : null,
    };
  });
  render();
}

function totalSaved(goal) {
  return goal.deposits.reduce((sum, d) => sum + d.amount, 0);
}

function formatMoney(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// a short undo bar at the bottom. the last action wins; it hides itself after 8 seconds
let undoTimer = null;

function showUndo(message, onUndo) {
  const bar = document.getElementById("undo-bar");
  bar.querySelector(".undo-text").textContent = message;
  bar.hidden = false;
  bar.querySelector(".undo-btn").onclick = async () => {
    hideUndo();
    await onUndo();
  };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(hideUndo, 8000);
}

function hideUndo() {
  document.getElementById("undo-bar").hidden = true;
  clearTimeout(undoTimer);
}

function planBlockHTML(goal) {
  if (!goal.plan) {
    const dayOptions = WEEKDAY_NAMES.map((name, i) => `<option value="${i}">${name}</option>`).join("");
    return `
      <details class="plan">
        <summary>set up a saving plan</summary>
        <form class="plan-form">
          <select class="plan-frequency">
            <option value="weekly">every week</option>
            <option value="payday">every payday</option>
          </select>
          <select class="plan-weekday">${dayOptions}</select>
          <input class="plan-amount" type="number" min="0.01" step="0.01" placeholder="amount each time" required>
          <button type="submit">save plan</button>
        </form>
      </details>
    `;
  }

  const status = planStatus(goal.plan, goal.deposits);
  const statusClass = status.isBehind ? "plan-status nudge" : "plan-status";
  return `
    <div class="plan">
      <p class="plan-line">saving ${describePlan(goal.plan)}</p>
      <p class="${statusClass}">${nudgeText(status, goal.plan)}</p>
      <button class="link-button" data-action="remove-plan" type="button">stop plan</button>
    </div>
  `;
}

// the ledger for one goal: filterable history with notes, edit, and delete (with undo)
function buildLedger(goal) {
  const wrap = document.createElement("details");
  wrap.className = "ledger";
  wrap.open = true;

  if (!ledgerFilters[goal.id]) ledgerFilters[goal.id] = { from: "", to: "" };
  const filter = ledgerFilters[goal.id];

  wrap.innerHTML = `
    <summary>history (${goal.deposits.length})</summary>
    <div class="ledger-filters">
      <label>from <input class="f-from" type="date" value="${filter.from}"></label>
      <label>to <input class="f-to" type="date" value="${filter.to}"></label>
      <button class="link-button f-clear" type="button">clear</button>
    </div>
    <p class="tagline ledger-total"></p>
    <ul class="ledger-list"></ul>
  `;

  const fromEl = wrap.querySelector(".f-from");
  const toEl = wrap.querySelector(".f-to");
  const totalEl = wrap.querySelector(".ledger-total");
  const list = wrap.querySelector(".ledger-list");

  const drawRows = () => {
    list.innerHTML = "";
    const f = ledgerFilters[goal.id];
    const all = withRunningTotal(goal.deposits);
    const shown = filterDeposits(all, f.from, f.to).reverse();
    const inView = shown.reduce((sum, d) => sum + d.amount, 0);
    totalEl.textContent = shown.length
      ? `${shown.length} deposit${shown.length === 1 ? "" : "s"} in view, ${formatMoney(inView)} total`
      : "no deposits in this range";
    shown.forEach((d) => {
      list.appendChild(d.id === editingDepositId ? editRow(d) : ledgerRow(d));
    });
  };

  const ledgerRow = (d) => {
    const li = document.createElement("li");
    li.className = "ledger-row";
    li.innerHTML = `
      <span class="when"></span>
      <span class="note"></span>
      <span class="amt">+${formatMoney(d.amount)}</span>
      <span class="running">= ${formatMoney(d.running)}</span>
      <span class="row-actions">
        <button class="link-button" data-a="edit" type="button">edit</button>
        <button class="link-button danger" data-a="delete" type="button">delete</button>
      </span>
    `;
    li.querySelector(".when").textContent = formatWhen(d.date);
    li.querySelector(".note").textContent = d.note || "no note";
    if (!d.note) li.querySelector(".note").classList.add("muted");

    li.querySelector('[data-a="edit"]').addEventListener("click", () => {
      editingDepositId = d.id;
      drawRows();
    });

    li.querySelector('[data-a="delete"]').addEventListener("click", async () => {
      const { error } = await db.from("deposits").delete().eq("id", d.id);
      if (error) return console.error(error);
      if (editingDepositId === d.id) editingDepositId = null;
      await loadGoals();
      showUndo(`deleted +${formatMoney(d.amount)}`, async () => {
        const { error: undoError } = await db.from("deposits").insert({
          id: d.id,
          goal_id: goal.id,
          amount: d.amount,
          note: d.note,
          created_at: d.date,
        });
        if (undoError) return console.error(undoError);
        await loadGoals();
      });
    });

    return li;
  };

  const editRow = (d) => {
    const li = document.createElement("li");
    li.className = "ledger-row ledger-edit";
    li.innerHTML = `
      <form class="edit-form">
        <input class="e-when" type="datetime-local" value="${toDateTimeInput(d.date)}" required>
        <input class="e-amount" type="number" min="0.01" step="0.01" value="${d.amount}" required>
        <input class="e-note" type="text" maxlength="140" placeholder="note (optional)" value="">
        <button type="submit">save</button>
        <button class="link-button e-cancel" type="button">cancel</button>
      </form>
    `;
    li.querySelector(".e-note").value = d.note || "";

    li.querySelector(".e-cancel").addEventListener("click", () => {
      editingDepositId = null;
      drawRows();
    });

    li.querySelector(".edit-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const amount = parseFloat(li.querySelector(".e-amount").value);
      if (!amount || amount <= 0) return;
      const changes = {
        amount,
        note: li.querySelector(".e-note").value.trim(),
        created_at: fromDateTimeInput(li.querySelector(".e-when").value),
      };
      const { error } = await db.from("deposits").update(changes).eq("id", d.id);
      if (error) return console.error(error);
      editingDepositId = null;
      await loadGoals();
      showUndo("edit saved", async () => {
        const { error: undoError } = await db.from("deposits").update({
          amount: d.amount,
          note: d.note,
          created_at: d.date,
        }).eq("id", d.id);
        if (undoError) return console.error(undoError);
        await loadGoals();
      });
    });

    return li;
  };

  fromEl.addEventListener("change", () => {
    ledgerFilters[goal.id].from = fromEl.value;
    drawRows();
  });
  toEl.addEventListener("change", () => {
    ledgerFilters[goal.id].to = toEl.value;
    drawRows();
  });
  wrap.querySelector(".f-clear").addEventListener("click", () => {
    ledgerFilters[goal.id] = { from: "", to: "" };
    fromEl.value = "";
    toEl.value = "";
    drawRows();
  });

  drawRows();
  return wrap;
}

// the target date and pace for one goal: days left, what it takes per day, week, and month,
// and whether the savings are ahead of or behind a straight line to the date
function buildPace(goal) {
  const wrap = document.createElement("details");
  wrap.className = "pace";
  const saved = totalSaved(goal);
  const status = paceStatus(goal, saved);
  wrap.open = Boolean(status);

  let body;
  if (!status) {
    body = '<p class="tagline">no target date yet. pick one and the pace shows up here.</p>';
  } else if (status.passed) {
    body = `<p class="plan-status ${status.state === "missed" ? "nudge" : ""}">${status.line}</p>`;
  } else {
    body = `
      <p class="plan-line">due ${parseDayInput(goal.deadline).toLocaleDateString()} · ${status.daysLeft} day${status.daysLeft === 1 ? "" : "s"} left</p>
      <ul class="pace-rates">
        <li><span>per day</span><strong>${planMoney(status.perDay)}</strong></li>
        <li><span>per week</span><strong>${planMoney(status.perWeek)}</strong></li>
        <li><span>per month</span><strong>${planMoney(status.perMonth)}</strong></li>
      </ul>
      <p class="plan-status ${status.state === "behind" ? "nudge" : ""}">${status.line}</p>
    `;
  }

  wrap.innerHTML = `
    <summary>target date and pace</summary>
    ${body}
    <form class="pace-form">
      <input class="p-date" type="date" value="${goal.deadline || ""}" required>
      <button type="submit">${goal.deadline ? "change date" : "set date"}</button>
      ${goal.deadline ? '<button class="link-button p-clear" type="button">clear</button>' : ""}
    </form>
  `;

  wrap.querySelector(".pace-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const value = wrap.querySelector(".p-date").value;
    if (!value) return;
    const { error } = await db.from("goals").update({ deadline: value }).eq("id", goal.id);
    if (error) return console.error(error);
    await loadGoals();
  });

  const clearBtn = wrap.querySelector(".p-clear");
  if (clearBtn) {
    clearBtn.addEventListener("click", async () => {
      const { error } = await db.from("goals").update({ deadline: null }).eq("id", goal.id);
      if (error) return console.error(error);
      await loadGoals();
    });
  }

  return wrap;
}

function render() {
  const container = document.getElementById("goals");
  container.innerHTML = "";
  container.appendChild(soundToggleButton());

  if (goals.length === 0) {
    container.innerHTML = '<p class="tagline">no goals yet. add one above.</p>';
    return;
  }

  const behindCount = goals.filter((g) => g.plan && planStatus(g.plan, g.deposits).isBehind).length;
  if (behindCount > 0) {
    const banner = document.createElement("p");
    banner.className = "nudge-banner";
    banner.textContent = `heads up: ${behindCount} ${behindCount === 1 ? "goal is" : "goals are"} behind plan. no cap, catch up when you can.`;
    container.appendChild(banner);
  }

  goals.forEach((goal) => {
    const saved = totalSaved(goal);
    const rawPercent = (saved / goal.target) * 100;
    const percent = Math.min(100, rawPercent);
    const hitGoal = rawPercent >= 100;

    const el = document.createElement("article");
    el.className = "goal";
    el.innerHTML = `
      <header>
        <strong></strong>
        <button class="delete" data-action="delete-goal">remove</button>
      </header>
      <div class="bar"><div class="bar-fill" style="width: ${percent}%"></div></div>
      <p class="percent-line">${formatMoney(saved)} / ${formatMoney(goal.target)}</p>
      <p class="big-percent">${rawPercent.toFixed(1)}%</p>
      ${planBlockHTML(goal)}
      <div class="pace-slot"></div>
      <form class="deposit-form">
        <input class="d-amount" type="number" min="0.01" step="0.01" placeholder="deposit amount" required>
        <input class="d-note" type="text" maxlength="140" placeholder="note (optional)">
        <button type="submit">deposit</button>
      </form>
      <div class="ledger-slot"></div>
    `;

    el.querySelector("strong").textContent = `${goal.emoji} ${goal.name}`;

    const fill = el.querySelector(".bar-fill");
    if (hitGoal) {
      fill.style.background = "var(--done)";
      el.querySelector(".big-percent").textContent = "goal hit";
      el.querySelector(".big-percent").style.color = "var(--done)";
    }

    el.querySelector(".pace-slot").appendChild(buildPace(goal));
    el.querySelector(".ledger-slot").appendChild(buildLedger(goal));

    el.querySelector('[data-action="delete-goal"]').addEventListener("click", async () => {
      const { error } = await db.from("goals").delete().eq("id", goal.id);
      if (error) return console.error(error);
      await loadGoals();
    });

    const removePlanBtn = el.querySelector('[data-action="remove-plan"]');
    if (removePlanBtn) {
      removePlanBtn.addEventListener("click", async () => {
        const { error } = await db.from("schedules").delete().eq("goal_id", goal.id);
        if (error) return console.error(error);
        await loadGoals();
      });
    }

    const planForm = el.querySelector(".plan-form");
    if (planForm) {
      const frequencySelect = planForm.querySelector(".plan-frequency");
      const weekdaySelect = planForm.querySelector(".plan-weekday");
      const syncWeekday = () => {
        weekdaySelect.hidden = frequencySelect.value !== "weekly";
      };
      frequencySelect.addEventListener("change", syncWeekday);
      syncWeekday();

      planForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const amount = parseFloat(planForm.querySelector(".plan-amount").value);
        if (!amount || amount <= 0) return;
        const frequency = frequencySelect.value;
        const row = {
          goal_id: goal.id,
          frequency,
          weekday: frequency === "weekly" ? Number(weekdaySelect.value) : null,
          amount,
          // the plan starts counting from the moment it is saved
          created_at: new Date().toISOString(),
        };
        const { error } = await db.from("schedules").upsert(row, { onConflict: "goal_id" });
        if (error) return console.error(error);
        await loadGoals();
      });
    }

    el.querySelector(".deposit-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const amount = parseFloat(el.querySelector(".d-amount").value);
      const note = el.querySelector(".d-note").value.trim();
      if (!amount || amount <= 0) return;
      const { error } = await db.from("deposits").insert({ goal_id: goal.id, amount, note });
      if (error) return console.error(error);
      await loadGoals();
    });

    container.appendChild(el);
  });

  // celebrate any goal that just reached its target
  checkCelebrations(
    goals
      .filter((g) => totalSaved(g) >= g.target)
      .map((g) => ({ id: g.id, name: g.name }))
  );
}

document.getElementById("goal-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const emoji = document.getElementById("goal-emoji").value.trim() || "🎯";
  const name = document.getElementById("goal-name").value.trim();
  const target = parseFloat(document.getElementById("goal-target").value);
  if (!name || !target || target <= 0) return;

  const deadline = document.getElementById("goal-deadline").value || null;
  const { error } = await db.from("goals").insert({ name, target, emoji, deadline });
  if (error) return console.error(error);
  e.target.reset();
  document.getElementById("goal-emoji").value = "🎯";
  await loadGoals();
});

loadGoals();
