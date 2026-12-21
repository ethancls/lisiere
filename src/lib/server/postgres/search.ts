import type {Pool} from 'pg';
import {searchGroupLimit,type SearchResults} from '../../types/search.ts';

const containsPattern=(text:string)=>'%'+text.replace(/[\\%_]/g,'\\$&')+'%';
const prefixPattern=(text:string)=>text.replace(/[\\%_]/g,'\\$&')+'%';
const fold=(value:string)=>`regexp_replace(normalize(lower(${value}), NFD), U&'[\\0300-\\036F]', '', 'g')`;
const boxName=`coalesce(b.ref_source, 'Boîte #' || b.id_boite::text || ' — ' || c.nom_officiel)`;

export async function searchAll(pool:Pool,query:string):Promise<SearchResults>{
 const contains=containsPattern(query),prefix=prefixPattern(query);
 const client=await pool.connect();
 try{
  await client.query('BEGIN READ ONLY ISOLATION LEVEL REPEATABLE READ');
  const boxes=await client.query(`
    SELECT b.id_boite AS id, ${boxName} AS name, coalesce(b.adresse, 'Adresse non renseignée') AS address, c.nom_officiel AS city, c.code_postal AS "postalCode"
    FROM bdd_clap.boites b JOIN bdd_clap.communes c USING (id_commune)
    WHERE ${fold('b.ref_source')} LIKE ${fold('$1::text')} OR ${fold('b.adresse')} LIKE ${fold('$1::text')}
     OR ${fold('c.nom_officiel')} LIKE ${fold('$1::text')} OR c.code_postal LIKE $1::text
    ORDER BY (${fold('b.ref_source')} LIKE ${fold('$2::text')}) DESC NULLS LAST, name, b.id_boite LIMIT $3`,[contains,prefix,searchGroupLimit]);
  const communes=await client.query(`
    SELECT c.id_commune AS id, c.nom_officiel AS name, c.code_postal AS "postalCode", d.nom AS department,
     (SELECT count(*)::int FROM bdd_clap.boites b WHERE b.id_commune = c.id_commune) AS "boxCount"
    FROM bdd_clap.communes c LEFT JOIN bdd_clap.departement d USING (id_dept)
    WHERE ${fold('c.nom_officiel')} LIKE ${fold('$1::text')} OR c.code_postal LIKE $1::text
    ORDER BY (${fold('c.nom_officiel')} LIKE ${fold('$2::text')} OR c.code_postal LIKE $2::text) DESC, c.nom_officiel, c.code_postal LIMIT $3`,[contains,prefix,searchGroupLimit]);
  const books=await client.query(`
    SELECT e.id_exemplaire AS id, o.titre AS title, o.auteur AS author, b.id_boite AS "boxId", ${boxName} AS "boxName", c.nom_officiel AS city
    FROM bdd_clap.livre_position p
    JOIN bdd_clap.exemplaires e USING (id_exemplaire)
    JOIN bdd_clap.ouvrages o USING (id_ouvrage)
    JOIN bdd_clap.boites b ON b.id_boite = p.id_boite
    JOIN bdd_clap.communes c USING (id_commune)
    WHERE ${fold('o.titre')} LIKE ${fold('$1::text')} OR ${fold('o.auteur')} LIKE ${fold('$1::text')}
    ORDER BY (${fold('o.titre')} LIKE ${fold('$2::text')}) DESC, o.titre, e.id_exemplaire LIMIT $3`,[contains,prefix,searchGroupLimit]);
  await client.query('COMMIT');
  return {boxes:boxes.rows,communes:communes.rows,books:books.rows};
 }catch(error){
  await client.query('ROLLBACK').catch(()=>{});
  throw error;
 }finally{client.release();}
}
