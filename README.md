# Smart Finance Dashboard

A responsive personal finance dashboard built with HTML, CSS and vanilla JavaScript. Track income and expenses, plan category budgets, review cash flow and export transaction data.

## Features
- Financial overview: balance, total income, expenses and current-month net cash flow.
- Transaction management: add, edit, delete, search and filter income/expenses.
- Category-based spending breakdown and six-month cash-flow charts.
- Monthly category budgets with progress and overspending indicators.
- CSV export for transaction records.
- Light and dark themes.
- Responsive desktop, tablet and mobile layouts.
- Browser-local persistence. No account or backend is required.

## Run locally
1. Clone this repository.
2. Open `index.html` in a modern browser, or serve the folder with any static HTTP server.
3. Add transactions and budgets. Data is stored in this browser using localStorage.

## Privacy and data
Records remain in the browser profile on the device where they were entered. Clearing browser site data or changing browsers/devices can remove or make records unavailable. Export CSV backups regularly. This application does not provide encrypted cloud backup or multi-device synchronization.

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
