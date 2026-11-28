"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderHero = exports.slots = exports.options = void 0;
exports.normalizeAppearance = normalizeAppearance;
const data_1 = require("./data");
const hero_render_1 = require("./hero-render");
exports.options = { size: ['small', 'medium', 'large'], body: ['compact', 'regular', 'long'], depth: ['slim', 'regular', 'deep'], legs: ['short', 'regular', 'long'], muzzle: ['short', 'regular', 'long'], ears: ['upright', 'semi', 'drop', 'asymmetric'], tail: ['short', 'straight', 'plume', 'curl'], tailLength: ['short', 'regular', 'long'], coat: ['smooth', 'medium', 'long', 'curly'], markings: ['none', 'chest', 'saddle', 'mask', 'points'] };
exports.slots = ['collar', 'tag', 'garment', 'head', 'frame'];
function normalizeAppearance(input, preset = 'baladi') { const p = data_1.catalog.presets.find(p => p.id === preset) || data_1.catalog.presets.find(p => p.id === 'baladi'); const a = { ...p }; const raw = (input && typeof input === 'object' ? input : {}); for (const [k, vs] of Object.entries(exports.options))
    if (typeof raw[k] === 'string' && vs.includes(raw[k]))
        a[k] = raw[k]; for (const k of ['base', 'secondary', 'eyes'])
    if (typeof raw[k] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[k]))
        a[k] = raw[k]; for (const k of exports.slots)
    if (raw[k] === '' || data_1.catalog.cosmetics.some(c => c.cosmetic_id === raw[k] && c.slot.toLowerCase() === k))
        a[k] = raw[k]; if (!a.collar)
    a.tag = ''; return a; }
const renderHero = (a, lang) => (0, hero_render_1.svg)(normalizeAppearance(a), lang);
exports.renderHero = renderHero;

