"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
exports.resolve = resolve;
exports.routes = ['H01', 'H02', 'A01', 'A03', 'A04', 'L01', 'L02', 'T09', 'J01', 'J04', 'D01', 'D02', 'D03', 'D04', 'E01', 'S01', 'S03', 'S04', 'S05'];
function resolve(hash) { const k = hash.replace(/^#\/?/, ''); return exports.routes.includes(k) ? { route: k, unavailable: false } : { route: 'H01', unavailable: k !== '' }; }

