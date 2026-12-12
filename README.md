# Smart Finance Dashboard

A responsive personal finance dashboard built with HTML, CSS and vanilla JavaScript. Track income and expenses, plan category budgets, review cash flow and export transaction data.

## Live demo

- **Public app:** https://smart-finance-dashboard-git-main-deejayjohnkay-1047s-projects.vercel.app/
- **Portfolio:** https://johnkay-fundz-showcase.vercel.app/
- **Source code:** https://github.com/JohnkayFundz/Smart-Finance-Dashboard

The public Vercel deployment is intended to open without a Vercel account. Financial records are personal data: the app starts with an empty workspace, and any records entered in a browser are stored locally unless the user signs in and enables private cloud sync.

## Features
- Financial overview: balance, total income, expenses and current-month net cash flow.
- Transaction management: add, edit, delete, search and filter income/expenses.
- Category-based spending breakdown and six-month cash-flow charts.
- Monthly category budgets with progress and overspending indicators.
- CSV export and validated JSON backup/restore for transactions, budgets and recurring schedules.
- Weekly and monthly recurring transactions, automatically posted when due on app open.
- Monthly insights: spending change, savings rate and top expense category.
- Automated utility tests for backup validation and recurring date calculations.
- Light and dark themes.
- Responsive desktop, tablet and mobile layouts.
- Browser-local persistence with optional private Supabase account and cloud backup.
- Automatic cloud sync after changes, when the app regains focus, and while the app is open; manual sync remains available.
- Deletion tombstones prevent deleted transactions, recurring schedules and budgets from reappearing during later syncs.
- Clear sync feedback includes the last successful sync time and keeps local records available when offline.

## Run locally
1. Clone this repository.
2. Open `index.html` in a modern browser, or serve the folder with any static HTTP server.
3. Add transactions and budgets. Data is stored in this browser using localStorage.

## Privacy and data
Records are stored locally in the browser. When you create an account and sign in, the app can also sync a private backup through Supabase; row-level security restricts each backup to its owner. The browser publishable key is safe for client use; no service-role key is included in the app. Changes sync after a short delay, when the app regains focus, and periodically while the page is visible. Sync requires an internet connection and an open app; it is not a background service while the browser is closed. When the same transaction or recurring ID exists on both devices, the current device version takes precedence; unique records are merged. Deletion markers prevent deleted items from returning, while allowing intentional re-additions. Export JSON backups regularly. Restoring a backup replaces current browser records after confirmation. Sign out to stop cloud synchronization on that device.

## Technology
- HTML5 and CSS3
- Vanilla JavaScript
- Chart.js 4 (loaded from jsDelivr CDN)
- Browser LocalStorage and Blob download APIs

## Deployment
This is a static site and can be hosted on GitHub Pages, Vercel or another static hosting provider. Configure the host to publish the repository root.

## License
MIT — see [LICENSE](LICENSE).

Built by John Kalumba.
