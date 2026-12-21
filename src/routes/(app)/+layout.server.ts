import {pool} from '#lib/server/postgres/index.ts';
import type {LayoutServerLoad} from './$types';
export const load:LayoutServerLoad=async({locals,setHeaders})=>{
 setHeaders({'Cache-Control':'private, no-store'});
 const u=locals.user;
 if(!u)return {user:null,unread:0};
 const unread=await pool.query<{n:number}>('SELECT count(*)::int AS n FROM bdd_clap.notifications WHERE id_uti = $1 AND NOT lu',[Number(u.id)]).then(r=>r.rows[0]?.n??0).catch(()=>0);
 return {user:{id:u.id,name:u.name,firstName:u.firstName??null,lastName:u.lastName??null},unread};
};
