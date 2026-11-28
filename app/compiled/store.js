"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activeDog = exports.uid = exports.key = void 0;
exports.newDog = newDog;
exports.fresh = fresh;
exports.decode = decode;
exports.load = load;
exports.persist = persist;
const adventure_1 = require("./adventure");
const hero_1 = require("./hero");
const data_1 = require("./data");
exports.key = 'human-fetch-foundation-v1';
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
exports.uid = uid;
function newDog(name = '') { return { id: (0, exports.uid)(), name: name.slice(0, 40), preset: 'baladi', appearance: (0, hero_1.normalizeAppearance)(null), adventure: (0, adventure_1.initial)(), notes: [] }; }
function fresh() { const dog = newDog(); return { version: 1, lang: 'en', active: dog.id, dogs: [dog], reducedMotion: false }; }
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const idok = (x) => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(x);
function decode(raw) { try {
    if (raw.length > 1000000)
        return null;
    const v = JSON.parse(raw);
    if (!obj(v) || v.version !== 1 || !['en', 'ar'].includes(String(v.lang)) || !Array.isArray(v.dogs) || v.dogs.length < 1 || v.dogs.length > 30 || typeof v.reducedMotion !== 'boolean')
        return null;
    const dogs = [];
    for (const d of v.dogs) {
        if (!obj(d) || !idok(d.id) || dogs.some(x => x.id === d.id) || typeof d.name !== 'string' || d.name.length > 40 || typeof d.preset !== 'string' || !(d.preset === 'custom' || data_1.catalog.presets.some(p => p.id === d.preset)) || !(0, adventure_1.validAdventure)(d.adventure) || !Array.isArray(d.notes) || d.notes.length > 100)
            return null;
        const notes = [];
        for (const n of d.notes) {
            if (!obj(n) || !idok(n.id) || notes.some(x => x.id === n.id) || typeof n.text !== 'string' || n.text.length > 1000 || typeof n.created !== 'string' || !Number.isFinite(Date.parse(n.created)))
                return null;
            notes.push({ id: n.id, text: n.text, created: n.created });
        }
        const a = d.adventure;
        dogs.push({ id: d.id, name: d.name, preset: d.preset, appearance: (0, hero_1.normalizeAppearance)(d.appearance, d.preset), adventure: { version: 1, chapter: a.chapter, clues: a.clues.map(x => [...x]), selector: a.selector, routes: [...a.routes], rewards: [...a.rewards], finished: a.finished, attempts: [...a.attempts], last: a.last }, notes });
    }
    if (!dogs.some(d => d.id === v.active))
        return null;
    return { version: 1, lang: v.lang, active: v.active, dogs, reducedMotion: v.reducedMotion };
}
catch {
    return null;
} }
function load(storage) { try {
    const raw = storage.getItem(exports.key);
    if (raw === null)
        return { state: fresh(), status: 'new' };
    const s = decode(raw);
    return s ? { state: s, status: 'loaded' } : { state: fresh(), status: 'invalid' };
}
catch {
    return { state: fresh(), status: 'unavailable' };
} }
function persist(storage, state) { try {
    storage.setItem(exports.key, JSON.stringify(state));
    return true;
}
catch {
    return false;
} }
const activeDog = (s) => s.dogs.find(d => d.id === s.active);
exports.activeDog = activeDog;

