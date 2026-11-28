import {registry} from './data';
export type Concern='urgent'|'medical'|'behavior'|'uncertain'|'none';
export function decision(concern:Concern,exerciseId?:string){if(concern==='urgent')return {allowed:false,code:'URGENT',route:'S04'};if(concern==='medical')return {allowed:false,code:'VET',route:'S04'};if(concern==='behavior')return {allowed:false,code:'SPECIALIST',route:'S05'};if(concern==='uncertain')return {allowed:false,code:'POSTPONE',route:'T09'};const e=registry.exercises.find(x=>x.exercise_id===exerciseId);return {allowed:false,code:e?'PUBLICATION_BLOCKED':'UNKNOWN_CONTENT',route:'L01'};}
// Intentionally no code path opens a real practical session in this build.
export const publicationEnabled=false;
