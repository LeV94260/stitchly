'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError("Email ou mot de passe incorrect.");
      setLoading(false);
      return;
    }

    // Récupère le rôle pour rediriger correctement
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (profile?.role === 'atelier') {
      router.push('/dashboard');
    } else {
      router.push('/');
    }
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md bg-white2 border border-ink/10 rounded-2xl p-8 shadow-sm">
        <Link href="/" className="font-display text-2xl font-bold flex items-center gap-2 mb-6">
          <span className="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
          Stitchly
        </Link>

        <h1 className="font-display text-2xl font-semibold mb-1">Se connecter</h1>
        <p className="text-thread text-sm mb-6">Accédez à votre espace client ou atelier.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="text-sm text-terracotta bg-terracotta/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary mt-2 disabled:opacity-60">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <p className="text-sm text-thread mt-6 text-center">
          Pas encore de compte ?{' '}
          <Link href="/signup" className="text-terracotta font-semibold">
            Créer un compte
          </Link>
        </p>
      </div>
    </main>
  );
}
