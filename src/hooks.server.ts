import type { Handle } from '@sveltejs/kit/hooks';
import { json, redirect } from '@sveltejs/kit';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';
const VISITOR_READ_ROUTES = new Set(['/', '/api/boxes', '/api/books', '/api/communes']);
const VISITOR_BOOK_READ = /^\/api\/boxes\/\d+\/books$/;
export const handle: Handle = async ({ event, resolve }) => {
 const session = await auth.api.getSession({ headers: event.request.headers });
 if (session) { event.locals.session = session.session; event.locals.user = session.user; }
 const visitorRead = (event.request.method === 'GET' && (VISITOR_READ_ROUTES.has(event.url.pathname) || VISITOR_BOOK_READ.test(event.url.pathname))) || (event.request.method === 'POST' && event.url.pathname === '/api/boxes/nearby');
 if (!building && !event.url.pathname.startsWith('/api/auth') && !['/login','/forgot-password','/reset-password'].includes(event.url.pathname) && !session && !visitorRead) {if(event.url.pathname.startsWith('/api/'))return json({message:'Connexion requise.'},{status:401});redirect(303, '/login');}
 if (event.url.pathname === '/login' && session) redirect(303, '/');
 const savedTheme=event.cookies.get('lisiere-theme');
 const theme=savedTheme==='light'||savedTheme==='dark'?savedTheme:'system';
 return svelteKitHandler({ event, auth, building, resolve: (event) => resolve(event,{
  transformPageChunk: ({html}) => html.replace('%lisiere.theme%',theme)
 }) });
};
