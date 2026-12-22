// A small, independent swarm for the sticky Home link. It shares the exact
// light textures with the large sphere, without another WebGL context.
function makeMonogram(canvas,sprite){
 const ctx=canvas.getContext('2d');
 const {cos,sin,PI,sqrt,hypot}=Math;
 const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
 let seed=8182;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const motes=[];
 // Optical spacing in an 80 by 56 box. Distribute the lights by path length
 // so the long diagonal strokes have the same weight as the uprights.
 const paths=[
   [[15,15],[15,41]],[[15,30],[34,15]],[[23.6,23.2],[35,41]],
   [[42,41],[42,15],[53.5,32],[65,15],[65,41]]
 ];
 for(const path of paths){
   for(let j=1;j<path.length;j++){
     const [x0,y0]=path[j-1],[x1,y1]=path[j];
     const steps=Math.ceil(hypot(x1-x0,y1-y0)*3.1);
     for(let k=0;k<steps;k++){
       const u=(k+random())/steps;
       const scatter=()=>random()+random()+random()-1.5;
       const x=x0+u*(x1-x0)+scatter()*1.12;
       const y=y0+u*(y1-y0)+scatter()*1.12;
       const phase=random()*2*PI,z=2*random()-1;
       const r=(random()<.7?13.6:13.6*sqrt(random()))+.72*scatter();
       const rho=r*sqrt(1-z*z);
       const delay=.7*random()+.3*hypot(x-40,y-28)/29;
       const bright=random()<.064;
       const tint=random();
       motes.push({x,y,phase,rho,z:z*r,delay,bright,
         speed:.57+random()*1.2,hue:bright?4:tint<.34?0:tint<.8?1:tint<.94?2:3,
         size:bright?3.7+random()*1.4:1.75+random()*1.18,
         orbit:random()*2*PI,wanders:random()<.135,
         bend:scatter()*9,turn:scatter()*8,priorX:0,priorY:0})
     }
   }
 }
 let time=0,cycle=-1,ready=false;
 // Negative cycle time is the initial sphere. A replay first loosens the
 // existing letters, then pulls the same particles back into the strokes.
 function replay(){
   if(time-cycle<2.68)return;
   cycle=time
 }
 function draw(dt,light,still){
   if(still){cycle=-4;ready=true}
   else time+=dt;
   const elapsed=time-cycle;
   const scale=canvas.width/80;
   ctx.setTransform(scale,0,0,scale,0,0);
   ctx.clearRect(0,0,80,56);
   ctx.globalCompositeOperation=light?'source-over':'lighter';
   for(const m of motes){
     const phase=m.phase+time*m.speed;
     const release=cycle<0?1:ease((elapsed-.26*(1-m.delay))/.86);
     const gather=ease((elapsed-1.12-.48*m.delay)/(.98+.26*m.delay));
     const q=1-release*(1-gather),flight=4*q*(1-q);
     const az=m.orbit+time*.28;
     const bx=40+m.rho*cos(az)+1.15*sin(phase),by=28+m.z+.75*cos(phase*1.23);
     const drift=m.wanders?ease((sin(phase*.62)-.67)/.33):0;
     const x=bx+q*(m.x-bx)+flight*(m.bend+2*sin(m.phase+q*3))+
       q*(.22+drift*6.2)*cos(phase);
     const y=by+q*(m.y-by)+flight*(m.turn+2*cos(m.phase+q*3))+
       q*(.21+drift*5.4)*sin(phase*1.15);
     const pulse=(1+sin(phase*2.2))*.5;
     const rad=m.size*(.85+.27*pulse)*(1+.22*flight);
     const color=sprite(m.hue*8,light);
     const alpha=(m.bright?.66+.32*pulse:.39+.36*pulse)*(light?1.17:1);
     if(m.bright&&flight>.015&&ready&&dt>0&&dt<.07){
       const tail=Math.min(3,.047/dt);
       for(let k=1;k<=4;k++){
         const p=k*.25,s=rad*(.74-.36*p);
         ctx.globalAlpha=.24*(1-p)*flight;
         ctx.drawImage(color,x+(m.priorX-x)*tail*p-s,y+(m.priorY-y)*tail*p-s,2*s,2*s)
       }
     }
     m.priorX=x;m.priorY=y;
     ctx.globalAlpha=Math.min(1,alpha);
     ctx.drawImage(color,x-rad,y-rad,2*rad,2*rad);
     if(m.bright&&!light){
       const halo=rad*2.3;
       ctx.globalAlpha=.08+.1*pulse;
       ctx.drawImage(color,x-halo,y-halo,2*halo,2*halo)
     }
   }
   ready=true;
   canvas.hidden=false
 }
 return {draw,replay}
}
