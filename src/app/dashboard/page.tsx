'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

type Order = {
  id: string;
  project_type: string;
  description: string;
  budget: number;
  status: string;
  commission_rate: number;
  commission_amount: number;
  workshop_payout: number;
  created_at: string;
  profiles: { full_name: string; email: string };
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  en_attente: { label: 'En attente', color: 'bg-gold/20 text-yellow-700' },
  accepte: { label: 'Accepté', color: 'bg-green/20 text-green' },
  refuse: { label: 'Refusé', color: 'bg-terracotta/10 text-terracotta' },
  en_cours: { label: 'En cours', color: 'bg-blue-100 text-blue-700' },
  termine: { label: 'Terminé', color: 'bg-ink/10 text-ink' },
  annule: { label: 'Annulé', color: 'bg-thread/20 text-thread' },
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [workshopName, setWorkshopName] = useState('');
  const [workshopId, setWorkshopId] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { router.push('/login'); return; }

      // Récupère l'atelier du user
      const { data: workshop } = await supabase
        .from('workshops')
        .select('id, name')
        .eq('owner_id', userData.user.id)
        .single();

      if (!workshop) { router.push('/dashboard/setup'); return; }

      setWorkshopName(workshop.name);
      setWorkshopId(workshop.id);

      // Récupère les commandes avec les infos du client
      const { data: ordersData } = await supabase
        .from('orders')
        .select('*, profiles(full_name, email)')
        .eq('workshop_id', workshop.id)
        .order('created_at', { ascending: false });

      setOrders((ordersData as any) || []);
      setLoading(false);
    }
    load();
  }, []);

  async function updateStatus(orderId: string, newStatus: string) {
    setUpdating(orderId);
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    setUpdating(null);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  // Calculs globaux
  const totalRevenue = orders
    .filter((o) => o.status === 'termine')
    .reduce((sum, o) => sum + o.workshop_payout, 0);

  const totalCommission = orders
    .filter((o) => o.status === 'termine')
    .reduce((sum, o) => sum + o.commission_amount, 0);

  const pending = orders.filter((o) => o.status === 'en_attente').length;
  const inProgress = orders.filter((o) => o.status === 'en_cours').length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-thread font-mono text-sm">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white2 border-b border-ink/8 px-6 py-4 flex justify-between items-center">
        <Link href="/" className="font-display text-xl font-bold flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
          Stitchly
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-sm text-thread font-mono">{workshopName}</span>
          <button onClick={handleLogout} className="text-sm text-thread hover:text-terracotta transition-colors">
            Déconnexion
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8">
        <h1 className="font-display text-3xl font-semibold mb-6">Tableau de bord</h1>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white2 border border-ink/10 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-thread mb-1">Commandes en attente</p>
            <p className="font-display text-3xl font-semibold text-gold">{pending}</p>
          </div>
          <div className="bg-white2 border border-ink/10 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-thread mb-1">En cours</p>
            <p className="font-display text-3xl font-semibold text-green">{inProgress}</p>
          </div>
          <div className="bg-white2 border border-ink/10 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-thread mb-1">Revenus nets (terminés)</p>
            <p className="font-display text-3xl font-semibold text-ink">
              {totalRevenue.toLocaleString('fr-FR')} €
            </p>
          </div>
          <div className="bg-white2 border border-ink/10 rounded-xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-thread mb-1">Commissions Stitchly</p>
            <p className="font-display text-3xl font-semibold text-terracotta">
              {totalCommission.toLocaleString('fr-FR')} €
            </p>
          </div>
        </div>

        {/* Info commission */}
        <div className="bg-terracotta/8 border border-terracotta/20 rounded-xl px-5 py-4 mb-8 flex items-start gap-3">
          <span className="text-xl">🧾</span>
          <div className="text-sm text-ink">
            <strong>Système de commission Stitchly</strong> : Stitchly prélève <strong>10 %</strong> sur chaque commande terminée.
            Par exemple, pour une commande de <strong>200 €</strong>, vous percevez <strong>180 €</strong> et Stitchly reçoit <strong>20 €</strong>.
            Ce taux est affiché de manière transparente sur chaque commande ci-dessous.
          </div>
        </div>

        {/* Liste des commandes */}
        <h2 className="font-display text-xl font-semibold mb-4">Commandes reçues</h2>

        {orders.length === 0 ? (
          <div className="bg-white2 border border-dashed border-ink/20 rounded-xl p-10 text-center text-thread">
            <p className="font-display text-xl mb-2">Aucune commande pour l'instant</p>
            <p className="text-sm">Dès qu'un client envoie une demande, elle apparaîtra ici.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((order) => {
              const statusInfo = STATUS_LABELS[order.status] || { label: order.status, color: 'bg-cream' };
              const date = new Date(order.created_at).toLocaleDateString('fr-FR');

              return (
                <div
                  key={order.id}
                  className="bg-white2 border border-ink/10 rounded-xl p-5 relative pl-7"
                  style={{ borderLeft: '4px solid #C4623D' }}
                >
                  {/* Tag style left border */}
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold">{order.project_type || 'Projet sans titre'}</h3>
                      <p className="text-sm text-thread">
                        De : <strong>{order.profiles?.full_name}</strong> — {order.profiles?.email}
                      </p>
                      <p className="text-xs text-thread font-mono mt-0.5">{date}</p>
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wide px-3 py-1 rounded-full ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                  </div>

                  {order.description && (
                    <p className="text-sm text-ink/70 mb-4 bg-cream rounded-lg p-3">{order.description}</p>
                  )}

                  {/* Détail financier */}
                  <div className="flex flex-wrap gap-4 text-sm font-mono mb-4">
                    <div className="bg-cream rounded-lg px-4 py-2">
                      <span className="text-thread text-xs block">Budget client</span>
                      <strong>{order.budget?.toLocaleString('fr-FR')} €</strong>
                    </div>
                    <div className="bg-terracotta/8 rounded-lg px-4 py-2">
                      <span className="text-thread text-xs block">Commission Stitchly ({(order.commission_rate * 100).toFixed(0)}%)</span>
                      <strong className="text-terracotta">- {order.commission_amount?.toLocaleString('fr-FR')} €</strong>
                    </div>
                    <div className="bg-green/10 rounded-lg px-4 py-2">
                      <span className="text-thread text-xs block">Vous recevez</span>
                      <strong className="text-green">{order.workshop_payout?.toLocaleString('fr-FR')} €</strong>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {order.status === 'en_attente' && (
                      <>
                        <button
                          onClick={() => updateStatus(order.id, 'accepte')}
                          disabled={updating === order.id}
                          className="text-sm bg-green text-white2 px-4 py-1.5 rounded-full font-medium hover:opacity-90 disabled:opacity-50 transition"
                        >
                          ✓ Accepter
                        </button>
                        <button
                          onClick={() => updateStatus(order.id, 'refuse')}
                          disabled={updating === order.id}
                          className="text-sm bg-terracotta/10 text-terracotta px-4 py-1.5 rounded-full font-medium hover:opacity-90 disabled:opacity-50 transition"
                        >
                          ✕ Refuser
                        </button>
                      </>
                    )}
                    {order.status === 'accepte' && (
                      <button
                        onClick={() => updateStatus(order.id, 'en_cours')}
                        disabled={updating === order.id}
                        className="text-sm bg-ink text-white2 px-4 py-1.5 rounded-full font-medium hover:bg-terracotta disabled:opacity-50 transition"
                      >
                        ▶ Marquer en cours
                      </button>
                    )}
                    {order.status === 'en_cours' && (
                      <button
                        onClick={() => updateStatus(order.id, 'termine')}
                        disabled={updating === order.id}
                        className="text-sm bg-green text-white2 px-4 py-1.5 rounded-full font-medium hover:opacity-90 disabled:opacity-50 transition"
                      >
                        ✓ Marquer terminé
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
