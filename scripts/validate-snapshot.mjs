import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const manifest=fs.readFileSync('checksums.sha256','utf8').trim().split('\n');
for(const line of manifest){const [sha,path]=line.split(/\s+/);assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),sha,path);}
for(const name of ['index','staging']){const html=fs.readFileSync('app/dist/'+name+'.html','utf8');const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];assert(scripts.length);for(const s of scripts)new vm.Script(s[1]);}
const mods=fs.readdirSync('app/compiled').filter(f=>f.endsWith('.js'));assert.equal(mods.length,12);for(const f of mods)execFileSync(process.execPath,['--check','app/compiled/'+f],{stdio:'inherit'});
const registry=JSON.parse(fs.readFileSync('app/reference/HF_CER_registry.json','utf8'));assert.equal(registry.exercises.length,152);assert.equal(registry.topics.length,55);assert.equal(registry.publication_enabled,false);assert.equal(JSON.parse(fs.readFileSync('app/reference/chapters.json','utf8')).length,4);
execFileSync(process.execPath,['--check','tests/live-security.mjs'],{stdio:'inherit'});
console.log('Public snapshot integrity and syntax checks passed. No database or Auth test executed.');
