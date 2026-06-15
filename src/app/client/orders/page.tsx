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
  workshops: { name: string; city: string; address: string };
};

const STATUS_STEPS = [
  { key: 'en_attente', label: 'Demande envoyée' },
  { key: 'accepte', label: 'Acceptée' },
  { key: 'en_cours', label: 'En confection' },
  { key: 'termine', label: 'Terminée' },
];

const STATUS_COLORS: Record<string, string> = {
  en_attente: 'bg-gold/20 text-yellow-700',
  accepte: 'bg-green/20 text-green',
  refuse: 'bg-terracotta/10 text-terracotta',
  en_cours: 'bg-blue-100 text-blue-700',
  termine: 'bg-ink/10 text-ink',
  annule: 'bg-thread/20 text-thread',
};

const STATUS_LABELS: Record<string, string> = {
  en_attente: 'En attente',
  accepte: 'Acceptée',
  refuse: 'Refusée',
  en_cours: 'En confection',
  termine: 'Terminée',
  annule: 'Annulée',
};

function ProgressBar({ status }: { status: string }) {
  const activeIdx = STATUS_STEPS.findIndex((s) => s.key === status);
  if (status === 'refuse' || status === 'annule') return (
    <div className="text-xs text-terracotta font-mono mt-2">
      ✕ Commande {STATUS_LABELS[status].toLowerCase()}
    </div>
  );
  return (
    <div className="flex items-center gap-0 mt-3">
      {STATUS_STEPS.map((step, i) => {
        const done = i <= activeIdx;
        return (
          <div key={step.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-colors ${
                done ? 'bg-green border-green text-white' : 'bg-white2 border-ink/20 text-thread'
              }`}>
                {done ? '✓' : ''}
              </div>
              <span className={`text-xs mt-1 whitespace-nowrap ${done ? 'text-ink font-medium' : 'text-thread'}`}>
                {step.label}
              </span>
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 mb-4 ${i < activeIdx ? 'bg-green' : 'bg-ink/10'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ClientDashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { router.push('/login'); return; }

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', userData.user.id)
        .single();

      if (profile?.role === 'atelier') { router.push('/dashboard'); return; }
      setUserName(profile?.full_name || 'Client');

      const { data: ordersData } = await supabase
        .from('orders')
        .select('*, workshops(name, city, address)')
        .eq('client_id', userData.user.id)
        .order('created_at', { ascending: false });

      setOrders((ordersData as any) || []);
      setLoading(false);
    }
    load();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  const active = orders.filter((o) => !['termine', 'refuse', 'annule'].includes(o.status));
  const past = orders.filter((o) => ['termine', 'refuse', 'annule'].includes(o.status));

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
          <span className="text-sm text-thread">Bonjour, <strong>{userName}</strong></span>
          <Link href="/resultats" className="text-sm font-semibold text-terracotta hover:underline">
            + Nouvelle commande
          </Link>
          <button onClick={handleLogout} className="text-sm text-thread hover:text-terracotta transition-colors">
            Déconnexion
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-8">
        <h1 className="font-display text-3xl font-semibold mb-2">Mes commandes</h1>
        <p className="text-thread text-sm mb-8">Suivez l'avancement de vos projets en temps réel.</p>

        {orders.length === 0 ? (
          <div className="bg-white2 border border-dashed border-ink/20 rounded-xl p-10 text-center">
            <p className="font-display text-xl mb-2">Aucune commande pour l'instant</p>
            <p className="text-sm text-thread mb-6">Trouvez un atelier et envoyez votre première demande.</p>
            <Link href="/resultats" className="btn-primary">
              Trouver un atelier
            </Link>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <section className="mb-8">
                <h2 className="font-display text-lg font-semibold mb-4">En cours ({active.length})</h2>
                <div className="flex flex-col gap-4">
                  {active.map((order) => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </div>
              </section>
            )}

            {past.length > 0 && (
              <section>
                <h2 className="font-display text-lg font-semibold mb-4 text-thread">Historique ({past.length})</h2>
                <div className="flex flex-col gap-4 opacity-70">
                  {past.map((order) => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const date = new Date(order.created_at).toLocaleDateString('fr-FR');

  return (
    <div className="bg-white2 border border-ink/10 rounded-xl p-5 relative"
         style={{ borderLeft: '4px solid #C4623D' }}>
      <div className="flex justify-between items-start gap-3 flex-wrap mb-1">
        <div>
          <h3 className="font-display text-lg font-semibold">{order.project_type || 'Projet'}</h3>
          <p className="text-sm text-thread">
            📍 {order.workshops?.name} — {order.workshops?.city}
          </p>
          <p className="text-xs text-thread font-mono mt-0.5">{date}</p>
        </div>
        <span className={`text-xs font-semibold uppercase tracking-wide px-3 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
          {STATUS_LABELS[order.status]}
        </span>
      </div>

      {order.description && (
        <p className="text-sm text-ink/70 bg-cream rounded-lg p-3 my-3">{order.description}</p>
      )}

      <div className="flex gap-3 text-sm font-mono my-3 flex-wrap">
        <div className="bg-cream rounded-lg px-3 py-1.5">
          <span className="text-thread text-xs block">Budget</span>
          <strong>{order.budget?.toLocaleString('fr-FR')} €</strong>
        </div>
      </div>

      <ProgressBar status={order.status} />
    </div>
  );
}
