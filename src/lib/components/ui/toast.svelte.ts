export type ToastAction={label: string; onClick: ()=>void};

export type ToastEntry={id: number;message: string;action?: ToastAction};

export const toasts=$state<ToastEntry[]>([]);

let nextId=1;

export function toast(message: string,options?: {action?: ToastAction;duration?: number}): number{
 const id=nextId++;
 const duration=options?.duration??5000;
 toasts.push({id,message,action:options?.action});
 if(duration>0)setTimeout(()=>dismissToast(id),duration);
 return id;
}

export function dismissToast(id: number){
 const index=toasts.findIndex(entry=>entry.id===id);
 if(index>=0)toasts.splice(index,1);
}
