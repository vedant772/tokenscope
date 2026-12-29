export function parseLines(buffer,chunk){
  const parts=(buffer+chunk).split("\n");
  const rest=parts.pop();
  return {items:parts.filter(x=>x.trim()).map(x=>JSON.parse(x)),rest};
}
export function metrics(final,firstMs,elapsedMs){
  const tokens=Number(final.eval_count)||0;
  const seconds=Number(final.eval_duration)/1e9;
  return {tokens,firstMs:Math.max(0,firstMs),elapsedMs:Math.max(0,elapsedMs),
    rate:seconds>0?tokens/seconds:0};
}
export function summary(runs){
  if(!runs.length)return {rate:0,firstMs:0,tokens:0};
  const avg=k=>runs.reduce((a,r)=>a+r[k],0)/runs.length;
  return {rate:avg("rate"),firstMs:avg("firstMs"),tokens:runs.reduce((a,r)=>a+r.tokens,0)};
}
