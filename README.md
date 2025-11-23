This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Stripe + UPI (Google Pay) demo

This project includes a minimal UPI/Google Pay flow backed by Stripe. Basic flow:

- User enters UPI ID and amount and clicks the Google Pay button.
- The app creates a Stripe PaymentIntent and an order record.
- The server returns a UPI deep link (upi://...) which opens the Google Pay app on Android with the UPI ID and amount prefilled.
- When Stripe delivers a `payment_intent.succeeded` webhook the order is marked paid and the UI updates automatically.

Local webhook testing:

1. Install the Stripe CLI and run:

```powershell
stripe listen --forward-to http://localhost:3000/api/webhook
```

2. Copy the webhook signing secret printed by the CLI and add it to `.env.local` as `STRIPE_WEBHOOK_SECRET=whsec_...`.

3. Start your app:

```powershell
npm install
npm run dev
```

Notes and caveats:

- Ensure your Stripe account can accept UPI payments and your keys are set in `.env.local`.
- This demo persists orders to `payments.json` in the project root — it's intentionally simple for development.
- On some platforms the UPI deep-link may open in a browser instead of directly in Google Pay; behavior depends on device and installed apps.
