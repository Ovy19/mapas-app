-- ══════════════════════════════════════════════════════════════
--  MAPAS ASHUNTER — Schéma Supabase
--  Colle ce fichier dans : Supabase > SQL Editor > New query
-- ══════════════════════════════════════════════════════════════

-- ── clients ──────────────────────────────────────────────────
-- Pas de ca_total : calculé dynamiquement depuis les factures
create table if not exists clients (
  id              uuid    default gen_random_uuid() primary key,
  user_id         uuid    references auth.users(id) default auth.uid(),
  nom             text    not null,
  type            text    default 'École',
  adresse         text,
  email           text,
  statut          text    default 'Actif',
  dernier_contact date,
  created_at      timestamptz default now()
);

alter table clients enable row level security;
create policy "clients_own" on clients
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── factures ─────────────────────────────────────────────────
create table if not exists factures (
  id               uuid    default gen_random_uuid() primary key,
  user_id          uuid    references auth.users(id) default auth.uid(),
  numero           text    not null unique,
  client_id        uuid    references clients(id),
  client_nom       text,
  objet            text,
  heures           numeric,
  taux             numeric,
  montant_ht       numeric,
  statut           text    default 'En attente',
  date_facturation date,
  adresse_client   text,
  created_at       timestamptz default now()
);

alter table factures enable row level security;
create policy "factures_own" on factures
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── dossiers ─────────────────────────────────────────────────
create table if not exists dossiers (
  id         uuid default gen_random_uuid() primary key,
  user_id    uuid references auth.users(id) default auth.uid(),
  slug       text unique not null,
  nom        text not null,
  icon       text,
  created_at timestamptz default now()
);

alter table dossiers enable row level security;
create policy "dossiers_own" on dossiers
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── documents ────────────────────────────────────────────────
create table if not exists documents (
  id         uuid    default gen_random_uuid() primary key,
  user_id    uuid    references auth.users(id) default auth.uid(),
  dossier_id uuid    references dossiers(id) on delete cascade,
  nom        text    not null,
  done       boolean default false,
  file_url   text,
  created_at timestamptz default now()
);

alter table documents enable row level security;
create policy "documents_own" on documents
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── declarations_urssaf ──────────────────────────────────────
create table if not exists declarations_urssaf (
  id             uuid    default gen_random_uuid() primary key,
  user_id        uuid    references auth.users(id) default auth.uid(),
  periode        text    not null,
  ca_declare     numeric,
  cotisations    numeric,
  date_paiement  date,
  statut         text    default 'À déclarer',
  created_at     timestamptz default now()
);

alter table declarations_urssaf enable row level security;
create policy "urssaf_own" on declarations_urssaf
  using (user_id = auth.uid())
  with check (user_id = auth.uid());


-- ══════════════════════════════════════════════════════════════
--  SEED — Données de démo (à exécuter après création du compte)
--  Remplace 'TON-USER-ID' par ton UUID visible dans Auth > Users
-- ══════════════════════════════════════════════════════════════

-- Dossiers
insert into dossiers (user_id, slug, nom, icon) values
  ('TON-USER-ID', 'identite',   'Identité',        '🪪'),
  ('TON-USER-ID', 'urssaf',     'Urssaf',          '🏛️'),
  ('TON-USER-ID', 'sasu',       'SASU',            '🏢'),
  ('TON-USER-ID', 'ecole',      'Dossier École',   '🏫'),
  ('TON-USER-ID', 'poleemploi', 'France Travail',  '💼'),
  ('TON-USER-ID', 'factures',   'Factures',        '🧾')
on conflict (slug) do nothing;

-- Documents Identité (récupère l'id du dossier dynamiquement)
insert into documents (user_id, dossier_id, nom, done) select
  'TON-USER-ID', id, unnest(array[
    'Carte d''identité recto-verso',
    'Justificatif de domicile -3 mois',
    'RIB professionnel',
    'Photo d''identité numérique',
    'Attestation de résidence'
  ]), unnest(array[true, true, true, false, false])
from dossiers where slug = 'identite';

-- Documents Urssaf
insert into documents (user_id, dossier_id, nom, done) select
  'TON-USER-ID', id, unnest(array[
    'Déclaration T3 2025',
    'Déclaration T4 2025',
    'Attestation de vigilance 2025',
    'Déclaration T1 2026 — À FAIRE'
  ]), unnest(array[true, true, true, false])
from dossiers where slug = 'urssaf';

-- Documents SASU
insert into documents (user_id, dossier_id, nom, done) select
  'TON-USER-ID', id, unnest(array[
    'Statuts SASU rédigés et signés',
    'Attestation dépôt de capital',
    'Kbis SASU',
    'Annonce légale publiée'
  ]), unnest(array[false, false, false, false])
from dossiers where slug = 'sasu';

-- Documents École
insert into documents (user_id, dossier_id, nom, done) select
  'TON-USER-ID', id, unnest(array[
    'Kbis micro-entreprise',
    'Attestation Urssaf en cours',
    'Numéro déclaration activité (NDA)',
    'CV formateur',
    'Modèle convention de formation'
  ]), unnest(array[true, true, true, true, true])
from dossiers where slug = 'ecole';

-- Documents France Travail
insert into documents (user_id, dossier_id, nom, done) select
  'TON-USER-ID', id, unnest(array[
    'Attestation employeur fin contrat',
    'Justificatif d''identité',
    'RIB pour versement ARE',
    'Déclaration mensuelle mai 2026'
  ]), unnest(array[true, true, false, false])
from dossiers where slug = 'poleemploi';

-- Déclarations Urssaf
insert into declarations_urssaf (user_id, periode, ca_declare, cotisations, date_paiement, statut) values
  ('TON-USER-ID', 'T3 2025', 4800, 1061, '2025-10-31', 'Payé'),
  ('TON-USER-ID', 'T4 2025', 6200, 1370, '2026-01-31', 'Payé'),
  ('TON-USER-ID', 'T1 2026', 4400, 972,  null,         'À déclarer');

-- Clients
insert into clients (user_id, nom, type, statut) values
  ('TON-USER-ID', 'École Saint-Michel',  'École',    'Actif'),
  ('TON-USER-ID', 'Institut Dupont',     'École',    'Relance'),
  ('TON-USER-ID', 'Centre Formation Pro','Organisme','Actif');
