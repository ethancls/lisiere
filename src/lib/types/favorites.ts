import {normalizeIsbn} from './book-lookup.ts';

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
 bookCount: number;
}

export interface FavoriteBook {
 reference: string;
 title: string;
 author: string | null;
 addedAt: string;
 boxId: number | null;
 boxReference: string | null;
 boxAddress: string | null;
 commune: string | null;
 postalCode: string | null;
 boxCount: number;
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

export const bookWorkKeyPattern = /^\/works\/OL\d{1,12}W$/;
export const bookReferencePattern = /^(isbn:\d{13}|ol:\/works\/OL\d{1,12}W)$/;
export const isBookReference = (value: string) => bookReferencePattern.test(value);
export const maxFavoriteTitleLength = 150;
export const maxFavoriteAuthorLength = 150;

export function bookReference(isbn: string | null | undefined, workKey: string | null | undefined) {
 const normalized = isbn ? normalizeIsbn(isbn) : null;
 if (normalized) return `isbn:${normalized}`;
 if (workKey && bookWorkKeyPattern.test(workKey)) return `ol:${workKey}`;
 return null;
}
