import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createOrder } from '../../../lib/orders';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const upi: string = (body.upi || '').trim();
    const amount = Number(body.amount) || 10; // INR
    const amountPaise = Math.round(amount * 100);

    // Stripe requires a minimum amount (roughly $0.50 USD). For INR, amounts
    // smaller than ~₹50 will convert below that threshold and cause an error.
    // Enforce a sensible minimum to avoid the API error.
    const MIN_INR = 50; // ₹50
    if (amount < MIN_INR) {
      return NextResponse.json(
        { error: `Amount must be at least ₹${MIN_INR}. ${amount} converts to less than $0.50.` },
        { status: 400 }
      );
    }

    if (!upi) {
      return NextResponse.json({ error: 'UPI ID required' }, { status: 400 });
    }

    const orderId = `ord_${Date.now()}`;

    // Create a Stripe PaymentIntent for record-keeping. Upstream UPI deep-link flow
    // may be completed outside Stripe; webhooks from Stripe (if used) will mark paid.
    // Create a PaymentIntent without forcing a specific payment method type.
    // Some Stripe accounts may not have UPI enabled and specifying
    // `payment_method_types: ['upi']` will cause an error. Omitting the
    // field lets Stripe decide available methods for the account.
    const pi = await stripe.paymentIntents.create({
      amount: amountPaise,
      currency: 'inr',
      description: `UPI payment for ${orderId}`,
      metadata: { orderId, upi },
      // do not confirm here; we use the deep-link flow
    });

    await createOrder({ id: orderId, upi, amount: amountPaise, currency: 'INR', paymentIntentId: pi.id });

    // Build a UPI deep link which most Android devices (Google Pay installed) will open.
    // pa = payee address (VPA)
    // pn = payee name
    // am = amount
    const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent('isstripe')}&am=${encodeURIComponent(
      amount.toString()
    )}&cu=INR&tn=${encodeURIComponent(orderId)}`;

    return NextResponse.json({ orderId, paymentIntentId: pi.id, upiDeepLink });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: String(err.message || err) }, { status: 500 });
  }
}
