export const minSearchLength = 2;
export const maxSearchLength = 120;
export const searchGroupLimit = 5;
export type SearchBox = {id:number;name:string;address:string;city:string;postalCode:string};
export type SearchCommune = {id:number;name:string;postalCode:string;department:string|null;boxCount:number};
export type SearchBook = {id:number;title:string;author:string|null;boxId:number;boxName:string;city:string};
export type SearchResults = {boxes:SearchBox[];communes:SearchCommune[];books:SearchBook[]};
