# 🧵 Stitchly — Guide de déploiement

## Ce que tu as dans ce dossier

- `supabase/schema.sql` — Le schéma de ta base de données (tables, sécurité, commission)
- `src/app/signup/` — Page d'inscription client ou atelier
- `src/app/login/` — Page de connexion
- `src/app/dashboard/setup/` — Formulaire de création de ta fiche atelier
- `src/app/dashboard/` — Tableau de bord avec commandes + commissions

---

## ÉTAPE 1 — Configurer la base de données Supabase

1. Va sur https://supabase.com et ouvre ton projet **stitchly**
2. Dans le menu à gauche, clique sur **SQL Editor**
3. Clique sur **New query**
4. Copie-colle tout le contenu du fichier `supabase/schema.sql`
5. Clique sur **Run** (ou Ctrl+Entrée)
6. Tu devrais voir "Success. No rows returned" — c'est normal, les tables sont créées

---

## ÉTAPE 2 — Installer et lancer le projet en local

Ouvre un terminal dans le dossier `stitchly-app` et lance :

```bash
npm install
```

Puis crée le fichier `.env.local` (copie `.env.local.example`) :

```bash
cp .env.local.example .env.local
```

Les clés sont déjà pré-remplies dans `.env.local.example`.

Lance le serveur de développement :

```bash
npm run dev
```

Ouvre http://localhost:3000 dans ton navigateur.

---

## ÉTAPE 3 — Créer ton compte Atelier Naomie

1. Va sur http://localhost:3000/signup
2. Clique sur **"Je suis un atelier"**
3. Remplis :
   - Nom : ton prénom ou le nom du responsable
   - Email : ton email professionnel
   - Mot de passe : minimum 6 caractères (note-le bien, c'est ton code d'accès !)
4. Clique sur **"Créer mon compte"**
5. Tu seras redirigé vers le formulaire de ta fiche atelier

---

## ÉTAPE 4 — Remplir ta fiche Atelier Naomie

Sur la page `/dashboard/setup`, remplis :
- Nom : **Atelier Naomie**
- Description : ton texte de présentation
- Adresse : **28 ter avenue de Versailles**
- Ville : **Gagny**
- Code postal : **93220**
- Spécialités : coche tout ce qui s'applique
- Gammes : **Bas / Moyen / Haut**
- Prix minimum par gamme : ex. 25 € / 150 € / 600 €

Clique sur **"Publier ma fiche atelier"** — ton atelier est maintenant visible !

---

## ÉTAPE 5 — Déployer sur Vercel (mise en ligne)

1. Crée un compte sur https://github.com et mets le dossier `stitchly-app` en dépôt
   (ou utilise `git init && git add . && git commit -m "init"`)
2. Va sur https://vercel.com → **New Project** → importe ton dépôt GitHub
3. Dans **Environment Variables**, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://hetigpifjsbatpdonjyi.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = ta clé anon (dans Supabase > Settings > API)
4. Clique sur **Deploy**
5. Ton site est en ligne avec une URL du type `stitchly.vercel.app` !

---

## Comment fonctionne la commission

La commission est calculée **automatiquement** par la base de données :

| Budget client | Commission (10%) | Tu reçois |
|---|---|---|
| 100 € | 10 € | 90 € |
| 200 € | 20 € | 180 € |
| 600 € | 60 € | 540 € |
| 1 500 € | 150 € | 1 350 € |

Le taux (10 %) est modifiable dans `supabase/schema.sql` (colonne `commission_rate`).
Tu peux aussi définir des taux différents par commande si nécessaire.

---

## Résumé des URLs

| Page | URL |
|---|---|
| Accueil | `/` |
| Inscription | `/signup` |
| Connexion | `/login` |
| Tableau de bord atelier | `/dashboard` |
| Setup fiche atelier | `/dashboard/setup` |
