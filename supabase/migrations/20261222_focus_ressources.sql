-- Ressources Focus (Outils → Ressources) : applis et sites utiles. Lecture par le groupe Focus, gestion par les admins.
-- Ré-exécutable sans risque : ne supprime aucune donnée.
create table if not exists public.focus_ressources (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(trim(titre)) > 0),
  description text not null default '',
  categorie text not null default '', -- texte libre : une nouvelle valeur crée une nouvelle rubrique
  lien_ios text not null default '' check (lien_ios = '' or lien_ios ~ '^https://'),
  lien_android text not null default '' check (lien_android = '' or lien_android ~ '^https://'),
  lien_web text not null default '' check (lien_web = '' or lien_web ~ '^https?://'),
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.focus_ressources enable row level security;
revoke all on public.focus_ressources from anon;
grant select, insert, update, delete on public.focus_ressources to authenticated, service_role;
drop policy if exists "ressources: admin gère tout" on public.focus_ressources;
drop policy if exists "ressources: lecture par le groupe Focus" on public.focus_ressources;
create policy "ressources: admin gère tout" on public.focus_ressources for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "ressources: lecture par le groupe Focus" on public.focus_ressources for select to authenticated using (public.is_focus());
