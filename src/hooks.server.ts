import type { Handle } from '@sveltejs/kit/hooks';
import { json } from '@sveltejs/kit';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';
const VISITOR_READ_ROUTES = new Set(['/api/boxes', '/api/books', '/api/communes', '/api/search']);
const VISITOR_READ_PATTERN = /^\/api\/(?:boxes\/[^/]+(?:\/books)?|covers\/[0-9Xx-]+)$/;
export const handle: Handle = async ({ event, resolve }) => {
 const session = await auth.api.getSession({ headers: event.request.headers });
 if (session) { event.locals.session = session.session; event.locals.user = session.user; }
 const path = event.url.pathname;
 const visitorRead = (event.request.method === 'GET' && (VISITOR_READ_ROUTES.has(path) || VISITOR_READ_PATTERN.test(path))) || (event.request.method === 'POST' && path === '/api/boxes/nearby');
 if (!building && !session && path.startsWith('/api/') && !path.startsWith('/api/auth') && !visitorRead) return json({ message: 'Connexion requise.' }, { status: 401 });
 const savedTheme=event.cookies.get('lisiere-theme');
 const theme=savedTheme==='light'||savedTheme==='dark'?savedTheme:'system';
 return svelteKitHandler({ event, auth, building, resolve: (event) => resolve(event,{
  transformPageChunk: ({html}) => html.replace('%lisiere.theme%',theme)
 }) });
};
