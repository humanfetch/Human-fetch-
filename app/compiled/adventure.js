"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initial = void 0;
exports.validAdventure = validAdventure;
exports.reduce = reduce;
const data_1 = require("./data");
const initial = () => ({ version: 1, chapter: 0, clues: [[], [], [], []], selector: 0, routes: [null, null, null, null], rewards: [], finished: false, attempts: [0, 0, 0, 0], last: null });
exports.initial = initial;
function validAdventure(v) {
    if (!v || typeof v !== 'object')
        return false;
    const s = v;
    return s.version === 1 && Number.isInteger(s.chapter) && s.chapter >= 0 && s.chapter < 4 && [s.clues, s.routes, s.attempts].every(a => Array.isArray(a) && a.length === 4) && s.clues.every((a, i) => Array.isArray(a) && a.every(v => data_1.chapters[i].clues.some(c => c.id === v)) && new Set(a).size === a.length) && s.routes.every((v, i) => v === null || (data_1.chapters[i].options.some(o => o.ok && o.route === v) && s.clues[i].length === data_1.chapters[i].clues.length && s.attempts[i] > 0)) && s.attempts.every(n => Number.isSafeInteger(n) && n >= 0) && [0, 1, 2].includes(s.selector) && Array.isArray(s.rewards) && new Set(s.rewards).size === s.rewards.length && s.rewards.length === s.routes.filter(Boolean).length && s.rewards.every(r => data_1.chapters.some((c, i) => c.id === r && s.routes[i])) && s.routes.slice(0, s.chapter).every(Boolean) && s.routes.slice(s.chapter + 1).every(r => r === null) && s.clues.slice(s.chapter + 1).every(a => a.length === 0) && typeof s.finished === 'boolean' && s.finished === s.routes.every(Boolean) && (s.last === null || s.last === 'wrong_selector' || data_1.chapters[s.chapter].options.some(o => o.id === s.last));
}
function reduce(s, a) { if (!validAdventure(s))
    throw Error('Invalid checkpoint'); const n = JSON.parse(JSON.stringify(s)); const i = n.chapter, c = data_1.chapters[i]; switch (a.type) {
    case 'inspect':
        if (c.clues.some(x => x.id === a.id) && !n.clues[i].includes(a.id))
            n.clues[i].push(a.id);
        break;
    case 'rotate':
        if (i === 1 && !n.routes[i])
            n.selector = (n.selector + 1) % 3;
        break;
    case 'choose': {
        if (n.routes[i] || n.clues[i].length < c.clues.length)
            break;
        const o = c.options.find(x => x.id === a.id);
        if (!o)
            break;
        n.attempts[i]++;
        if (i === 1 && o.id === 'forward' && n.selector !== 2) {
            n.last = 'wrong_selector';
            break;
        }
        n.last = o.id;
        if (o.ok) {
            n.routes[i] = o.route;
            n.rewards.push(c.id);
            n.finished = n.routes.every(Boolean);
        }
        break;
    }
    case 'next':
        if (n.routes[i] && i < 3) {
            n.chapter++;
            n.last = null;
        }
        break;
} return n; }

