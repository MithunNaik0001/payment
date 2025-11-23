import { NextResponse } from 'next/server';
import { getOrder } from '../../../../lib/orders';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const order = await getOrder(id);
    if (!order) return NextResponse.json({ error: 'not found' }, { status: 404 });
    return NextResponse.json(order);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: String(err.message || err) }, { status: 500 });
  }
}
