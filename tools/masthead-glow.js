// Native WebGL surface study: fixed glyphs, advected reflection paint and separate edge/fill shading.
(async () => {
 const masthead=document.querySelector('.world-masthead');if(!masthead)return;
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),forced=matchMedia('(forced-colors:active)');
 const touch=matchMedia('(max-width:700px) and (hover:none) and (pointer:coarse)');
 if((!fine.matches&&!touch.matches)||reduce.matches||forced.matches)return;
 await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.className='flowmap-canvas';canvas.setAttribute('aria-hidden','true');canvas.dataset.flowmapState='initializing';
 const baseline=document.createElement('span');baseline.className='flowmap-baseline';baseline.setAttribute('aria-hidden','true');masthead.append(baseline,canvas);
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl){canvas.dataset.flowmapState='fallback';canvas.remove();baseline.remove();return;}
 const half=gl.getExtension('OES_texture_half_float'),halfLinear=gl.getExtension('OES_texture_half_float_linear');
 let fieldType=half&&halfLinear?half.HALF_FLOAT_OES:gl.UNSIGNED_BYTE;gl.getExtension('EXT_color_buffer_half_float');
 const vertex=`attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition*.5+.5;gl_Position=vec4(aPosition,0.,1.);}`;
 const update=`precision highp float;
 varying vec2 vUv;uniform sampler2D uField;uniform vec2 uTexel,uSize,uMouse,uPrevious,uVelocity;uniform float uInject,uDecay,uDt;
 vec4 unpack(vec4 p){return(p*255.-128.)/127.;}vec4 pack(vec4 p){return(clamp(p,-.95,.95)*127.+128.)/255.;}
 void main(){
  vec4 old=unpack(texture2D(uField,vUv));
  vec2 source=vUv-old.xy*(.65*uDt/uSize);
  vec4 centre=unpack(texture2D(uField,source));
  vec4 neighbours=unpack(texture2D(uField,source-vec2(uTexel.x,0.)))+unpack(texture2D(uField,source+vec2(uTexel.x,0.)))+unpack(texture2D(uField,source-vec2(0.,uTexel.y)))+unpack(texture2D(uField,source+vec2(0.,uTexel.y)));
  vec4 paint=mix(centre,neighbours*.25,1.-exp(-uDt/150.));
  vec2 velocity=paint.xy*uDecay;
  float quick=max(0.,paint.z)*exp(-uDt/105.),soft=max(0.,paint.w)*exp(-uDt/315.);
  vec2 p=vUv*uSize,start=uPrevious*uSize,end=uMouse*uSize,segment=end-start;
  float t=clamp(dot(p-start,segment)/(dot(segment,segment)+.01),0.,1.);
  float d=length(p-(start+segment*t)),radius=mix(20.,39.,clamp(length(uVelocity),0.,1.));
  float falloff=d*d/(radius*radius);
  float brush=exp(-falloff)*uInject;
  float spread=exp(-falloff*.72)*uInject;
  velocity=mix(velocity,uVelocity,brush*.35);
  quick=max(quick,brush*.9);soft=max(soft,spread*.65);
  gl_FragColor=pack(vec4(velocity,quick,soft));
 }`;
 const display=`precision highp float;
 varying vec2 vUv;uniform sampler2D uField,uLetters,uHalo;uniform vec2 uSize,uFlowPixel;uniform float uRest;
 vec4 unpack(vec4 p){return(p*255.-128.)/127.;}
 void main(){
  float mask=texture2D(uLetters,vUv).a;
  vec4 flow=unpack(texture2D(uField,vUv));
  float glow=smoothstep(.025,.8,max(0.,flow.z))*(1.-uRest);
  float trace=smoothstep(.025,.54,max(0.,flow.w))*(1.-uRest);
  vec3 lightGreen=vec3(.66,.85,.71);
  // Add a soft fringe without blurring the sharp glyph mask.
  float halo=(glow+trace*.3)*.13*texture2D(uHalo,vUv).a*(1.-mask);
  // Transparent pixels must also carry zero RGB when the canvas is composited.
  if(mask==0.){gl_FragColor=vec4(lightGreen*halo,halo);return;}
  vec2 pixel=1.1/uSize;
  vec4 sides=vec4(texture2D(uLetters,vUv+vec2(pixel.x,0.)).a,texture2D(uLetters,vUv-vec2(pixel.x,0.)).a,texture2D(uLetters,vUv+vec2(0.,pixel.y)).a,texture2D(uLetters,vUv-vec2(0.,pixel.y)).a);
  float edge=smoothstep(0.,1.,mask-min(min(sides.x,sides.y),min(sides.z,sides.w)));
  vec3 silver=vec3(.71,.75,.73);
  vec3 base=mix(vec3(.49,.54,.52),silver,smoothstep(.05,.96,vUv.y));
  // A darker centre and a lighter leading edge give the fading trail depth.
  vec2 lightStep=uFlowPixel*vec2(.7,-.7);
  float slope=unpack(texture2D(uField,vUv-lightStep)).w-unpack(texture2D(uField,vUv+lightStep)).w;
  float ridge=smoothstep(-.07,.1,slope);
  vec3 liquid=mix(vec3(.29,.51,.39),lightGreen,ridge);
  vec3 colour=mix(mix(base,silver,edge*.82),liquid,trace*.88);
  colour=mix(colour,lightGreen,glow*.43);
  float alpha=mask*(.37+edge*.22+trace*(.12+ridge*.18)+glow*.1);
  halo*=1.-alpha;
  gl_FragColor=vec4(colour*alpha+lightGreen*halo,alpha+halo);
 }`;
 let fieldProgram,displayProgram,quad,letterTexture,haloTexture,targets=[],front=0,frame=0,last=0,lastInput=-Infinity;
 let width=1,height=1,fw=256,fh=64,visible=true,lost=false,mouse=null,painted=null,velocity={x:0,y:0},pending=false,lastSample=null;
 const maskCanvas=document.createElement('canvas'),ctx=maskCanvas.getContext('2d');
 const haloCanvas=document.createElement('canvas'),haloCtx=haloCanvas.getContext('2d');
 const maxTextureSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;}
 function program(source,names){const p=gl.createProgram(),v=compile(gl.VERTEX_SHADER,vertex),f=compile(gl.FRAGMENT_SHADER,source);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return{p,attribute:gl.getAttribLocation(p,'aPosition'),uniforms:Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(p,name)]))};}
 function texture(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
 function bind(program){gl.useProgram(program.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(program.attribute);gl.vertexAttribPointer(program.attribute,2,gl.FLOAT,false,0,0);}
 function field(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);}
 function allowed(){return!lost&&visible&&!document.hidden&&(fine.matches||touch.matches)&&!reduce.matches&&!forced.matches&&!document.body.classList.contains('media-viewer-open');}
 function draw(rest=1){if(lost)return;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);bind(displayProgram);const u=displayProgram.uniforms;field(0,targets[front].texture);field(1,letterTexture);field(2,haloTexture);gl.uniform1i(u.uField,0);gl.uniform1i(u.uLetters,1);gl.uniform1i(u.uHalo,2);gl.uniform2f(u.uSize,width,height);gl.uniform2f(u.uFlowPixel,1/fw,1/fh);gl.uniform1f(u.uRest,rest);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 function clearField(){
  if(lost)return;
  gl.clearColor(128/255,128/255,128/255,128/255);
  targets.forEach(t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.clear(gl.COLOR_BUFFER_BIT);});
  gl.clearColor(0,0,0,0);
  front=0;
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;pending=false;lastSample=mouse=painted=null;velocity={x:0,y:0};if(!lost&&targets.length){clearField();draw();}canvas.dataset.flowmapState=lost?'fallback':'idle';}
 function showStaticLetters(){
  lost=true;
  stop();
  canvas.hidden=true;
  masthead.classList.remove('flowmap-ready');
 }
 function tick(time){
  frame=0;
  const age=time-lastInput;
  if(!allowed()||age>=880){stop();return;}
  const dt=Math.min(32,last?time-last:16.67);
  last=time;
  const u=fieldProgram.uniforms,next=1-front;
  const start=painted||mouse;
  const dx=mouse.x-start.x,dy=mouse.y-start.y;
  const ratio=Math.min(1,54/(Math.hypot(dx*width,dy*height)||1));
  const strength=pending?Math.min(1,.44+Math.hypot(velocity.x,velocity.y)*.70):0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,targets[next].fbo);
  gl.viewport(0,0,fw,fh);
  bind(fieldProgram);
  field(0,targets[front].texture);
  gl.uniform1i(u.uField,0);
  gl.uniform2f(u.uTexel,1/fw,1/fh);
  gl.uniform2f(u.uSize,width,height);
  gl.uniform2f(u.uMouse,mouse.x,mouse.y);
  gl.uniform2f(u.uPrevious,mouse.x-dx*ratio,mouse.y-dy*ratio);
  gl.uniform2f(u.uVelocity,velocity.x,velocity.y);
  gl.uniform1f(u.uInject,strength);
  gl.uniform1f(u.uDecay,Math.exp(-dt/155));
  gl.uniform1f(u.uDt,dt);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  front=next;
  pending=false;
  painted=mouse;
  draw(Math.max(0,(age-530)/350));
  canvas.dataset.flowmapState='active';
  frame=requestAnimationFrame(tick);
 }
 function resize(){
  if(lost)return;
  if(gl.isContextLost()){showStaticLetters();return;}
  stop();const st=getComputedStyle(masthead),rect=masthead.getBoundingClientRect();width=rect.width;height=rect.height;
  if(!width||!height)return;
  const maxMaskPixels=8_000_000;
  const dpr=Math.min(devicePixelRatio||1,maxTextureSize/(2*Math.max(width,height)),Math.sqrt(maxMaskPixels/(4*width*height)));
  canvas.width=Math.max(1,Math.floor(width*dpr));canvas.height=Math.max(1,Math.floor(height*dpr));
  // A linear sample at each output pixel centre averages its four mask samples.
  maskCanvas.width=canvas.width*2;maskCanvas.height=canvas.height*2;
  ctx.setTransform(maskCanvas.width/width,0,0,maskCanvas.height/height,0,0);
  ctx.font=`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;ctx.fillStyle='white';ctx.textBaseline='alphabetic';ctx.fontKerning='normal';
  const x=parseFloat(st.paddingLeft)||0,y=baseline.getBoundingClientRect().top-rect.top,text=masthead.dataset.glow||'WEDDITORS';
  if('letterSpacing'in ctx){ctx.letterSpacing=st.letterSpacing;ctx.fillText(text,x,y);}else{const spacing=parseFloat(st.letterSpacing)||0;for(let i=0;i<text.length;i++){const advance=ctx.measureText(text.slice(0,i+1)).width-ctx.measureText(text[i]).width;ctx.fillText(text[i],x+advance+i*spacing,y);}}
  haloCanvas.width=Math.min(canvas.width,Math.ceil(width));
  haloCanvas.height=Math.min(canvas.height,Math.ceil(height));
  haloCtx.filter=`blur(${2.7*haloCanvas.width/width}px)`;
  haloCtx.drawImage(maskCanvas,0,0,haloCanvas.width,haloCanvas.height);
  gl.activeTexture(gl.TEXTURE0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.bindTexture(gl.TEXTURE_2D,letterTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,maskCanvas);
  gl.bindTexture(gl.TEXTURE_2D,haloTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,haloCanvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  fh=Math.max(32,Math.round(fw*height/width));targets.forEach(t=>{gl.deleteFramebuffer(t.fbo);gl.deleteTexture(t.texture);});targets=[];
  function allocate(){for(let i=0;i<2;i++){const tex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fw,fh,0,gl.RGBA,fieldType,null);const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);targets.push({texture:tex,fbo});if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return false;}return true;}
  if(!allocate()){
   targets.forEach(t=>{gl.deleteFramebuffer(t.fbo);gl.deleteTexture(t.texture);});
   targets=[];
   fieldType=gl.UNSIGNED_BYTE;
   if(!allocate()){showStaticLetters();return;}
  }
  canvas.dataset.flowmapPrecision=fieldType===gl.UNSIGNED_BYTE?'rgba8':'half-float';
  clearField();draw();masthead.classList.add('flowmap-ready');canvas.dataset.flowmapState='idle';canvas.dataset.flowmapResolution=`${fw}x${fh}`;
 }
 try{fieldProgram=program(update,['uField','uTexel','uSize','uMouse','uPrevious','uVelocity','uInject','uDecay','uDt']);displayProgram=program(display,['uField','uLetters','uHalo','uSize','uFlowPixel','uRest']);quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);letterTexture=texture();haloTexture=texture();resize();}
 catch(error){console.warn('Flowmap preview uses static lettering:',error.message);masthead.classList.remove('flowmap-ready');canvas.remove();baseline.remove();return;}
 function paintAt(clientX,clientY){
  if(!allowed())return;
  const bounds=masthead.getBoundingClientRect(),margin=28;
  if(clientX<bounds.left-margin||clientX>bounds.right+margin||clientY<bounds.top-margin||clientY>bounds.bottom+margin){
   lastSample=painted=null;
   return;
  }
  const now=performance.now(),position={x:(clientX-bounds.left)/width,y:1-(clientY-bounds.top)/height};
  const elapsed=lastSample?now-lastSample.time:Infinity;
  if(elapsed>130){
   painted=null;
   velocity={x:0,y:0};
  }else{
   const step=Math.max(8,elapsed),response=1-Math.exp(-step/32);
   const targetX=Math.max(-1,Math.min(1,(position.x-lastSample.x)*width*.32/step));
   const targetY=Math.max(-1,Math.min(1,(position.y-lastSample.y)*height*.32/step));
   velocity.x+=(targetX-velocity.x)*response;
   velocity.y+=(targetY-velocity.y)*response;
  }
  mouse=position;
  lastSample={...position,time:now};
  pending=true;
  lastInput=now;
  if(!frame)frame=requestAnimationFrame(tick);
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&fine.matches)paintAt(e.clientX,e.clientY);
 },{passive:true});
 addEventListener('touchmove',e=>{
  if(!touch.matches||e.touches.length!==1)return;
  const {clientX,clientY}=e.touches[0];
  paintAt(clientX,clientY);
 },{passive:true});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)stop();},{threshold:0}).observe(masthead);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});new MutationObserver(()=>{if(!allowed())stop();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('blur',stop);addEventListener('resize',resize,{passive:true});
 addEventListener('scroll',()=>{if(frame)stop();},{passive:true});
 for(const preference of [fine,touch,reduce,forced])preference.addEventListener('change',stop);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showStaticLetters();});
 canvas.addEventListener('webglcontextrestored',()=>{canvas.dataset.flowmapState='fallback';});
})();
