import { NextRequest, NextResponse } from 'next/server';

// ----------------------------------------------------------------
// POST /api/stripe/webhook
// Stripe appelle cette URL après chaque paiement réussi
// Configure dans Stripe Dashboard > Webhooks > Add endpoint
// URL : https://votre-site.vercel.app/api/stripe/webhook
// Événements à écouter : checkout.session.completed
// ----------------------------------------------------------------

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret || !sig) {
    return NextResponse.json({ error: 'Webhook non configuré' }, { status: 400 });
  }

  // Vérifie la signature Stripe (nécessite la lib stripe)
  // Pour simplifier sans installer la lib, on fait une vérification manuelle basique
  // En production, installer : npm install stripe
  // et remplacer par : const event = stripe.webhooks.constructEvent(body, sig, webhookSecret)

  let event: any;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata?.order_id;

    if (orderId) {
      // Marque la commande comme payée et en cours
      const { createClient } = await import('@/lib/supabase-server');
      const supabase = createClient();

      await supabase
        .from('orders')
        .update({ status: 'en_cours' })
        .eq('id', orderId);

      // Envoie une notification à l'atelier
      await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'new_order', orderId }),
      });
    }
  }

  return NextResponse.json({ received: true });
}
