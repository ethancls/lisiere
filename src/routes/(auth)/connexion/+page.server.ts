import { accountAction, redirectSignedIn } from '#lib/server/account-access.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (event) => redirectSignedIn(event);
export const actions: Actions = { default: accountAction(false) };
