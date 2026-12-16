// Low outdoor wind, road noise and chirps. No network or audio input.
export function ambience(getAngle){
 const ctx=new (window.AudioContext||window.webkitAudioContext)()
 const master=ctx.createGain();master.gain.value=.45;master.connect(ctx.destination)
 const stereo=(angle)=>{
  const p=ctx.createStereoPanner()
  p.pan.value=Math.sin(angle-getAngle())*.76
  p.connect(master)
  return p
 }
 const buf=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate)
 let a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 function wind(freq,vol,rate){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),lfo=ctx.createOscillator(),gain=ctx.createGain()
  src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=freq;filter.Q.value=-3
  amp.gain.value=vol;lfo.frequency.value=rate;gain.gain.value=vol*.45
  lfo.connect(gain).connect(amp.gain);lfo.start()
  src.connect(filter).connect(amp).connect(master);src.start(0,Math.random()*7)
 }
 wind(350,.35,.103);wind(1150,.043,.177)
 const street=stereo(3.12)
 function pass(){
  if(ctx.state!=='running')return
  const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(),t=ctx.currentTime
  src.buffer=buf;src.loop=true;f.type='lowpass';f.frequency.value=460;f.frequency.linearRampToValueAtTime(190,t+6)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.33,t+2);g.gain.exponentialRampToValueAtTime(.001,t+7)
  src.connect(f).connect(g).connect(street);src.start();src.stop(t+7.25)
 }
 const bird=stereo(.85)
 function sing(){
  if(ctx.state!=='running')return
  const base=2300+Math.random()*800
  for(let i=0;i<3+Math.random()*3;i++){
   const t=ctx.currentTime+.145*i,osc=ctx.createOscillator(),g=ctx.createGain(),n=base*(.79+Math.random()*.32)
   osc.frequency.setValueAtTime(n,t);osc.frequency.exponentialRampToValueAtTime(n*1.25,t+.054);osc.frequency.exponentialRampToValueAtTime(n*.74,t+.112)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.013,t+.021);g.gain.exponentialRampToValueAtTime(.00001,t+.125)
   osc.connect(g).connect(bird);osc.start(t);osc.stop(t+.13)
  }
 }
 setInterval(()=>{if(ctx.state==='running'){
  street.pan.setTargetAtTime(.78*Math.sin(3.12-getAngle()),ctx.currentTime,.18)
  bird.pan.setTargetAtTime(.78*Math.sin(.85-getAngle()),ctx.currentTime,.18)
 }},166)
 setInterval(pass,17000);setInterval(sing,7350);setTimeout(sing,700)
 return ctx
}
