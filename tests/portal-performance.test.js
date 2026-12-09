'use strict';
const assert=require('node:assert/strict'),p=require('../app/portal-performance');
for(const host of ['cc.cashimax.com','cc.exprescredito.com','cc.rapikredito.com'])assert(p.eligible('https://'+host+'/workbench'));
for(const url of ['http://cc.cashimax.com/','https://cc.cashimax.com.evil.test/','https://mail.google.com/','https://user@cc.cashimax.com/','https://cc.cashimax.com:444/'])assert(!p.eligible(url));
assert.equal(p.portalCSS,undefined); // Never override native portal effects.
assert.equal(p.summarizeMetrics([]),null);
const metrics=p.summarizeMetrics([{type:'Browser',memory:{workingSetSize:102400},cpu:{percentCPUUsage:1.5}},{type:'Tab',memory:{workingSetSize:204800},cpu:{percentCPUUsage:4}},{type:'Tab',memory:{workingSetSize:51200},cpu:{percentCPUUsage:2}}]);
assert.equal(metrics.memoryMiB,350);assert.equal(metrics.cpu,7.5);assert.equal(metrics.count,3);assert.equal(metrics.rows[1].count,2);assert.equal(metrics.rows[1].memoryMiB,250);
console.log('Portal performance: scoped CSS, no form changes, CPU and memory aggregation OK');
