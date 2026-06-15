'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

type Workshop = {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  price_tiers: string[];
  specialties: string[];
  price_min_standard: number;
  price_min_premium: number;
  price_min_luxe: number;
};

const TIER_COLORS: Record<string, string> = {
  bas: '#5B6B4F',
  moyen: '#D4A857',
  haut: '#C4623D',
};

export default function CartePage() {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [selected, setSelected] = useState<Workshop | null>(null);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function loadWorkshops() {
      const { data } = await supabase
        .from('workshops')
        .select('id,name,city,address,latitude,longitude,price_tiers,specialties,price_min_standard,price_min_premium,price_min_luxe')
        .not('latitude', 'is', null);
      setWorkshops((data as any) || []);
    }
    loadWorkshops();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;
    if (mapRef.current) return; // déjà initialisée

    // Leaflet est chargé via CDN dans le head (voir layout ou script tag ci-dessous)
    const L = (window as any).L;
    if (!L) return;

    const map = L.map(mapContainerRef.current, {
      center: [48.8566, 2.3522],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    // Géolocalisation de l'utilisateur
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setUserPos({ lat: latitude, lng: longitude });

        const userIcon = L.divIcon({
          html: `<div style="
            width:18px;height:18px;background:#C4623D;border:3px solid white;
            border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)
          "></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          className: '',
        });

        L.marker([latitude, longitude], { icon: userIcon })
          .addTo(map)
          .bindPopup('<strong>Vous êtes ici</strong>');

        map.setView([latitude, longitude], 13);
      });
    }
  }, []);

  // Ajoute les marqueurs quand les ateliers sont chargés
  useEffect(() => {
    if (!mapRef.current || workshops.length === 0) return;
    const L = (window as any).L;
    if (!L) return;

    workshops.forEach((w) => {
      if (!w.latitude || !w.longitude) return;

      const mainTier = w.price_tiers?.[w.price_tiers.length - 1] || 'standard';
      const color = TIER_COLORS[mainTier] || '#2B2B2E';

      const icon = L.divIcon({
        html: `<div style="
          background:${color};color:white;
          padding:4px 8px;border-radius:100px;
          font-family:Inter,sans-serif;font-size:11px;font-weight:600;
          white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.25);
          border:2px solid white;cursor:pointer;
        ">✂️ ${w.name}</div>`,
        className: '',
        iconAnchor: [0, 0],
      });

      L.marker([w.latitude, w.longitude], { icon })
        .addTo(mapRef.current)
        .on('click', () => setSelected(w));
    });
  }, [workshops]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Leaflet CSS via CDN */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <script
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
        // @ts-ignore
        onLoad={() => {
          if (mapContainerRef.current && !(window as any).__mapInit) {
            (window as any).__mapInit = true;
          }
        }}
      />

      {/* Header */}
      <header className="bg-white2 border-b border-ink/8 px-6 py-4 flex justify-between items-center z-10">
        <Link href="/" className="font-display text-xl font-bold flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-terracotta inline-block" />
          Stitchly
        </Link>
        <div className="flex gap-4 text-sm">
          <Link href="/resultats" className="text-thread hover:text-ink">Liste</Link>
          <Link href="/carte" className="font-semibold text-terracotta">Carte</Link>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Carte */}
        <div ref={mapContainerRef} className="flex-1" style={{ minHeight: 'calc(100vh - 64px)' }} />

        {/* Panneau latéral */}
        <div className="w-80 bg-white2 border-l border-ink/10 overflow-y-auto flex flex-col"
             style={{ maxHeight: 'calc(100vh - 64px)' }}>

          <div className="p-4 border-b border-ink/8">
            <p className="text-xs font-semibold uppercase tracking-wide text-thread mb-2">Légende</p>
            <div className="flex flex-col gap-1.5">
              {[['standard', 'Standard'], ['premium', 'Premium'], ['luxe', 'Luxe']].map(([t, l]) => (
                <div key={t} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full" style={{ background: TIER_COLORS[t] }} />
                  {l}
                </div>
              ))}
              <div className="flex items-center gap-2 text-sm">
                <span className="w-3 h-3 rounded-full bg-terracotta border-2 border-white" />
                Votre position
              </div>
            </div>
          </div>

          {selected ? (
            <div className="p-5">
              <button
                onClick={() => setSelected(null)}
                className="text-xs text-thread hover:text-ink mb-4 block"
              >
                ← Retour à la liste
              </button>

              <h2 className="font-display text-xl font-semibold mb-1">{selected.name}</h2>
              <p className="text-sm text-thread mb-3">📍 {selected.address}, {selected.city}</p>

              <div className="flex flex-wrap gap-1 mb-4">
                {selected.price_tiers?.map((t) => (
                  <span key={t} className="text-xs px-2 py-0.5 rounded-full font-mono"
                        style={{ background: `${TIER_COLORS[t]}20`, color: TIER_COLORS[t] }}>
                    {t === 'standard' ? 'Standard' : t === 'premium' ? 'Premium' : 'Luxe'}
                  </span>
                ))}
              </div>

              <div className="flex flex-col gap-1.5 text-sm mb-4">
                {selected.price_min_standard && (
                  <div className="flex justify-between">
                    <span className="text-thread">Standard</span>
                    <span className="font-mono font-semibold">à partir de {selected.price_min_standard} €</span>
                  </div>
                )}
                {selected.price_min_premium && (
                  <div className="flex justify-between">
                    <span className="text-thread">Premium</span>
                    <span className="font-mono font-semibold">à partir de {selected.price_min_premium} €</span>
                  </div>
                )}
                {selected.price_min_luxe && (
                  <div className="flex justify-between">
                    <span className="text-thread">Luxe</span>
                    <span className="font-mono font-semibold">à partir de {selected.price_min_luxe} €</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1 mb-5">
                {selected.specialties?.map((s) => (
                  <span key={s} className="text-xs bg-cream px-2 py-0.5 rounded-full border border-ink/8">{s}</span>
                ))}
              </div>

              <Link
                href={`/atelier/${selected.id}`}
                className="btn-primary block text-center text-sm"
              >
                Voir la fiche & demander un devis
              </Link>
            </div>
          ) : (
            <div className="p-5">
              <p className="text-sm text-thread mb-4">
                {workshops.length} atelier{workshops.length > 1 ? 's' : ''} référencé{workshops.length > 1 ? 's' : ''}.
                Cliquez sur un marqueur pour voir le détail.
              </p>
              <div className="flex flex-col gap-2">
                {workshops.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      setSelected(w);
                      mapRef.current?.setView([w.latitude, w.longitude], 15);
                    }}
                    className="text-left bg-cream rounded-lg p-3 hover:bg-ink/5 transition-colors"
                  >
                    <p className="font-semibold text-sm">{w.name}</p>
                    <p className="text-xs text-thread">{w.city}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
