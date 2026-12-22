-- Scripts d'impro de la Formation Focus : la structure d'une impro notée après coup (qui entre quand, et jusqu'à quand).
-- Tout le groupe Focus lit tous les scripts ; chacun ne modifie que les siens ; un admin gère tout.
-- Nécessite is_admin() (20261007_student_tags_admin_rls.sql), is_focus() et devoirs_enregistrements (20261116_co_suivi_focus.sql).
-- Ré-exécutable sans risque : ne supprime aucune donnée.

create table if not exists public.impro_scripts (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  enregistrement_id uuid references public.devoirs_enregistrements (id) on delete set null, -- l'impro scriptée, si elle est dans le co-suivi
  titre text not null default '' check (length(titre) <= 200),
  duree numeric check (duree is null or duree > 0), -- en secondes
  blocs jsonb not null default '[]'::jsonb check (jsonb_typeof(blocs) = 'array' and pg_column_size(blocs) < 200000), -- voir lib/scripts-impro.ts
  remarques text not null default '' check (length(remarques) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists impro_scripts_auteur_idx on public.impro_scripts (auteur_id);
create index if not exists impro_scripts_enregistrement_idx on public.impro_scripts (enregistrement_id);

drop trigger if exists impro_scripts_maj_updated_at on public.impro_scripts;
create trigger impro_scripts_maj_updated_at
  before update on public.impro_scripts
  for each row execute function public.focus_seances_maj_updated_at();

alter table public.impro_scripts enable row level security;
revoke all on public.impro_scripts from anon;
grant select, insert, update, delete on public.impro_scripts to authenticated, service_role;

drop policy if exists "scripts: admin gère tout" on public.impro_scripts;
drop policy if exists "scripts: lecture par le groupe Focus" on public.impro_scripts;
drop policy if exists "scripts: un élève Focus crée les siens" on public.impro_scripts;
drop policy if exists "scripts: l'auteur modifie" on public.impro_scripts;
drop policy if exists "scripts: l'auteur supprime" on public.impro_scripts;

create policy "scripts: admin gère tout"
  on public.impro_scripts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "scripts: lecture par le groupe Focus"
  on public.impro_scripts for select to authenticated using (public.is_focus());
create policy "scripts: un élève Focus crée les siens"
  on public.impro_scripts for insert to authenticated
  with check (auteur_id = auth.uid() and public.is_focus());
create policy "scripts: l'auteur modifie"
  on public.impro_scripts for update to authenticated
  using (auteur_id = auth.uid() and public.is_focus()) with check (auteur_id = auth.uid() and public.is_focus());
create policy "scripts: l'auteur supprime"
  on public.impro_scripts for delete to authenticated
  using (auteur_id = auth.uid() and public.is_focus());
