import test from "node:test";
import assert from "node:assert/strict";
import {parseLines,metrics,summary} from "../src/metrics.mjs";
test("stream parser preserves partial lines across chunks",()=>{
  let p=parseLines("",'{"response":"a"}\n{"done":');
  assert.deepEqual(p.items,[{response:"a"}]);
  p=parseLines(p.rest,'true}\n');assert.deepEqual(p.items,[{done:true}]);assert.equal(p.rest,"");
});
test("metrics convert nanoseconds to tokens per second",()=>{
  assert.deepEqual(metrics({eval_count:40,eval_duration:2000000000},125,2200),
    {tokens:40,firstMs:125,elapsedMs:2200,rate:20});
  assert.equal(metrics({},0,0).rate,0);
});
test("summary averages rates and sums tokens",()=>{
  assert.deepEqual(summary([{rate:10,firstMs:100,tokens:20},{rate:20,firstMs:200,tokens:30}]),
    {rate:15,firstMs:150,tokens:50});
  assert.equal(summary([]).rate,0);
});
