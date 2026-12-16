// deadline pace: how much a goal needs per day, week, or month to hit its target date,
// and whether the savings are ahead of or behind a straight-line pace from start to deadline.
// pure functions only. script.js does the supabase calls and the rendering.

const PACE_DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_PER_MONTH = 30.44;

// the deadline day counts in full, so the window closes at the start of the day after it
function paceEnd(deadline) {
  const d = parseDayInput(deadline);
  d.setDate(d.getDate() + 1);
  return d;
}

// goal: { target, created_at, deadline }, saved: total deposited so far
// returns null when there is no usable deadline
function paceStatus(goal, saved, now = new Date()) {
  if (!goal.deadline) return null;
  const start = ledgerDay(goal.created_at);
  const end = paceEnd(goal.deadline);
  const total = end - start;
  if (total <= 0) return null;

  const target = Number(goal.target);
  const remaining = Math.max(0, target - saved);
  const elapsed = Math.min(Math.max(now - start, 0), total);
  const expected = target * (elapsed / total);
  const ahead = saved - expected;
  const passed = now >= end;
  const daysLeft = passed ? 0 : Math.max(1, Math.ceil((end - now) / PACE_DAY_MS));

  let state;
  let line;
  if (passed) {
    state = saved >= target ? "hit" : "missed";
    line = state === "hit"
      ? "hit by the deadline. nice."
      : `deadline passed, ${planMoney(remaining)} short.`;
  } else if (remaining <= 0) {
    state = "hit";
    line = "goal already hit. the deadline can wait.";
  } else if (ahead >= -0.005) {
    state = "ahead";
    line = `ahead of pace by ${planMoney(ahead)}. keep it up.`;
  } else {
    state = "behind";
    line = `behind pace by ${planMoney(-ahead)}. catch up a little each time and it closes.`;
  }

  return {
    passed,
    state,
    line,
    daysLeft,
    remaining,
    expected,
    ahead,
    perDay: daysLeft ? remaining / daysLeft : 0,
    perWeek: daysLeft ? remaining / (daysLeft / 7) : 0,
    perMonth: daysLeft ? remaining / (daysLeft / DAYS_PER_MONTH) : 0,
  };
}
