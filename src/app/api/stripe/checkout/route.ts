import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

// ----------------------------------------------------------------
// POST /api/stripe/checkout
// Crée une session de paiement Stripe pour une commande acceptée
//
// Body : { orderId: string }
//
// Pour activer :
// 1. Créer un compte sur https://stripe.com
// 2. Ajouter dans Vercel env vars :
//    STRIPE_SECRET_KEY=sk_live_... (ou sk_test_... pour les tests)
//    STRIPE_WEBHOOK_SECRET=whsec_...
//    NEXT_PUBLIC_SITE_URL=https://votre-site.vercel.app
// ----------------------------------------------------------------

export async function POST(req: NextRequest) {
  const { orderId } = await req.json();

  const supabase = createClient();

  // Récupère la commande
  const { data: order, error } = await supabase
    .from('orders')
    .select('*, workshops(name), profiles!orders_client_id_fkey(email, full_name)')
    .eq('id', orderId)
    .single();

  if (error || !order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }

  if (order.status !== 'accepte') {
    return NextResponse.json({ error: 'La commande doit être acceptée avant paiement' }, { status: 400 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return NextResponse.json({
      error: 'Stripe non configuré. Ajoutez STRIPE_SECRET_KEY dans les variables d\'environnement.'
    }, { status: 503 });
  }

  // Crée la session Stripe
  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      'payment_method_types[]': 'card',
      'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(Math.round(order.budget * 100)), // en centimes
      'line_items[0][price_data][product_data][name]': `${order.project_type} — ${order.workshops?.name}`,
      'line_items[0][price_data][product_data][description]': order.description || 'Confection sur-mesure via Stitchly',
      'line_items[0][quantity]': '1',
      'mode': 'payment',
      'customer_email': order.profiles?.email || '',
      'success_url': `${process.env.NEXT_PUBLIC_SITE_URL}/client/orders?paid=true`,
      'cancel_url': `${process.env.NEXT_PUBLIC_SITE_URL}/client/orders`,
      'metadata[order_id]': orderId,
      // Stitchly prélève sa commission via Stripe Connect (facultatif en v1)
      // 'payment_intent_data[application_fee_amount]': String(Math.round(order.commission_amount * 100)),
    }).toString(),
  });

  const session = await stripeRes.json();

  if (!stripeRes.ok) {
    return NextResponse.json({ error: session.error?.message || 'Erreur Stripe' }, { status: 500 });
  }

  return NextResponse.json({ url: session.url });
}
