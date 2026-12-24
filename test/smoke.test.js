import test from 'node:test';import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:8080';
test('health and ordered replay',async()=>{assert.deepEqual(await (await fetch(base+'/api/health')).json(),{status:'ok'});const {balls}=await (await fetch(base+'/api/matches/demo/balls?since=0')).json();assert.ok(balls.length);for(let i=1;i<balls.length;i++)assert.equal(balls[i].seq,balls[i-1].seq+1);});
test('anonymous simulation rejected',async()=>{assert.equal((await fetch(base+'/api/matches/demo/simulate',{method:'POST'})).status,401);});
