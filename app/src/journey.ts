import {Dog,uid} from './store';
// Journal is a personal local record, never a skill or assessment event.
export function addNote(dog:Dog,text:string,now=new Date()):boolean{const clean=text.trim().slice(0,1000);if(!clean||dog.notes.length>=100)return false;dog.notes.push({id:uid(),text:clean,created:now.toISOString()});return true;}
export function deleteNote(dog:Dog,id:string):boolean{const before=dog.notes.length;dog.notes=dog.notes.filter(n=>n.id!==id);return dog.notes.length<before;}
export function summary(dog:Dog){return {resolvedChapters:dog.adventure.routes.filter(Boolean).length,fictionalRewards:[...dog.adventure.rewards],dogEvidence:[],humanGraduation:null};}
