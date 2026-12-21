import {emptyBoxFilters,type Box,type BoxFilters} from '#lib/types/boxes.ts';
class Explorer{
 camera=$state({center:[2.35,48.862] as [number,number],zoom:12.4});
 filters=$state<BoxFilters>({...emptyBoxFilters});
 selectedBox=$state<Box|null>(null);
 queries=$state<Record<string,string>>({});
 boxes=$state<Record<string,Box>>({});
 unread=$state<number|null>(null);
 context=$state<string|null>(null);
 refresh=$state(0);
 added=$state<string|null>(null);
 remember(path:string,search:string){this.queries[path]=search;}
 href(path:string){return path+(this.queries[path]??'');}
 cache(box:Box){this.boxes[box.id.replace(/^pg:/,'')]=box;}
}
export const explorer=new Explorer();
export function filtersFromUrl(params:{get:(key:string)=>string|null}):BoxFilters{
 const id=(key:string)=>{const value=params.get(key);return value&&/^\d+$/.test(value)&&Number(value)>=1&&Number(value)<=2147483647?Number(value):null;};
 const books=params.get('livres');
 return {...emptyBoxFilters,commune:id('commune'),department:id('departement'),street:params.get('rue')??'',books:books==='with'||books==='without'?books:'all',title:params.get('titre')??'',genre:params.get('genre')??''};
}
export function filtersToParams(filters:BoxFilters,params=new URLSearchParams()){
 for(const key of ['commune','departement','rue','livres','titre','genre'])params.delete(key);
 if(filters.commune!==null)params.set('commune',String(filters.commune));
 if(filters.department!==null)params.set('departement',String(filters.department));
 if(filters.street.trim())params.set('rue',filters.street.trim());
 if(filters.books!=='all')params.set('livres',filters.books);
 if(filters.title.trim())params.set('titre',filters.title.trim());
 if(filters.genre.trim())params.set('genre',filters.genre.trim());
 return params;
}
