# FRESORA — Premium Organic Online Supermarket

*Fresh Food. Better Living.* — a complete e-commerce frontend (storefront + customer account + admin back office) in **Turkmen (default), Russian and English**, with prices in **TMT**.

## Run it

**Double-click `Open FRESORA.bat`.**

- With [Node.js](https://nodejs.org) installed (v20.19+): the first launch installs dependencies, then the dev server starts and the site opens at `http://localhost:5173`. Keep the console window open while using the site.
- Without Node.js: the launcher opens the prebuilt `dist/index.html` directly (no server needed).

Manual commands:

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Development server (`http://localhost:5173`) |
| `npm run build` | Type-check and build `dist/` (one self-contained `index.html` + `images/`) |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | TypeScript check only |

## Sign-in accounts (initial data)

| Role | Email | Password | Access |
|---|---|---|---|
| Administrator | `admin@fresora.tm` | `admin123` | Everything |
| Store manager | `manager@fresora.tm` | `manager123` | All except staff & settings |
| Operator | `staff@fresora.tm` | `staff123` | Dashboard, orders, delivery, inventory, products, reviews, customers |
| Courier | `dowlet@fresora.tm` | `courier123` | Orders, delivery |
| Customer | `aylar@mail.tm` | `customer123` | Account with orders, lists, points, addresses |

The back office is at `#/admin` (also linked as *Staff portal* in the footer). Role permissions are editable in **Admin → Staff & roles**.

## Features

- **Storefront:** home, shop with search, filters (category, price, brand, dietary, stock, sale), sorting and load-more, categories, product details, seasonal collections, best sellers, offers, recipes, cart, checkout, order confirmation, order tracking, about, contact, FAQ, wishlist, 404.
- **Shopping:** cart and wishlist persist across refreshes, coupons (`FRESH10`, `WELCOME15`, `FREEDEL`, `SAVE20`), zone-based delivery fees with a free-delivery threshold, live delivery time-slot capacity, cash / card on delivery / online card, loyalty-point redemption.
- **Special features:** freshness info (packed date, best-before, storage), smart shopping lists with repeat reminders and suggestions from order history, substitution suggestions for sold-out items plus a substitution preference at checkout, loyalty tiers, recipes with “add all ingredients to cart”.
- **Account:** registration and login, profile and password, addresses, order history and details (reorder, cancel), lists, loyalty, notifications.
- **Admin:** dashboard with charts built from live order data, products (create, edit, duplicate, delete, 3-language fields, image upload, library or URL), categories and brands, inventory with movement log, suppliers, orders (status workflow, courier assignment), customers, messages and subscribers, delivery schedule, zones and slots, payments, coupons, review moderation, sales reports with CSV export, staff and role permissions, settings.

**Payments are honest:** no payment provider is connected, so online card orders stay *Awaiting bank confirmation*. Only the card brand and last four digits are kept.

## Architecture

React 19 · TypeScript (strict) · Vite 8 · Tailwind CSS 4 · React Router 7 (hash routing) · Lucide icons.

```
src/
  components/   ui kit, layout (header, footer, mini-cart), product, order, admin, routing guards
  context/      Data, Auth (role-based), Cart, Wishlist, Toast providers
  data/         seed data: catalogue, recipes, FAQ, database seed (users, orders, suppliers…)
  features/     domain logic: catalogue search & substitutes, pricing & coupons, delivery slots, loyalty, analytics
  hooks/        shared hooks
  i18n/         tk.ts, ru.ts, en.ts — type-checked so all three languages have every key
  layouts/      StoreLayout, AccountLayout, AdminLayout
  pages/        storefront, account/, admin/
  services/     http client + domain services (catalog, order, auth, account, admin) and mockDb
  types/        domain model shared with the backend contract
  utils/        formatting (TMT, dates in 3 languages), validation, helpers
```

### Connecting the FastAPI + PostgreSQL backend

Every service method calls `request(method, path, body, mock)` in `src/services/http.ts`:

- `VITE_API_URL` **empty** (default): the mock implementation runs against `mockDb`, a localStorage-backed database seeded on first run.
- `VITE_API_URL=http://localhost:8000/api/v1` (copy `.env.example` to `.env`): the same methods send real HTTP requests with a Bearer token. The REST paths are already defined in each service, e.g. `POST /orders`, `PATCH /orders/{id}/status`, `PUT /products/{id}`, `POST /auth/login`.

Server-side checks expected from the backend (the mock already performs them): price and stock re-validation on order creation, coupon rules, slot capacity, status transitions, role permissions, and a payment-provider webhook to move online payments from `awaiting` to `paid`.

**Admin → Settings → Restore initial data** resets the browser's data to the original catalogue.

Product photography: [Unsplash](https://unsplash.com) (Unsplash License).
