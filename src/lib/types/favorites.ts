export const favoriteTypes = ['boite', 'livre'] as const;
export type FavoriteType = typeof favoriteTypes[number];
export const isFavoriteType = (value: string): value is FavoriteType => (favoriteTypes as readonly string[]).includes(value);
export const defaultFavoritePageSize = 20;
export const maxFavoritePageSize = 50;
export const maxFavoriteId = 2147483647;

export interface FavoriteBox {
 id: number;
 reference: string | null;
 address: string | null;
 commune: string;
 postalCode: string;
 addedAt: string;
}

export interface FavoriteBook {
 id: number;
 title: string;
 author: string | null;
 genre: string | null;
 addedAt: string;
 boxId: number | null;
 boxReference: string | null;
 boxAddress: string | null;
 commune: string | null;
 postalCode: string | null;
}

export interface AppNotification {
 id: number;
 type: FavoriteType;
 unread: boolean;
 createdAt: string;
 title: string;
 author: string | null;
 boxId: number;
 boxReference: string | null;
 boxAddress: string | null;
 commune: string;
 postalCode: string;
}

export interface Page<T> {
 items: T[];
 total: number;
 page: number;
 pageSize: number;
 hasMore: boolean;
}

export interface NotificationPage extends Page<AppNotification> {
 unread: number;
}
