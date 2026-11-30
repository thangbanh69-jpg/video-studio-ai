/* Single-thread FFmpeg WebAssembly. Loaded only when selected. */
let core, logs=[];
const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd';
self.onmessage=async ({data:{id,op,args}})=>{try{let value;
if(op==='load'){if(!core){importScripts(base+'/ffmpeg-core.js');core=await createFFmpegCore({mainScriptUrlOrBlob:base+'/ffmpeg-core.js#'+btoa(JSON.stringify({wasmURL:base+'/ffmpeg-core.wasm',workerURL:''}))});core.setLogger(({message})=>{logs.push(message);if(logs.length>35)logs.shift()});core.setProgress(({progress})=>self.postMessage({event:'progress',progress}));}value=true}
else if(op==='write'){core.FS.writeFile(args[0],args[1]);value=true}
else if(op==='delete'){try{core.FS.unlink(args[0])}catch{}value=true}
else if(op==='read'){value=core.FS.readFile(args[0]);self.postMessage({id,value},[value.buffer]);return}
else if(op==='exec'){
// The client sends call('exec', string[]), so RPC args is [string[]].
const cmd=Array.isArray(args[0])&&args.length===1?args[0]:args;
if(!cmd.length||!cmd.every(x=>typeof x==='string'))throw Error('Lệnh FFmpeg phải là danh sách chuỗi.');
logs=[];
try{core.exec(...cmd);value={code:core.ret,logs:logs.join('\n')}}finally{core.reset()}
}
else throw Error('Lệnh không hợp lệ');self.postMessage({id,value})}catch(e){self.postMessage({id,error:String(e.message||e)})}};
