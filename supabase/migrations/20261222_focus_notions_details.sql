-- Notions Focus : le contenu détaillé, affiché quand on ouvre une carte (« contenu » reste le résumé de la carte).
-- Mise en forme : « ## Titre », « - liste », et liens internes [texte](/eleve/…). Ré-exécutable sans risque.
alter table public.focus_notions add column if not exists details text not null default '';
