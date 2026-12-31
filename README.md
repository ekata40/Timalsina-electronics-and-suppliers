# Timalsina Electronics storefront

A responsive multi-product Cash on Delivery storefront built with Next.js App Router, TypeScript and Tailwind CSS. Product listings are starter examples so you can replace names, prices, descriptions and imagery as your catalogue is finalized.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local` and fill in the credentials listed below.
3. Install dependencies with `npm install`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

Product cards, categories, brand lists and prices are edited in `lib/products.ts`. The catalogue now includes the product types and brands supplied by the store. Single-door LG fridge models and their photos have been added from the supplied files. Fridge prices and original prices shown come from the supplied Word document; other category prices remain sample values until you provide them. Discounted prices show the current price, struck-through original price, and discount percentage on the product card, checkout, thank-you page, and emails. Product illustrations for the remaining categories are placeholders.

## Order flow

The storefront links each product to `/checkout` with its product ID and quantity. Checkout collects customer information and shows the selected item, unit price and calculated total. `POST /api/order` validates the customer fields and looks up the product and price on the server, creates an order ID, appends the order to Google Sheets, then sends the business and customer HTML emails. A successful response takes the customer to `/thank-you` with the order summary. A failed sheet submission or email delivery returns an error and checkout stays open. If email fails after the sheet append, the order is saved and the API clearly reports that the emails could not be sent; check server logs before asking the customer to submit again.

## Google Spreadsheet setup

1. Create a Google Sheet and add a tab named `Orders` (or set a different `GOOGLE_SHEET_TAB_NAME`).
2. Add these column headings to row 1, in this order: `Order ID`, `Date & Time`, `Customer Name`, `Phone Number`, `Email Address`, `Exact Location`, `Product Name`, `Quantity`, `Price Per Piece`, `Total Price`, `Payment Method`, `Order Status`, `Notes`.
3. Select the header row and use **Data → Create a filter** to filter and sort orders.
4. Select the cells in the Order Status column below the header, then use **Data → Data validation → Dropdown**. Add `New Order`, `Order Confirmed`, `Order Ongoing`, `Delivered`, and `Cancelled` as options.
5. In Google Cloud Console, create or select a project, enable the Google Sheets API, and create a service account. Create a JSON key for that account and keep it private.
6. Copy the spreadsheet ID from the URL: the value between `/spreadsheets/d/` and `/edit`.
7. Share the spreadsheet with the service account's `client_email` address as an Editor. The private key does not grant sheet access until this share is made.
8. Set `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_TAB_NAME`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` in `.env.local` or your Vercel project environment. For the private key, paste the key value including its `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines. The API converts escaped `\\n` line breaks as well.

## Email setup

The order notification recipient is set to `timalsinaelectronic2010@gmail.com` by default and can be changed with `BUSINESS_EMAIL`. Configure an SMTP account, then set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`. For Gmail SMTP, use an app password on an account with two-step verification; do not use your regular Gmail password. Set `EMAIL_FROM` to the authenticated sender address and `BRAND_NAME` to the desired store name. Credentials remain server-side. `EMAIL_SERVICE_API_KEY` is included for future provider changes; this starter implementation uses SMTP.

## Environment variables

- `NEXT_PUBLIC_SITE_URL`: public site URL, such as `https://your-domain.com`.
- `BUSINESS_EMAIL`: destination for new order alerts.
- `EMAIL_FROM`: authenticated sender address shown to customers.
- `BRAND_NAME`: name in the storefront emails.
- `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_TAB_NAME`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`: spreadsheet access.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`: SMTP connection and authentication.
- `EMAIL_SERVICE_API_KEY`: reserved for an email API provider; unused by the SMTP implementation.
- `FRONTEND_URL`: reserved for a separate backend deployment; same-origin Next.js API routes do not need CORS configuration.

Never commit `.env.local` or put server credentials in `NEXT_PUBLIC_` variables.

## Confirming order submission

After credentials are configured, place a test order with a reachable email address. Confirm that a row appears in the `Orders` tab, the business inbox receives the order alert, the test inbox receives the customer email, and the browser opens the thank-you page with the order ID. If any integration fails, inspect the server or Vercel function logs. The API validates prices against `lib/products.ts` to prevent client-side price changes.

## Deploy on Vercel

1. Push the project to a Git provider and import it in Vercel.
2. Add each required variable under **Project Settings → Environment Variables** for the appropriate environments. Store the Google private key as a protected secret.
3. Deploy using the defaults; Vercel detects Next.js and builds the App Router API route as a Node.js function.
4. Add your production URL to `NEXT_PUBLIC_SITE_URL` and `FRONTEND_URL`, then redeploy after changing environment variables.
5. Submit a test order and verify the spreadsheet row and both emails in Vercel logs and inboxes.

## Editing product information

Edit the `products` array in `lib/products.ts`. Each product has a unique `id`, `name`, `category`, `brands`, optional `price`, optional `oldPrice`, `description`, and optional image paths or icon/color placeholder. Replace the sample prices before taking live orders. A product without a price stays visible but cannot be submitted at checkout until its price is set. The landing page currently has no reel section because no reel links have been provided.
