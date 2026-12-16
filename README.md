# savings-for-savings-kids

Savings for Savings, kids version: a savings tracker for kids, set up and watched over by a parent. make a goal, log deposits, and watch the bar fill up.

this is a fork of [savings-for-savings](https://github.com/keane3029-lab/savings-for-savings), the adult version. it has its own database and its own accounts.

live site: https://savings-for-savings-kids.duckdns.app (not live yet)

## Features

- **Savings goals**: give each goal a name, an emoji, and a target amount.
- **Deposit log**: log each deposit under a goal. the log stays with the goal.
- **Progress bar**: each goal shows a bar and a percentage that fills as deposits add up.
- **Done state**: a goal that reaches 100% is marked gold.
- **Ledger**: each goal has a history with timestamps and notes. filter by date, edit a deposit, or delete one and undo it right away.
- **Target date and pace**: give a goal a target date and the goals page shows how much it takes per day, week, or month.
- **Saving plans**: set a fixed amount every week or every payday for a goal. the goals page checks deposits against the plan.
- **Dashboard**: totals across all goals, including how many have been hit.
- **Parent-owned accounts**: a signed-in account owns its goals. nobody else can see or change them, and the site does not work without signing in.

## Privacy

- this site stores a child's savings goals and deposits, so keep it small: a nickname instead of a full name, and only what the goal needs.
- the account owner is the parent. the child should not need their own email or password.
- every table uses row level security so a row is only readable and writable by the account that owns it. the public (signed-out) role has no access.
- email confirmation is required for new accounts.
- collecting a minor's personal information in the philippines falls under the data privacy act (RA 10173). parental consent and the right to ask for data deletion apply.

## Stack

- plain html, js, and css. no framework.
- [supabase](https://supabase.com) for the database and sign in, in a separate project from the adult site.
- deployed on [vercel](https://vercel.com) from the `main` branch once it is ready.

## Pages

- `index.html`: home
- `goals.html`: make goals, log deposits, and set saving plans
- `dashboard.html`: totals across goals
- `login.html`: sign in or sign up
- `secret.html`: sign-in gated page
- `about.html`: about the site
- `report.html`: how to report a bug

## Setup

1. copy `config.example.js` to `config.js` and fill in your supabase URL and publishable key. `config.js` is gitignored and stays on your machine.
2. on a fresh supabase project, run `supabase/schema.sql` first. it sets up the tables and the row level security rules.
   then run `supabase/add-emoji.sql` for the emoji field.
   run `supabase/add-schedules.sql` for saving plans.
   run `supabase/add-ledger.sql` for deposit notes and editing.
   run `supabase/add-deadline.sql` for target dates.
   do not run the adult project's open-policy files on this project.
3. in supabase auth settings, turn on email confirmation.
4. open `index.html` in a browser, or serve the folder with any static file server.

## Reporting a bug

open an issue on this repo, or use the report page on the site. include the page you were on, what you did, what you expected, and what happened. do not put passwords or account details in an issue.

## License

Apache License 2.0. see [LICENSE](LICENSE).
