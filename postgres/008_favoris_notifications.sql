-- Favoris et notifications. Additif : une colonne nullable sur ouvrages et deux tables nouvelles.
-- ouvrages.ref_livre : identifiant du livre tel que renvoyé par la recherche (isbn:<ISBN-13> ou ol:/works/OL…W).
-- Colonne nullable sans valeur par défaut : modification de catalogue sans réécriture de la table.
ALTER TABLE bdd_clap.ouvrages ADD COLUMN IF NOT EXISTS ref_livre varchar(40);
CREATE INDEX IF NOT EXISTS ouvrages_ref_livre_idx ON bdd_clap.ouvrages (ref_livre) WHERE ref_livre IS NOT NULL;
-- favoris : cible = identifiant de boîte (texte d'entier) ou référence de livre. titre et auteur sont
-- des copies affichées dans l'onglet, pour un livre favori qui n'est dans aucune boîte.
-- Pas de clé étrangère sur cible (cible polymorphe). Les lignes disparaissent avec le compte.
CREATE TABLE IF NOT EXISTS bdd_clap.favoris (
 id_favori bigserial PRIMARY KEY,
 id_uti integer NOT NULL REFERENCES bdd_clap.utilisateurs(id_uti) ON DELETE CASCADE,
 type text NOT NULL CHECK (type IN ('boite', 'livre')),
 cible text NOT NULL CHECK (char_length(cible) BETWEEN 1 AND 40),
 titre varchar(150),
 auteur varchar(150),
 cree_le timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT favoris_utilisateur_cible_unique UNIQUE (id_uti, type, cible)
);
CREATE INDEX IF NOT EXISTS favoris_cible_idx ON bdd_clap.favoris (type, cible);
-- notifications : une ligne par utilisateur et par exemplaire déposé (pas de doublon si boîte et livre
-- sont tous deux favoris). Aucun nom de déposant n'est stocké.
CREATE TABLE IF NOT EXISTS bdd_clap.notifications (
 id_notification bigserial PRIMARY KEY,
 id_uti integer NOT NULL REFERENCES bdd_clap.utilisateurs(id_uti) ON DELETE CASCADE,
 type text NOT NULL CHECK (type IN ('boite', 'livre')),
 id_cible text NOT NULL,
 id_exemplaire integer NOT NULL REFERENCES bdd_clap.exemplaires(id_exemplaire) ON DELETE CASCADE,
 id_boite integer NOT NULL REFERENCES bdd_clap.boites(id_boite) ON DELETE CASCADE,
 cree_le timestamptz NOT NULL DEFAULT now(),
 lu boolean NOT NULL DEFAULT false,
 CONSTRAINT notifications_utilisateur_exemplaire_unique UNIQUE (id_uti, id_exemplaire)
);
CREATE INDEX IF NOT EXISTS notifications_utilisateur_recentes_idx ON bdd_clap.notifications (id_uti, cree_le DESC, id_notification DESC);
CREATE INDEX IF NOT EXISTS notifications_utilisateur_non_lues_idx ON bdd_clap.notifications (id_uti) WHERE NOT lu;
