-- Exercices : auteur et source (ex. les fiches importées de ressources-improvisation-vocale.org = « Sources RIV »).
-- Étiquettes (notions_objectifs) : un type pour séparer les notions des objectifs.
-- À exécuter dans Supabase → SQL Editor. Ré-exécutable sans risque.

alter table public.exercices add column if not exists auteur text;
alter table public.exercices add column if not exists source text;     -- ex. « Sources RIV »
alter table public.exercices add column if not exists source_url text; -- lien vers la fiche d'origine

-- 'notion' (domaine musical : harmonie, rythme…), 'objectif' (ce qu'on travaille : écoute, présence…),
-- null = autre étiquette (Jeu, Fiche théorique…)
alter table public.notions_objectifs add column if not exists type text;
alter table public.notions_objectifs drop constraint if exists notions_objectifs_type_check;
alter table public.notions_objectifs add constraint notions_objectifs_type_check check (type is null or type in ('notion', 'objectif'));

-- Types des étiquettes qui existaient avant l'import RIV
update public.notions_objectifs set type = 'notion'
where type is null and lower(libelle) in ('arrangement', 'circlesong', 'harmonie', 'intervalles', 'looper');
update public.notions_objectifs set type = 'objectif'
where type is null and lower(libelle) in ('attention', 'captiver un public', 'clarté', 'cohésion', 'collaboration', 'communication',
  'communication gestuelle', 'ecoute', 'initiative', 'lâcher prise', 'présence scénique', 'rapidité', 'réactivité', 'solo', 'stabilité');

-- Fautes de frappe inutilisées (« Attention », « Initiative », « Captiver un public » existent déjà)
delete from public.notions_objectifs n
where n.libelle in ('Attentio', 'Ini', 'Captiver un publib')
  and not exists (select 1 from public.exercices e where n.id = any (e.notions_objectifs));

-- Étiquette des fiches théoriques
insert into public.notions_objectifs (libelle)
select 'Fiche théorique'
where not exists (select 1 from public.notions_objectifs where lower(libelle) = 'fiche théorique');
