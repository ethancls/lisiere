import type {Pool, PoolClient} from 'pg';
import type {AppNotification, FavoriteBook, FavoriteBox, FavoriteType, NotificationPage, Page} from '#lib/types/favorites.ts';

export async function setFavoriteBox(pool: Pool, userId: number, boxId: number) {
 const {rowCount} = await pool.query('SELECT 1 FROM bdd_clap.boites WHERE id_boite = $1', [boxId]);
 if (!rowCount) return false;
 await pool.query(`
  INSERT INTO bdd_clap.favoris (id_uti, type, cible) VALUES ($1, 'boite', $2)
  ON CONFLICT (id_uti, type, cible) DO NOTHING`, [userId, String(boxId)]);
 return true;
}

export async function setFavoriteBook(pool: Pool, userId: number, reference: string, title: string, author: string | null) {
 await pool.query(`
  INSERT INTO bdd_clap.favoris (id_uti, type, cible, titre, auteur) VALUES ($1, 'livre', $2, $3, $4)
  ON CONFLICT (id_uti, type, cible) DO NOTHING`, [userId, reference, title, author]);
}

export async function removeFavorite(pool: Pool, userId: number, type: FavoriteType, cible: string) {
 await pool.query('DELETE FROM bdd_clap.favoris WHERE id_uti = $1 AND type = $2 AND cible = $3', [userId, type, cible]);
}

export async function isFavorite(pool: Pool, userId: number, type: FavoriteType, cible: string) {
 const {rows} = await pool.query<{favorite: boolean}>(
  'SELECT EXISTS (SELECT 1 FROM bdd_clap.favoris WHERE id_uti = $1 AND type = $2 AND cible = $3) AS favorite',
  [userId, type, cible]);
 return rows[0].favorite;
}

export async function listFavoriteBoxes(pool: Pool, userId: number, page: number, pageSize: number): Promise<Page<FavoriteBox>> {
 const offset = (page - 1) * pageSize;
 const {rows: [count]} = await pool.query<{total: number}>(
  `SELECT count(*)::int AS total FROM bdd_clap.favoris WHERE id_uti = $1 AND type = 'boite'`, [userId]);
 const {rows} = await pool.query<FavoriteBox>(`
  SELECT b.id_boite AS id, b.ref_source AS "reference", b.adresse AS address, c.nom_officiel AS commune,
   c.code_postal AS "postalCode", f.cree_le AS "addedAt",
   (SELECT count(*)::int FROM bdd_clap.livre_position lp WHERE lp.id_boite = b.id_boite) AS "bookCount"
  FROM bdd_clap.favoris f
  JOIN bdd_clap.boites b ON b.id_boite::text = f.cible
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
  SELECT f.cible AS reference, f.titre AS title, f.auteur AS author, f.cree_le AS "addedAt",
   b.id_boite AS "boxId", b.ref_source AS "boxReference", b.adresse AS "boxAddress",
   c.nom_officiel AS commune, c.code_postal AS "postalCode", (SELECT count(DISTINCT lp.id_boite)::int FROM bdd_clap.ouvrages o
    JOIN bdd_clap.exemplaires e ON e.id_ouvrage = o.id_ouvrage
    JOIN bdd_clap.livre_position lp ON lp.id_exemplaire = e.id_exemplaire
    WHERE o.ref_livre = f.cible AND lp.id_boite IS NOT NULL) AS "boxCount"
  FROM bdd_clap.favoris f
  LEFT JOIN LATERAL (
   SELECT lp.id_boite FROM bdd_clap.ouvrages o
   JOIN bdd_clap.exemplaires e ON e.id_ouvrage = o.id_ouvrage
   JOIN bdd_clap.livre_position lp ON lp.id_exemplaire = e.id_exemplaire
   WHERE o.ref_livre = f.cible AND lp.id_boite IS NOT NULL
   ORDER BY lp.date_maj DESC NULLS LAST LIMIT 1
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

export async function markNotificationsRead(pool: Pool, userId: number, ids: number[]) {
 await pool.query('UPDATE bdd_clap.notifications SET lu = true WHERE id_uti = $1 AND id_notification = ANY($2::integer[]) AND NOT lu', [userId, ids]);
 return unreadNotificationCount(pool, userId);
}

export async function unreadNotificationCount(pool: Pool, userId: number) {
 const {rows: [row]} = await pool.query<{unread: number}>('SELECT count(*)::int AS unread FROM bdd_clap.notifications WHERE id_uti = $1 AND NOT lu', [userId]);
 return row.unread;
}

export async function notifyFavoriteDeposit(client: PoolClient, deposit: {exemplaireId: number; boxId: number; depositorId: number; reference: string | null}) {
 await client.query(`
  INSERT INTO bdd_clap.notifications (id_uti, type, id_cible, id_exemplaire, id_boite)
  SELECT DISTINCT ON (f.id_uti) f.id_uti, f.type, f.cible, $1::integer, $2::integer
  FROM bdd_clap.favoris f
  WHERE f.id_uti <> $3::integer AND (
   (f.type = 'boite' AND f.cible = $4::text)
   OR (f.type = 'livre' AND $5::text IS NOT NULL AND f.cible = $5::text))
  ORDER BY f.id_uti, CASE f.type WHEN 'livre' THEN 0 ELSE 1 END
  ON CONFLICT (id_uti, id_exemplaire) DO NOTHING`,
 [deposit.exemplaireId, deposit.boxId, deposit.depositorId, String(deposit.boxId), deposit.reference]);
}
