import {redirect} from '@sveltejs/kit';
import {auth} from '#lib/server/auth.ts';
import {assertTrustedOrigin} from '#lib/server/api-guards.ts';
import type {RequestHandler} from './$types';
export const POST:RequestHandler=async({request,url,locals})=>{
 assertTrustedOrigin(request,url);
 if(!locals.user)redirect(303,'/connexion');
 await auth.api.signOut({headers:request.headers});
 redirect(303,'/carte');
};
