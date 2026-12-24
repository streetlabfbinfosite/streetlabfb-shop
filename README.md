# StreetlabFb Shop

Your own version of streetlabfb.shop: the same look as your Big Cartel "Neat" theme, a Big Cartel-style admin dashboard, PayPal checkout (PayPal, Venmo, Pay Later, cards), and a sales tax setting.

## What's inside

**Storefront** (same layout, colors and fonts as your current shop)
- Scrolling "FREE SHIPPING" announcement bar, left sidebar with logo, cart total, Home / All products / Search / Contact
- Featured grid on the home page, All products page, search
- Product pages with option dropdowns (Color, Rail Color, Ramp Type…), photo gallery, your full descriptions
- Cart, checkout with shipping address, discount codes, live sales tax, PayPal buttons
- Order confirmation page, contact form
- Works on phones (slide-out menu)
- All 11 products are already loaded with your descriptions, prices and options. The old `/product/unnamed-product` link redirects to `/product/quarter-flat`.

**Admin dashboard** at `/admin`
- Dashboard: Visitors / Orders / Conversion / Net revenue chart with "compare to previous week" line, date ranges (7, 30, 90 days, 12 months), stat cards (visitors, orders, conversion rate, average order value, gross and net revenue), sales tax and shipping collected, top sellers with all-time views
- Orders: filter by Unshipped / Shipped / Refunded, search, order details, mark shipped with tracking, refunds through PayPal, private notes, packing slip, CSV export
- Products: add / edit / delete, photo upload and reordering, option groups with per-option price and stock, status (Active, Hidden, Sold out, Coming soon), Featured toggle, display order
- Discounts: percent off, dollar off, or free shipping codes with minimums, usage limits and dates
- Messages from the Contact page
- Settings
  - **General**: shop name, logo, announcement text, footer, Instagram/TikTok links, time zone
  - **Checkout & sales tax**: no tax, one rate for all US orders, or specific states with their own rates; option to tax shipping
  - **Shipping**: free, flat rate per order, or per item; optional free shipping over an amount
  - **Payments (PayPal)**: Sandbox/Live switch, Client ID and Secret, "Test connection" button
  - **Account**: change password, download a backup

## Run it on your computer

1. Install Node.js 18 or newer from https://nodejs.org
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```
3. Open http://localhost:3000 for the shop and http://localhost:3000/admin for the dashboard.
4. The first time, the terminal prints an **Admin setup code**. Enter it on the /admin page with the password you want.

On first start the shop copies your product photos and logo from Big Cartel into `data/uploads`, so they keep working after you close the Big Cartel shop. (Do this before you close it.)

## Settings you can put on your host (environment variables)

| Name | What it does |
|---|---|
| `PORT` | Port to run on (hosts usually set this for you) |
| `NODE_ENV` | Set to `production` when live |
| `DATA_DIR` | Folder for the database and uploaded photos. **Must be on a persistent disk** on your host |
| `SESSION_SECRET` | Any long random text; keeps you logged in to the admin |
| `ADMIN_PASSWORD` | Optional: sets the first admin password instead of using the setup code |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` / `PAYPAL_MODE` | Optional: PayPal keys (`live` or `sandbox`). If set, they override the dashboard |

## PayPal

1. Log in at https://developer.paypal.com with your PayPal **Business** account.
2. Apps & Credentials → Create App. Copy the Client ID and Secret.
3. Paste them into Admin → Settings → Payments, keep **Sandbox** selected, click **Test connection**.
4. Do a test purchase with a sandbox buyer account (Sandbox → Accounts on the PayPal developer site).
5. Switch to **Live** keys and mode when you're ready for real orders.

## Your data

Everything (products, orders, settings) is in `DATA_DIR/db.json`, photos in `DATA_DIR/uploads`. Back up that folder, or use Admin → Settings → Account → Download backup.

## Sales tax note

The shop adds sales tax at checkout using the rates you enter. It does not file or pay the tax for you. Check your state's tax agency for the right rates and where you need to collect.

## Color photos for options

Each option value can have its own photo (Products → edit → Options → "Photo for each option").
When a customer picks that option, the main product photo switches to it, and the cart shows it too.
The brick color photos (Red, Blue, Lime, Purple, Black) live in `public/variants/`.
