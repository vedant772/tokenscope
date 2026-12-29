import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
const files={"/":"index.html","/style.css":"style.css","/src/app.mjs":"src/app.mjs","/src/metrics.mjs":"src/metrics.mjs"};
const types={html:"text/html",css:"text/css",mjs:"text/javascript"};
const ollama="http://127.0.0.1:11434";
createServer(async(req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  if(path==="/api/models"&&req.method==="GET"){
    try{const r=await fetch(ollama+"/api/tags",{signal:AbortSignal.timeout(3000)});
      if(!r.ok)throw new Error();const data=await r.json();
      res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify({models:(data.models||[]).map(m=>m.name)}));}
    catch{res.writeHead(503,{"Content-Type":"application/json"});res.end(JSON.stringify({error:"Ollama is unavailable"}));}return;
  }
  if(path==="/api/run"&&req.method==="POST"){
    let body="";
    try{
      for await(const chunk of req){body+=chunk;if(body.length>16000)throw new Error("Request too large");}
      const {model,prompt}=JSON.parse(body);
      if(typeof model!=="string"||!model.length||model.length>150||typeof prompt!=="string"||!prompt.trim()||prompt.length>8000)throw new Error("Invalid input");
      const upstream=await fetch(ollama+"/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model,prompt,stream:true,options:{num_predict:128,temperature:0}}),signal:AbortSignal.timeout(180000)});
      if(!upstream.ok||!upstream.body)throw new Error("Model request failed");
      res.writeHead(200,{"Content-Type":"application/x-ndjson","Cache-Control":"no-store"});
      for await(const chunk of upstream.body){if(res.destroyed)break;res.write(chunk);}res.end();
    }catch(e){if(res.headersSent){res.end();}else{res.writeHead(400,{"Content-Type":"application/json"});res.end(JSON.stringify({error:e.message||"Request failed"}));}}return;
  }
  const file=files[path];if(!file){res.writeHead(404);res.end("Not found");return;}
  try{const data=await readFile(new URL(file,import.meta.url));res.writeHead(200,{"Content-Type":types[file.split(".").pop()]+"; charset=utf-8"});res.end(data);}
  catch{res.writeHead(500);res.end("Unable to load file");}
}).listen(Number(process.env.PORT||3000),"127.0.0.1",function(){console.log("TokenScope: http://127.0.0.1:"+this.address().port);});
