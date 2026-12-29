import {parseLines,metrics,summary} from "./metrics.mjs";
const $=id=>document.getElementById(id);
let controller=null,history=[];
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function updateMode(){
  const local=$("mode").value==="local";$("model").replaceChildren();
  if(!local){$("model").add(new Option("Demo model","demo"));$("status").textContent="Demo values are simulated.";$("start").disabled=false;return;}
  $("status").textContent="Checking local Ollama…";$("start").disabled=true;
  fetch("/api/models").then(async r=>{if(!r.ok)throw new Error();const d=await r.json();
    if($("mode").value!=="local")return;
    for(const name of d.models)$("model").add(new Option(name,name));
    $("status").textContent=d.models.length?"Connected to local Ollama.":"No models found. Pull a model in Ollama first.";
    $("start").disabled=!d.models.length;
  }).catch(()=>{if($("mode").value==="local")$("status").textContent="Ollama is unavailable. Start it locally or choose demo mode.";});
}
$("mode").onchange=updateMode;
function draw(runs){
  const s=summary(runs);$("rate").textContent=s.rate.toFixed(1);$("first").textContent=Math.round(s.firstMs)+" ms";$("tokens").textContent=s.tokens;
  const max=Math.max(1,...runs.map(r=>r.rate));$("chart").replaceChildren();
  runs.forEach((r,i)=>{const row=el("div","chart-row"),track=el("div","track"),bar=el("div","bar");
    bar.style.width=100*r.rate/max+"%";track.append(bar);row.append(el("span","","Run "+(i+1)),track,el("b","",r.rate.toFixed(1)));$("chart").append(row);});
  $("history").replaceChildren();for(const r of history.slice().reverse()){
    const tr=el("tr");for(const v of [r.model,r.number,r.rate.toFixed(1),Math.round(r.firstMs)+" ms",r.tokens])tr.append(el("td","",v));$("history").append(tr);
  }
}
function delay(ms,signal){return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(new Error("Cancelled"));return;}
  const abort=()=>{clearTimeout(timer);reject(new Error("Cancelled"));};
  const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);
  signal.addEventListener("abort",abort,{once:true});
});}
async function demo(signal){
  const start=performance.now();await delay(180,signal);const first=performance.now()-start;
  const words="A streaming model produces small pieces of text as it generates a response. Each piece becomes available before the entire answer is complete.".split(" ");
  for(const word of words){$("response").textContent+=word+" ";await delay(28,signal);}
  return {tokens:words.length,firstMs:first,elapsedMs:performance.now()-start,rate:words.length/(words.length*.028)};
}
async function local(model,prompt,signal){
  const start=performance.now();let first=null,final=null,buffer="";
  const res=await fetch("/api/run",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model,prompt}),signal});
  if(!res.ok)throw new Error("Model request failed. Check Ollama and the selected model.");
  const reader=res.body.getReader(),decoder=new TextDecoder();
  while(true){
    const {value,done}=await reader.read();
    const parsed=parseLines(buffer,decoder.decode(value,{stream:!done})+(done?"\n":""));buffer=parsed.rest;
    for(const item of parsed.items){
      if(item.error)throw new Error(item.error);
      if(item.response){if(first===null)first=performance.now()-start;$("response").textContent+=item.response;}
      if(item.done)final=item;
    }
    if(done)break;
  }
  if(!final)throw new Error("Stream ended before the model completed.");
  return metrics(final,first??performance.now()-start,performance.now()-start);
}
$("cancel").onclick=()=>controller?.abort();
$("start").onclick=async()=>{
  const mode=$("mode").value,model=$("model").value,prompt=$("prompt").value.trim(),count=Number($("runs").value);
  if(!prompt||!model){$("status").textContent="Enter a prompt and select a model.";return;}
  controller=new AbortController();const runs=[];
  $("start").disabled=true;$("cancel").disabled=false;
  for(const id of ["mode","model","prompt","runs"])$(id).disabled=true;
  try{
    for(let i=1;i<=count;i++){
      $("status").textContent="Running "+i+" of "+count+(mode==="demo"?" · simulated":" · local");$("response").textContent="";
      const result=mode==="demo"?await demo(controller.signal):await local(model,prompt,controller.signal);
      runs.push(result);history.push({...result,model,number:i});draw(runs);
    }
    $("status").textContent="Benchmark complete"+(mode==="demo"?" · simulated results.":".");
  }catch(e){$("status").textContent=controller.signal.aborted?"Benchmark cancelled.":e.message;}
  finally{controller=null;$("start").disabled=false;$("cancel").disabled=true;for(const id of ["mode","model","prompt","runs"])$(id).disabled=false;}
};
