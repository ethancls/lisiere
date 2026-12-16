import type {Pool, PoolClient} from 'pg';
import type {AppNotification, FavoriteBook, FavoriteBox, FavoriteType, NotificationPage, Page} from '#lib/types/favorites.ts';

const fold = (expression: string) => `regexp_replace(normalize(lower(btrim(${expression})), NFD), U&'[\\0300-\\036F]', '', 'g')`;

const targetExists: Record<FavoriteType, string> = {
 boite: 'SELECT 1 FROM bdd_clap.boites WHERE id_boite = $1',
 livre: 'SELECT 1 FROM bdd_clap.exemplaires WHERE id_exemplaire = $1'
};

export async function setFavorite(pool: Pool, userId: number, type: FavoriteType, id: number) {
 const {rowCount} = await pool.query(targetExists[type], [id]);
 if (!rowCount) return false;
 await pool.query(`
  INSERT INTO bdd_clap.favoris (id_uti, type, id_cible) VALUES ($1, $2, $3)
  ON CONFLICT (id_uti, type, id_cible) DO NOTHING`, [userId, type, id]);
 return true;
}

export async function removeFavorite(pool: Pool, userId: number, type: FavoriteType, id: number) {
 await pool.query('DELETE FROM bdd_clap.favoris WHERE id_uti = $1 AND type = $2 AND id_cible = $3', [userId, type, id]);
}

export async function isFavorite(pool: Pool, userId: number, type: FavoriteType, id: number) {
 const {rows} = await pool.query<{favorite: boolean}>(
  'SELECT EXISTS (SELECT 1 FROM bdd_clap.favoris WHERE id_uti = $1 AND type = $2 AND id_cible = $3) AS favorite',
  [userId, type, id]);
 return rows[0].favorite;
}

export async function listFavoriteBoxes(pool: Pool, userId: number, page: number, pageSize: number): Promise<Page<FavoriteBox>> {
 const offset = (page - 1) * pageSize;
 const {rows: [count]} = await pool.query<{total: number}>(
  `SELECT count(*)::int AS total FROM bdd_clap.favoris WHERE id_uti = $1 AND type = 'boite'`, [userId]);
 const {rows} = await pool.query<FavoriteBox>(`
  SELECT b.id_boite AS id, b.ref_source AS "reference", b.adresse AS address, c.nom_officiel AS commune,
   c.code_postal AS "postalCode", f.cree_le AS "addedAt"
  FROM bdd_clap.favoris f
  JOIN bdd_clap.boites b ON b.id_boite = f.id_cible
  JOIN bdd_clap.communes c ON c.id_commune = b.id_commune
  WHERE f.id_uti = $1 AND f.type = 'boite'
  ORDER BY f.cree_le DESC, f.id_favori DESC
  LIMIT $2 OFFSET $3`, [userId, pageSize, offset]);
 return {items: rows, total: count.total, page, pageSize, hasMore: offset + rows.length < count.total};
}

export async function listFavoriteBooks(pool: Pool, userId: number, page: number, pageSize: number): Promise<Page<FavoriteBook>> {
 const offset = (page - 1) * pageSize;
 const {rows: [count]} = await pool.query<{total: number}>(
  `SELECT count(*)::int AS total FROM bdd_clap.favoris WHERE id_uti = $1 AND type = 'livre'`, [userId]);
 const {rows} = await pool.query<FavoriteBook>(`
  SELECT e.id_exemplaire AS id, o.titre AS title, o.auteur AS author, o.genre AS genre, f.cree_le AS "addedAt",
   b.id_boite AS "boxId", b.ref_source AS "boxReference", b.adresse AS "boxAddress",
   c.nom_officiel AS commune, c.code_postal AS "postalCode"
  FROM bdd_clap.favoris f
  JOIN bdd_clap.exemplaires e ON e.id_exemplaire = f.id_cible
  JOIN bdd_clap.ouvrages o ON o.id_ouvrage = e.id_ouvrage
  LEFT JOIN LATERAL (
   SELECT p.id_boite FROM bdd_clap.livre_position p
   WHERE p.id_exemplaire = e.id_exemplaire
   ORDER BY p.date_maj DESC NULLS LAST LIMIT 1
  ) p ON true
  LEFT JOIN bdd_clap.boites b ON b.id_boite = p.id_boite
  LEFT JOIN bdd_clap.communes c ON c.id_commune = b.id_commune
  WHERE f.id_uti = $1 AND f.type = 'livre'
  ORDER BY f.cree_le DESC, f.id_favori DESC
  LIMIT $2 OFFSET $3`, [userId, pageSize, offset]);
 return {items: rows, total: count.total, page, pageSize, hasMore: offset + rows.length < count.total};
}

export async function listNotifications(pool: Pool, userId: number, page: number, pageSize: number): Promise<NotificationPage> {
 const offset = (page - 1) * pageSize;
 const {rows: [counts]} = await pool.query<{total: number; unread: number}>(`
  SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT lu)::int AS unread
  FROM bdd_clap.notifications WHERE id_uti = $1`, [userId]);
 const {rows} = await pool.query<AppNotification>(`
  SELECT n.id_notification AS id, n.type, NOT n.lu AS unread, n.cree_le AS "createdAt",
   o.titre AS title, o.auteur AS author, b.id_boite AS "boxId", b.ref_source AS "boxReference",
   b.adresse AS "boxAddress", c.nom_officiel AS commune, c.code_postal AS "postalCode"
  FROM bdd_clap.notifications n
  JOIN bdd_clap.exemplaires e ON e.id_exemplaire = n.id_exemplaire
  JOIN bdd_clap.ouvrages o ON o.id_ouvrage = e.id_ouvrage
  JOIN bdd_clap.boites b ON b.id_boite = n.id_boite
  JOIN bdd_clap.communes c ON c.id_commune = b.id_commune
  WHERE n.id_uti = $1
  ORDER BY n.cree_le DESC, n.id_notification DESC
  LIMIT $2 OFFSET $3`, [userId, pageSize, offset]);
 return {items: rows, total: counts.total, unread: counts.unread, page, pageSize, hasMore: offset + rows.length < counts.total};
}

export async function markAllNotificationsRead(pool: Pool, userId: number) {
 await pool.query('UPDATE bdd_clap.notifications SET lu = true WHERE id_uti = $1 AND NOT lu', [userId]);
}

export async function notifyFavoriteDeposit(client: PoolClient, deposit: {exemplaireId: number; boxId: number; depositorId: number; title: string; author: string}) {
 await client.query(`
  INSERT INTO bdd_clap.notifications (id_uti, type, id_cible, id_exemplaire, id_boite)
  SELECT DISTINCT ON (f.id_uti) f.id_uti, f.type, f.id_cible, $1::integer, $2::integer
  FROM bdd_clap.favoris f
  WHERE f.id_uti <> $3::integer AND (
   (f.type = 'boite' AND f.id_cible = $2::integer)
   OR (f.type = 'livre' AND EXISTS (
    SELECT 1 FROM bdd_clap.exemplaires fe
    JOIN bdd_clap.ouvrages fo ON fo.id_ouvrage = fe.id_ouvrage
    WHERE fe.id_exemplaire = f.id_cible
     AND ${fold('fo.titre')} = ${fold('$4::text')}
     AND ${fold(`coalesce(fo.auteur, '')`)} = ${fold('$5::text')})))
  ORDER BY f.id_uti, CASE f.type WHEN 'livre' THEN 0 ELSE 1 END
  ON CONFLICT (id_uti, id_exemplaire) DO NOTHING`,
 [deposit.exemplaireId, deposit.boxId, deposit.depositorId, deposit.title, deposit.author]);
}
