"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicationEnabled = void 0;
exports.decision = decision;
const data_1 = require("./data");
function decision(concern, exerciseId) { if (concern === 'urgent')
    return { allowed: false, code: 'URGENT', route: 'S04' }; if (concern === 'medical')
    return { allowed: false, code: 'VET', route: 'S04' }; if (concern === 'behavior')
    return { allowed: false, code: 'SPECIALIST', route: 'S05' }; if (concern === 'uncertain')
    return { allowed: false, code: 'POSTPONE', route: 'T09' }; const e = data_1.registry.exercises.find(x => x.exercise_id === exerciseId); return { allowed: false, code: e ? 'PUBLICATION_BLOCKED' : 'UNKNOWN_CONTENT', route: 'L01' }; }
// Intentionally no code path opens a real practical session in this build.
exports.publicationEnabled = false;

