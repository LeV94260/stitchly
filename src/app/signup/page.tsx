'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [role, setRole] = useState<'client' | 'atelier'>('client');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      // Crée le profil correspondant
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        full_name: fullName,
        role,
      });

      if (profileError) {
        setError(profileError.message);
        setLoading(false);
        return;
      }
    }

    if (role === 'atelier') {
      router.push('/dashboard/setup');
    } else {
      router.push('/');
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md bg-white2 border border-ink/10 rounded-2xl p-8 shadow-sm">
        <Link href="/" className="font-display text-2xl font-bold flex items-center gap-2 mb-6">
          <span className="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
          Stitchly
        </Link>

        <h1 className="font-display text-2xl font-semibold mb-1">Créer un compte</h1>
        <p className="text-thread text-sm mb-6">Rejoignez Stitchly en tant que client ou atelier.</p>

        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setRole('client')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
              role === 'client'
                ? 'bg-ink text-white2 border-ink'
                : 'bg-cream text-ink border-ink/15'
            }`}
          >
            Je suis client
          </button>
          <button
            type="button"
            onClick={() => setRole('atelier')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
              role === 'atelier'
                ? 'bg-ink text-white2 border-ink'
                : 'bg-cream text-ink border-ink/15'
            }`}
          >
            Je suis un atelier
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="fullName" className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              {role === 'atelier' ? 'Nom du responsable' : 'Nom complet'}
            </label>
            <input
              id="fullName"
              type="text"
              required
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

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
              minLength={6}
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
            {loading ? 'Création du compte...' : 'Créer mon compte'}
          </button>
        </form>

        <p className="text-sm text-thread mt-6 text-center">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-terracotta font-semibold">
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}
