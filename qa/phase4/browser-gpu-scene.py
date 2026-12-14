"""Real WebGL scene primitives, bounded framebuffers, lighting and loss recovery."""
import runpy
from pathlib import Path

BASE = runpy.run_path(str(Path(__file__).with_name('browser-gpu-sky.py')))
CHECK = r"""async () => {
 const {SceneRenderer}=await import('/src/render/sceneRenderer.ts');
 const {GpuLighting}=await import('/src/render/gpuLighting.ts');
 const {buildRegionLighting}=await import('/src/render/light.ts');
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=96;document.body.append(canvas);
 const renderer=new SceneRenderer(canvas,'?renderer=webgl2');
 if(!renderer.gpu)throw Error('Expected real WebGL2');
 const gl=renderer.gpu.gl, actual=renderer.screen;
 const reference=document.createElement('canvas');reference.width=128;reference.height=96;
 const expected=reference.getContext('2d',{willReadFrequently:true});expected.imageSmoothingEnabled=false;
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 const read=()=>{const bottom=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,bottom);const top=new Uint8Array(bottom.length);for(let y=0;y<96;y++)top.set(bottom.subarray((95-y)*512,(96-y)*512),y*512);return top;};
 const reports=[];
 const compare=(name,paint,tolerance=2)=>{
  renderer.begin();
  for(const c of [expected,actual]){c.save();c.fillStyle='#182432';c.fillRect(0,0,128,96);paint(c);c.restore();}
  renderer.end();const a=read(),b=expected.getImageData(0,0,128,96).data;let difference=0;
  for(let i=0;i<a.length;i++)if(i%4!==3)difference+=Math.abs(a[i]-b[i]);
  const mean=difference/(128*96*3);assert(mean<tolerance,name+' mean '+mean);reports.push({name,mean});return a;
 };
 const texture=document.createElement('canvas');texture.width=4;texture.height=4;
 const tc=texture.getContext('2d');tc.fillStyle='red';tc.fillRect(0,0,4,2);tc.fillStyle='blue';tc.fillRect(0,2,4,2);
 compare('images, transforms, alpha and blend modes',c=>{
  c.drawImage(texture,2,2,24,24);c.save();c.translate(48,12);c.rotate(.2);c.globalAlpha=.5;c.fillStyle='#f04020';c.fillRect(0,0,24,16);c.restore();
  for(const [i,blend] of ['source-over','lighter','screen','destination-out'].entries()){c.save();c.globalCompositeOperation=blend;c.globalAlpha=.4;c.fillStyle='#205080';c.fillRect(i*24+3,48,20,20);c.restore();}
 });
 const clipped=compare('nested clipping, nonzero union and evenodd hole',c=>{
  c.save();c.beginPath();c.rect(4,4,100,80);c.clip();c.beginPath();c.rect(10,10,80,60);c.rect(35,25,20,20);c.clip('evenodd');
  c.fillStyle='#dd7040';c.fillRect(0,0,128,96);c.restore();
  c.beginPath();c.rect(105,10,10,35);c.rect(105,30,10,35);c.fillStyle='#33aa99';c.fill();
 });
 assert(clipped[(35*128+45)*4]===24,'Evenodd hole missing');
 assert(clipped[(40*128+110)*4]===51,'Overlapping nonzero contours cancelled');
 compare('gradients, curves, dashed strokes and text',c=>{
  const gradient=c.createRadialGradient(30,35,0,30,35,26);gradient.addColorStop(0,'#ff8844');gradient.addColorStop(.4,'#80aacc80');gradient.addColorStop(1,'#80aacc00');c.fillStyle=gradient;c.fillRect(2,2,60,70);
  c.beginPath();c.moveTo(64,10);c.quadraticCurveTo(120,10,110,64);c.strokeStyle='#99eecc';c.lineWidth=3;c.lineCap='round';c.setLineDash([5,3]);c.stroke();
  c.setLineDash([]);c.font='12px monospace';c.fillStyle='#ffffff';c.fillText('Pip',8,88);
 },3);
 compare('arc fill, linear gradient and deep clip intersections',c=>{
  c.save();for(let i=0;i<12;i++){c.beginPath();c.rect(i,i,128-i*2,96-i*2);c.clip();}
  const gradient=c.createLinearGradient(10,20,100,80);gradient.addColorStop(0,'#aa5522');gradient.addColorStop(1,'#22bbcc');
  c.fillStyle=gradient;c.beginPath();c.ellipse(64,48,42,28,.2,0,Math.PI*2);c.fill();c.restore();
 });
 const wide=document.createElement('canvas');wide.width=2048;wide.height=4;
 const wc=wide.getContext('2d');wc.fillStyle='#cc3300';wc.fillRect(0,0,1024,4);wc.fillStyle='#00aa66';wc.fillRect(1024,0,1024,4);
 compare('tiled static image crop across a texture boundary',c=>c.drawImage(wide,992,0,64,4,0,0,128,96),.01);
 const raw=renderer.layer(32768,2048);renderer.viewport(raw,{x:512,y:256,width:128,height:96});
 compare('viewport-sized framebuffer, source crop and orientation',c=>{
  if(c===actual){raw.fillStyle='#c06020';raw.fillRect(512,256,128,48);raw.fillStyle='#2050c0';raw.fillRect(512,304,128,48);c.drawImage(raw.canvas,512,256,128,96,0,0,128,96);}
  else{c.fillStyle='#c06020';c.fillRect(0,0,128,48);c.fillStyle='#2050c0';c.fillRect(0,48,128,48);}
 });
 const target=renderer.gpu.targets.get(raw.canvas);assert(target.pixelWidth===128&&target.pixelHeight===96,'World-sized framebuffer allocated');
 renderer.viewport(raw,{x:512,y:256,width:1024,height:768},.125);
 compare('overview framebuffer follows display pixels',c=>{
  if(c===actual){raw.fillStyle='#c06020';raw.fillRect(512,256,1024,384);raw.fillStyle='#2050c0';raw.fillRect(512,640,1024,384);c.drawImage(raw.canvas,512,256,1024,768,0,0,128,96);}
  else{c.fillStyle='#c06020';c.fillRect(0,0,128,48);c.fillStyle='#2050c0';c.fillRect(0,48,128,48);}
 });
 assert(target.pixelWidth===128&&target.pixelHeight===96,'Overview framebuffer exceeded display resolution');
 renderer.viewport(raw,{x:512,y:256,width:128,height:96});
 const definition={width:32768,height:2048,sources:[{x:555,y:290,radius:70,rgb:[1.2,.8,.4],driftPhase:1},{x:600,y:310,radius:55,rgb:[.2,.5,.8],pulse:true}],blockers:[{x:573,y:260,width:6,height:65}]};
 const cpu=buildRegionLighting(definition.width,definition.height,definition.sources,definition.blockers);
 const lights=new GpuLighting(renderer.gpu,definition);
 compare('GPU light fields, pulse, drift, torch and wall shadows',c=>{
  if(c===actual){raw.fillStyle='#806040';raw.fillRect(512,256,128,96);lights.apply(target,[{x:512,y:256,width:128,height:64},{x:512,y:320,width:128,height:32}],2,.25,{x:560,y:300});c.drawImage(raw.canvas,512,256,128,96,0,0,128,96);}
  else{c.fillStyle='#806040';c.fillRect(0,0,128,96);const data=c.getImageData(0,0,128,96);cpu(data.data,2,.25,{x:560,y:300},{x:512,y:256,width:128,height:96});c.putImageData(data,0,0);}
 },.6);
 lights.dispose();
 const loss=gl.getExtension('WEBGL_lose_context');assert(loss,'Missing context-loss extension');
 loss.loseContext();await new Promise(resolve=>setTimeout(resolve,50));
 assert(renderer.begin(),'Fallback did not invalidate cached layers');
 actual.fillStyle='#123456';actual.fillRect(0,0,128,96);renderer.end();
 assert(!renderer.gpu&&canvas.dataset.renderer==='canvas2d','Context loss did not select Canvas');
 const overlay=document.querySelector('.gpu-fallback');
 assert(overlay&&overlay.getContext('2d').getImageData(4,4,1,1).data[0]===18,'Fallback canvas blank');
 renderer.dispose();assert(!document.querySelector('.gpu-fallback'),'Fallback canvas leaked');canvas.remove();
 return reports;
}"""

if __name__ == '__main__':
    # Reuse the isolated Vite/Chromium lifecycle, with this complete-scene check.
    BASE['main'].__globals__['CHECK'] = CHECK
    BASE['main']()
