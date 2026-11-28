import {catalog} from './data';
import {svg} from './hero-render';
export const options={size:['small','medium','large'],body:['compact','regular','long'],depth:['slim','regular','deep'],legs:['short','regular','long'],muzzle:['short','regular','long'],ears:['upright','semi','drop','asymmetric'],tail:['short','straight','plume','curl'],tailLength:['short','regular','long'],coat:['smooth','medium','long','curly'],markings:['none','chest','saddle','mask','points']};
export const slots=['collar','tag','garment','head','frame'];
export type Appearance=Record<string,string>;
export function normalizeAppearance(input:unknown,preset='baladi'):Appearance{const p=catalog.presets.find(p=>p.id===preset)||catalog.presets.find(p=>p.id==='baladi')!;const a:Appearance={...p};const raw=(input&&typeof input==='object'?input:{}) as Record<string,unknown>;for(const [k,vs] of Object.entries(options))if(typeof raw[k]==='string'&&vs.includes(raw[k] as string))a[k]=raw[k] as string;for(const k of ['base','secondary','eyes'])if(typeof raw[k]==='string'&&/^#[0-9a-f]{6}$/i.test(raw[k] as string))a[k]=raw[k] as string;for(const k of slots)if(raw[k]===''||catalog.cosmetics.some(c=>c.cosmetic_id===raw[k]&&c.slot.toLowerCase()===k))a[k]=raw[k] as string;if(!a.collar)a.tag='';return a;}
export const renderHero=(a:Appearance,lang:'en'|'ar')=>svg(normalizeAppearance(a),lang);
