-- Exercices : faisable seul·e au looper (true), non (false), ou à préciser (null). Filtre de la page Exercices de Formation Focus.
-- Ré-exécutable sans risque.
alter table public.exercices add column if not exists looper boolean;
comment on column public.exercices.looper is 'Faisable seul·e au looper : true, false, ou null si à préciser';
