const desk=$('.desk'),stage=$('.stage'),studio=$('.studio'),focusView=$('#focus');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const track=$('.track'),field=$('.field'),glass=$('.glass');
const lenses=[...document.querySelectorAll('.lens')];
const stars=$('#stars'),skyPause=$('.sky-pause'),transport=$('.transport');
const shapes=['Sphere','Scales','Double helix','Intersecting orbits','Ringed planet'];
const swarm=makeSwarm(screenSmall.matches?7200:11600,()=>document.createElement('canvas'));
const homeLink=$('.mark');
const monogram=makeMonogram(homeLink.querySelector('canvas'),swarm.sprite);
let goal=0,cursorX=0,cursorY=0,rx=0,ry=0;
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const names=['Kartik Makkar',...keys.map(k=>projects[k].title)];
let skyFrame=0,clock=0,tickAt=0,frozen=reduceMotion.matches,visible=true;
let geometry=null,measureFrame=0,selected=0;
function measure(){
 const r=stage.getBoundingClientRect(),box=$('.portfolio').getBoundingClientRect();
 track.style.setProperty('--start',(r.top-box.top)+'px');
 field.style.setProperty('--glass',r.width+'px');
 // Land the selected aperture over the sphere when navigating by link.
 const heights=articles.map(a=>a.querySelector('h3').getBoundingClientRect().height);
 articles.forEach((a,i)=>a.style.setProperty('--dock',Math.max(6,(r.width-heights[i])/2)+'px'));
 locate()
}
function locate(){
 measureFrame=0;
 if(focusView.open)return;
 const r=field.getBoundingClientRect(),square=glass.getBoundingClientRect();
 const unit=Math.min(2.5,Math.max(1.65,devicePixelRatio),1390/r.width,2090/r.height);
 const cx=square.left+square.width/2-r.left,cy=square.top+square.height/2-r.top;
 const wells=lenses.map((lens,i)=>{
   const b=lens.getBoundingClientRect();
   return {id:i+1,x:(b.left+b.width/2-r.left)*unit,y:(b.top+b.height/2-r.top)*unit,
           radius:b.width*.5*unit};
 });
 const size=square.width*unit;
 const target=contact(cx*unit,cy*unit,size*.346,wells);
 const first=articles[0].getBoundingClientRect();
 const cover=clamp((square.bottom-first.top)/(.72*square.height),0,1);
 const over=clamp((square.bottom-first.top+65)/165,0,1);
 const obscured=square.bottom>transport.getBoundingClientRect().top;
 glass.style.opacity=1-over*over*(3-2*over);
 transport.classList.toggle('over',obscured);
 geometry={size,cx:cx*unit,cy:cy*unit,wells,target,cover:cover*cover*(3-2*cover),
   width:Math.round(r.width*unit),height:Math.round(r.height*unit)};
 selected=target?.id||0;
 if(selected!==0&&goal!==0)choose(0);
 articles.forEach((a,i)=>a.classList.toggle('pictured',selected===i+1));
 scheduleSky()
}
function requestMeasure(){if(!measureFrame)measureFrame=requestAnimationFrame(locate)}
function scheduleSky(){
 if(!skyFrame&&!document.hidden)skyFrame=requestAnimationFrame(skyUpdate)
}
function skyUpdate(time){
 skyFrame=0;
 if(document.hidden)return;
 const dt=tickAt?Math.min(.09,(time-tickAt)/1000):.032;
 if(!frozen&&visible)clock+=dt;
 tickAt=frozen?0:time;
 const full=focusView.open;
 if(!full)monogram.draw(dt,root.dataset.theme!=='dark',frozen);
 if(!visible&&!full){if(!frozen)scheduleSky();return}
 if(measureFrame&&!full){cancelAnimationFrame(measureFrame);locate()}
 const width=full?Math.round(Math.min(1560,desk.clientWidth*2)):geometry.width;
 const height=full?Math.round(width*510/660):geometry.height;
 if(stars.width!==width||stars.height!==height){stars.width=width;stars.height=height}
 if(!frozen){
   const ease=1-Math.exp(-dt*5.6);
   rx+=(cursorX-rx)*ease;ry+=(cursorY-ry)*ease
 }
 geometry.dt=frozen?Infinity:dt;
 swarm.render(stars,clock,rx,ry,root.dataset.theme!=='dark',false,-1,full?null:geometry);
 if(!frozen)scheduleSky()
}
function syncSky(){
 skyPause.title=(frozen?'Play':'Pause')+' fireflies';
 skyPause.setAttribute('aria-label',skyPause.title);
 skyPause.querySelector('use').setAttribute('href',frozen?'#resume':'#pause');
 tickAt=0;scheduleSky()
}
skyPause.onclick=()=>{frozen=!frozen;syncSky()};
new IntersectionObserver(([e])=>{visible=e.isIntersecting;tickAt=0;if(visible)scheduleSky()}).observe(stars);
document.addEventListener('visibilitychange',()=>{tickAt=0;scheduleSky()});

function choose(index){
 if(index===goal)return;
 goal=index;
 swarm.change(index,clock,frozen);
 indicate();scheduleSky()
}
function indicate(){
 stops.forEach((button,i)=>button.setAttribute('aria-pressed',i===goal));
 desk.setAttribute('aria-label','Blue fireflies · '+shapes[goal]+' · '+names[goal]);
 $('.caption').textContent=names[goal];

}
const stops=shapes.map((name,i)=>{
 const button=document.createElement('button');
 button.title=names[i]+' · '+name;button.setAttribute('aria-label',button.title);
 button.onclick=()=>choose(i);
 $('.stops').appendChild(button);
 return button
});
indicate();
new MutationObserver(scheduleSky).observe(root,{attributes:true,attributeFilter:['data-theme']});
const expand=$('.larger');
expand.onclick=()=>{
 if(focusView.open){focusView.close();return}
 stage.style.height=stage.offsetHeight+'px';$('.focus-wrap').append(studio);desk.append(stars);
 $('.caption').hidden=false;expand.querySelector('use').setAttribute('href','#close');
 expand.title='Close';expand.setAttribute('aria-label','Close illustration');
 focusView.showModal();expand.focus({preventScroll:true});scheduleSky()
};
focusView.onclose=()=>{
 field.append(stars);stage.append(studio);stage.style.height='';measure();$('.caption').hidden=true;expand.querySelector('use').setAttribute('href','#expand');
 expand.title='Enlarge';expand.setAttribute('aria-label','Enlarge illustration');expand.focus({preventScroll:true});scheduleSky()
};
studio.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();choose((goal+(e.key==='ArrowRight'?1:4))%5);stops[goal].focus()
 }
});
let startX=null,startY=0;
desk.onpointerdown=e=>{startX=e.clientX;startY=e.clientY;desk.setPointerCapture(e.pointerId)};
desk.onpointermove=e=>{
 if(reduceMotion.matches)return;
 const r=desk.getBoundingClientRect();
 cursorX=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);
 cursorY=clamp((e.clientY-r.top)/r.height-.5,-.5,.5);
 glass.style.setProperty('--px',cursorX*7+'%');glass.style.setProperty('--py',cursorY*6+'%');
 scheduleSky()
};
function reset(){
 startX=null;cursorX=cursorY=0;
 glass.style.removeProperty('--px');glass.style.removeProperty('--py');scheduleSky()
}
desk.onpointerleave=desk.onpointercancel=reset;
desk.onpointerup=e=>{
 if(startX!==null){
   const dx=e.clientX-startX,dy=e.clientY-startY;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))choose((goal+(dx<0?1:4))%5);
   else if(Math.hypot(dx,dy)<9)choose((goal+1)%5)
 }
 reset()
};
window.addEventListener('scroll',requestMeasure,{passive:true});
window.addEventListener('resize',()=>{if(focusView.open)scheduleSky();else measure()});
const sizing=new ResizeObserver(()=>{if(!focusView.open)measure()});
[stage,$('.hero'),$('.portfolio'),...articles].forEach(a=>sizing.observe(a));
reduceMotion.onchange=()=>{
 frozen=reduceMotion.matches;
 if(frozen){swarm.change(goal,clock,true);reset()}
 syncSky()
};
function replayMark(){if(!frozen){monogram.replay();scheduleSky()}}
homeLink.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')replayMark()});
homeLink.addEventListener('focus',()=>{if(homeLink.matches(':focus-visible'))replayMark()});
homeLink.addEventListener('click',()=>{choose(0);replayMark()});
route();measure();syncSky();
