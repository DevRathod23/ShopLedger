# ShopLedger contributor notes

## Stack
- Node.js CommonJS app using Express 4 and body-parser.
- JSON persistence is implemented by `lib/store.js` with `data/db.json`.

## Module map
### routes/
- `routes/customers.js` — lists customers and settlements; records Khata settlements.
- `routes/orders.js` — lists, reads, creates, and cancels orders.
- `routes/products.js` — lists products and active coupons.
- `routes/reports.js` — serves dashboard, GST reconciliation, pricing preview, and admin export.
### lib/
- `lib/coupons.js` — normalizes, validates, calculates, and lists coupons.
- `lib/dates.js` — formats dates and normalizes date and fiscal-year keys.
- `lib/inventory.js` — finds products, computes sellable stock, checks/reserves/releases stock, and summarizes inventory.
- `lib/invoice.js` — calculates invoice figures and renders invoice HTML.
- `lib/ledger.js` — manages customer balances, Khata order debits/reversals, and settlements.
- `lib/orders.js` — adds, finds, lists, and cancels orders.
- `lib/pricing.js` — calculates subtotals, discounts, GST, and order totals.
- `lib/reports.js` — builds dashboard summaries and GST reconciliation rows.
- `lib/store.js` — reads/writes the JSON database and appends audit entries.
- `lib/tax.js` — resolves GST rates and splits tax into CGST/SGST.

## Commands
- Start the app: `npm start` (set `PORT` to override the default port).
- Run tests: `node --test` (`npm test` is a placeholder that exits with an error).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- A customer can buy exactly the remaining sellable quantity, never more.
- Cancelling an order returns its items to stock exactly once.
- Keep the fix within `lib/inventory.js` and `lib/orders.js` cancel logic.
