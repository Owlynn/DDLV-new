-- 1. Bibliothèque d'intervalles : des morceaux connus pour reconnaître chaque intervalle, montant et descendant.
--    auteur_id null = proposé par la formatrice ; sinon ajouté par un élève. Tout le groupe Focus lit tout.
-- 2. exercices.visible_focus : montre un exercice dans la page « Exercices » de Formation Focus même sans séance ni devoir.
-- Ré-exécutable sans risque : ne supprime aucune donnée.

create table if not exists public.intervalles_morceaux (
  id uuid primary key default gen_random_uuid(),
  demi_tons smallint not null check (demi_tons between 1 and 12),
  sens text not null check (sens in ('montant', 'descendant')),
  titre text not null check (length(trim(titre)) between 1 and 200),
  artiste text not null default '' check (length(artiste) <= 200),
  passage text not null default '' check (length(passage) <= 300), -- où entendre l'intervalle
  auteur_id uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists intervalles_morceaux_auteur_idx on public.intervalles_morceaux (auteur_id);

alter table public.intervalles_morceaux enable row level security;
revoke all on public.intervalles_morceaux from anon;
grant select, insert, update, delete on public.intervalles_morceaux to authenticated, service_role;

drop policy if exists "morceaux: admin gère tout" on public.intervalles_morceaux;
drop policy if exists "morceaux: lecture par le groupe Focus" on public.intervalles_morceaux;
drop policy if exists "morceaux: un élève Focus ajoute les siens" on public.intervalles_morceaux;
drop policy if exists "morceaux: l'auteur modifie" on public.intervalles_morceaux;
drop policy if exists "morceaux: l'auteur supprime" on public.intervalles_morceaux;
create policy "morceaux: admin gère tout" on public.intervalles_morceaux for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "morceaux: lecture par le groupe Focus" on public.intervalles_morceaux for select to authenticated using (public.is_focus());
create policy "morceaux: un élève Focus ajoute les siens" on public.intervalles_morceaux for insert to authenticated
  with check (auteur_id = auth.uid() and public.is_focus());
create policy "morceaux: l'auteur modifie" on public.intervalles_morceaux for update to authenticated
  using (auteur_id = auth.uid() and public.is_focus()) with check (auteur_id = auth.uid() and public.is_focus());
create policy "morceaux: l'auteur supprime" on public.intervalles_morceaux for delete to authenticated
  using (auteur_id = auth.uid() and public.is_focus());

alter table public.exercices add column if not exists visible_focus boolean not null default false;
drop policy if exists "exercices: lecture de la bibliothèque Focus" on public.exercices;
create policy "exercices: lecture de la bibliothèque Focus" on public.exercices for select to authenticated
  using (visible_focus and public.is_focus());
