export type BoxBook = {
 id: number;
 reference: string | null;
 favorite: boolean;
 mine: boolean;
 title: string;
 author: string | null;
 isbn: string | null;
 info: string | null;
 genre: string | null;
 publisher: string | null;
};

export const maxBookTitleLength = 150;
export const maxBookGenreLength = 80;
export const bookGenres = ['Roman', 'Policier', 'Science-fiction', 'Fantasy', 'Jeunesse', 'Bande dessinée', 'Poésie', 'Théâtre', 'Biographie', 'Essai', 'Histoire', 'Autre'] as const;
export type BookGenre = typeof bookGenres[number];
export const isBookGenre = (value: string): value is BookGenre => (bookGenres as readonly string[]).includes(value);
export const maxBookPublisherLength = 80;

export const bookFields = [
 {name: 'title', label: 'Titre', max: maxBookTitleLength, required: true},
 {name: 'author', label: 'Auteur', max: 150, required: true},
 {name: 'publisher', label: 'Éditeur', max: maxBookPublisherLength, required: false},
 {name: 'genre', label: 'Genre', max: maxBookGenreLength, required: false},
 {name: 'isbn', label: 'ISBN', max: 13, required: false},
 {name: 'info', label: 'Informations', max: 200, required: false}
] as const;

export type BookInput = Omit<BoxBook, 'id' | 'favorite' | 'reference' | 'mine'> & {author: string; workKey: string | null};

export const bookSorts = ['titre', 'recents', 'auteur'] as const;
export type BookSort = typeof bookSorts[number];
export const maxBookSearchLength = 100;
export type BookCopyFilters = {q: string; genre: string; department: number | null; commune: number | null; sort: BookSort; mine: boolean; favorites: boolean};
export const emptyBookCopyFilters: BookCopyFilters = {q: '', genre: '', department: null, commune: null, sort: 'titre', mine: false, favorites: false};

export type BookCopy = {
 id: number;
 reference: string | null;
 isbn: string | null;
 favorite: boolean;
 mine: boolean;
 title: string;
 author: string | null;
 genre: string | null;
 publisher: string | null;
 boxId: number;
 boxReference: string | null;
 boxAddress: string | null;
 commune: string;
 postalCode: string;
};
export type BookCopyPage = {items: BookCopy[]; total: number; page: number; pageSize: number; hasMore: boolean};
