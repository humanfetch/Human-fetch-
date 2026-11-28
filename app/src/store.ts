import {Adventure,initial,validAdventure} from './adventure';
import {Appearance,normalizeAppearance} from './hero';
import {catalog} from './data';
export type Lang='en'|'ar';
export interface Note{id:string;text:string;created:string}
export interface Dog{id:string;name:string;preset:string;appearance:Appearance;adventure:Adventure;notes:Note[]}
export interface State{version:1;lang:Lang;active:string;dogs:Dog[];reducedMotion:boolean}
export const key='human-fetch-foundation-v1';
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function newDog(name=''):Dog{return {id:uid(),name:name.slice(0,40),preset:'baladi',appearance:normalizeAppearance(null),adventure:initial(),notes:[]};}
export function fresh():State{const dog=newDog();return {version:1,lang:'en',active:dog.id,dogs:[dog],reducedMotion:false};}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const idok=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x);
export function decode(raw:string):State|null{try{if(raw.length>1000000)return null;const v:unknown=JSON.parse(raw);if(!obj(v)||v.version!==1||!['en','ar'].includes(String(v.lang))||!Array.isArray(v.dogs)||v.dogs.length<1||v.dogs.length>30||typeof v.reducedMotion!=='boolean')return null;const dogs:Dog[]=[];for(const d of v.dogs){if(!obj(d)||!idok(d.id)||dogs.some(x=>x.id===d.id)||typeof d.name!=='string'||d.name.length>40||typeof d.preset!=='string'||!(d.preset==='custom'||catalog.presets.some(p=>p.id===d.preset))||!validAdventure(d.adventure)||!Array.isArray(d.notes)||d.notes.length>100)return null;const notes:Note[]=[];for(const n of d.notes){if(!obj(n)||!idok(n.id)||notes.some(x=>x.id===n.id)||typeof n.text!=='string'||n.text.length>1000||typeof n.created!=='string'||!Number.isFinite(Date.parse(n.created)))return null;notes.push({id:n.id,text:n.text,created:n.created});}const a=d.adventure;dogs.push({id:d.id,name:d.name,preset:d.preset,appearance:normalizeAppearance(d.appearance,d.preset),adventure:{version:1,chapter:a.chapter,clues:a.clues.map(x=>[...x]),selector:a.selector,routes:[...a.routes],rewards:[...a.rewards],finished:a.finished,attempts:[...a.attempts],last:a.last},notes});}if(!dogs.some(d=>d.id===v.active))return null;return {version:1,lang:v.lang as Lang,active:v.active as string,dogs,reducedMotion:v.reducedMotion};}catch{return null;}}
export interface StoragePort{getItem(k:string):string|null;setItem(k:string,v:string):void;removeItem(k:string):void}
export function load(storage:StoragePort):{state:State;status:'loaded'|'new'|'invalid'|'unavailable'}{try{const raw=storage.getItem(key);if(raw===null)return {state:fresh(),status:'new'};const s=decode(raw);return s?{state:s,status:'loaded'}:{state:fresh(),status:'invalid'};}catch{return {state:fresh(),status:'unavailable'};}}
export function persist(storage:StoragePort,state:State):boolean{try{storage.setItem(key,JSON.stringify(state));return true;}catch{return false;}}
export const activeDog=(s:State)=>s.dogs.find(d=>d.id===s.active)!;
