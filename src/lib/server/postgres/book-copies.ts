import type {Pool} from 'pg';
import type {BookCopy, BookCopyFilters, BookCopyPage} from '../../types/books.ts';

export const bookCopiesPageSize = 50;

const orders = {
 titre: 'o.titre, e.id_exemplaire, b.id_boite',
 auteur: 'o.auteur NULLS LAST, o.titre, e.id_exemplaire, b.id_boite',
 recents: 'e.id_exemplaire DESC, b.id_boite'
} as const;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

export async function listBookCopies(pool: Pool, page: number, userId: number | null, filters?: BookCopyFilters): Promise<BookCopyPage> {
 const client = await pool.connect();
 let discard = false;
 try {
  const params: unknown[] = [userId];
  const where = ['p.id_boite IS NOT NULL', '($1::int IS NULL OR $1::int > 0)'];
  const bind = (value: unknown) => `$${params.push(value)}`;
  if (filters) {
   if (filters.q) {
    const like = bind(`%${escapeLike(filters.q)}%`);
    where.push(`(o.titre ILIKE ${like} ESCAPE '\\' OR o.auteur ILIKE ${like} ESCAPE '\\')`);
   }
   if (filters.genre) where.push(`o.genre = ${bind(filters.genre)}`);
   if (filters.commune !== null) where.push(`b.id_commune = ${bind(filters.commune)}`);
   if (filters.department !== null) where.push(`c.id_dept = ${bind(filters.department)}`);
   if (filters.mine) where.push(`EXISTS (SELECT 1 FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire AND m.type = 'Depot' AND m.id_uti = $1)`);
   if (filters.favorites) where.push(`EXISTS (SELECT 1 FROM bdd_clap.favoris f WHERE f.id_uti = $1 AND f.type = 'livre' AND f.cible = o.ref_livre)`);
  }
  const from = `
   FROM bdd_clap.livre_position p
   JOIN bdd_clap.exemplaires e ON e.id_exemplaire = p.id_exemplaire
   JOIN bdd_clap.ouvrages o ON o.id_ouvrage = e.id_ouvrage
   JOIN bdd_clap.boites b ON b.id_boite = p.id_boite
   JOIN bdd_clap.communes c ON c.id_commune = b.id_commune
   WHERE ${where.join(' AND ')}`;
  const limit = bind(bookCopiesPageSize), offset = bind((page - 1) * bookCopiesPageSize);
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const {rows: [count]} = await client.query<{total: number}>(`SELECT count(*)::int AS total ${from}`, params.slice(0, -2));
  const {rows} = await client.query<BookCopy>(`
   SELECT e.id_exemplaire AS "id", o.titre AS "title", o.auteur AS "author", o.genre AS "genre",
    o.editeur AS "publisher", o.isbn AS "isbn", b.id_boite AS "boxId", b.ref_source AS "boxReference",
    b.adresse AS "boxAddress", c.nom_officiel AS "commune", c.code_postal AS "postalCode",
    o.ref_livre AS "reference", EXISTS (SELECT 1 FROM bdd_clap.favoris f WHERE f.id_uti = $1 AND f.type = 'livre' AND f.cible = o.ref_livre) AS "favorite",
    EXISTS (SELECT 1 FROM bdd_clap.mouvements m WHERE m.id_exemplaire = e.id_exemplaire AND m.type = 'Depot' AND m.id_uti = $1) AS "mine"
   ${from}
   ORDER BY ${orders[filters?.sort ?? 'titre']}
   LIMIT ${limit} OFFSET ${offset}`, params);
  await client.query('COMMIT');
  return {items: rows, total: count.total, page, pageSize: bookCopiesPageSize, hasMore: page * bookCopiesPageSize < count.total};
 } catch (error) {
  try { await client.query('ROLLBACK'); } catch { discard = true; }
  throw error;
 } finally {
  client.release(discard);
 }
}
