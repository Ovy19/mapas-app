# MAPAS — ASHUNTER Pro

Application de gestion pour micro-entrepreneur : facturation, dossiers, clients, Urssaf.

## Stack
- React 18 + Vite
- Supabase (Auth + BDD)
- jsPDF + jspdf-autotable (génération PDF)
- React Router v6
- Déploiement Vercel

## Lancer en local

### 1. Installer Node.js
https://nodejs.org (version LTS recommandée)

### 2. Installer les dépendances
```bash
cd mapas-app
npm install
```

### 3. Configurer Supabase
```bash
cp .env.example .env
# Remplis VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY
```

### 4. Créer les tables Supabase
- Va dans Supabase > SQL Editor > New query
- Colle le contenu de `supabase/schema.sql`
- Remplace `TON-USER-ID` par ton UUID (Auth > Users)
- Exécute

### 5. Lancer
```bash
npm run dev
# → http://localhost:5173
```

## Déployer sur Vercel

```bash
npm install -g vercel
vercel
# Ajoute les env vars VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans Vercel > Settings > Environment Variables
```

## PDF ASHUNTER
Les PDF sont générés côté client avec jsPDF.
Chaque facture produit un fichier `ASHUNTER-FAC-2026-XXX.pdf` avec :
- Header bleu ASHUNTER
- Bloc émetteur + client
- Tableau des prestations
- Récap Urssaf / CFP / Net perçu
- Mention légale TVA Art. 293B CGI
