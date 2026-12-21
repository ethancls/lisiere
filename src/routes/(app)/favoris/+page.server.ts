import {redirect} from '@sveltejs/kit';
import {withReturn} from '#lib/return-path.ts';
import type {PageServerLoad} from './$types';
export const load:PageServerLoad=({locals,url})=>{
 if(!locals.user)redirect(303,withReturn('/connexion',{pathname:url.pathname,search:url.search}));
};
