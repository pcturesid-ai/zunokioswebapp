import { NextResponse } from 'next/server';

export async function POST() {
  // Placeholder endpoint untuk webhook payment gateway (Midtrans / Xendit / Tripay)
  return NextResponse.json(
    { ok: false, message: 'Payment webhook handler belum diimplementasikan.' },
    { status: 501 },
  );
}
