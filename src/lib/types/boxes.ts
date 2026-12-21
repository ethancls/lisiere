export interface Box { id:string;name:string;address:string;city:string;postalCode:string;latitude:number;longitude:number;description:string;department?:string|null;departmentCode?:string|null;inseeCode?:string|null;distance?:number|null }
export const nearbyRadiusOptions = [500,1000,2000,5000] as const;
export type NearbyRadius = typeof nearbyRadiusOptions[number];
export type Nearby = Coordinates & {radius:NearbyRadius};
export interface Bounds { west:number;east:number;south:number;north:number }
export interface BoxPage { items:Box[];total:number;totalAll:number;page:number;pageSize:number;pages:number;truncated:boolean }
export interface Coordinates {latitude:number;longitude:number}
export type BoxFilters = {
 commune: number | null;
 department: number | null;
 street: string;
 books: 'all' | 'with' | 'without';
 title: string;
 genre: string;
 nearby: Nearby | null;
};
export type FilterCommune = {
 id: number;
 name: string;
 postalCode: string;
 department: {id:number;name:string;code:string} | null;
};
export const maxStreetLength = 120;
export const emptyBoxFilters: BoxFilters = {commune:null,department:null,street:'',books:'all',title:'',genre:'',nearby:null};
export function countBoxFilters(filters:BoxFilters){
 return Number(filters.commune!==null)+Number(filters.department!==null)+Number(filters.books!=='all')+
  Number(!!filters.street.trim())+Number(!!filters.title.trim())+Number(!!filters.genre.trim())+Number(filters.nearby!==null);
}
const plain=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

export function streetOf(box:Box){
 const match=box.address.match(/[,\s]*\b(\d{5})\s+(.+)$/);
 if(match&&(match[1]===box.postalCode||plain(match[2])===plain(box.city)))return box.address.slice(0,match.index).trim()||box.address;
 return box.address;
}

export function formatDistance(meters:number){
 return meters<1000?`${meters} m`:`${(meters/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})} km`;
}
export function radiusLabel(radius:NearbyRadius){return formatDistance(radius);}
