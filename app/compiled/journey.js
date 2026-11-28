"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addNote = addNote;
exports.deleteNote = deleteNote;
exports.summary = summary;
const store_1 = require("./store");
// Journal is a personal local record, never a skill or assessment event.
function addNote(dog, text, now = new Date()) { const clean = text.trim().slice(0, 1000); if (!clean || dog.notes.length >= 100)
    return false; dog.notes.push({ id: (0, store_1.uid)(), text: clean, created: now.toISOString() }); return true; }
function deleteNote(dog, id) { const before = dog.notes.length; dog.notes = dog.notes.filter(n => n.id !== id); return dog.notes.length < before; }
function summary(dog) { return { resolvedChapters: dog.adventure.routes.filter(Boolean).length, fictionalRewards: [...dog.adventure.rewards], dogEvidence: [], humanGraduation: null }; }

