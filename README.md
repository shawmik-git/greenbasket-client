# GreenBasket

A smart grocery marketplace and delivery system. Customers shop across local stores, store managers run their
inventory and orders, and administrators oversee the platform.

Live site: https://greenbasket-client-red.vercel.app

## Key features
- Three-slide animated home page, offers, featured products and FAQ
- Shop with search, category/store/price/stock/sale filters, sorting and pagination
- Cart, delivery form, Cash on Delivery and SSLCommerz checkout, order tracking and cancellation
- Separate customer, store manager and admin dashboards with live statistics and charts
- "Basil", a Gemini-powered grocery assistant
- Email/password and Google sign-in, password reset
- Skeleton loaders, empty states, 404 and error pages; responsive layout

## npm packages
react, react-dom, react-router-dom, motion, vite, @vitejs/plugin-react

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```

## Deploy
Import into Vercel (or Netlify), set `VITE_API_URL` to the API URL and optionally `VITE_GOOGLE_CLIENT_ID`,
then deploy. SPA rewrites are included (`vercel.json`, `public/_redirects`), so reloading any route works.
