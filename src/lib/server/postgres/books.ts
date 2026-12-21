import type {Pool} from 'pg';
import type {BookInput, BoxBook} from '../../types/books.ts';
import {notifyFavoriteDeposit} from './favorites.ts';
import {bookReference} from '../../types/favorites.ts';

export async function listBoxBooks(pool: Pool, boxId: number, userId: number | null) {
 const {rows} = await pool.query<{books: BoxBook[]}>(`
  SELECT COALESCE((
   SELECT json_agg(json_build_object('id', e.id_exemplaire, 'title', o.titre,
    'author', o.auteur, 'publisher', o.editeur, 'isbn', o.isbn, 'info', o.infos, 'genre', o.genre,
    'reference', o.ref_livre, 'favorite', EXISTS (SELECT 1 FROM bdd_clap.favoris f WHERE f.id_uti = $2 AND f.type = 'livre' AND f.cible = o.ref_livre),
    'mine', EXISTS (SELECT 1 FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire AND m.type = 'Depot' AND m.id_uti = $2))
    ORDER BY p.date_maj DESC NULLS LAST, e.id_exemplaire DESC)
   FROM bdd_clap.livre_position p
   JOIN bdd_clap.exemplaires e USING (id_exemplaire)
   JOIN bdd_clap.ouvrages o USING (id_ouvrage)
   WHERE p.id_boite = b.id_boite
  ), '[]'::json) AS books
  FROM bdd_clap.boites b WHERE b.id_boite = $1`, [boxId, userId]);
 return rows[0]?.books ?? null;
}

export async function depositBook(pool: Pool, boxId: number, userId: number, book: BookInput) {
 const client = await pool.connect();
 let discard = false;
 try {
  await client.query('BEGIN');
  const box = await client.query('SELECT id_boite FROM bdd_clap.boites WHERE id_boite = $1 FOR KEY SHARE', [boxId]);
  if (!box.rowCount) {
   await client.query('ROLLBACK');
   return null;
  }
  const reference = bookReference(book.isbn, book.workKey);
  const {rows: [work]} = await client.query<{id_ouvrage: number}>(`
   INSERT INTO bdd_clap.ouvrages (titre, auteur, editeur, isbn, infos, genre, ref_livre)
   VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_ouvrage`, [book.title, book.author, book.publisher, book.isbn, book.info, book.genre, reference]);
  const {rows: [copy]} = await client.query<{id_exemplaire: number}>(`
   INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire`, [work.id_ouvrage]);
  await client.query(`
   INSERT INTO bdd_clap.livre_position (id_exemplaire, id_boite) VALUES ($1, $2)`, [copy.id_exemplaire, boxId]);
  await client.query(`
   INSERT INTO bdd_clap.mouvements (id_exemplaire, id_boite, id_uti, type)
   VALUES ($1, $2, $3, 'Depot')`, [copy.id_exemplaire, boxId, userId]);
  await notifyFavoriteDeposit(client, {exemplaireId: copy.id_exemplaire, boxId, depositorId: userId, reference});
  await client.query('COMMIT');
  return {id: copy.id_exemplaire, ...book};
 } catch (error) {
  try { await client.query('ROLLBACK'); } catch { discard = true; }
  throw error;
 } finally {
  client.release(discard);
 }
}

export type DeleteBookCopyResult = 'deleted' | 'not_found' | 'forbidden';

export async function deleteBookCopy(pool: Pool, exemplaireId: number, userId: number): Promise<DeleteBookCopyResult> {
 const client = await pool.connect();
 let discard = false;
 try {
  await client.query('BEGIN');
  const {rows: [copy]} = await client.query<{id_ouvrage: number; ownDepot: number; movementCount: number}>(`
   SELECT e.id_ouvrage,
    (SELECT count(*)::int FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire AND m.type = 'Depot' AND m.id_uti = $2) AS "ownDepot",
    (SELECT count(*)::int FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire) AS "movementCount"
   FROM bdd_clap.exemplaires e WHERE e.id_exemplaire = $1 FOR UPDATE`, [exemplaireId, userId]);
  if (!copy) {
   await client.query('ROLLBACK');
   return 'not_found';
  }
  if (copy.ownDepot < 1 || copy.movementCount > 1) {
   await client.query('ROLLBACK');
   return 'forbidden';
  }
  await client.query('DELETE FROM bdd_clap.notifications WHERE id_exemplaire = $1', [exemplaireId]);
  await client.query('DELETE FROM bdd_clap.mouvements WHERE id_exemplaire = $1', [exemplaireId]);
  await client.query('DELETE FROM bdd_clap.livre_position WHERE id_exemplaire = $1', [exemplaireId]);
  await client.query('DELETE FROM bdd_clap.exemplaires WHERE id_exemplaire = $1', [exemplaireId]);
  await client.query('DELETE FROM bdd_clap.ouvrages WHERE id_ouvrage = $1 AND NOT EXISTS (SELECT 1 FROM bdd_clap.exemplaires e WHERE e.id_ouvrage = $1)', [copy.id_ouvrage]);
  await client.query('COMMIT');
  return 'deleted';
 } catch (error) {
  try { await client.query('ROLLBACK'); } catch { discard = true; }
  throw error;
 } finally {
  client.release(discard);
 }
}
