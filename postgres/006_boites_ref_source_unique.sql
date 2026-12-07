DO $$
DECLARE doublons integer;
BEGIN
 SELECT count(*) INTO doublons FROM (SELECT ref_source FROM bdd_clap.boites WHERE ref_source IS NOT NULL GROUP BY ref_source HAVING count(*) > 1) d;
 IF doublons > 0 THEN
  RAISE EXCEPTION 'bdd_clap.boites.ref_source contient % référence(s) en doublon', doublons
   USING HINT = 'Corriger les doublons (SELECT ref_source, count(*) FROM bdd_clap.boites GROUP BY ref_source HAVING count(*) > 1) avant de créer l’index unique.';
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS boites_ref_source_unique ON bdd_clap.boites (ref_source);
