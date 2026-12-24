import test from 'node:test';import assert from 'node:assert/strict';import {summarize,highlights} from '../extras.js';
const rows=[{innings:1,total:4,wickets:0,overs:'0.1',runRate:24,batter:'Rohit',runs:4,wide:false}];
test('three grounded highlights',async()=>{const facts=highlights(rows);assert.equal(facts.length,3);assert.equal((await summarize({generate:async()=>JSON.stringify(facts)},rows)).source,'gemini');assert.equal((await summarize({generate:async()=>JSON.stringify(['fake','fake','fake'])},rows)).source,'fallback');});
