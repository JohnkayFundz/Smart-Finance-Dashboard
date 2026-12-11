# Smart Finance Dashboard

A responsive personal finance dashboard built with HTML, CSS and vanilla JavaScript. Track income and expenses, plan category budgets, review cash flow and export transaction data.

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
- Browser-local persistence with optional private Supabase account and cloud backup.\n- Automatic cloud sync after changes, when the app regains focus, and while the app is open; manual sync remains available.\n- Deletion tombstones prevent deleted transactions, recurring schedules and budgets from reappearing during later syncs.

## Run locally
1. Clone this repository.
2. Open `index.html` in a modern browser, or serve the folder with any static HTTP server.
3. Add transactions and budgets. Data is stored in this browser using localStorage.

## Privacy and data
Records remain in the browser profile on the device where they were entered. Clearing browser site data or changing browsers/devices can remove or make records unavailable. Export JSON backups regularly. Restoring a backup replaces the current browser records after confirmation. Recurring schedules are processed when the app is opened; this static app does not run background jobs while closed. Data remains browser-local and there is no encrypted cloud backup or multi-device synchronization.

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
