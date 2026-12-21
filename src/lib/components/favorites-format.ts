const relative = new Intl.RelativeTimeFormat('fr', {numeric: 'auto', style: 'short'});
const full = new Intl.DateTimeFormat('fr-FR', {dateStyle: 'long', timeStyle: 'short'});
const medium = new Intl.DateTimeFormat('fr-FR', {dateStyle: 'medium'});

export const fullDate = (value: string) => full.format(new Date(value));

export function relativeDate(value: string, now = Date.now()) {
 const seconds = Math.round((new Date(value).getTime() - now) / 1000);
 const abs = Math.abs(seconds);
 if (abs < 60) return 'à l’instant';
 if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute');
 if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour');
 if (abs < 86400 * 30) return relative.format(Math.round(seconds / 86400), 'day');
 return medium.format(new Date(value));
}

export const boxName = (reference: string | null, id: number) => reference ?? `Boîte n° ${id}`;
export const boxHref = (id: number) => `/carte?boite=${id}`;
export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
