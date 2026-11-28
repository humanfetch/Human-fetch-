import {validAdventure,Action,Adventure} from './adventure';
import {Appearance,normalizeAppearance} from './hero';
export interface StageConfig {projectRef:string;publishableKey:string;environment:'isolated-hf-staging'}
export type RemoteDog={id:string;household_id:string;name:string;preset:string;appearance:Appearance;revision:number};
export type RemoteSnapshot={revision:number;state:Adventure};
export type FetchPort=typeof fetch;
export function stageConfig(x:unknown):StageConfig{
 if(!x||typeof x!=='object')throw Error('Staging configuration missing');const c=x as StageConfig;
 if(c.environment!=='isolated-hf-staging'||!(/^[a-z0-9]{20}$/.test(c.projectRef))||!(/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.publishableKey)))throw Error('Dedicated staging reference and publishable key required');
 if(['crvgvcokzryoxyvjkhxn','bfoukjcissyardeokfev','rcoatqikcrpmfwobhauu'].includes(c.projectRef))throw Error('Existing unrelated project rejected');return c;
}
export class BackendError extends Error{constructor(public status:number,public code:string){super(`Backend request failed (${status}: ${code})`);}}
export class StagingBackend{
 private token:string|null=null;private readonly base:string;private readonly cfg:StageConfig;
 constructor(cfg:unknown,private transport:FetchPort=fetch){this.cfg=stageConfig(cfg);this.base=`https://${this.cfg.projectRef}.supabase.co`;}
 private async request<T>(path:string,method='GET',body?:unknown,auth=true):Promise<T>{if(auth&&!this.token)throw Error('Sign in first');const headers:Record<string,string>={apikey:this.cfg.publishableKey,'Content-Type':'application/json'};if(auth&&this.token)headers.Authorization=`Bearer ${this.token}`;const r=await this.transport(this.base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});const t=await r.text();let v:any;try{v=t?JSON.parse(t):null;}catch{throw new BackendError(r.status,'INVALID_RESPONSE');}if(!r.ok)throw new BackendError(r.status,typeof v?.code==='string'&&/^[A-Z0-9_]{1,40}$/i.test(v.code)?v.code:'REQUEST_FAILED');return v as T;}
 async signIn(email:string,password:string){this.token=null;const marker=await this.rpc<{application:string;environment:string;schema:string;publication_enabled:boolean}>('stage_identity',{},false);if(marker?.application!=='HUMAN_FETCH'||marker.environment!=='isolated-hf-staging'||marker.schema!=='08.02-draft'||marker.publication_enabled!==false)throw Error('Stage identity mismatch');const r=await this.request<{access_token:string;user:{id:string}}>('/auth/v1/token?grant_type=password','POST',{email,password},false);if(typeof r.access_token!=='string'||!r.user?.id)throw Error('Invalid login response');this.token=r.access_token;return r.user.id;}
 async signOut(){try{if(this.token)await this.request('/auth/v1/logout?scope=local','POST',{},true);}finally{this.token=null;}}
 private rpc<T>(name:string,args:Record<string,unknown>,auth=true){return this.request<T>('/rest/v1/rpc/hf_'+name,'POST',args,auth);}
 enroll(adult:boolean,language:'en'|'ar'){return this.rpc<string>('enroll',{p_adult:adult,p_language:language});}
 households(){return this.request<{id:string;label:string}[]>('/rest/v1/hf_households?select=id,label&order=created_at');}
 createHousehold(label:string){return this.rpc<string>('create_household',{p_label:label});}
 dogs(household:string){return this.request<RemoteDog[]>('/rest/v1/hf_dogs?select=id,household_id,name,preset,appearance,revision&household_id=eq.'+encodeURIComponent(household)+'&order=created_at');}
 createDog(h:string,name:string,preset:string,appearance:Appearance){return this.rpc<string>('create_dog',{p_household:h,p_name:name,p_preset:preset,p_appearance:normalizeAppearance(appearance,preset)});}
 updateDog(d:RemoteDog,name:string,preset:string,appearance:Appearance){return this.rpc<number>('update_dog',{p_dog:d.id,p_revision:d.revision,p_name:name,p_preset:preset,p_appearance:normalizeAppearance(appearance,preset)});}
 async snapshot(dog:string){return this.checked(await this.rpc<RemoteSnapshot>('snapshot',{p_dog:dog}));}
 async action(dog:string,revision:number,eventId:string,a:Action){return this.checked(await this.rpc<RemoteSnapshot>('adventure_action',{p_dog:dog,p_event:eventId,p_revision:revision,p_type:a.type,p_id:a.id??''}));}
 private checked(s:RemoteSnapshot){if(!s||!Number.isSafeInteger(s.revision)||s.revision<0||!validAdventure(s.state))throw Error('Invalid authoritative checkpoint');return s;}
 notes(dog:string){return this.request<{id:string;body:string;created_at:string;author_id:string}[]>('/rest/v1/hf_journal?select=id,body,created_at,author_id&dog_id=eq.'+encodeURIComponent(dog)+'&order=created_at');}
 addNote(dog:string,id:string,body:string){return this.rpc<string>('add_note',{p_dog:dog,p_note:id,p_body:body});}
 deleteNote(dog:string,id:string){return this.rpc<boolean>('delete_note',{p_dog:dog,p_note:id});}
 invite(h:string,target:string){return this.rpc<string>('invite',{p_household:h,p_target:target});}
 accept(id:string){return this.rpc<string>('accept_invite',{p_invite:id});}
 revoke(h:string,target:string){return this.rpc<boolean>('revoke_member',{p_household:h,p_target:target});}
 gate(exercise:string,concern:string){return this.rpc<{allowed:false;code:string}>('practice_gate',{p_exercise:exercise,p_concern:concern},false);}
}
