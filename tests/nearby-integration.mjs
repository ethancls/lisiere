import assert from 'node:assert/strict';
import {randomInt,randomUUID} from 'node:crypto';
import pg from 'pg';
import {postgresConfig} from '../scripts/pg-config.ts';

const base=new URL(process.env.ORIGIN);
const database=new URL(process.env.POSTGRES_URL);
assert.equal(base.hostname,'127.0.0.1');
assert.equal(database.pathname,'/clap_books_test');

const client=new pg.Client(postgresConfig(process.env));
await client.connect();
try{
 await client.query('CREATE INDEX IF NOT EXISTS idx_boites_geom ON bdd_clap.boites USING gist (geom)');
 const suffix=randomUUID().slice(0,8),department=randomInt(1000,500000),commune=department,otherDepartment=department+1,other=commune+1;
 const notreDame={latitude:48.8529,longitude:2.3499},metersNorth=meters=>notreDame.latitude+meters/111195;
 const points=[
  ['centre',notreDame.latitude,notreDame.longitude,commune],
  ['nord300',metersNorth(300),notreDame.longitude,commune],
  ['nord480',metersNorth(480),notreDame.longitude,commune],
  ['nord520',metersNorth(520),notreDame.longitude,commune],
  ['nord900',metersNorth(900),notreDame.longitude,commune],
  ['nord1900',metersNorth(1900),notreDame.longitude,commune],
  ['nord2100',metersNorth(2100),notreDame.longitude,commune],
  ['nord4800',metersNorth(4800),notreDame.longitude,commune],
  ['nord5200',metersNorth(5200),notreDame.longitude,commune],
  ['eiffel',48.8584,2.2945,commune],
  ['autre300',metersNorth(300),notreDame.longitude,other]
 ];
 await client.query("INSERT INTO bdd_clap.departement VALUES ($1,'Test',$2),($3,'Autre',$4)",[department,'75',otherDepartment,'06']);
 await client.query("INSERT INTO bdd_clap.communes VALUES ($1,'Paris test',$2,$3,$4),($5,'Autre test',$6,$7,$8)",[commune,'75001','75101',department,other,'06001','06088',otherDepartment]);
 const {rows}=await client.query(`
  INSERT INTO bdd_clap.boites (ref_source,adresse,id_commune,geom)
  SELECT $1 || label,'Rue test',c,public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(lon,lat),4326),2154)
  FROM unnest($2::text[],$3::float8[],$4::float8[],$5::int[]) AS x(label,lat,lon,c)
  RETURNING id_boite, ref_source`,[suffix+'-',points.map(p=>p[0]),points.map(p=>p[1]),points.map(p=>p[2]),points.map(p=>p[3])]);
 const id=Object.fromEntries(rows.map(row=>[row.ref_source.slice(suffix.length+1),'pg:'+row.id_boite]));
 const {rows:[{id_boite:noGeom}]}=await client.query("INSERT INTO bdd_clap.boites (ref_source,adresse,id_commune) VALUES ($1,'Sans géométrie',$2) RETURNING id_boite",[suffix+'-nogeom',commune]);
 const {rows:[work]}=await client.query("INSERT INTO bdd_clap.ouvrages (titre,auteur,genre) VALUES ($1,'Auteur test','Roman') RETURNING id_ouvrage",['Livre test '+suffix]);
 const {rows:[copy]}=await client.query('INSERT INTO bdd_clap.exemplaires (id_ouvrage) VALUES ($1) RETURNING id_exemplaire',[work.id_ouvrage]);
 await client.query('INSERT INTO bdd_clap.livre_position (id_exemplaire,id_boite) VALUES ($1,$2)',[copy.id_exemplaire,Number(id.nord300.slice(3))]);

 const get=async(params,expected=200)=>{
  const {lat,lon,radius,...filters}=params;
  const located=lat!==undefined||lon!==undefined||radius!==undefined;
  const url=new URL(located?'/api/boxes/nearby':'/api/boxes',base);
  url.search=new URLSearchParams({mode:'map',...filters}).toString();
  const res=await fetch(url,located?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({latitude:lat,longitude:lon,radius})}:{});
  assert.equal(res.status,expected,JSON.stringify(params));
  if(expected===200){assert.equal(res.headers.get('cache-control'),'private, no-store');return res.json();}
 };
 assert.equal((await fetch(new URL('/api/boxes?mode=map&lat=48.85&lon=2.35&radius=500',base))).status,400,'position refusée dans la query string');
 assert.equal((await fetch(new URL('/api/boxes/nearby?mode=table',base),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({latitude:48.85,longitude:2.35,radius:500})})).status,400,'filtre de distance réservé à la carte');
 const near=(lat,lon,radius,extra={})=>({lat:String(lat),lon:String(lon),radius:String(radius),...extra});
 const known=new Set([...Object.values(id),'pg:'+noGeom]);
 const idsOf=result=>result.items.map(box=>box.id).filter(boxId=>known.has(boxId));
 const distanceOf=(result,key)=>result.items.find(box=>box.id===id[key])?.distance;
 const home=[notreDame.latitude,notreDame.longitude];

 let result=await get(near(...home,500));
 assert.deepEqual(idsOf(result),[id.centre,id.nord300,id.autre300,id.nord480]);
 assert.ok(Math.abs(distanceOf(result,'nord480')-480)<=5,'480 m attendu');
 assert.equal(distanceOf(result,'centre'),0);

 result=await get(near(...home,1000));
 assert.deepEqual(idsOf(result),[id.centre,id.nord300,id.autre300,id.nord480,id.nord520,id.nord900]);

 result=await get(near(...home,2000));
 assert.deepEqual(idsOf(result),[id.centre,id.nord300,id.autre300,id.nord480,id.nord520,id.nord900,id.nord1900]);

 result=await get(near(...home,5000));
 assert.deepEqual(idsOf(result),[id.centre,id.nord300,id.autre300,id.nord480,id.nord520,id.nord900,id.nord1900,id.nord2100,id.eiffel,id.nord4800]);
 assert.ok(Math.abs(distanceOf(result,'eiffel')-4100)<=60,'Tour Eiffel à environ 4,1 km de Notre-Dame');
 assert.ok(!idsOf(result).includes(id.nord5200));
 assert.ok(!idsOf(result).includes('pg:'+noGeom));

 result=await get(near(...home,1000,{commune:String(commune)}));
 assert.deepEqual(idsOf(result),[id.centre,id.nord300,id.nord480,id.nord520,id.nord900]);

 result=await get(near(...home,1000,{commune:String(commune),books:'with'}));
 assert.deepEqual(idsOf(result),[id.nord300]);
 result=await get(near(...home,1000,{commune:String(commune),books:'without'}));
 assert.deepEqual(idsOf(result),[id.centre,id.nord480,id.nord520,id.nord900]);
 result=await get(near(...home,1000,{title:'livre test '+suffix}));
 assert.deepEqual(idsOf(result),[id.nord300]);

 result=await get(near(45,5,500));
 assert.equal(result.total,0);
 assert.deepEqual(result.items,[]);

 for(const invalid of [
  {lat:'48.85'},{lon:'2.35',radius:'500'},
  {lat:'91',lon:'2.35',radius:'500'},{lat:'-90.5',lon:'2.35',radius:'500'},
  {lat:'48.85',lon:'181',radius:'500'},{lat:'NaN',lon:'2.35',radius:'500'},{lat:'Infinity',lon:'2.35',radius:'500'},
  {lat:'',lon:'2.35',radius:'500'},{lat:'48.85',lon:'abc',radius:'500'},
  {lat:'48.85',lon:'2.35',radius:'750'},{lat:'48.85',lon:'2.35',radius:'1000.5'},{lat:'48.85',lon:'2.35',radius:'-500'},{lat:'48.85',lon:'2.35',radius:''},
  {lat:'48.85',lon:'2.35',radius:'1e3'},{lat:'48.85',lon:'2.35',radius:500.5}
 ])await get(invalid,400);

 await client.query('BEGIN');
 await client.query('SET LOCAL enable_seqscan=off');
 const {rows:plan}=await client.query(`EXPLAIN SELECT id_boite FROM bdd_clap.boites WHERE public.ST_DWithin(geom, public.ST_Transform(public.ST_SetSRID(public.ST_MakePoint(${notreDame.longitude},${notreDame.latitude}),4326),2154), 500)`);
 await client.query('ROLLBACK');
 assert.ok(plan.some(row=>row['QUERY PLAN'].includes('idx_boites_geom')),'index GiST idx_boites_geom utilisé');

 const secret={latitude:48.852913,longitude:2.349917,radius:'500'};
 assert.equal((await fetch(new URL('/api/boxes/nearby?mode=map',base),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(secret)})).status,200);
 const sourceDir=new URL('../src/',import.meta.url);
 const {readFile}=await import('node:fs/promises');
 const files=['lib/components/NearbyFilter.svelte','routes/+page.svelte','lib/server/box-list.ts','routes/api/boxes/nearby/+server.ts','hooks.server.ts'];
 for(const file of files){
  const code=await readFile(new URL(file,sourceDir),'utf8');
  assert.doesNotMatch(code,/localStorage|sessionStorage|document\.cookie|indexedDB/,file+' : stockage navigateur');
  assert.doesNotMatch(code,/console\.(log|info|warn|debug)/,file+' : journal applicatif');
  assert.doesNotMatch(code,/gtag|plausible|posthog|sentry|analytics/i,file+' : télémétrie');
 }
 assert.match(await readFile(new URL('lib/components/NearbyFilter.svelte',sourceDir),'utf8'),/getCurrentPosition/);
 const nearbyCode=await readFile(new URL('lib/components/NearbyFilter.svelte',sourceDir),'utf8');
 assert.doesNotMatch(nearbyCode,/fetch\(/);
 if(process.env.DEV_LOG){
  const log=await readFile(process.env.DEV_LOG,'utf8');
  assert.ok(!log.includes('48.852913')&&!log.includes('2.349917'),'position absente du journal du serveur');
 }

 console.log('OK : rayon 500 m / 1 km / 2 km / 5 km, distances, cumul avec commune et livres, coordonnées invalides refusées, lecture visiteur, index GiST.');
}finally{await client.end();}
