-- Favoris et notifications. Additif : deux tables nouvelles, aucune table ni donnée existante modifiée.
-- favoris : un favori par utilisateur et par cible (boîte ou exemplaire). id_cible n'a pas de clé étrangère
-- car la cible est polymorphe ; les lignes disparaissent avec le compte (ON DELETE CASCADE sur id_uti).
CREATE TABLE IF NOT EXISTS bdd_clap.favoris (
 id_favori bigserial PRIMARY KEY,
 id_uti integer NOT NULL REFERENCES bdd_clap.utilisateurs(id_uti) ON DELETE CASCADE,
 type text NOT NULL CHECK (type IN ('boite', 'livre')),
 id_cible integer NOT NULL,
 cree_le timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT favoris_utilisateur_cible_unique UNIQUE (id_uti, type, id_cible)
);
CREATE INDEX IF NOT EXISTS favoris_cible_idx ON bdd_clap.favoris (type, id_cible);
-- notifications : une ligne par utilisateur et par exemplaire déposé, ce qui évite les doublons
-- lorsque l'utilisateur a mis en favori à la fois la boîte et le livre. Aucun nom de déposant n'est stocké.
CREATE TABLE IF NOT EXISTS bdd_clap.notifications (
 id_notification bigserial PRIMARY KEY,
 id_uti integer NOT NULL REFERENCES bdd_clap.utilisateurs(id_uti) ON DELETE CASCADE,
 type text NOT NULL CHECK (type IN ('boite', 'livre')),
 id_cible integer NOT NULL,
 id_exemplaire integer NOT NULL REFERENCES bdd_clap.exemplaires(id_exemplaire) ON DELETE CASCADE,
 id_boite integer NOT NULL REFERENCES bdd_clap.boites(id_boite) ON DELETE CASCADE,
 cree_le timestamptz NOT NULL DEFAULT now(),
 lu boolean NOT NULL DEFAULT false,
 CONSTRAINT notifications_utilisateur_exemplaire_unique UNIQUE (id_uti, id_exemplaire)
);
CREATE INDEX IF NOT EXISTS notifications_utilisateur_recentes_idx ON bdd_clap.notifications (id_uti, cree_le DESC, id_notification DESC);
CREATE INDEX IF NOT EXISTS notifications_utilisateur_non_lues_idx ON bdd_clap.notifications (id_uti) WHERE NOT lu;
