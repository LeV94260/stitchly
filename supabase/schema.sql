-- ============================================================
-- STITCHLY — Schéma de base de données Supabase
-- À exécuter dans Supabase > SQL Editor > New query
-- ============================================================

-- Active l'extension pour la géolocalisation (calcul de distances)
create extension if not exists postgis;

-- ============================================================
-- TABLE: profiles
-- Étend la table auth.users de Supabase avec des infos
-- communes aux clients et aux ateliers
-- ============================================================
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null check (role in ('client', 'atelier')),
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Les utilisateurs peuvent voir leur propre profil"
  on profiles for select
  using (auth.uid() = id);

create policy "Les utilisateurs peuvent modifier leur propre profil"
  on profiles for update
  using (auth.uid() = id);

create policy "Les utilisateurs peuvent créer leur propre profil"
  on profiles for insert
  with check (auth.uid() = id);


-- ============================================================
-- TABLE: workshops (ateliers)
-- Une ligne par atelier, liée à un profil "atelier"
-- ============================================================
create table workshops (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  description text,
  address text,
  city text,
  postal_code text,
  latitude double precision,
  longitude double precision,
  price_tiers text[] default array[]::text[], -- ex: ['bas','moyen','haut']
  specialties text[] default array[]::text[], -- ex: ['retouches','sur-mesure','robes']
  price_min_standard numeric,
  price_min_premium numeric,
  price_min_luxe numeric,
  created_at timestamptz default now()
);

alter table workshops enable row level security;

-- Tout le monde peut voir les ateliers (annuaire public)
create policy "Les ateliers sont visibles publiquement"
  on workshops for select
  using (true);

-- Seul le propriétaire peut créer/modifier/supprimer son atelier
create policy "Le propriétaire peut créer son atelier"
  on workshops for insert
  with check (auth.uid() = owner_id);

create policy "Le propriétaire peut modifier son atelier"
  on workshops for update
  using (auth.uid() = owner_id);

create policy "Le propriétaire peut supprimer son atelier"
  on workshops for delete
  using (auth.uid() = owner_id);


-- ============================================================
-- TABLE: orders (commandes / demandes de devis)
-- ============================================================
create table orders (
  id uuid default gen_random_uuid() primary key,
  client_id uuid references profiles(id) on delete cascade not null,
  workshop_id uuid references workshops(id) on delete cascade not null,
  project_type text,             -- ex: "robe de soirée", "retouche"
  description text,
  budget numeric,                 -- montant total proposé par le client
  status text default 'en_attente' check (
    status in ('en_attente', 'accepte', 'refuse', 'en_cours', 'termine', 'annule')
  ),

  -- ---- COMMISSION ----
  -- Taux de commission appliqué (par défaut 10%, modifiable plus tard)
  commission_rate numeric default 0.10,
  -- Montant de la commission, calculé automatiquement
  commission_amount numeric generated always as (budget * commission_rate) stored,
  -- Montant net que l'atelier reçoit réellement
  workshop_payout numeric generated always as (budget - (budget * commission_rate)) stored,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table orders enable row level security;

-- Le client voit ses propres commandes
create policy "Le client voit ses commandes"
  on orders for select
  using (auth.uid() = client_id);

-- L'atelier voit les commandes qui le concernent
create policy "L'atelier voit ses commandes reçues"
  on orders for select
  using (
    auth.uid() = (select owner_id from workshops where workshops.id = orders.workshop_id)
  );

-- Le client peut créer une commande/demande de devis
create policy "Le client peut créer une commande"
  on orders for insert
  with check (auth.uid() = client_id);

-- L'atelier peut mettre à jour le statut de ses commandes (accepter/refuser/etc.)
create policy "L'atelier peut mettre à jour ses commandes"
  on orders for update
  using (
    auth.uid() = (select owner_id from workshops where workshops.id = orders.workshop_id)
  );


-- ============================================================
-- TABLE: reviews (avis clients)
-- ============================================================
create table reviews (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade,
  client_id uuid references profiles(id) on delete cascade not null,
  workshop_id uuid references workshops(id) on delete cascade not null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now()
);

alter table reviews enable row level security;

create policy "Les avis sont visibles publiquement"
  on reviews for select
  using (true);

create policy "Le client peut laisser un avis sur sa commande"
  on reviews for insert
  with check (auth.uid() = client_id);


-- ============================================================
-- FONCTION: calcul de distance (en km) entre deux points
-- Utilisée pour trier les ateliers par proximité
-- ============================================================
create or replace function distance_km(
  lat1 double precision, lon1 double precision,
  lat2 double precision, lon2 double precision
) returns double precision as $$
  select 6371 * acos(
    cos(radians(lat1)) * cos(radians(lat2)) * cos(radians(lon2) - radians(lon1))
    + sin(radians(lat1)) * sin(radians(lat2))
  );
$$ language sql immutable;


-- ============================================================
-- DONNÉES DE DÉPART : Atelier Naomie
-- Remplace owner_id par l'UUID réel une fois le compte créé
-- (voir étape "Créer ton compte atelier" dans le README)
-- ============================================================
-- Exemple (à exécuter APRÈS avoir créé ton compte via /signup) :
--
-- insert into workshops (
--   owner_id, name, description, address, city, postal_code,
--   latitude, longitude, price_tiers, specialties,
--   price_min_standard, price_min_premium, price_min_luxe
-- ) values (
--   'TON_USER_ID_ICI',
--   'Atelier Naomie',
--   'Couture et création sur-mesure, toutes gammes. Expérience acquise auprès de maisons de luxe et de prêt-à-porter luxe.',
--   '28 ter avenue de Versailles', 'Gagny', '93220',
--   48.8728, 2.5347,
--   array['bas','moyen','haut'],
--   array['retouches','sur-mesure','robes','costumes','haute-couture','creation'],
--   25, 150, 600
-- );
