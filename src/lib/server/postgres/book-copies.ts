import type {Pool} from 'pg';
import type {BookCopy, BookCopyPage} from '../../types/books.ts';

export const bookCopiesPageSize = 50;

export async function listBookCopies(pool: Pool, page: number, userId: number | null): Promise<BookCopyPage> {
 const client = await pool.connect();
 let discard = false;
 try {
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const {rows: [count]} = await client.query<{total: number}>(`
   SELECT count(*)::int AS total FROM bdd_clap.livre_position WHERE id_boite IS NOT NULL`);
  const {rows} = await client.query<BookCopy>(`
   SELECT e.id_exemplaire AS "id", o.titre AS "title", o.auteur AS "author", o.genre AS "genre",
    o.editeur AS "publisher", b.id_boite AS "boxId", b.ref_source AS "boxReference",
    b.adresse AS "boxAddress", c.nom_officiel AS "commune", c.code_postal AS "postalCode",
    o.ref_livre AS "reference", EXISTS (SELECT 1 FROM bdd_clap.favoris f WHERE f.id_uti = $3 AND f.type = 'livre' AND f.cible = o.ref_livre) AS "favorite",
    EXISTS (SELECT 1 FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire AND m.type = 'Depot' AND m.id_uti = $3) AS "mine"
   FROM bdd_clap.livre_position p
   JOIN bdd_clap.exemplaires e ON e.id_exemplaire = p.id_exemplaire
   JOIN bdd_clap.ouvrages o ON o.id_ouvrage = e.id_ouvrage
   JOIN bdd_clap.boites b ON b.id_boite = p.id_boite
   JOIN bdd_clap.communes c ON c.id_commune = b.id_commune
   ORDER BY o.titre, e.id_exemplaire, b.id_boite
   LIMIT $1 OFFSET $2`, [bookCopiesPageSize, (page - 1) * bookCopiesPageSize, userId]);
  await client.query('COMMIT');
  return {items: rows, total: count.total, page, pageSize: bookCopiesPageSize, hasMore: page * bookCopiesPageSize < count.total};
 } catch (error) {
  try { await client.query('ROLLBACK'); } catch { discard = true; }
  throw error;
 } finally {
  client.release(discard);
 }
}
