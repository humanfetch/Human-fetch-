// HUMAN, FETCH! 08.02D. Run only with disposable, confirmed staging users.
// Never prints credentials, tokens, user IDs, response bodies, or raw error messages.
import assert from 'node:assert/strict';
const e=process.env;
const requireEnv=()=>{
 if(e.HF_CONFIRM_DISPOSABLE!=='HUMAN_FETCH_ISOLATED_STAGING'||!(/^[a-z0-9]{20}$/.test(e.HF_STAGE_REF??''))||e.HF_STAGE_REF!==e.HF_APPROVED_STAGE_REF||!(/^sb_publishable_[A-Za-z0-9_-]+$/.test(e.HF_PUBLISHABLE_KEY??'')))throw new Error('STAGING_CONFIGURATION_REQUIRED');
 if(!e.HF_A_EMAIL||!e.HF_A_PASSWORD||!e.HF_B_EMAIL||!e.HF_B_PASSWORD||e.HF_A_EMAIL.trim().toLowerCase()===e.HF_B_EMAIL.trim().toLowerCase())throw new Error('TWO_DISTINCT_DISPOSABLE_ACCOUNTS_REQUIRED');
};
const sessions=[];let passed=0,step='configuration';
async function request(path,{token,method='GET',body}={}){
 const headers={apikey:e.HF_PUBLISHABLE_KEY,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const r=await fetch(`https://${e.HF_STAGE_REF}.supabase.co${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
 let v=null;try{v=await r.json()}catch{}return {status:r.status,ok:r.ok,v};
}
const good=r=>{assert(r.ok);return r.v};
const denied=r=>assert(!r.ok&&[400,401,403].includes(r.status));
const mark=name=>{passed++;console.log('PASS',name)};
function session(v){assert(typeof v.access_token==='string'&&typeof v.refresh_token==='string'&&typeof v.user?.id==='string');const s={token:v.access_token,refresh:v.refresh_token,id:v.user.id,closed:false};sessions.push(s);return s;}
const login=async(email,password)=>session(good(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}})));
const user=async s=>good(await request('/auth/v1/user',{token:s.token}));
const refresh=async s=>request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh}});
async function logout(s){const r=await request('/auth/v1/logout?scope=local',{method:'POST',token:s.token});assert(r.ok);s.closed=true;}
try{
 requireEnv();step='stage identity';assert.deepEqual(good(await request('/rest/v1/rpc/hf_stage_identity',{method:'POST',body:{}})),{application:'HUMAN_FETCH',environment:'isolated-hf-staging',schema:'08.02-draft',publication_enabled:false});mark(step);
 step='distinct real authentication';const a=await login(e.HF_A_EMAIL,e.HF_A_PASSWORD);const b=await login(e.HF_B_EMAIL,e.HF_B_PASSWORD);assert.notEqual(a.id,b.id);assert.equal((await user(a)).id,a.id);assert.equal((await user(b)).id,b.id);mark(step);
 step='anonymous Auth denial';denied(await request('/auth/v1/user'));mark(step);
 step='refresh rotation';const next=session(good(await refresh(a)));assert.equal(next.id,a.id);assert.notEqual(next.refresh,a.refresh);a.closed=true;assert.equal((await user(next)).id,a.id);mark(step);
 step='local logout';await logout(next);mark(step);
 step='revoked refresh denial';denied(await refresh(next));mark(step);
 step='unrelated user session remains active';assert.equal((await user(b)).id,b.id);mark(step);
 step='old access-token observation';const observation=await request('/rest/v1/hf_households?select=id&limit=1',{token:next.token});assert(observation.ok||[401,403].includes(observation.status));console.log('OBSERVED post-logout REST status:',observation.status,'(not proof of immediate JWT revocation)');
 step='second account logout';await logout(b);denied(await refresh(b));mark(step);
 console.log(`${passed}/8 live session checks passed. No application records created by this harness.`);
}catch{console.error(`FAIL: ${step}. ${passed}/8 checks completed. Review stage configuration and redacted service logs.`);process.exitCode=1;}
finally{for(const s of sessions){if(!s.closed){try{await logout(s)}catch{console.error('WARN: test-session cleanup not verified');process.exitCode=1;}}s.token='';s.refresh='';}}
