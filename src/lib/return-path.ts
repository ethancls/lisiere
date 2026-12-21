export const defaultReturnPath='/carte';
const appPaths=new Set(['/carte','/boites','/livres','/favoris','/informations','/parametres']);
export function safeReturn(value:string|null|undefined){
 if(!value||!value.startsWith('/')||value.startsWith('//')||value.startsWith('/\\')||/[\u0000-\u001f\u007f]/.test(value))return defaultReturnPath;
 try{
  const parsed=new URL(value,'http://clap.invalid');
  if(parsed.origin!=='http://clap.invalid'||!appPaths.has(parsed.pathname))return defaultReturnPath;
  return parsed.pathname+parsed.search;
 }catch{return defaultReturnPath;}
}
export function withReturn(path:string,from:{pathname:string;search:string}){
 const target=safeReturn(from.pathname+from.search);
 return path+'?retour='+encodeURIComponent(target);
}
