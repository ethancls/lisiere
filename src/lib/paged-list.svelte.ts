import type {Page} from '#lib/types/favorites.ts';

export function pagedList<T extends {id: number}>(endpoint: string, onResult?: (result: Page<T> & {unread?: number}) => void) {
 let items = $state<T[]>([]), total = $state(0), page = $state(0), hasMore = $state(false);
 let loading = $state(false), loaded = $state(false), error = $state('');

 async function load(target: number) {
  loading = true;
  error = '';
  try {
   const response = await fetch(`${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${target}`);
   const result = await response.json().catch(() => ({}));
   if (!response.ok) throw new Error(result.message ?? 'Chargement indisponible.');
   items = target === 1 ? result.items : [...items, ...result.items];
   page = result.page;
   hasMore = result.hasMore;
   total = result.total;
   loaded = true;
   onResult?.(result);
  } catch (e) {
   error = e instanceof Error ? e.message : 'Chargement indisponible.';
  } finally {
   loading = false;
  }
 }

 return {
  get items() { return items; },
  get total() { return total; },
  get hasMore() { return hasMore; },
  get loading() { return loading; },
  get loaded() { return loaded; },
  get error() { return error; },
  reload: () => load(1),
  more: () => load(page + 1),
  remove(id: number) {
   items = items.filter(item => item.id !== id);
   total = Math.max(0, total - 1);
  },
  update(change: (item: T) => T) {
   items = items.map(change);
  }
 };
}
