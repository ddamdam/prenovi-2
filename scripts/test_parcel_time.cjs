const {performance: clock}=require('node:perf_hooks');
const ts=require('typescript');
const fs=require("node:fs");
function loadTs(file,imports={}){
 const js=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const exports={};
 new Function("require","exports", js)(id=>imports[id],exports);
 return exports;
}
const data=loadTs('app/data.ts',{'./homes.json':require('../app/homes.json')});
const {analyze}=loadTs('app/plotGeometry.ts',{'./data':data});
const point={mode:"point",lat:52.35348,lng:21.10821};
const byId={mode:"id",query:"143402_1.0009.44"};
async function run(){
 for (const body of [point,point,byId,{...point,lng:21.10825},{mode:'address',query:"Marki, Andersa 1"}]){
  const t=clock.now();
  const r=await fetch("http://127.0.0.1:3100/api/dzialki/",{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const d=await r.json();
  const ms=clock.now()-t;
  let analysis="";
  if(d.parcel){
    const t1=clock.now();const result=analyze(d.parcel);
    analysis=[result.matches.length, (clock.now()-t1).toFixed(2)+"ms"];
  }
  console.log(body.mode,r.status,Math.round(ms)+"ms",r.headers.get("server-timing"),d.parcel?.id||d.error||d.places?.length,analysis);
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
