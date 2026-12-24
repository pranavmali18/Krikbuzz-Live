import test from 'node:test';
import assert from 'node:assert/strict';
import {nextDelivery,points} from '../cricket.js';
test('wide adds a run without advancing legal balls',()=>{const b=nextDelivery(null,'WD');assert.equal(b.total,1);assert.equal(b.legal,0);assert.equal(b.overs,'0.0');});
test('six legal deliveries complete an over',()=>{let b;for(let i=0;i<6;i++)b=nextDelivery(b,1);assert.equal(b.overs,'1.0');assert.equal(b.total,6);assert.equal(b.runRate,6);});
test('strike changes on odd runs and over boundaries',()=>{let b=nextDelivery(null,1);assert.equal(b.nextBatter,'Gill');for(let i=0;i<5;i++)b=nextDelivery(b,0);assert.equal(b.nextBatter,'Rohit');});
test('ten wickets end innings and sequence persists',()=>{let b;for(let i=0;i<10;i++)b=nextDelivery(b,'W');assert.equal(b.ended,true);const c=nextDelivery(b,4);assert.equal(c.innings,2);assert.equal(c.seq,11);assert.equal(c.total,4);});
test('prediction scoring',()=>{assert.equal(points('0-5',5),10);assert.equal(points('0-5',6),3);assert.equal(points('0-5',11),0);});
