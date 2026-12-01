// Dedicated worker: no backend execution. Not a hardened security sandbox.
let runtime;
self.onmessage=async ({data})=>{
 try {
  if(!runtime){const root="https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";const {loadPyodide}=await import(/* @vite-ignore */ root+"pyodide.mjs");runtime=await loadPyodide({indexURL:root});}
  self.postMessage({ready:true});
  const results=[];
  for(const input of data.inputs){
   let out="",err="";const lines=input.split("\n");let i=0;
   runtime.setStdin({stdin:()=>i<lines.length?lines[i++]:null});
   runtime.setStdout({batched:s=>{out=(out+s+"\n").slice(0,16000);}});
   runtime.setStderr({batched:s=>{err=(err+s+"\n").slice(0,16000);}});
   const globals=runtime.toPy({__name__:"__main__"});
   try{await runtime.runPythonAsync(data.code,{globals});}catch(e){err+=String(e).slice(0,4000);}finally{globals.destroy();}
   results.push({out,err});
  }
  self.postMessage({results});
 }catch(e){self.postMessage({error:String(e)});}
};

