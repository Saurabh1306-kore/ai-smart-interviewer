import { accountLocal, accountSession } from "../services/accountStorage";
const KEY="aisi_communication_v1";
export function readLocal(key,fallback){try{return JSON.parse(accountLocal.getItem(key))??fallback}catch{return fallback}}
export function observations(){return readLocal(KEY,{})}
export function saveObservation(id,kind,question,value){if(!id||!question)return;try{const all=observations();const session=all[id]||{};session[kind]={...session[kind],[question]:value};session.updated=Date.now();all[id]=session;const recent=Object.entries(all).sort((a,b)=>b[1].updated-a[1].updated).slice(0,100);accountLocal.setItem(KEY,JSON.stringify(Object.fromEntries(recent)))}catch{}}
export function clearObservations(){accountLocal.removeItem(KEY)}
