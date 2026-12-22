-- Ateliers ponctuels : préparation du déroulé d'une journée (admin → Ateliers).
-- Un atelier = titre, description, date, heure de début, et un déroulé ordonné
-- d'exercices (ids de public.exercices) et de pauses (libellé libre), chacun avec une durée.
-- À exécuter dans Supabase → SQL Editor (nécessite is_admin()). Ré-exécutable sans risque.

create table if not exists public.ateliers (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  description text,
  date date,
  heure_debut time,
  -- Déroulé dans l'ordre de la journée. Chaque élément :
  --   { "type": "exercice", "exercice_id": "<uuid>", "duree": 20, "note": "..." }
  --   { "type": "pause", "libelle": "Pause café", "duree": 15 }
  -- (duree en minutes, note facultative)
  deroule jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ateliers_date_idx on public.ateliers (date desc);

alter table public.ateliers enable row level security;
grant select, insert, update, delete on public.ateliers to authenticated;
grant select, insert, update, delete on public.ateliers to service_role;

drop policy if exists "ateliers: admin gère tout" on public.ateliers;
create policy "ateliers: admin gère tout"
  on public.ateliers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Pas de clé étrangère possible dans du jsonb : un exercice supprimé est retiré des déroulés qui l'utilisent
create or replace function public.exercices_retirer_des_ateliers()
returns trigger
language plpgsql
as $$
begin
  update public.ateliers
  set deroule = coalesce((
    select jsonb_agg(e order by i)
    from jsonb_array_elements(deroule) with ordinality as t(e, i)
    where coalesce(e->>'exercice_id', '') <> old.id::text
  ), '[]'::jsonb)
  where deroule @> jsonb_build_array(jsonb_build_object('exercice_id', old.id::text));
  return old;
end;
$$;

drop trigger if exists exercices_retirer_des_ateliers on public.exercices;
create trigger exercices_retirer_des_ateliers
  after delete on public.exercices
  for each row execute function public.exercices_retirer_des_ateliers();

-- Étiquette « Jeu » : une étiquette comme les autres (notions_objectifs), repérée par son libellé.
insert into public.notions_objectifs (libelle)
select 'Jeu'
where not exists (select 1 from public.notions_objectifs where lower(libelle) = 'jeu');
