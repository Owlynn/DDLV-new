-- Bibliothèque de gestes d'impro (Outils → Gestes) : une carte par action, avec ses variantes selon le langage.
-- variantes : [{ "source": "Vocal Painting", "geste": "…", "lien": "https://…" }], voir components/eleve/GestesFocus.tsx.
-- Pour le moment : visible et gérée par les admins seulement. Pour l'ouvrir aux élèves, exécuter la policy commentée en bas,
-- retirer `adminSeulement` dans lib/outils-focus.ts et créer app/eleve/formation-focus/outils/gestes/page.tsx.
-- Ré-exécutable sans risque.
create table if not exists public.focus_gestes (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(trim(titre)) > 0),
  sens text not null default '', -- ce que le geste demande
  categorie text not null default '',
  variantes jsonb not null default '[]'::jsonb check (jsonb_typeof(variantes) = 'array'),
  publiee boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.focus_gestes enable row level security;
revoke all on public.focus_gestes from anon;
grant select, insert, update, delete on public.focus_gestes to authenticated, service_role;
drop policy if exists "gestes: admin gère tout" on public.focus_gestes;
drop policy if exists "gestes: lecture par le groupe Focus" on public.focus_gestes;
create policy "gestes: admin gère tout" on public.focus_gestes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- create policy "gestes: lecture par le groupe Focus" on public.focus_gestes for select to authenticated
--   using (publiee and public.is_focus());
