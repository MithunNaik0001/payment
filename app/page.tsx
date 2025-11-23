"use client";
import React, { useEffect, useState } from 'react';

type Order = {
  id: string;
  upi?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed';
  paymentIntentId?: string;
  createdAt: string;
};

export default function HomePage() {
  const [upi, setUpi] = useState('');
  const [amount, setAmount] = useState('50');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  async function fetchOrders() {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      setOrders(data || []);
    } catch (err) {
      // ignore
    }
  }

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    if (!upi) return setMessage('Enter UPI ID');
    if (Number(amount) < 50) return setMessage('Amount must be at least ₹50');
    setLoading(true);
    try {
      setMessage('Opening UPI app...');

      // 1) Open a temporary window immediately (preserves user gesture)
      const win = window.open('', '_blank');

      // 2) Create order on server
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upi, amount }),
      });
      const data = await res.json();
      if (data.error) {
        setMessage(data.error);
        if (win) win.close();
        setLoading(false);
        return;
      }

      const upiDeepLink = data.upiDeepLink; // e.g. "upi://pay?pa=..."

      // 3) Build an intent fallback for Chrome-on-Android
      const intentUrl = `intent://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(
        'isstripe'
      )}&am=${encodeURIComponent(amount)}&cu=INR&tn=${encodeURIComponent(
        data.orderId
      )}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`;

      // 4) Navigate the opened window to the deep link (or intent)
      if (win) {
        // use intent for Chrome (Android) otherwise use upi://
        const userAgent = navigator.userAgent || '';
        const isAndroidChrome = /Android/i.test(userAgent) && /Chrome/i.test(userAgent);
        win.location.href = isAndroidChrome ? intentUrl : upiDeepLink;
      } else {
        // fallback to direct navigation if popup blocked (may be blocked on some browsers)
        const userAgent = navigator.userAgent || '';
        const isAndroidChrome = /Android/i.test(userAgent) && /Chrome/i.test(userAgent);
        window.location.href = isAndroidChrome ? intentUrl : upiDeepLink;
      }

      // 5) Start polling for order status as you already do
      pollStatus(data.orderId);
    } catch (err: any) {
      setMessage(String(err?.message || err));
      setLoading(false);
    }
  }

  async function pollStatus(orderId: string) {
    const start = Date.now();
    const timeout = 1000 * 60 * 5; // 5 minutes
    const tick = async () => {
      try {
        const res = await fetch(`/api/order/${orderId}`);
        if (res.status === 200) {
          const data = await res.json();
          if (data.status === 'paid') {
            setMessage('Payment successful — updating history');
            setLoading(false);
            await fetchOrders();
            return;
          }
        }
      } catch (err) {
        // ignore
      }
      if (Date.now() - start > timeout) {
        setMessage('Timed out waiting for payment confirmation');
        setLoading(false);
        return;
      }
      setTimeout(tick, 3000);
    };
    tick();
  }

  const fmtINR = (value: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>isstripe — Google Pay (UPI) demo</h1>

      <section style={{ marginTop: 24, maxWidth: 520 }}>
        <form onSubmit={handlePay}>
          <label>
            UPI ID
            <br />
            <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="example@okaxis" />
          </label>
          <br />
          <label style={{ marginTop: 8 }}>
            Amount (INR)
            <br />
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              inputMode="decimal"
              pattern="[0-9]*"
            />
            <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
              Default: {fmtINR(Number(amount))}
            </div>
          </label>

          <div style={{ marginTop: 12 }}>
            <button type="submit" disabled={loading} style={{ padding: '8px 16px' }}>
              Pay with Google Pay
            </button>
          </div>
        </form>

        <div style={{ marginTop: 12, color: '#444' }}>{message}</div>
      </section>

      <section style={{ marginTop: 36 }}>
        <h2>Payment History</h2>
        <button onClick={fetchOrders} style={{ marginBottom: 8 }}>Refresh</button>
        <ul>
          {orders.map((o) => (
            <li key={o.id}>
              <strong>{o.id}</strong> — {o.upi} — {fmtINR(o.amount / 100)} {o.currency} — {o.status}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
