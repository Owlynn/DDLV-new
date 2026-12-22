/* Copie de shared/audio.js du dépôt music-tools ; seul click() change (sortie au choix, pour que le métronome se taise à l'arrêt).
   - unlock() : à appeler au premier geste, débloque le son sur iPhone même en mode silencieux.
   - getCtx() : crée (une fois) le contexte audio et le gain principal, et le reprend s'il est suspendu.
   - audio.ctx et audio.master donnent accès au contexte une fois créé.
   - click(), voiceTone(), mf() : métronome, timbres voix, piano et flûte, fréquence d'un numéro MIDI. */
var silent=null;
export var audio={ctx:null,master:null};

export function unlock(){
  try{if(navigator.audioSession)navigator.audioSession.type="playback";}catch(e){}
  if(!silent){
    try{
      var n=800,b=new Uint8Array(44+n),i,s=function(o,t){for(var k=0;k<t.length;k++)b[o+k]=t.charCodeAt(k);},
      w32=function(o,v){b[o]=v&255;b[o+1]=(v>>8)&255;b[o+2]=(v>>16)&255;b[o+3]=(v>>24)&255;},w16=function(o,v){b[o]=v&255;b[o+1]=(v>>8)&255;};
      s(0,"RIFF");w32(4,36+n);s(8,"WAVE");s(12,"fmt ");w32(16,16);w16(20,1);w16(22,1);w32(24,8000);w32(28,8000);w16(32,1);w16(34,8);s(36,"data");w32(40,n);
      for(i=0;i<n;i++)b[44+i]=128;
      var bin="";for(i=0;i<b.length;i++)bin+=String.fromCharCode(b[i]);
      silent=new Audio("data:audio/wav;base64,"+btoa(bin));silent.loop=true;
    }catch(e){}
  }
  if(silent){try{var p=silent.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
}

/* Arrête le son silencieux de déblocage (à l'arrêt de la lecture). */
export function stopSilent(){if(silent){try{silent.pause();}catch(e){}}}

export function getCtx(onCreate){
  if(!audio.ctx){
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    audio.ctx=new C();audio.master=audio.ctx.createGain();audio.master.gain.value=0.6;audio.master.connect(audio.ctx.destination);
    if(onCreate)onCreate(audio.ctx,audio.master);
  }
  if(audio.ctx.state!=="running"){try{var r=audio.ctx.resume();if(r&&r.catch)r.catch(function(){});}catch(e){}}
  return audio.ctx;
}

export function mf(m){return 440*Math.pow(2,(m-69)/12);}
function tone(dest,t,midi,dur){
  var kind=$("#sound").value,fr=mf(midi),env=ctx.createGain();dur=Math.max(0.08,dur);
  env.connect(dest);
  if(kind==="piano"){
    env.gain.setValueAtTime(0.0001,t);env.gain.exponentialRampToValueAtTime(0.7,t+0.008);env.gain.exponentialRampToValueAtTime(0.2,t+dur*0.8);env.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.12);
    [[1,"triangle",1],[2,"sine",0.3],[3,"sine",0.1]].forEach(function(p){var o=ctx.createOscillator(),g=ctx.createGain();o.type=p[1];o.frequency.value=fr*p[0];g.gain.value=p[2];o.connect(g);g.connect(env);o.start(t);o.stop(t+dur+0.2);});
  }else if(kind==="flute"){
    env.gain.setValueAtTime(0.0001,t);env.gain.linearRampToValueAtTime(0.45,t+0.04);env.gain.setValueAtTime(0.45,t+Math.max(0.05,dur-0.06));env.gain.linearRampToValueAtTime(0.0001,t+dur+0.04);
    var o=ctx.createOscillator();o.type="sine";o.frequency.value=fr;
    var o2=ctx.createOscillator(),g2=ctx.createGain();o2.type="sine";o2.frequency.value=fr*2;g2.gain.value=0.15;
    o.connect(env);o2.connect(g2);g2.connect(env);o.start(t);o.stop(t+dur+0.1);o2.start(t);o2.stop(t+dur+0.1);
  }else{
    env.gain.setValueAtTime(0.0001,t);env.gain.linearRampToValueAtTime(0.38,t+0.05);env.gain.setValueAtTime(0.38,t+Math.max(0.06,dur-0.07));env.gain.linearRampToValueAtTime(0.0001,t+dur+0.05);
    var f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=Math.min(2600,fr*5);f.Q.value=2;f.connect(env);
    var o3=ctx.createOscillator();o3.type="sawtooth";o3.frequency.value=fr;
    var lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5.2;lg.gain.value=fr*0.006;lfo.connect(lg);lg.connect(o3.frequency);
    o3.connect(f);o3.start(t);o3.stop(t+dur+0.12);lfo.start(t);lfo.stop(t+dur+0.12);
  }
}

export function voiceTone(dest,t,midi,dur,kind){
  var ctx=audio.ctx,fr=mf(midi),env=ctx.createGain();dur=Math.max(0.08,dur);
  env.connect(dest);
  if(kind==="piano"){
    env.gain.setValueAtTime(0.0001,t);env.gain.exponentialRampToValueAtTime(0.7,t+0.008);env.gain.exponentialRampToValueAtTime(0.2,t+dur*0.8);env.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.12);
    [[1,"triangle",1],[2,"sine",0.3],[3,"sine",0.1]].forEach(function(p){var o=ctx.createOscillator(),g=ctx.createGain();o.type=p[1];o.frequency.value=fr*p[0];g.gain.value=p[2];o.connect(g);g.connect(env);o.start(t);o.stop(t+dur+0.2);});
  }else if(kind==="flute"){
    env.gain.setValueAtTime(0.0001,t);env.gain.linearRampToValueAtTime(0.45,t+0.04);env.gain.setValueAtTime(0.45,t+Math.max(0.05,dur-0.06));env.gain.linearRampToValueAtTime(0.0001,t+dur+0.04);
    var o=ctx.createOscillator();o.type="sine";o.frequency.value=fr;
    var o2=ctx.createOscillator(),g2=ctx.createGain();o2.type="sine";o2.frequency.value=fr*2;g2.gain.value=0.15;
    o.connect(env);o2.connect(g2);g2.connect(env);o.start(t);o.stop(t+dur+0.1);o2.start(t);o2.stop(t+dur+0.1);
  }else{
    env.gain.setValueAtTime(0.0001,t);env.gain.linearRampToValueAtTime(0.38,t+0.05);env.gain.setValueAtTime(0.38,t+Math.max(0.06,dur-0.07));env.gain.linearRampToValueAtTime(0.0001,t+dur+0.05);
    var f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=Math.min(2600,fr*5);f.Q.value=2;f.connect(env);
    var o3=ctx.createOscillator();o3.type="sawtooth";o3.frequency.value=fr;
    var lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5.2;lg.gain.value=fr*0.006;lfo.connect(lg);lg.connect(o3.frequency);
    o3.connect(f);o3.start(t);o3.stop(t+dur+0.12);lfo.start(t);lfo.stop(t+dur+0.12);
  }
}

export function click(dest,t,accent){
  var ctx=audio.ctx;
  var o=ctx.createOscillator(),g=ctx.createGain();o.type="square";o.frequency.value=accent?1900:1300;
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(accent?0.14:0.09,t+0.002);g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+0.06);
}
