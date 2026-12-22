-- Notions de la Formation Focus : une carte par notion abordée en séance (page « Notions » de l'espace élève).
-- Les élèves Focus lisent les notions publiées ; les admins gèrent tout. À ne pas confondre avec notions_objectifs,
-- la liste des étiquettes d'exercices. Ré-exécutable sans risque : ne supprime aucune donnée.

create table if not exists public.focus_notions (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(trim(titre)) > 0),
  contenu text not null default '',
  categorie text not null default '', -- texte libre : une nouvelle valeur crée une nouvelle rubrique
  seances uuid[] not null default '{}', -- ids de focus_seances où la notion a été abordée
  publiee boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace trigger focus_notions_maj_updated_at
  before update on public.focus_notions
  for each row execute function public.focus_seances_maj_updated_at();

alter table public.focus_notions enable row level security;
revoke all on public.focus_notions from anon;
grant select, insert, update, delete on public.focus_notions to authenticated, service_role;

drop policy if exists "notions focus: admin gère tout" on public.focus_notions;
drop policy if exists "notions focus: lecture par le groupe Focus" on public.focus_notions;
create policy "notions focus: admin gère tout" on public.focus_notions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "notions focus: lecture par le groupe Focus" on public.focus_notions for select to authenticated
  using (publiee and public.is_focus());
