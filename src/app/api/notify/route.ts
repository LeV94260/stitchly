import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

// ----------------------------------------------------------------
// POST /api/notify
// Envoi de notifications email via Supabase Edge Functions ou
// Resend (service email gratuit jusqu'à 3000 emails/mois)
//
// Body attendu :
// {
//   type: 'new_order' | 'order_accepted' | 'order_refused' | 'order_done',
//   orderId: string
// }
// ----------------------------------------------------------------

const EMAIL_TEMPLATES = {
  new_order: (workshopName: string, projectType: string, clientName: string) => ({
    subject: `Nouvelle demande reçue — ${projectType}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; color: #2B2B2E;">
        <h2 style="font-family: Georgia, serif; color: #C4623D;">Stitchly</h2>
        <p>Bonjour <strong>${workshopName}</strong>,</p>
        <p>Vous avez reçu une nouvelle demande de devis de la part de <strong>${clientName}</strong> pour un projet : <strong>${projectType}</strong>.</p>
        <p>Connectez-vous à votre tableau de bord pour accepter ou refuser cette demande.</p>
        <a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard" 
           style="display:inline-block; background:#2B2B2E; color:#fff; padding:12px 24px; border-radius:100px; text-decoration:none; font-weight:600; margin-top:16px;">
          Voir la demande
        </a>
        <p style="color:#9B958A; font-size:13px; margin-top:32px;">L'équipe Stitchly</p>
      </div>
    `,
  }),

  order_accepted: (clientName: string, workshopName: string, workshopAddress: string) => ({
    subject: `Votre demande a été acceptée par ${workshopName} 🎉`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; color: #2B2B2E;">
        <h2 style="font-family: Georgia, serif; color: #C4623D;">Stitchly</h2>
        <p>Bonjour <strong>${clientName}</strong>,</p>
        <p>Bonne nouvelle ! <strong>${workshopName}</strong> a accepté votre demande de devis.</p>
        <p>L'atelier vous contactera directement pour convenir des détails. Vous pouvez aussi les retrouver à l'adresse :</p>
        <p style="background:#F7F3EC; padding:12px; border-radius:8px; font-weight:600;">📍 ${workshopAddress}</p>
        <a href="${process.env.NEXT_PUBLIC_SITE_URL}/client/orders" 
           style="display:inline-block; background:#5B6B4F; color:#fff; padding:12px 24px; border-radius:100px; text-decoration:none; font-weight:600; margin-top:16px;">
          Suivre ma commande
        </a>
        <p style="color:#9B958A; font-size:13px; margin-top:32px;">L'équipe Stitchly</p>
      </div>
    `,
  }),

  order_refused: (clientName: string, workshopName: string) => ({
    subject: `Votre demande n'a pas pu être acceptée`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; color: #2B2B2E;">
        <h2 style="font-family: Georgia, serif; color: #C4623D;">Stitchly</h2>
        <p>Bonjour <strong>${clientName}</strong>,</p>
        <p>Malheureusement, <strong>${workshopName}</strong> n'est pas disponible pour votre projet en ce moment.</p>
        <p>Ne vous découragez pas — d'autres ateliers proches de chez vous peuvent réaliser votre projet.</p>
        <a href="${process.env.NEXT_PUBLIC_SITE_URL}/resultats" 
           style="display:inline-block; background:#C4623D; color:#fff; padding:12px 24px; border-radius:100px; text-decoration:none; font-weight:600; margin-top:16px;">
          Trouver un autre atelier
        </a>
        <p style="color:#9B958A; font-size:13px; margin-top:32px;">L'équipe Stitchly</p>
      </div>
    `,
  }),

  order_done: (clientName: string, workshopName: string, orderId: string) => ({
    subject: `Votre commande est prête ! ✂️`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; color: #2B2B2E;">
        <h2 style="font-family: Georgia, serif; color: #C4623D;">Stitchly</h2>
        <p>Bonjour <strong>${clientName}</strong>,</p>
        <p><strong>${workshopName}</strong> a terminé votre commande. Vous pouvez venir récupérer votre pièce !</p>
        <p>Votre avis compte énormément — prenez 30 secondes pour noter l'atelier.</p>
        <a href="${process.env.NEXT_PUBLIC_SITE_URL}/client/orders?review=${orderId}" 
           style="display:inline-block; background:#D4A857; color:#2B2B2E; padding:12px 24px; border-radius:100px; text-decoration:none; font-weight:600; margin-top:16px;">
          Laisser un avis
        </a>
        <p style="color:#9B958A; font-size:13px; margin-top:32px;">Merci de faire confiance à Stitchly !</p>
      </div>
    `,
  }),
};

export async function POST(req: NextRequest) {
  try {
    const { type, orderId } = await req.json();

    const supabase = createClient();

    // Récupère les infos de la commande avec client + atelier
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        profiles!orders_client_id_fkey(full_name, email),
        workshops(name, city, address, profiles!workshops_owner_id_fkey(email))
      `)
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
    }

    const clientName = order.profiles?.full_name || 'Client';
    const clientEmail = order.profiles?.email;
    const workshopName = order.workshops?.name;
    const workshopEmail = order.workshops?.profiles?.email;
    const workshopAddress = `${order.workshops?.address}, ${order.workshops?.city}`;

    // Sélectionne le bon template
    let emailData: { subject: string; html: string } | null = null;
    let toEmail = '';

    switch (type) {
      case 'new_order':
        emailData = EMAIL_TEMPLATES.new_order(workshopName, order.project_type, clientName);
        toEmail = workshopEmail;
        break;
      case 'order_accepted':
        emailData = EMAIL_TEMPLATES.order_accepted(clientName, workshopName, workshopAddress);
        toEmail = clientEmail;
        break;
      case 'order_refused':
        emailData = EMAIL_TEMPLATES.order_refused(clientName, workshopName);
        toEmail = clientEmail;
        break;
      case 'order_done':
        emailData = EMAIL_TEMPLATES.order_done(clientName, workshopName, orderId);
        toEmail = clientEmail;
        break;
      default:
        return NextResponse.json({ error: 'Type inconnu' }, { status: 400 });
    }

    // Envoi via Resend (gratuit jusqu'à 3000 emails/mois)
    // Pour activer : créer un compte sur https://resend.com
    // et ajouter RESEND_API_KEY dans les variables d'environnement Vercel
    const resendKey = process.env.RESEND_API_KEY;

    if (!resendKey) {
      // En mode dev, on logue simplement sans envoyer
      console.log('📧 [DEV] Email qui serait envoyé :');
      console.log('À :', toEmail);
      console.log('Sujet :', emailData.subject);
      return NextResponse.json({ success: true, dev: true });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Stitchly <noreply@stitchly.fr>',
        to: [toEmail],
        subject: emailData.subject,
        html: emailData.html,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      return NextResponse.json({ error: err }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (err) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
