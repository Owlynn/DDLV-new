import {audio, unlock, getCtx as sharedCtx, stopSilent, mf, click, voiceTone} from "./audio.js";
import {CARTES} from "./donnees.js";
import {GABARIT} from "./gabarit.js";
/* Porté depuis cartes-harmonisation/cartes.js du dépôt music-tools : même logique, montée dans un élément de la page
   au lieu du document entier. monterCartes(racine) affiche l'outil et renvoie la fonction qui arrête le son et nettoie.
   Les cartes sont dans donnees.js (une par ligne). Chaque carte a 3 voix : une note par accord, en demi-tons au-dessus de la tonique.
   Ici : l'affichage de la carte, l'écoute des voix (chacune peut être coupée pour la chanter soi-même), l'écoute de la gamme,
   le swipe entre les cartes et les filtres. */

var MODES={
  ionien:{n:"Ionien",adj:"ionienne",sc:[0,2,4,5,7,9,11],dg:["1","2","3","4","5","6","Δ"],col:"#3b9fc4"},
  dorien:{n:"Dorien",adj:"dorienne",sc:[0,2,3,5,7,9,10],dg:["1","2","3m","4","5","6","7m"],col:"#9a7fe8"},
  phrygien:{n:"Phrygien",adj:"phrygienne",sc:[0,1,3,5,7,8,10],dg:["1","2m","3m","4","5","6m","7m"],col:"#2f8a3a"},
  lydien:{n:"Lydien",adj:"lydienne",sc:[0,2,4,6,7,9,11],dg:["1","2","3","#4","5","6","Δ"],col:"#e8a33d"},
  mixolydien:{n:"Mixolydien",adj:"mixolydienne",sc:[0,2,4,5,7,9,10],dg:["1","2","3","4","5","6","7m"],col:"#e8636a"},
  eolien:{n:"Éolien",adj:"éolienne",sc:[0,2,3,5,7,8,10],dg:["1","2","3m","4","5","6m","7m"],col:"#b95c45"}
};
var MODE_ORDER=["ionien","dorien","phrygien","lydien","mixolydien","eolien"];
var LET={fr:["Do","Ré","Mi","Fa","Sol","La","Si"],en:["C","D","E","F","G","A","B"]};
var NAT=[0,2,4,5,7,9,11];
var TON=[[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[3,1],[4,0],[5,-1],[5,0],[6,-1],[6,0]]; /* classe de hauteur : [lettre, altération] de la tonique */
var SIMPLE={fr:["Do","Do♯","Ré","Mi♭","Mi","Fa","Fa♯","Sol","La♭","La","Si♭","Si"],en:["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"]};
var VNAMES=["voix grave","voix médiane","voix aiguë"];
var ROLE={R:"rR",T:"rT",Q:"rQ"};

/* ---------- icônes ---------- */
var S='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
var ICONS={
  play:S+'<path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  stop:S+'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  scale:S+'<path d="M3 21h5v-5h5v-5h5V6h3"/></svg>',
  loop:S+'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  metro:S+'<path d="M9 3h6l4 18H5z"/><path d="M12 16l4-9"/><path d="M8.5 21h7" /></svg>',
  timer:S+'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>',
  drone:S+'<path d="M2 12c2.2-6 4.2-6 6.4 0s4.2 6 6.4 0 3.4-4.6 6.8-1"/></svg>',
  soft:S+'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9.5a4 4 0 0 1 0 5"/></svg>',
  mute:S+'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l4.5 5M21.5 9.5l-4.5 5"/></svg>',
  solo:S+'<path d="M4 16v-4a8 8 0 0 1 16 0v4"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
  prev:S+'<path d="M15 5l-7 7 7 7"/></svg>',
  next:S+'<path d="M9 5l7 7-7 7"/></svg>',
  filter:S+'<path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>',
  check:S+'<path d="M5 12.5l5 5L20 7"/></svg>'
};
CARTES.forEach(function(k){k.id=k.m+"-"+k.n;k.nc=k.c.length;});
var BYID={};CARTES.forEach(function(k){BYID[k.id]=k;});


/* Sauvegarde locale (localStorage), toujours protégée : si le navigateur la refuse, l'outil continue de marcher. */
function stockage(cle){
  return {
    lire:function(defaut){try{var j=JSON.parse(localStorage.getItem(cle)||"null");return j===null?defaut:j;}catch(e){return defaut;}},
    ecrire:function(valeur){try{localStorage.setItem(cle,JSON.stringify(valeur));}catch(e){}}
  };
}
/* Puces de filtre à choix multiple : store est un objet {valeur:1}, onChange est rappelé après chaque clic. */
function filterChips(host,list,store,onChange){
  list.forEach(function(v){
    var b=document.createElement("button");b.type="button";b.className="chip";b.textContent=v;b.setAttribute("aria-pressed","false");
    b.addEventListener("click",function(){if(store[v])delete store[v];else store[v]=1;b.setAttribute("aria-pressed",store[v]?"true":"false");onChange();});
    host.appendChild(b);
  });
}

/** @param {HTMLElement} root @returns {() => void} */
export function monterCartes(root){
root.innerHTML=GABARIT;
var demonte=false,clavier=null;
function $(s){return root.querySelector(s);}

Array.prototype.forEach.call(root.querySelectorAll("[data-i]"),function(el){el.innerHTML=ICONS[el.dataset.i]||"";});
function setIcon(btn,name){btn.querySelector(".ic").innerHTML=ICONS[name];}

/* ---------- sauvegarde ---------- */
var store=stockage("ddlv-cartes-harmonisation-v1");
var sv=store.lire({});if(!sv||typeof sv!=="object")sv={};
var TG={loop:true,metro:true,countin:true,drone:false,guide:false};
var prog={
  done:sv.done&&typeof sv.done==="object"?sv.done:{},
  tonic:sv.tonic>=48&&sv.tonic<=67?sv.tonic:60,
  sound:["voice","piano","flute"].indexOf(sv.sound)>=0?sv.sound:"voice",
  nota:sv.nota==="en"?"en":"fr",
  tempo:sv.tempo>=40&&sv.tempo<=140?sv.tempo:60,
  bpc:[2,4,8].indexOf(sv.bpc)>=0?sv.bpc:4,
  last:typeof sv.last==="string"?sv.last:"",
  tg:{}
};
Object.keys(TG).forEach(function(k){prog.tg[k]=sv.tg&&typeof sv.tg[k]==="boolean"?sv.tg[k]:TG[k];});
function save(){store.ecrire(prog);}

var cur=CARTES[0],tempo=prog.tempo,tonic=prog.tonic,nota=prog.nota,bpc=prog.bpc;
var vs=[true,true,true]; /* voix jouées (grave, médiane, aiguë) */
var fl={mo:{},nb:{},ch:{},end:false,todo:false,done:false};
function on(id){return $("#"+id).getAttribute("aria-pressed")==="true";}

/* ---------- notes et degrés ---------- */
function rowsOf(mk){
  var M=MODES[mk],r=[{off:12,lab:"1",z:"x"}];
  for(var j=6;j>=0;j--)r.push({off:M.sc[j],lab:M.dg[j],z:"m"});
  [6,5,4].forEach(function(d){r.push({off:M.sc[d]-12,lab:M.dg[d],z:"l"});});
  return r;
}
var ROWS={};MODE_ORDER.forEach(function(k){ROWS[k]=rowsOf(k);});
function degLab(off,mk){var r=ROWS[mk];for(var i=0;i<r.length;i++)if(r[i].off===off)return r[i].lab;return "?";}
function spell(off,mk){ /* nom de la note sans octave, écrit selon le degré (Mi♭ plutôt que Ré♯ en mineur) */
  var sc=MODES[mk].sc,pc=((off%12)+12)%12,deg=sc.indexOf(pc),t=TON[tonic%12],letter=(t[0]+deg)%7;
  var acc=(((tonic+off-NAT[letter])%12)+12)%12;if(acc>6)acc-=12;
  if(Math.abs(acc)>1)return SIMPLE[nota][(tonic+off)%12];
  return LET[nota][letter]+(acc===1?"♯":acc===-1?"♭":"");
}
function tonicName(m){var t=TON[m%12];return LET[nota][t[0]]+(t[1]===1?"♯":t[1]===-1?"♭":"")+(Math.floor(m/12)-1);}

/* ---------- affichage de la carte ---------- */
var colEls=[],fCells=[],rlEls=[];
function renderFig(){
  var k=cur,M=MODES[k.m],rows=ROWS[k.m],nc=k.nc,fig=$("#fig"),r,c,i;
  fig.textContent="";fig.style.setProperty("--mc",M.col);fig.style.setProperty("--nc",nc);
  colEls=[];fCells=[];rlEls=[];for(c=0;c<nc;c++)colEls.push([]);
  function add(cls,txt,ci){var d=document.createElement("div");d.className=cls;if(txt!==undefined)d.textContent=txt;fig.appendChild(d);if(ci!==undefined)colEls[ci].push(d);return d;}
  for(r=0;r<rows.length;r++){
    var sep=(r===1||r===8)?" sep":"";
    var rl=add("rl"+(rows[r].z==="m"?"":" hi")+sep,rows[r].lab);rl.dataset.off=rows[r].off;rlEls.push(rl);
    for(c=0;c<nc;c++){
      var vi=-1;for(i=0;i<3;i++)if(k.v[i][c]===rows[r].off)vi=i;
      var cls="cell"+sep+(c===nc-1?" last":"");
      if(vi>=0)cls="cell f b"+vi+" "+ROLE[k.r[vi].charAt(c)]+sep+(c===nc-1?" last":"");
      var d=add(cls,vi>=0?rows[r].lab:undefined,c);
      if(vi>=0){d.dataset.v=vi;fCells.push(d);}
    }
  }
  add("rl corner","");
  for(c=0;c<nc;c++)add("cn"+(c===nc-1?" last":""),k.c[c].replace(/^b/,"♭").replace(/^#/,"♯"),c);
  var desc="Carte "+M.n+" "+k.n+". Accords : "+k.c.join(", ")+". ";
  for(i=2;i>=0;i--)desc+=VNAMES[i].charAt(0).toUpperCase()+VNAMES[i].slice(1)+" : "+k.v[i].map(function(o){return degLab(o,k.m);}).join(", ")+". ";
  fig.setAttribute("aria-label",desc);
  applyVoices(false);
}
function renderNotes(){
  for(var i=0;i<3;i++)$("#vn"+i).textContent=cur.v[i].map(function(o){return spell(o,cur.m);}).join(" · ");
  var M=MODES[cur.m];
  $("#scaleTxt").textContent="Gamme "+M.adj+" de "+spell(0,cur.m)+" : "+M.sc.concat([12]).map(function(o){return spell(o,cur.m);}).join(" · ");
}
function setNow(c){colEls.forEach(function(col,ci){col.forEach(function(el){el.classList.toggle("now",ci===c);});});}
function setScaleNow(off){rlEls.forEach(function(el){el.classList.toggle("now",off!==null&&parseInt(el.dataset.off,10)===off);});}

/* ---------- voix jouées ou coupées ---------- */
function vLevel(i){return vs[i]?1:(on("guide")?0.16:0);}
function applyVoices(live){
  for(var i=0;i<3;i++){
    var box=root.querySelector('.vbox[data-v="'+i+'"]');
    var solo=vs[i]&&!vs[(i+1)%3]&&!vs[(i+2)%3];
    box.classList.toggle("off",!vs[i]);
    box.querySelector('[data-act="mute"]').setAttribute("aria-pressed",vs[i]?"false":"true");
    box.querySelector('[data-act="solo"]').setAttribute("aria-pressed",solo?"true":"false");
    $("#vs"+i).hidden=vs[i];
  }
  fCells.forEach(function(el){el.classList.toggle("mt",!vs[parseInt(el.dataset.v,10)]);});
  if(live&&pl&&pl.vg)for(var j=0;j<3;j++)pl.vg[j].gain.setTargetAtTime(vLevel(j),ctx.currentTime,0.03);
}
$("#voices").addEventListener("click",function(e){
  var b=e.target.closest("button[data-act]");if(!b)return;
  var i=parseInt(b.closest(".vbox").dataset.v,10);
  if(b.dataset.act==="mute")vs[i]=!vs[i];
  else{var solo=vs[i]&&!vs[(i+1)%3]&&!vs[(i+2)%3];vs=solo?[true,true,true]:[i===0,i===1,i===2];}
  applyVoices(true);
});

/* ---------- boutons à icône (boucle, métronome, décompte, bourdon, repère) ---------- */
Array.prototype.forEach.call(root.querySelectorAll(".tg"),function(b){
  b.setAttribute("aria-pressed",prog.tg[b.id]?"true":"false");
  b.addEventListener("click",function(){
    var v=!on(b.id);b.setAttribute("aria-pressed",v?"true":"false");prog.tg[b.id]=v;save();
    if(b.id==="guide")applyVoices(true);
  });
});

/* ---------- son ---------- */
var ctx=null,master=null,pl=null;
function getCtx(){var c=sharedCtx();ctx=c;master=audio.master;return c;}
function startDrone(){
  var g=ctx.createGain();g.gain.setValueAtTime(0.0001,ctx.currentTime);g.gain.linearRampToValueAtTime(0.1,ctx.currentTime+0.4);g.connect(master);
  var oscs=[];
  [[tonic-12,1],[tonic,0.4],[tonic-5,0.3]].forEach(function(p){var o=ctx.createOscillator(),pg=ctx.createGain();o.type="sine";o.frequency.value=mf(p[0]);pg.gain.value=p[1];o.connect(pg);pg.connect(g);o.start();oscs.push(o);});
  return {g:g,oscs:oscs};
}
function later(fn,t){var d=Math.max(0,(t-ctx.currentTime)*1000),h;h=setTimeout(function(){var k=pl&&pl.tos.indexOf(h);if(pl&&k>=0)pl.tos.splice(k,1);fn();},d);pl.tos.push(h);}
function setTransport(){
  var kind=pl?pl.kind:"";
  var p=$("#playBtn");setIcon(p,kind==="chords"?"stop":"play");
  p.setAttribute("aria-label",kind==="chords"?"Arrêter":"Écouter les accords");p.title=p.getAttribute("aria-label");
  var s=$("#scaleBtn");s.setAttribute("aria-pressed",kind==="scale"?"true":"false");setIcon(s,kind==="scale"?"stop":"scale");
}
async function boot(kind){
  stopPlay();unlock();
  var c=getCtx(),msg=$("#audioMsg");
  if(!c){msg.hidden=false;msg.textContent="Ton navigateur ne peut pas jouer de son ici.";return false;}
  try{await Promise.race([c.resume(),new Promise(function(r){setTimeout(r,800);})]);}catch(e){}
  if(demonte)return false;
  if(c.state!=="running"){msg.hidden=false;msg.textContent="Le son est bloqué par l'appareil. Sur iPhone, vérifie l'interrupteur de silence et le volume média, puis réessaie.";}
  else msg.hidden=true;
  var g=ctx.createGain();g.gain.value=0.55;g.connect(master);
  var vg=[0,1,2].map(function(i){var n=ctx.createGain();n.gain.value=vLevel(i);n.connect(g);return n;});
  var mg=ctx.createGain();mg.connect(master); /* métronome : coupé net à l'arrêt */
  pl={kind:kind,timer:null,tos:[],g:g,vg:vg,mg:mg,loops:0,drone:on("drone")?startDrone():null,nextT:c.currentTime+0.15,loopLen:0,ending:false};
  setTransport();
  return true;
}
function scheduleLoop(T){
  var k=cur,bd=60/tempo,len=bpc*bd,nc=k.nc,c,i;
  if(on("metro"))for(c=0;c<nc*bpc;c++)click(pl.mg,T+c*bd,c%bpc===0);
  /* une note qui ne change pas d'un accord à l'autre est tenue sans reprise */
  for(i=0;i<3;i++){
    c=0;
    while(c<nc){
      var n=1;while(c+n<nc&&k.v[i][c+n]===k.v[i][c])n++;
      voiceTone(pl.vg[i],T+c*len,tonic+k.v[i][c],n*len*0.985,$("#sound").value);
      c+=n;
    }
  }
  for(c=0;c<nc;c++)(function(cc){later(function(){setNow(cc);},T+cc*len);})(c);
  later(function(){setNow(-1);},T+nc*len);
  var lap=pl.loops+1;
  later(function(){$("#status").textContent="Tour "+lap+" · "+tempo+" pulsations par minute";},T);
  pl.loopLen=nc*len;
}
async function startPlay(){
  if(!(await boot("chords")))return;
  if(on("countin")){
    var bd=60/tempo,t0=pl.nextT;
    for(var k=0;k<4;k++){click(pl.mg,t0+k*bd,k===0);(function(n){later(function(){$("#status").textContent="Décompte : "+n;},t0+(n-1)*bd);})(k+1);}
    pl.nextT=t0+4*bd;
  }
  tick();
  pl.timer=setInterval(tick,50);
}
function tick(){
  if(!pl||pl.kind!=="chords")return;
  if(pl.nextT<ctx.currentTime+0.25){
    if(pl.loops>0&&!on("loop")){
      if(!pl.ending){pl.ending=true;later(function(){stopPlay();},pl.nextT);}
      return;
    }
    if(pl.ending)return;
    scheduleLoop(pl.nextT);
    pl.nextT+=pl.loopLen;pl.loops++;
  }
}
async function playScale(){
  if(pl&&pl.kind==="scale"){stopPlay();return;}
  if(!(await boot("scale")))return;
  var M=MODES[cur.m],up=M.sc.concat([12]),all=up.concat(up.slice(0,-1).reverse()),nl=Math.max(0.35,60/tempo*0.8),T=pl.nextT;
  $("#status").textContent="Gamme "+M.adj;
  all.forEach(function(off,i){
    var t=T+i*nl;
    voiceTone(pl.g,t,tonic+off,nl*0.95,$("#sound").value);
    (function(o){later(function(){setScaleNow(o);},t);})(off);
  });
  later(function(){stopPlay();},T+all.length*nl+0.05);
}
function stopPlay(){
  if(!pl)return;
  var p=pl;pl=null;
  clearInterval(p.timer);p.tos.forEach(clearTimeout);
  try{p.g.gain.setValueAtTime(p.g.gain.value,ctx.currentTime);p.g.gain.linearRampToValueAtTime(0.0001,ctx.currentTime+0.08);}catch(e){}
  try{p.mg.gain.setValueAtTime(0,ctx.currentTime);p.mg.disconnect();}catch(e){}
  try{if(p.drone){p.drone.g.gain.setValueAtTime(p.drone.g.gain.value,ctx.currentTime);p.drone.g.gain.linearRampToValueAtTime(0.0001,ctx.currentTime+0.15);
    setTimeout(function(){p.drone.oscs.forEach(function(o){try{o.stop();}catch(e){}});},250);}}catch(e){}
  setNow(-1);setScaleNow(null);
  $("#status").textContent="";
  setTransport();
  stopSilent();
}

/* ---------- carte en cours ---------- */
function updateMastered(){var b=$("#mastered"),d=!!prog.done[cur.id];b.setAttribute("aria-pressed",d?"true":"false");$("#mLab").textContent=d?"Maîtrisée":"Je maîtrise";}
function updatePos(){
  var list=filtered(),i=list.indexOf(cur);
  $("#pos").textContent=(i>=0?(i+1):"–")+" / "+list.length+(list.length<CARTES.length?" (filtrées)":"");
}
function show(k,scroll,dir){
  stopPlay();
  cur=k;prog.last=k.id;save();
  $("#cName").textContent=MODES[k.m].n+" "+k.n;
  $("#cMeta").textContent=k.nc+" accords : "+k.c.join(", ");
  updateMastered();renderFig();renderNotes();updatePos();
  var fig=$("#fig");fig.classList.remove("in-l","in-r");
  if(dir){void fig.offsetWidth;fig.classList.add(dir==="l"?"in-l":"in-r");}
  Array.prototype.forEach.call(root.querySelectorAll(".card"),function(c){if(c.dataset.id===k.id)c.setAttribute("aria-current","true");else c.removeAttribute("aria-current");});
  try{history.replaceState(null,"","#"+k.id);}catch(x){}
  if(scroll)$("#player").scrollIntoView({behavior:"smooth",block:"start"});
}
function step(d){
  var list=filtered();if(!list.length)list=CARTES;
  var i=list.indexOf(cur);if(i<0)i=d>0?-1:0;
  show(list[(i+d+list.length)%list.length],false,d>0?"l":"r");
}

/* ---------- swipe entre les cartes ---------- */
(function(){
  var zone=$("#player"),s=null;
  zone.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"&&e.button!==0)return;
    if(e.target.closest("button,select,input,label,a,.filters"))return;
    s={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  zone.addEventListener("pointerup",function(e){
    if(!s||s.id!==e.pointerId)return;
    var dx=e.clientX-s.x,dy=e.clientY-s.y;s=null;
    if(Math.abs(dx)>=50&&Math.abs(dx)>1.6*Math.abs(dy))step(dx<0?1:-1);
  });
  zone.addEventListener("pointercancel",function(){s=null;});
  document.addEventListener("keydown",clavier=function(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    var t=e.target&&e.target.tagName;if(t==="INPUT"||t==="SELECT"||t==="TEXTAREA")return;
    if(e.key==="ArrowRight")step(1);else if(e.key==="ArrowLeft")step(-1);
  });
})();

/* ---------- liste et filtres ---------- */
function filtered(){
  var ms=Object.keys(fl.mo),ns=Object.keys(fl.nb).map(function(x){return parseInt(x,10);}),cs=Object.keys(fl.ch);
  return CARTES.filter(function(k){
    if(ms.length&&ms.indexOf(MODES[k.m].n)<0)return false;
    if(ns.length&&ns.indexOf(k.nc)<0)return false;
    if(cs.length&&!cs.every(function(x){return k.c.indexOf(x)>=0;}))return false;
    if(fl.end&&k.c[0]!==k.c[k.nc-1])return false;
    if(fl.todo&&prog.done[k.id])return false;
    if(fl.done&&!prog.done[k.id])return false;
    return true;
  });
}
function activeCount(){return Object.keys(fl.mo).length+Object.keys(fl.nb).length+Object.keys(fl.ch).length+(fl.end?1:0)+(fl.todo?1:0)+(fl.done?1:0);}
function thumb(k){
  var rows=ROWS[k.m],nc=k.nc,cw=16,rh=8,W=nc*cw,H=11*rh,s='<svg class="th" style="--mc:'+MODES[k.m].col+';width:'+(nc*17+6)+'px" viewBox="0 0 '+W+' '+H+'" aria-hidden="true" focusable="false">';
  for(var i=0;i<3;i++)for(var c=0;c<nc;c++){
    for(var r=0;r<rows.length;r++)if(rows[r].off===k.v[i][c])s+='<rect class="t'+i+'" x="'+(c*cw+0.5)+'" y="'+(r*rh+0.5)+'" width="'+(cw-1)+'" height="'+(rh-1)+'"/>';
  }
  s+='<line x1="0" x2="'+W+'" y1="'+rh+'" y2="'+rh+'"/><line x1="0" x2="'+W+'" y1="'+(8*rh)+'" y2="'+(8*rh)+'"/></svg>';
  return s;
}
function renderList(){
  var host=$("#list"),list=filtered(),n=activeCount(),txt=list.length+" carte"+(list.length>1?"s":"")+" sur "+CARTES.length;
  host.textContent="";
  $("#count").textContent=txt;$("#count2").textContent=txt;
  var fc=$("#fcount");fc.hidden=!n;fc.textContent=n;
  updatePos();
  if(!list.length){var em=document.createElement("div");em.className="empty";em.textContent="Aucune carte ne correspond. Essaie de retirer un filtre.";host.appendChild(em);return;}
  var frag=document.createDocumentFragment();
  list.forEach(function(k){
    var b=document.createElement("button");b.type="button";b.className="card";b.dataset.id=k.id;
    if(k.id===cur.id)b.setAttribute("aria-current","true");
    b.innerHTML=thumb(k);
    var t=document.createElement("div");t.className="ct";
    var h=document.createElement("h3");h.textContent=MODES[k.m].n+" "+k.n;t.appendChild(h);
    var s=document.createElement("div");s.className="sub";s.textContent=k.c.join(" · ");t.appendChild(s);
    if(prog.done[k.id]){var d=document.createElement("div");d.className="tag";d.style.alignSelf="flex-start";d.textContent="Maîtrisée ✓";t.appendChild(d);}
    b.appendChild(t);
    b.addEventListener("click",function(){show(k,true);});
    frag.appendChild(b);
  });
  host.appendChild(frag);
}
function buildFilters(){
  ["modes","nbs","chords"].forEach(function(id){$("#"+id).textContent="";});
  filterChips($("#modes"),MODE_ORDER.map(function(k){return MODES[k].n;}),fl.mo,renderList);
  filterChips($("#nbs"),["3 accords","4 accords"],fl.nb,renderList);
  var seen={},names=[];
  CARTES.forEach(function(k){k.c.forEach(function(x){if(!seen[x]){seen[x]=1;names.push(x);}});});
  filterChips($("#chords"),names,fl.ch,renderList);
}
function flag(id,key,other){
  var b=$("#"+id);
  b.addEventListener("click",function(){
    fl[key]=!fl[key];b.setAttribute("aria-pressed",fl[key]?"true":"false");
    if(fl[key]&&other){fl[other.key]=false;$("#"+other.id).setAttribute("aria-pressed","false");}
    renderList();
  });
}
flag("fEnd","end");flag("fTodo","todo",{key:"done",id:"fDone"});flag("fDone","done",{key:"todo",id:"fTodo"});
$("#fReset").addEventListener("click",function(){
  fl.mo={};fl.nb={};fl.ch={};fl.end=false;fl.todo=false;fl.done=false;
  ["fEnd","fTodo","fDone"].forEach(function(id){$("#"+id).setAttribute("aria-pressed","false");});
  buildFilters();renderList();
});
$("#filterBtn").addEventListener("click",function(){
  var f=$("#filters"),open=f.hidden;f.hidden=!open;this.setAttribute("aria-expanded",open?"true":"false");
});
function buildTonic(){
  var sel=$("#tonic");sel.textContent="";
  for(var m=48;m<=67;m++){var o=document.createElement("option");o.value=m;o.textContent=tonicName(m);sel.appendChild(o);}
  sel.value=tonic;
}

/* ---------- événements ---------- */
function setTempo(v){
  v=parseInt(v,10);if(isNaN(v))v=tempo;
  tempo=Math.min(140,Math.max(40,v));$("#tempo").value=tempo;prog.tempo=tempo;save();
}
$("#playBtn").addEventListener("click",function(){if(pl&&pl.kind==="chords")stopPlay();else startPlay();});
$("#scaleBtn").addEventListener("click",playScale);
$("#tempo").addEventListener("change",function(e){setTempo(e.target.value);});
$("#tMinus").addEventListener("click",function(){setTempo(tempo-5);});
$("#tPlus").addEventListener("click",function(){setTempo(tempo+5);});
$("#bpc").addEventListener("change",function(e){stopPlay();bpc=parseInt(e.target.value,10);prog.bpc=bpc;save();});
$("#tonic").addEventListener("change",function(e){stopPlay();tonic=parseInt(e.target.value,10);prog.tonic=tonic;save();renderNotes();});
$("#nota").addEventListener("change",function(e){nota=e.target.value;prog.nota=nota;save();buildTonic();renderNotes();});
$("#sound").addEventListener("change",function(e){prog.sound=e.target.value;save();});
$("#mastered").addEventListener("click",function(){if(prog.done[cur.id])delete prog.done[cur.id];else prog.done[cur.id]=1;save();updateMastered();renderList();});
$("#prev").addEventListener("click",function(){step(-1);});
$("#next").addEventListener("click",function(){step(1);});

$("#tempo").value=tempo;$("#bpc").value=bpc;$("#nota").value=nota;$("#sound").value=prog.sound;
buildTonic();buildFilters();
var sid=(location.hash||"").slice(1)||prog.last;
show(BYID[sid]||CARTES[0],false);
renderList();
setTransport();

return function(){
  demonte=true;
  document.removeEventListener("keydown",clavier);
  stopPlay();
  root.textContent="";
};
}
