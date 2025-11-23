import { NextResponse } from 'next/server';
import { listOrders } from '../../../lib/orders';

export async function GET() {
  try {
    const orders = await listOrders();
    return NextResponse.json(orders);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: String(err.message || err) }, { status: 500 });
  }
}
