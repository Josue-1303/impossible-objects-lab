(() => {
 const root=document.documentElement;
 const scene=document.querySelector('.scene');
 const depth=document.querySelector('#depth');
 const control=document.querySelector('#motion');
 const picker=document.querySelector('#language');
 const rail=document.querySelector('#section-links');
 if(!scene||!depth||!control||!picker||!rail)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const mouse=matchMedia('(hover: hover) and (pointer: fine)');
 const labels={en:'Motion',fi:'Liike',es:'Movimiento'};
 let enabled=!reduce.matches;
 let frame=0,x=0,y=0,targetX=0,targetY=0,last=0;
 const draw=()=>{
  depth.style.setProperty('--tilt-x',(-y*7).toFixed(2)+'deg');
  depth.style.setProperty('--tilt-y',(x*10).toFixed(2)+'deg');
  depth.style.setProperty('--back-x',(-x*16).toFixed(2)+'px');
  depth.style.setProperty('--back-y',(-y*12).toFixed(2)+'px');
  depth.style.setProperty('--front-x',(x*15).toFixed(2)+'px');
  depth.style.setProperty('--front-y',(y*12).toFixed(2)+'px');
 };
 function tick(time){
  const delta=last?Math.min(time-last,48):16;
  last=time;
  const blend=1-Math.exp(-delta/76);
  x+=(targetX-x)*blend;y+=(targetY-y)*blend;draw();
  if(Math.abs(x-targetX)+Math.abs(y-targetY)>.008){frame=requestAnimationFrame(tick);}else{
   x=targetX;y=targetY;draw();frame=0;last=0;
  }
 }
 function wake(){if(!frame)frame=requestAnimationFrame(tick);}
 function reset(){
  targetX=0;targetY=0;
  if(enabled){wake();return;}
  if(frame)cancelAnimationFrame(frame);
  frame=0;last=0;x=0;y=0;draw();
 }
 function sync(){
  root.dataset.motion=enabled?'on':'off';
  control.setAttribute('aria-pressed',String(enabled));
  control.textContent=labels[root.lang]||labels.en;
  if(!enabled)reset();
 }
 scene.addEventListener('pointermove',event=>{
  if(!enabled||!mouse.matches||event.pointerType==='touch')return;
  const rect=scene.getBoundingClientRect();
  const clamp=v=>Math.max(-1,Math.min(1,v));
  targetX=clamp(2*(event.clientX-rect.left)/rect.width-1);
  targetY=clamp(2*(event.clientY-rect.top)/rect.height-1);
  wake();
 },{passive:true});
 scene.addEventListener('pointerleave',reset);
 scene.addEventListener('pointercancel',reset);
 addEventListener('blur',reset);
 reduce.addEventListener('change',()=>{enabled=!reduce.matches;sync();});
 control.addEventListener('click',()=>{enabled=!enabled;sync();});
 picker.addEventListener('change',sync);
 control.hidden=false;sync();

 const links=Array.from(rail.querySelectorAll('a[href^="#"]')).map(link=>({link,section:document.getElementById(link.hash.slice(1))})).filter(pair=>pair.section);
 let readingFrame=0,current=null;
 function reading(){
  readingFrame=0;
  const height=Math.max(1,root.scrollHeight-innerHeight);
  const marker=rail.getBoundingClientRect().height+60;
  let next=null;
  for(const entry of links){if(entry.section.getBoundingClientRect().top<=marker)next=entry.link;}
  if(scrollY>=height-2&&scrollY>0)next=links[links.length-1]?.link;
  rail.style.setProperty('--reading',String(Math.min(1,Math.max(0,scrollY/height))));
  if(next!==current){current?.removeAttribute('aria-current');next?.setAttribute('aria-current','location');current=next;}
 }
 function queueReading(){if(!readingFrame)readingFrame=requestAnimationFrame(reading);}
 addEventListener('scroll',queueReading,{passive:true});
 addEventListener('resize',queueReading,{passive:true});
 picker.addEventListener('change',queueReading);
 document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',queueReading));
 queueReading();

 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.dataset.visible='';
    observer.unobserve(entry.target);
   }
  },{threshold:.12});
  document.querySelectorAll('.panel h2,.tile,.timeline').forEach(node=>{
   if(node.getBoundingClientRect().top<innerHeight)return;
   node.dataset.reveal='';observer.observe(node);
  });
 }
})();

