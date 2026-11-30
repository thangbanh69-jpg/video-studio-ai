/* Shared FFmpeg command builder. No external service or API key. */
(function(root){
const num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
const cap=(x,a,b)=>Math.max(a,Math.min(b,num(x)));
const n=x=>Number(x).toFixed(4);
const presets={normal:[1,1,1],warm:[1.04,1.06,1.15],cinema:[.94,1.23,.82],vintage:[1.03,.87,.75],cool:[1,1.09,.88],mono:[1,1.08,0],food:[1.08,1.12,1.24],soft:[1.07,.93,.9]};
function dimensions(r,s){s=Number(s); if(![480,720,1080,2160].includes(s))s=480;return [r==='16:9'?Math.round(s*16/9/2)*2:r==='4:3'?Math.round(s*4/3/2)*2:s,r==='9:16'?Math.round(s*16/9/2)*2:s]}
function commands(c,w,h,i,hasAudio,overlays=[]){
const dur=cap(c.end-c.start,.1,86400), z=cap(c.zoom,1,3), a=(num(c.angle)+num(c.rot))*Math.PI/180, ca=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));
// Cover the target even when rotating; extra padding permits panning.
const tw=Math.ceil((w*ca+h*si)*z/2)*2,th=Math.ceil((w*si+h*ca)*z/2)*2;
const p=presets[c.filter]||presets.normal;
let f=`[0:v]setsar=1,scale=${tw}:${th}:force_original_aspect_ratio=increase:force_divisible_by=2,`+
(c.mirror?'hflip,':'')+`rotate=${n(a)}:ow=ceil(rotw(${n(a)})/2)*2:oh=ceil(roth(${n(a)})/2)*2:c=black,`+
`crop=${w}:${h}:x='(iw-ow)/2*(1-${n(cap(c.panX,-100,100)/100)})':y='(ih-oh)/2*(1-${n(cap(c.panY,-100,100)/100)})',`+
`eq=brightness=${n(cap(num(c.brightness,100)/100*p[0]-1,-.8,.8))}:contrast=${n(cap(num(c.contrast,100)/100*p[1],.1,3))}:saturation=${n(cap(num(c.saturation,100)/100*p[2],0,3))}`;
if(c.filter==='warm'||c.filter==='vintage')f+=',colorbalance=rs=.035:bs=-.035';if(c.filter==='cool')f+=',colorbalance=rs=-.035:bs=.045';
const edge=Math.min(cap(c.transitionDuration,.05,2),dur/2);
if(c.transition==='fade')f+=`,fade=t=in:st=0:d=${n(edge)},fade=t=out:st=${n(dur-edge)}:d=${n(edge)}`;
if(c.transition==='slide')f+=`,pad=w=iw*3:h=ih:x=iw:y=0:color=black,crop=${w}:${h}:x='${w}+${w}*if(lt(t,${n(edge)}),1-t/${n(edge)},if(gt(t,${n(dur-edge)}),-1+( ${n(dur)}-t)/${n(edge)},0))':y=0`;
f+=',fps=30,format=yuv420p,setsar=1[v0]';
let args=['-hide_banner','-y','-ss',n(c.start),'-i',`in${i}`];
if(!hasAudio)args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
let last='v0';overlays.forEach((o,j)=>{const k=(hasAudio?1:2)+j;args.push('-i',o.name);f+=`;[${last}][${k}:v]overlay=0:0:enable='between(t,${n(o.start)},${n(o.end)})'[v${j+1}]`;last='v'+(j+1)});
f+=`;[${hasAudio?0:1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${n(cap(num(c.volume,100),0,200)/100)},apad[a]`;
args.push('-filter_complex_threads','1','-filter_complex',f,'-map',`[${last}]`,'-map','[a]','-t',n(dur),'-c:v','libx264','-preset','ultrafast','-crf','23','-threads','1','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-ar','48000','-ac','2','-movflags','+faststart',`part${i}.mp4`);return args;
}
function finish(count,voice,offset,volume,total){let a=['-hide_banner','-y','-f','concat','-safe','0','-i','list.txt'];if(voice){let delay=Math.round(Math.max(0,num(offset))*1000);a.push('-i','voice','-filter_complex',`[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=${n(cap(num(volume,100),0,200)/100)},adelay=${delay}:all=1[vo];[0:a][vo]amix=inputs=2:duration=first:normalize=0[a]`,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-t',n(total))}else a.push('-c','copy');return a.concat('-movflags','+faststart','output.mp4')}
root.StudioRender={dimensions,commands,finish};
})(typeof globalThis!=='undefined'?globalThis:this);
