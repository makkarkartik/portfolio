// Contact depends on the circles themselves, never on viewport entry.
// Use their horizontal separation to find the vertical chord of contact.
// Split any shared stretch at the midpoint so the swarm releases between cards.
function contact(cx,cy,radius,wells){
 let nearest=null;
 for(let i=0;i<wells.length;i++){
   const w=wells[i],dy=w.y-cy,dx=w.x-cx;
   const range2=(w.radius+radius)**2-dx*dx;
   if(dy*dy>=range2)continue;
   const neighbor=wells[i+(dy>0?-1:1)];
   const halfGap=neighbor?Math.abs(w.y-neighbor.y)*.5:Infinity;
   const span=Math.min(Math.sqrt(range2),halfGap);
   if(Math.abs(dy)>=span)continue;
   const penetration=1-Math.abs(dy)/span;
   const strength=Math.min(1,penetration/.85);
   nearest={...w,strength,exposure:Math.min(1,penetration/.22)};
 }
 return nearest
}
// Every mote has a permanent identity, pulse and orbit. Only its destination changes.
function makeSwarm(count,create){
 const {PI,sin,cos,sqrt,exp,abs,floor,round,min,max,pow}=Math,T=2*PI;
 let seed=48399;
 function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const normal=()=>r()+r()+r()-1.5;
 function shell(R){
   const a=r()*T,z=2*r()-1,t=R*sqrt(1-z*z);
   return [t*cos(a),t*sin(a),z*R]
 }
 function fuzz([x,y,z],k=.03){return [x+normal()*k,y+normal()*k,z+normal()*k]}
 function line(p,q,k=r()){return p.map((n,i)=>n+(q[i]-n)*k)}
 function circle(cx,cy,rx,ry,h){
   let a=T*r();return [cx+rx*cos(a),cy+ry*sin(a),h*sin(a)]
 }
 function ball(){
   const f=r();
   if(f<.43)return shell(.856+.083*normal());
   if(f<.7)return shell(.876*pow(r(),.4));
   if(f<.84)return shell(.87+.33*r()**2);
   // Two tilted, loosely wound currents, each with a broad halo of strays.
   const t=r()*T,u=(f<.935?.12:-.24)+.19*sin(t*2+.5)+.08*normal();
   let x=cos(t),z=sin(t);
   const R=.89+.075*normal();
   return [R*(x*.91+u*.41),R*(u*.91-x*.41),R*z]
 }
 function scales(){
   const side=r()<.5?-1:1,z=normal()*.045,f=r(),w=.741*side;
   if(f<.115)return [normal()*.04,r()*1.42-.685,z];
   if(f<.31)return [r()*1.65-.825,-.441+normal()*.04,z];
   if(f<.385)return circle(0,.749,.41,.066,.19);
   if(f<.435)return line([0,.48,0],[.28*side,.71,0]);
   if(f<.53)return shell(.098).map((n,i)=>n+[0,-.58,0][i]);
   if(f<.71)return line([w,-.432,0],[w+(r()<.5?-.32:.32),.242,z]);
   if(f<.795)return circle(w,.235,.34,.048,.24);
   let a=T*r(),v=r()**.54;
   return [w+.336*v*cos(a),.448-.216*v*v+.034*v*sin(a),.25*v*sin(a)]
 }
 function helix(){
   let u=r()-.5;
   const rung=r()<.26;
   if(rung)u=round(u*28)/28;
   const a=u*T*2.3+.68,m=rung?r()*2-1:r()<.5?-1:1;
   const x=.37*cos(a)*m,y=u*2.31,z=.37*m*sin(a);
   return [x*.675-y*.738,x*.738+y*.675,z];
 }
 function planet(){
   // The near arc passes in front of the globe. Occlude the far arc.
   const tilt=-.392,xrot=cos(tilt),yrot=sin(tilt);
   const f=r();
   let x,y,z;
   if(f<.56){
     [x,y,z]=shell(f<.4?.579+normal()*.021:.56*r()**.45);
   }else{
     do {
       const a=r()*T,R=(f>.9?1.164:.856+.208*r())+.018*normal();
       x=R*cos(a);y=.224*R*sin(a);z=.976*R*sin(a)
     }while(z<0&&x*x+y*y<.35)
   }
   return [x*xrot-y*yrot,x*yrot+y*xrot,z]
 }
 function atom(i){
   const tilt=(i%3)*PI/3+.17,a=T*r(),node=r()<.21;
   if(r()<.12)return shell(.158*r()**.5);
   let t=node?i%3*2.12+.2:a;
   let x=1.08*cos(t),y=.397*sin(t);
   return fuzz([x*cos(tilt)+y*sin(tilt),y*cos(tilt)-x*sin(tilt),.65*sin(t)],node?.108:.014)
 }
 const data=new Float32Array(count*6);
 const forms=[ball,scales,helix,atom,planet].map(()=>new Float32Array(count*3));
 const destinations=[ball,scales,helix,atom,planet];
 const start=new Float64Array(count*3),points=new Float64Array(count*3);
 for(let i=0;i<count;i++){
   let j=3*i,d=6*i;
   const stray=i%23===0,loose=r()<.125;
   const halo=shell(.92+.38*r());
   for(let id=0;id<5;id++){
     const p=stray?halo:fuzz(destinations[id](i),loose?.195:id===0?.012:id===2?.061:.028);
     forms[id].set(p,j)
   }
   data.set([T*r(),.55+r()*1.55,r(),normal(),normal(),r()],d)
 }
 let active=0,stamp=-3,roundness=1,initialRoundness=1;
 points.set(forms[0]);start.set(points);
 function change(id,time,instant=false){
   if(id===active&&!instant)return;
   initialRoundness=roundness;start.set(points);stamp=instant?time-3:time;active=id
 }
 // Split radiance across a tight white core, colored halo and larger aura.
 const sprites=[];
 function sprite(index,light){
   const n=index+(light?40:0);
   if(sprites[n])return sprites[n];
   const group=floor(index/8),size=index%8;
   const c=create();c.width=c.height=64;
   const g=c.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,32);
   const tint=light?['28,61,193','20,109,208','36,129,177','57,48,180','30,74,149'][group]:
   ['38,92,255','30,154,255','64,209,255','105,96,255','118,188,255'][group];
   const white=light?tint:(group===3?'204,195,255':group===0?'151,198,255':'223,251,255');
   const stop=(at,color,strength)=>gradient.addColorStop(at,'rgba('+color+','+strength+')');
   stop(0,white,1);stop(.083,white,.99);stop(.13,tint,.89);stop(.21,tint,.33);stop(.38,tint,.115);stop(.65,tint,.035);stop(1,tint,0);
   g.fillStyle=gradient;g.fillRect(0,0,64,64);sprites[n]=c;return c
 }
 // The capture spring keeps its velocity through reversals. Store the
 // offset from each moving home orbit so a missed window can release into
 // the next frame even after that card has scrolled offscreen.
 const pull=new Float32Array(count),speed=new Float32Array(count);
 const offset=new Float32Array(3*count),from=new Float32Array(3*count);
 const previous=new Float32Array(count*2);
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 let bound=0,releasedAt=-5,priorTime=-5,renderer,output;
 function render(canvas,time,ax,ay,light=false,still=false,mini=-1,field=null){
   const small=mini>=0,id=small?mini:active,form=forms[id];
   if(output!==canvas){renderer=makeLights(canvas,count,sprite);output=canvas}
   const W=canvas.width,H=canvas.height;
   const size=field?field.size:H;
   const cx=field?field.cx:W*.5,cy=field?field.cy:H*.5;
   renderer.begin(light);
   const t=still||small?0:time;
   const dt=small?4:time-stamp;
   const transition=dt<2.35;
   const m=max(0,min(1,dt/2.33));
   if(!small)roundness=initialRoundness+((id===0?1:0)-initialRoundness)*m*m*(3-2*m);
   const blend=small?0:roundness;
   const scale=size*(field?(.365+.036*blend):.39);
   const yaw=blend*.137*sin(.56*t)+(1-blend)*.105*sin(.47*t)+ax*.42;
   const X=cos(yaw),Z=sin(yaw),sy=sin(ay*.32),cyy=cos(ay*.32);

   const target=field?.target;
   const next=target?.id||0;
   const step=field?field.dt:time-priorTime;
   const snap=!Number.isFinite(step)||!field;
   if(next!==bound||snap&&bound){
     if(bound&&next!==bound){
       from.set(offset);releasedAt=time
     }
     pull.fill(0);speed.fill(0);bound=next
   }
   if(snap)releasedAt=-5;
   const since=time-releasedAt;
   // A fast flick can bring the next aperture to the center in a single
   // frame. Let the old figure scatter before the fresh glass clears.
   const exchange=smooth((since-.085)/.205);
   const canTrail=step>0&&step<.066&&time-priorTime<.07;
   priorTime=time;
   const anchor=target?forms[bound]:null;
   // A point near a window starts moving first. Farther lights take longer
   // and follow a wider path. Use the same response at any refresh rate.
   const h=snap?0:min(.09,max(0,step));
   const base=forms[0];
   const relativeX=target?(target.x-cx)/size:0;
   const relativeY=target?(target.y-cy)/size:0;
   const limit=small?min(count,3500):count;
   const density=min(1.56,sqrt(11500/limit));
   for(let i=0;i<limit;i++){
     let j=i*3,d=i*6,ph=data[d],v=data[d+1],lum=data[d+2],f=data[d+5];
     let x=form[j],y=form[j+1],z=form[j+2];
     if(transition){
       let u=max(0,min(1,(dt-.55*f)/(1.40+lum*.38)));
       u=u*u*(3-2*u);
       const drift=4*u*(1-u);
       const stream=ph+u*3.1;
       x=start[j]+(x-start[j])*u+drift*(data[d+3]*.56+.26*cos(stream));
       y=start[j+1]+(y-start[j+1])*u+drift*(data[d+4]*.45+.22*sin(stream));
       z=start[j+2]+(z-start[j+2])*u+drift*.66*sin(ph)
     }
     if(!small){points[j]=x;points[j+1]=y;points[j+2]=z}
     const fly=ph+t*v;
     // A slow lap includes an excursion, a short hover and a curved return.
     // The flash clock is independent of the flight path and the other lights.
     const spark=lum>.977,brilliant=lum>.998;
     const traveler=(i%6===0||spark);
     const phase=t*(.073+v*.049)+ph/T;
     const leg=phase-floor(phase);
     let reach=0,blink=0;
     const wave=fly*.77+ph;
     let jitter=.015+.037*blend;
     if(traveler){
       const depart=smooth((leg-.17)/.255);
       const back=smooth((leg-.545)/.325);
       reach=(depart-back)*(.26+.74*f);
       const wander=ph+1.18*sin(phase*3.83+ph)+.44*sin(fly*1.28);
       const lift=reach*(.07+.52*blend);
       x+=lift*(x*.67+.61*cos(wander));
       y+=lift*(y*.7+.51*sin(wander)-.14);
       z+=lift*.45*cos(wave*.72);
       jitter+=.036*reach;
       const pulse=(t*(.255+.16*v)+ph)%1;
       blink=exp(-92*(pulse-.34)**2)+.48*exp(-190*(pulse-.59)**2)
     }
     x+=jitter*(sin(wave)+.4*cos(fly*1.21));y+=jitter*(cos(fly*.75)+.34*sin(wave*1.4));
     const intensity=(sin(fly)+1)*.5,glint=traveler?blink:intensity**3;
     let zz=x*Z+z*X,xx=x*X-z*Z,yy=y*cyy+zz*sy;
     const D=scale*(1+.088*zz);
     let sx=cx+xx*D,sy2=cy+yy*D;
     const homeX=sx,homeY=sy2;
     let captured=0,diam=size,flight=0;
     if(since<1.24){
       const remaining=max(0,1-since/(.76+.48*f));
       const leave=remaining*remaining;
       sx+=from[j]*size*leave;sy2+=from[j+1]*size*leave;
       captured=from[j+2]*leave;
       flight=4*captured*(1-captured)
     }
     if(target){
       const dx=base[j]*.36-relativeX,dy=base[j+1]*.36-relativeY;
       const distance=min(1,sqrt(dx*dx+dy*dy)*1.46);
       const lag=.70*f+.30*distance;
       const intent=smooth((target.strength-.54*lag)/.46);
       // Analytical critically damped spring. No zeroing of velocity when
       // the user stops, changes speed, or scrolls the other way.
       const rate=intent<pull[i]?6.6+4.2*lag:7.7-5.55*lag;
       const decay=snap?0:exp(-h*rate);
       const error=pull[i]-intent;
       const advance=(speed[i]+rate*error)*h;
       speed[i]=(speed[i]-rate*advance)*decay;
       pull[i]=intent+(error+advance)*decay;
       const q=smooth((pull[i]-.36*lag)/(1-.36*lag));
       captured+=(1-captured)*q;
       const arc=4*q*(1-q);
       flight=max(flight*(1-q),arc);
       if(q>.0001){
         const s=target.radius*.737;
         const lx=anchor[j]+.022*sin(wave)+reach*.07*cos(wave);
         const ly=anchor[j+1]+.019*cos(fly)+reach*.065*sin(fly*.77);
         const lz=anchor[j+2];
         const tx=target.x+s*(lx*X-lz*Z),ty=target.y+s*(ly*cyy+lz*sy);
         const curl=arc*min(size*.082,target.radius*.39);
         const spin=ph+q*2.1;
         sx+=(tx-sx)*q+curl*(sin(spin)+data[d+3]);
         sy2+=(ty-sy2)*q+curl*(cos(spin)+data[d+4]);
         zz+=(lz-zz)*q
       }
     }
     if(field){
       offset[j]=(sx-homeX)/size;offset[j+1]=(sy2-homeY)/size;
       offset[j+2]=captured;
       diam+=((target||field.wells[0]).radius*2-size)*captured
     }
     const k=2*i;
     let trailX=0,trailY=0;
     if(spark){
       if(canTrail){
         trailX=(previous[k]-sx)*.052/step;trailY=(previous[k+1]-sy2)*.052/step
       }
       previous[k]=sx;previous[k+1]=sy2
     }
     const edgeX=field?min(sx,W-sx):cx-abs(sx-cx);
     const edgeY=field?min(sy2,H-sy2):cy-abs(sy2-cy);
     let fade=min(1,edgeX/(size*.05),edgeY/(size*.05));
     if(field){
       const boundary=max(abs(sx-cx),abs(sy2-cy));
       // Preserve the loose lights at contact. Hiding them under the card
       // would replace the pull with a fade-in of an already finished figure.
       const free=smooth((size*.5-boundary)/(size*.056));
       fade*=(free+(1-free)*smooth(captured*1.6));
       if(field.cover)fade*=1-field.cover*(1-captured)*.43;
     }
     if(fade<=.004)continue;
     const depth=min(1.2,max(.17,.66+.39*zz));
     const amp=spark?(.52+.98*glint):(.33+.62*lum+.46*glint);
     const rad=max(.0075*diam*density*(1+.12*captured),captured*1.3)*amp*(brilliant?2.05:spark?1.63:1)*(.82+.22*depth);
     let hue=f<.4?0:f<.70?1:f<.8?2:f<.92?3:4;
     if(spark&&f<.65)hue=4;
     // Give a sparse set of travelers a soft afterimage during flight, and
     // subdue the background dust while they cross the glass.
     const beacon=spark&&i%3===0;
     const core=beacon?rad+flight*size*.006:rad;
     const glow=spark?(.34+.75*blink+(beacon?.55:.14)*flight):
        (.35+.65*lum)*depth*(.6+.52*intensity+blink*.39)*(1-.38*flight);
     const alpha=min(1,fade*(1+captured*.16)*glow*(light?1.3:1));
     if(beacon&&flight>.01&&canTrail){
       const length=sqrt(trailX*trailX+trailY*trailY);
       const gain=min(1,size*.036/max(.001,length));
       for(let n=1;n<=6;n++){
         const u=n/6,tail=core*(.83-.43*u);
         renderer.draw(sx+trailX*gain*u,sy2+trailY*gain*u,tail,tail,hue,
           alpha*flight*.29*(1-u)*min(1,length/core))
       }
     }
     renderer.draw(sx,sy2,core,core,hue,alpha);
     if(spark&&!light){
       const r=core*(brilliant?3.2:2.15);
       renderer.draw(sx,sy2,r,r,hue,fade*(.035+.1*glint));
       if(brilliant&&glint>.5){
         renderer.draw(sx,sy2,core*1.45,core*.11,hue,fade*(glint-.5)*.9);
         renderer.draw(sx,sy2,core*.11,core*1.45,hue,fade*(glint-.5)*.9)
       }
     }
   }
   // A wandering glint or a neighboring stream may cross the projected rim.
   // Keep the glass completely clear until that aperture actually makes contact.
   if(field){
     for(const w of field.wells){
       if(w.y+w.radius<0||w.y-w.radius>H)continue;
       const amount=w.id===bound?smooth(target.exposure)*exchange:0;
       if(amount===1)continue;
       renderer.mask(w.x,w.y,w.radius+1,1-amount)
     }
   }
   renderer.end()
 }
 return {render,change,sprite};
}
