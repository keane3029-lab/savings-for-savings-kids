// saving plans: a recurring amount per goal (every week, or every payday),
// plus a gentle check on whether the deposits are keeping up with it.
// pure helpers only. script.js does the supabase calls and the rendering.

const WEEKDAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function planMoney(n) {
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function startOfDay(value) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

function lastDayOfMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

// payday means the 15th and the last day of the month
function isDueDay(plan, day) {
  if (plan.frequency === "weekly") return day.getDay() === Number(plan.weekday);
  return day.getDate() === 15 || day.getDate() === lastDayOfMonth(day.getFullYear(), day.getMonth());
}

// due dates after the day the plan was made, up to and including today
function dueDatesSoFar(plan, today = new Date()) {
  const end = startOfDay(today);
  const first = startOfDay(plan.created_at);
  first.setDate(first.getDate() + 1);
  const dates = [];
  for (let d = new Date(first); d <= end; d.setDate(d.getDate() + 1)) {
    if (isDueDay(plan, d)) dates.push(new Date(d));
  }
  return dates;
}

// the next due date from today on (today counts if it is one)
function nextDueDate(plan, today = new Date()) {
  const d = startOfDay(today);
  for (let i = 0; i < 400; i++) {
    if (isDueDay(plan, d)) return new Date(d);
    d.setDate(d.getDate() + 1);
  }
  return null;
}

function describePlan(plan) {
  const amount = planMoney(plan.amount);
  if (plan.frequency === "weekly") {
    return `${amount} every ${WEEKDAY_NAMES[Number(plan.weekday)]}`;
  }
  return `${amount} every payday (the 15th and month end)`;
}

// deposits: [{ amount, date }] for this goal
// returns how much the plan expected so far, how much was actually put in, and the gap
function planStatus(plan, deposits, today = new Date()) {
  const due = dueDatesSoFar(plan, today);
  const amount = Number(plan.amount);
  const expected = due.length * amount;
  const since = new Date(plan.created_at);
  const paid = deposits
    .filter((d) => new Date(d.date) >= since)
    .reduce((sum, d) => sum + Number(d.amount), 0);
  const behind = Math.max(0, expected - paid);
  return {
    dueCount: due.length,
    expected,
    paid,
    behind,
    isBehind: behind > 0.005,
    next: nextDueDate(plan, today),
  };
}

// the nudge text. gentle on purpose: no guilt, just the next step
function nudgeText(status, plan) {
  if (status.dueCount === 0) {
    return `first payment is due ${status.next.toLocaleDateString()}. you got this.`;
  }
  if (status.isBehind) {
    return `you are ${planMoney(status.behind)} behind your plan. no stress, log a deposit when you can and you are back on track.`;
  }
  return `on track. next one is ${status.next.toLocaleDateString()}.`;
}
