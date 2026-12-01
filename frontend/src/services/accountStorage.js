let owner = null;
export function setOwner(id){owner=id;}
function scoped(storage){const key=k=>{if(!owner)throw Error("Account required");return `aisi-account:${owner}:${k}`};return {getItem:k=>storage.getItem(key(k)),setItem:(k,v)=>storage.setItem(key(k),v),removeItem:k=>storage.removeItem(key(k))};}
export const accountLocal=scoped(window.localStorage),accountSession=scoped(window.sessionStorage);
export function clearAccount(id){for(const storage of [window.localStorage,window.sessionStorage])for(const k of Object.keys(storage))if(k.startsWith(`aisi-account:${id}:`))storage.removeItem(k);}

