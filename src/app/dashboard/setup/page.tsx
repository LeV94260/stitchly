'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';

const ALL_SPECIALTIES = [
  { value: 'retouches', label: 'Retouches' },
  { value: 'sur-mesure', label: 'Sur-mesure' },
  { value: 'robes', label: 'Robes & robes de mariée' },
  { value: 'costumes', label: 'Costumes' },
  { value: 'haute-couture', label: 'Haute couture' },
  { value: 'creation', label: 'Création originale' },
];

const ALL_TIERS = [
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' },
  { value: 'luxe', label: 'Luxe' },
];

export default function SetupWorkshopPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [tiers, setTiers] = useState<string[]>([]);
  const [priceStandard, setPriceBas] = useState('');
  const [pricePremium, setPriceMoyen] = useState('');
  const [priceLuxe, setPriceHaut] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    if (list.includes(value)) {
      setList(list.filter((v) => v !== value));
    } else {
      setList([...list, value]);
    }
  }

  async function geocodeAddress(fullAddress: string) {
    // Utilise l'API gratuite Nominatim (OpenStreetMap) pour convertir
    // l'adresse en coordonnées GPS (latitude / longitude)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}`,
        { headers: { 'Accept-Language': 'fr' } }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
      }
    } catch {
      // si la géolocalisation échoue, on continue sans coordonnées
    }
    return { lat: null, lon: null };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setError('Vous devez être connecté.');
      setLoading(false);
      return;
    }

    const coords = await geocodeAddress(`${address}, ${postalCode} ${city}, France`);

    const { error: insertError } = await supabase.from('workshops').insert({
      owner_id: userData.user.id,
      name,
      description,
      address,
      city,
      postal_code: postalCode,
      latitude: coords.lat,
      longitude: coords.lon,
      specialties,
      price_tiers: tiers,
      price_min_standard: priceStandard ? Number(priceStandard) : null,
      price_min_premium: pricePremium ? Number(pricePremium) : null,
      price_min_luxe: priceLuxe ? Number(priceLuxe) : null,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <main className="min-h-screen px-5 py-12">
      <div className="max-w-2xl mx-auto bg-white2 border border-ink/10 rounded-2xl p-8 shadow-sm">
        <h1 className="font-display text-2xl font-semibold mb-1">Présentez votre atelier</h1>
        <p className="text-thread text-sm mb-6">
          Ces informations apparaîtront sur votre fiche publique Stitchly.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              Nom de l'atelier
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Atelier Naomie"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              Description
            </label>
            <textarea
              className="input-field"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Présentez votre savoir-faire, votre expérience, votre approche..."
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
              Adresse
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex. 28 ter avenue de Versailles"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
                Ville
              </label>
              <input
                type="text"
                required
                className="input-field"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex. Gagny"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
                Code postal
              </label>
              <input
                type="text"
                required
                className="input-field"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Ex. 93220"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-2">
              Spécialités
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_SPECIALTIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => toggle(specialties, setSpecialties, s.value)}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                    specialties.includes(s.value)
                      ? 'bg-ink text-white2 border-ink'
                      : 'bg-cream text-ink border-ink/15'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-2">
              Gammes de prix proposées
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_TIERS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => toggle(tiers, setTiers, t.value)}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                    tiers.includes(t.value)
                      ? 'bg-ink text-white2 border-ink'
                      : 'bg-cream text-ink border-ink/15'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
                Prix min. bas (€)
              </label>
              <input
                type="number"
                className="input-field"
                value={priceStandard}
                onChange={(e) => setPriceBas(e.target.value)}
                placeholder="25"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
                Prix min. moyen (€)
              </label>
              <input
                type="number"
                className="input-field"
                value={pricePremium}
                onChange={(e) => setPriceMoyen(e.target.value)}
                placeholder="150"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-thread block mb-1">
                Prix min. haut (€)
              </label>
              <input
                type="number"
                className="input-field"
                value={priceLuxe}
                onChange={(e) => setPriceHaut(e.target.value)}
                placeholder="600"
              />
            </div>
          </div>

          {error && (
            <div className="text-sm text-terracotta bg-terracotta/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary mt-2 disabled:opacity-60">
            {loading ? 'Enregistrement...' : 'Publier ma fiche atelier'}
          </button>
        </form>
      </div>
    </main>
  );
}
