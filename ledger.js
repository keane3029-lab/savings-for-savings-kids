// deposit ledger helpers: running totals, date filters, and date/time input values.
// pure functions only. script.js does the supabase calls and the rendering.

function ledgerDay(value) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

// "YYYY-MM-DD" from a date input -> local midnight, or null if empty
function parseDayInput(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatWhen(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// the value a datetime-local input wants, in local time
function toDateTimeInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// back from a datetime-local value to an ISO timestamp for supabase
function fromDateTimeInput(value) {
  return new Date(value).toISOString();
}

// deposits sorted oldest first, each with the running total up to and including it
function withRunningTotal(deposits) {
  const sorted = deposits.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  let total = 0;
  return sorted.map((d) => {
    total += d.amount;
    return { ...d, running: total };
  });
}

// keep deposits whose local day falls between from and to (both inclusive, both optional)
function filterDeposits(deposits, from, to) {
  const start = parseDayInput(from);
  const end = parseDayInput(to);
  return deposits.filter((d) => {
    const day = ledgerDay(d.date);
    if (start && day < start) return false;
    if (end && day > end) return false;
    return true;
  });
}
