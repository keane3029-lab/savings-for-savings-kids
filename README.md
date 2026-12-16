# savings-for-savings

Savings for Savings: a savings tracker for savings. make a goal, log deposits, and watch the bar fill up.

live site: https://savings-for-savings.vercel.app

## Features

- **Savings goals**: give each goal a name, an emoji, and a target amount.
- **Deposit log**: log each deposit under a goal. the log stays with the goal.
- **Progress bar**: each goal shows a bar and a percentage that fills as deposits add up.
- **Done state**: a goal that reaches 100% is marked gold.
- **Ledger**: each goal has a history with timestamps and notes. filter by date, edit a deposit, or delete one and undo it right away.
- **Target date and pace**: give a goal a target date and the goals page shows how much it takes per day, week, or month, and whether you are ahead of or behind a straight line to that date.
- **Saving plans**: set a fixed amount every week or every payday for a goal. the goals page checks your deposits against the plan and nudges you gently when you fall behind.
- **Dashboard**: totals across all goals, including how many have been hit.
- **Sign in**: email and password accounts so goals follow you across devices. sign up does not require email confirmation.

## Stack

- plain html, js, and css. no framework.
- [supabase](https://supabase.com) for the database and sign in.
- deployed on [vercel](https://vercel.com) from the `main` branch.

## Pages

- `index.html`: home
- `goals.html`: make goals, log deposits, and set saving plans
- `dashboard.html`: totals across goals
- `login.html`: sign in or sign up
- `secret.html`: sign-in gated page
- `about.html`: about the site
- `report.html`: how to report a bug

## Setup

1. copy `config.example.js` to `config.js` and fill in your supabase URL and anon key.
2. run `supabase/schema.sql` in your supabase project. run `supabase/add-emoji.sql` too if you want the emoji field.
   run `supabase/add-schedules.sql` too for saving plans.
   run `supabase/add-ledger.sql` too for deposit notes and editing.
   run `supabase/add-deadline.sql` too for target dates.
3. open `index.html` in a browser, or serve the folder with any static file server.

## Reporting a bug

open an issue on this repo, or use the report page on the site. include the page you were on, what you did, what you expected, and what happened. do not put passwords or account details in an issue.

## License

Apache License 2.0. see [LICENSE](LICENSE).
