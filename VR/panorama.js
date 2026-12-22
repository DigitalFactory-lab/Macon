// Perspective sampling of an equirectangular Cycles camera, including on devices without WebGL.
export class Panorama {
 constructor(canvas){
  this.canvas=canvas; this.ctx=canvas.getContext('2d',{alpha:false})
  this.id=0; this.touch=new Map();this.zoom=1
  const stop=e=>{this.touch.delete(e.pointerId);this.distance=0;this.schedule(false)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);this.touch.set(e.pointerId,e)}
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=stop
  canvas.onpointermove=e=>{
   const prev=this.touch.get(e.pointerId);if(!prev)return
   this.touch.set(e.pointerId,e)
   if(this.touch.size===1){
    const scale=1/this.focal(innerWidth,innerHeight)
    this.yaw-=(e.clientX-prev.clientX)*scale;this.pitch+=(e.clientY-prev.clientY)*scale
   }else{
    const [a,b]=this.touch.values(),dist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
    if(this.distance)this.zoom*=dist/this.distance
    this.distance=dist
   }
   this.schedule(true)
  }
  canvas.onwheel=e=>{e.preventDefault();this.zoom*=Math.exp(-e.deltaY*.0012);this.schedule(true)}
  canvas.ondblclick=()=>{this.zoom=this.zoom>1.3?1:1.75;this.schedule(false)}
 }
 async load(name){
  const n=++this.id
  if(this.name!==name){
   const img=new Image();img.src=name+'.jpg?v=17';await img.decode()
   if(n!==this.id)return
   const c=document.createElement('canvas'),w=c.width=img.naturalWidth,h=c.height=img.naturalHeight
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0)
   this.pixels=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
   c.width=c.height=0;this.w=w;this.h=h;this.name=name
  }
  this.yaw=name==='jardin'?(innerWidth<innerHeight?.105:-.035):.02;this.pitch=name==='rue'?-.065:name==='jardin'?-.184:-.148;this.zoom=name==='rue'?(innerWidth<innerHeight?.91:1.04):innerWidth<innerHeight?1.15:1.04;this.schedule(false)
 }
 focal(w,h){return this.zoom*Math.max(.52*h,Math.min(w*.71,h*1.12))}
 schedule(fast){
  if(!this.pixels || this.canvas.hidden)return
  this.zoom=Math.max(.77,Math.min(2.6,this.zoom));this.pitch=Math.max(-1.43,Math.min(1.43,this.pitch))
  clearTimeout(this.timer);cancelAnimationFrame(this.frame)
  this.frame=requestAnimationFrame(()=>this.draw(fast))
  if(fast)this.timer=setTimeout(()=>this.schedule(false),150)
 }
 draw(fast){
  if(this.canvas.hidden)return
  const r=Math.min(devicePixelRatio,Math.sqrt((fast?330000:1950000)/(innerWidth*innerHeight)))
  const w=Math.round(innerWidth*r),h=Math.round(innerHeight*r),f=this.focal(w,h)
  if(this.canvas.width!==w||this.canvas.height!==h||!this.out){this.canvas.width=w;this.canvas.height=h;this.out=this.ctx.createImageData(w,h)}
  const data=new Uint32Array(this.out.data.buffer),p=this.pixels,W=this.w,H=this.h,K=W/(2*Math.PI),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch),shift=W*.5+this.yaw*K
  let index=0
  for(let y=0;y<h;y++){
   const vy=(h/2-y-.5)/f,z=cp-vy*sp,up=sp+vy*cp
   let x0=(.5-w/2)/f,u=shift+K*Math.atan2(x0,z),v=H*.5-K*Math.atan2(up,Math.hypot(x0,z))
   const stride=Math.abs(z)<.06?1:10
   for(let x=0;x<w;x+=stride){
    const m=Math.min(w-x,stride),xx=(x+.5+m-w/2)/f
    const u1=shift+K*Math.atan2(xx,z),v1=H*.5-K*Math.atan2(up,Math.sqrt(z*z+xx*xx))
    const du=(u1-u)/m,dv=(v1-v)/m
    for(let i=0;i<m;i++){
     const a=((Math.floor(u))&(W-1)),b=Math.min(H-2,Math.max(0,v|0)),j=b*W+a
     if(fast)data[index++]=p[j]
     else{
      const k=b*W+((a+1)&(W-1)),A=p[j],B=p[k],C=p[j+W],D=p[k+W]
      const dx=u-Math.floor(u),dy=v-b,l=(1-dx)*(1-dy),t=dx*(1-dy),q=(1-dx)*dy,d=dx*dy
      const red=(A&255)*l+(B&255)*t+(C&255)*q+(D&255)*d
      const green=(A>>8&255)*l+(B>>8&255)*t+(C>>8&255)*q+(D>>8&255)*d
      const blue=(A>>16&255)*l+(B>>16&255)*t+(C>>16&255)*q+(D>>16&255)*d
      data[index++]=0xff000000|(red|0)|(green<<8)|(blue<<16)
     }
     u+=du;v+=dv
    }
    u=u1;v=v1
   }
  }
  this.ctx.putImageData(this.out,0,0)
 }
}

