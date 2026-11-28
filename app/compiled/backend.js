"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StagingBackend = exports.BackendError = void 0;
exports.stageConfig = stageConfig;
const adventure_1 = require("./adventure");
const hero_1 = require("./hero");
function stageConfig(x) {
    if (!x || typeof x !== 'object')
        throw Error('Staging configuration missing');
    const c = x;
    if (c.environment !== 'isolated-hf-staging' || !(/^[a-z0-9]{20}$/.test(c.projectRef)) || !(/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.publishableKey)))
        throw Error('Dedicated staging reference and publishable key required');
    if (['crvgvcokzryoxyvjkhxn', 'bfoukjcissyardeokfev', 'rcoatqikcrpmfwobhauu'].includes(c.projectRef))
        throw Error('Existing unrelated project rejected');
    return c;
}
class BackendError extends Error {
    constructor(status, code) {
        super(`Backend request failed (${status}: ${code})`);
        this.status = status;
        this.code = code;
    }
}
exports.BackendError = BackendError;
class StagingBackend {
    constructor(cfg, transport = fetch) {
        this.transport = transport;
        this.token = null;
        this.cfg = stageConfig(cfg);
        this.base = `https://${this.cfg.projectRef}.supabase.co`;
    }
    async request(path, method = 'GET', body, auth = true) { if (auth && !this.token)
        throw Error('Sign in first'); const headers = { apikey: this.cfg.publishableKey, 'Content-Type': 'application/json' }; if (auth && this.token)
        headers.Authorization = `Bearer ${this.token}`; const r = await this.transport(this.base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit', redirect: 'error' }); const t = await r.text(); let v; try {
        v = t ? JSON.parse(t) : null;
    }
    catch {
        throw new BackendError(r.status, 'INVALID_RESPONSE');
    } if (!r.ok)
        throw new BackendError(r.status, typeof v?.code === 'string' && /^[A-Z0-9_]{1,40}$/i.test(v.code) ? v.code : 'REQUEST_FAILED'); return v; }
    async signIn(email, password) { this.token = null; const marker = await this.rpc('stage_identity', {}, false); if (marker?.application !== 'HUMAN_FETCH' || marker.environment !== 'isolated-hf-staging' || marker.schema !== '08.02-draft' || marker.publication_enabled !== false)
        throw Error('Stage identity mismatch'); const r = await this.request('/auth/v1/token?grant_type=password', 'POST', { email, password }, false); if (typeof r.access_token !== 'string' || !r.user?.id)
        throw Error('Invalid login response'); this.token = r.access_token; return r.user.id; }
    async signOut() { try {
        if (this.token)
            await this.request('/auth/v1/logout?scope=local', 'POST', {}, true);
    }
    finally {
        this.token = null;
    } }
    rpc(name, args, auth = true) { return this.request('/rest/v1/rpc/hf_' + name, 'POST', args, auth); }
    enroll(adult, language) { return this.rpc('enroll', { p_adult: adult, p_language: language }); }
    households() { return this.request('/rest/v1/hf_households?select=id,label&order=created_at'); }
    createHousehold(label) { return this.rpc('create_household', { p_label: label }); }
    dogs(household) { return this.request('/rest/v1/hf_dogs?select=id,household_id,name,preset,appearance,revision&household_id=eq.' + encodeURIComponent(household) + '&order=created_at'); }
    createDog(h, name, preset, appearance) { return this.rpc('create_dog', { p_household: h, p_name: name, p_preset: preset, p_appearance: (0, hero_1.normalizeAppearance)(appearance, preset) }); }
    updateDog(d, name, preset, appearance) { return this.rpc('update_dog', { p_dog: d.id, p_revision: d.revision, p_name: name, p_preset: preset, p_appearance: (0, hero_1.normalizeAppearance)(appearance, preset) }); }
    async snapshot(dog) { return this.checked(await this.rpc('snapshot', { p_dog: dog })); }
    async action(dog, revision, eventId, a) { return this.checked(await this.rpc('adventure_action', { p_dog: dog, p_event: eventId, p_revision: revision, p_type: a.type, p_id: a.id ?? '' })); }
    checked(s) { if (!s || !Number.isSafeInteger(s.revision) || s.revision < 0 || !(0, adventure_1.validAdventure)(s.state))
        throw Error('Invalid authoritative checkpoint'); return s; }
    notes(dog) { return this.request('/rest/v1/hf_journal?select=id,body,created_at,author_id&dog_id=eq.' + encodeURIComponent(dog) + '&order=created_at'); }
    addNote(dog, id, body) { return this.rpc('add_note', { p_dog: dog, p_note: id, p_body: body }); }
    deleteNote(dog, id) { return this.rpc('delete_note', { p_dog: dog, p_note: id }); }
    invite(h, target) { return this.rpc('invite', { p_household: h, p_target: target }); }
    accept(id) { return this.rpc('accept_invite', { p_invite: id }); }
    revoke(h, target) { return this.rpc('revoke_member', { p_household: h, p_target: target }); }
    gate(exercise, concern) { return this.rpc('practice_gate', { p_exercise: exercise, p_concern: concern }, false); }
}
exports.StagingBackend = StagingBackend;

