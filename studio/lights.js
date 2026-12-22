// Draw the whole swarm in one instanced pass. A quad keeps fractional positions
// and radii, including for the smallest lights on high-density screens.
function makeLights(canvas,count,sprite){
 const gl=typeof WebGL2RenderingContext!=='undefined'&&canvas.getContext('webgl2',{
   antialias:false,depth:false,stencil:false,alpha:true,premultipliedAlpha:true
 });
 if(!gl){
   const ctx=canvas.getContext('2d');
   let day;
   return {
     begin(light){
       day=light;
       ctx.clearRect(0,0,canvas.width,canvas.height);
       ctx.globalCompositeOperation=light?'source-over':'lighter'
     },
     draw(x,y,rx,ry,hue,opacity){
       ctx.globalAlpha=opacity;
       ctx.drawImage(sprite(hue*8,day),x-rx,y-ry,rx*2,ry*2)
     },
     mask(x,y,r,opacity){
       ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=opacity;
       ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
     },
     end(){ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
   }
 }
 const instances=new Float32Array(6*(count*2+8));
 let buffer,viewport,used=0,day=0,masking=false;
 function init(){
   const program=gl.createProgram();
   function attach(type,source){
     const shader=gl.createShader(type);
     gl.shaderSource(shader,source);gl.compileShader(shader);
     gl.attachShader(program,shader);gl.deleteShader(shader)
   }
   attach(gl.VERTEX_SHADER,`#version 300 es
     layout(location=0) in vec4 rect;
     layout(location=1) in vec2 style;
     uniform vec2 viewport;
     out vec2 uv;
     flat out vec3 paint;
     void main(){
       vec2 corner=vec2(gl_VertexID & 1,gl_VertexID >> 1);
       vec2 pixel=rect.xy+(corner*2.-1.)*rect.zw;
       gl_Position=vec4((pixel/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
       uv=corner;
       paint=vec3(style,rect.z);
     }`);
   attach(gl.FRAGMENT_SHADER,`#version 300 es
     precision highp float;
     uniform highp sampler2DArray atlas;
     in vec2 uv;
     flat in vec3 paint;
     out vec4 color;
     void main(){
       if(paint.x<0.){
         float edge=(1.-length(uv*2.-1.))*paint.z;
         color=vec4(0.,0.,0.,paint.y*smoothstep(0.,1.,edge));
       }else{
         color=texture(atlas,vec3(uv,paint.x))*paint.y;
       }
     }`);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);viewport=gl.getUniformLocation(program,'viewport');
   buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,instances.byteLength,gl.STREAM_DRAW);
   for(let i=0;i<2;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?2:4,gl.FLOAT,false,24,16*i);
     gl.vertexAttribDivisor(i,1)
   }
   const target=gl.TEXTURE_2D_ARRAY;
   gl.bindTexture(target,gl.createTexture());
   gl.texStorage3D(target,1,gl.RGBA8,64,64,10);
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   // Use premultiplied colors so the halo can blend cleanly on transparent glass.
   for(let i=0;i<10;i++){
     const bytes=sprite(i%5*8,i>=5).getContext('2d').getImageData(0,0,64,64).data;
     for(let j=0;j<bytes.length;j+=4){
       const a=bytes[j+3]/255;
       bytes[j]*=a;bytes[j+1]*=a;bytes[j+2]*=a
     }
     gl.texSubImage3D(target,0,0,0,i,64,64,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
   }
   gl.enable(gl.BLEND)
 }
 init();
 canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
 canvas.addEventListener('webglcontextrestored',()=>{init();scheduleSky()});
 function flush(){
   if(!used)return;
   gl.bufferSubData(gl.ARRAY_BUFFER,0,instances,0,used);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,used/6);used=0
 }
 function draw(x,y,rx,ry,hue,opacity){
   instances[used++]=x;instances[used++]=y;instances[used++]=rx;instances[used++]=ry;
   instances[used++]=day+hue;instances[used++]=opacity
 }
 return {
   begin(light){
     masking=false;day=light?5:0;
     gl.viewport(0,0,canvas.width,canvas.height);
     gl.uniform2f(viewport,canvas.width,canvas.height);
     gl.clear(gl.COLOR_BUFFER_BIT);
     gl.blendFunc(gl.ONE,light?gl.ONE_MINUS_SRC_ALPHA:gl.ONE)
   },
   draw,
   mask(x,y,r,opacity){
     if(!masking){flush();gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);masking=true}
     draw(x,y,r,r,-1-day,opacity)
   },
   end:flush
 }
}
