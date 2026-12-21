import assert from 'node:assert/strict';
import {randomInt,randomUUID} from 'node:crypto';
import pg from 'pg';
import {postgresConfig} from '../scripts/pg-config.ts';

const base=new URL(process.env.ORIGIN);
const database=new URL(process.env.POSTGRES_URL);
assert.equal(base.hostname,'127.0.0.1');
assert.equal(database.hostname,'127.0.0.1');
assert.equal(database.pathname,'/clap_books_test');

const client=new pg.Client(postgresConfig(process.env));
await client.connect();
try{
 const suffix=randomUUID().replaceAll('-','').slice(0,8),department=randomInt(1000,1000000),commune=department;
 const postalCode=String(parseInt(suffix.slice(0,6),16)%90000+10000);
 const auth=await fetch(new URL('/api/auth/sign-up/email',base),{
  method:'POST',headers:{'Content-Type':'application/json',Origin:base.origin},
  body:JSON.stringify({name:'Cherche '+suffix,email:'search-'+suffix+'@example.test',password:randomUUID()})
 });
 assert.equal(auth.status,200);
 const cookie=auth.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ');
 await client.query("INSERT INTO bdd_clap.departement VALUES ($1,'Zoneéchec','ZZ')",[department]);
 await client.query("INSERT INTO bdd_clap.communes VALUES ($1,$2,$3,$4,$5)",[commune,'Saint-Élodie '+suffix,postalCode,postalCode,department]);
 const {rows:[box]}=await client.query(`INSERT INTO bdd_clap.boites (ref_source,adresse,id_commune) VALUES ($1,$2,$3) RETURNING id_boite`,['Boîte Verlaine '+suffix,'3 rue des Écoles',commune]);
 // Deux boîtes pour prouver que % et _ sont littéraux : l'une porte les caractères, l'autre un caractère voisin.
 const {rows:[plain]}=await client.query(`INSERT INTO bdd_clap.boites (ref_source,adresse,id_commune) VALUES (NULL,$1,$2) RETURNING id_boite`,['100% '+suffix+' réel_',commune]);
 const {rows:[trap]}=await client.query(`INSERT INTO bdd_clap.boites (ref_source,adresse,id_commune) VALUES (NULL,$1,$2) RETURNING id_boite`,[suffix+' 100A réelB',commune]);
 const deposit=async(title,author)=>{
  const res=await fetch(new URL('/api/boxes/'+box.id_boite+'/books',base),{method:'POST',headers:{cookie,Origin:base.origin,'Content-Type':'application/json'},body:JSON.stringify({title,author,genre:'Roman'})});
  assert.equal(res.status,201);return (await res.json()).book.id;
 };
 const book=await deposit('Éléphant '+suffix,'Camille Œuvre');
 const removed=await deposit('Éléphant '+suffix+' retiré','Camille');
 await client.query('UPDATE bdd_clap.livre_position SET id_boite=NULL WHERE id_exemplaire=$1',[removed]);

 const search=async(q,{status=200,headers={cookie}}={})=>{
  const res=await fetch(new URL('/api/search?'+new URLSearchParams({q}),base),{headers});
  assert.equal(res.status,status,q);
  return status===200?res.json():null;
 };
 for(const q of ['','a',' a ','x'.repeat(121),'ab\0'])await search(q,{status:400});
 assert.equal((await fetch(new URL('/api/search',base),{headers:{cookie}})).status,400);
 await search('x'.repeat(120));

 // Lecture visiteur : le handler n'exige aucune session. La liste blanche visiteur
 // de GET /api/search vit dans hooks.server.ts et appartient à L1 (plan § 4.2) ;
 // une fois L1 fusionné, cette requête sans cookie renvoie 200 ; avant, hooks renvoie 401.
 const visitor=await fetch(new URL('/api/search?'+new URLSearchParams({q:'verlaine '+suffix}),base));
 assert.ok([200,401].includes(visitor.status),'visiteur: 200 (whitelist L1) ou 401 (gate hooks)');
 if(visitor.status===200)assert.deepEqual((await visitor.json()).boxes.map(b=>b.id),[box.id_boite]);

 const byName=await search('verlaine '+suffix);
 assert.deepEqual(byName.boxes.map(b=>b.id),[box.id_boite]);
 assert.equal(byName.boxes[0].city,'Saint-Élodie '+suffix);
 assert.equal((await search('VERLAINE '+suffix)).boxes.length,1);
 assert.equal((await search('ecoles '+suffix)).boxes.length,0,'l\'adresse ne contient pas le suffixe');
 const byAddress=await search('rue des ecoles');
 assert.ok(byAddress.boxes.some(b=>b.id===box.id_boite),'adresse insensible aux accents');

 const byCommune=await search('saint-elodie '+suffix);
 assert.deepEqual(byCommune.communes.map(c=>[c.id,c.postalCode,c.department,c.boxCount]),[[commune,postalCode,'Zoneéchec',3]]);
 assert.equal(byCommune.boxes.length,3,'les boîtes de la commune correspondent');
 assert.deepEqual((await search(postalCode)).communes.map(c=>c.id),[commune]);

 const byTitle=await search('elephant '+suffix);
 assert.deepEqual(byTitle.books.map(b=>[b.id,b.boxId,b.title,b.author]),[[book,box.id_boite,'Éléphant '+suffix,'Camille Œuvre']],'seul le livre positionné en boîte est retourné');
 assert.equal(byTitle.books[0].city,'Saint-Élodie '+suffix);
 assert.deepEqual(Object.keys(byTitle.books[0]).sort(),['author','boxId','boxName','city','id','title']);
 assert.equal((await search('camille œuvre')).books.some(b=>b.id===book),true);

 assert.deepEqual((await search('100% '+suffix)).boxes.map(b=>b.id),[plain.id_boite],'% est littéral, pas un joker');
 assert.deepEqual((await search(suffix+' réel_')).boxes.map(b=>b.id),[plain.id_boite],'_ est littéral, pas un joker');
 for(const q of ['%%','__','\\\\','%_'])for(const group of Object.values(await search(q)))assert.ok(group.length<=5);
 assert.deepEqual((await search("o'brien; DROP TABLE x --")).boxes,[]);

 const many=await search('Boîte');
 for(const group of Object.values(many))assert.ok(group.length<=5);
 assert.equal(many.boxes.length,5);
 console.log('search integration passed');
}finally{await client.end();}
