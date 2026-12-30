(()=>{const s=io(),solo={ai,spawn,event,noise,jolt,shoot,save,menu};
let online=false,me=null,L=null,mic=null,ptt=false,sent=0,down=false;const peers={},av={},muted={},last={};
const el=(tag,text,parent,f)=>{const e=document.createElement(tag);e.textContent=text||'';if(f)e.onclick=f;parent&&parent.appendChild(e);return e};
const bar=el('div','',document.body);bar.style.cssText='position:fixed;right:8px;top:calc(60px + env(safe-area-inset-top,0px));z-index:7;text-align:right;font-size:13px';
const status=el('div','Menghubungkan...',bar),who=el('div','',bar),tools=el('div','',bar);
const micBtn=el('button','Aktifkan mikrofon',tools,async()=>{if(mic){const t=mic.getAudioTracks()[0];mic.off=!mic.off;micBtn.textContent=mic.off?'Mik dimatikan':'Mik siap';t.enabled=false;return}
 try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}});mic.getAudioTracks()[0].enabled=false;micBtn.textContent='Mik siap';for(const id in peers){s.emit('rtc',{to:id,data:{bye:1}});drop(id)}sync()}catch(e){status.textContent='Izin mikrofon ditolak atau butuh HTTPS'}});
const talk=el('button','Tahan bicara (V)',tools),spot=el('button','Lihat hantu!',tools,()=>s.emit('spot'));
const setTalk=v=>{ptt=v&&mic&&!mic.off;if(mic)mic.getAudioTracks()[0].enabled=!!ptt};
talk.onpointerdown=()=>setTalk(true);talk.onpointerup=talk.onpointercancel=talk.onpointerleave=()=>setTalk(false);
addEventListener('keydown',e=>e.code==='KeyV'&&setTalk(true));addEventListener('keyup',e=>e.code==='KeyV'&&setTalk(false));
const ice=fetch('/ice').then(r=>r.json());
function drop(id){const p=peers[id];if(p){p.pc.close();p.audio.remove();delete peers[id]}}
async function peer(id){if(peers[id])return peers[id];const cfg=await ice;if(peers[id])return peers[id];const pc=new RTCPeerConnection({iceServers:cfg}),audio=new Audio(),p=peers[id]={pc,audio,q:[]};audio.autoplay=true;document.body.appendChild(audio);
 if(mic)mic.getTracks().forEach(t=>pc.addTrack(t,mic));else pc.addTransceiver('audio');
 pc.onicecandidate=e=>e.candidate&&s.emit('rtc',{to:id,data:{c:e.candidate}});pc.ontrack=e=>{audio.srcObject=e.streams[0]||new MediaStream([e.track]);audio.play().catch(()=>{})};
 pc.onnegotiationneeded=async()=>{try{await pc.setLocalDescription(await pc.createOffer());s.emit('rtc',{to:id,data:{d:pc.localDescription}})}catch(e){}};return p}
s.on('rtc',async({from,data})=>{try{if(data.bye){drop(from);if(mic)peer(from);return}const p=await peer(from),pc=p.pc;if(data.c){pc.remoteDescription?await pc.addIceCandidate(data.c):p.q.push(data.c);return}
 if(data.d.type==='offer'&&pc.signalingState!=='stable'){if(s.id<from)return;await pc.setLocalDescription({type:'rollback'})}
 await pc.setRemoteDescription(data.d);for(const c of p.q.splice(0))await pc.addIceCandidate(c);
 if(data.d.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());s.emit('rtc',{to:from,data:{d:pc.localDescription}})}}catch(e){console.warn(e)}});
function sync(){if(!L)return;for(const p of L.players)if(p.sid&&p.id!==me.id&&mic)peer(p.sid);for(const id in peers)if(!L.players.some(p=>p.sid===id))drop(id)}
function goOnline(res){if(res.error){status.textContent=res.error;return}online=true;me=res;sessionStorage.setItem('mt',JSON.stringify(res));
 ai=spawn=event=noise=jolt=save=()=>{};menu=pause;shoot=()=>{if(playing&&!down){s.emit('shoot');hiss(600,1,.4)}};rebind()}
function quit(){s.emit('leave');sessionStorage.removeItem('mt');location.reload()}
function rebind(){for(const b of $('touch').querySelectorAll('button')){if(b.textContent==='Tembak')b.onpointerdown=()=>shoot();if(b.textContent==='Jeda')b.onpointerdown=()=>menu()}}
function lobbyUI(){show('<h1>Room '+L.code+'</h1><p>Bagikan kode ini. Maksimal 4 pemain.</p>');for(const p of L.players)el('p',p.name+(p.id===L.host?' (host)':'')+' : '+(!p.online?'terputus':p.ready?'siap':'belum siap')+', '+p.ping+' ms',$('panel'));
 btn('Siap / batal',()=>s.emit('ready'));if(L.host===me.id)btn('Mulai permainan',()=>s.emit('start'));btn('Keluar room',quit)}
function pause(){if(!L||!L.started)return lobbyUI();show('<h1>Jeda</h1><p>Permainan tetap berjalan.</p>');btn('Lanjutkan',resume);btn('Keluar room',quit)}
function multi(){show('<h1>Multiplayer</h1>');const name=el('input','',$('panel')),code=el('input','',$('panel'));name.placeholder='Nama';code.placeholder='Kode room';name.style.cssText=code.style.cssText='font:inherit;padding:8px;user-select:text;-webkit-user-select:text';name.maxLength=16;code.maxLength=6;
 btn('Buat room privat',()=>s.emit('create',{name:name.value},goOnline));btn('Buat room publik',()=>s.emit('create',{name:name.value,public:true},goOnline));btn('Gabung dengan kode',()=>s.emit('join',{name:name.value,code:code.value},goOnline));
 btn('Cari room publik',()=>s.emit('public',{},rs=>{if(!rs.length)status.textContent='Belum ada room publik';for(const r of rs)btn(r.code+' ('+r.n+'/4)',()=>s.emit('join',{name:name.value,code:r.code},goOnline))}));btn('Kembali',()=>solo.menu())}
const addMenu=()=>btn('Multiplayer',multi);menu=()=>{solo.menu();addMenu()};addMenu();
// input nama tidak boleh memicu kontrol game
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')e.stopImmediatePropagation()},true);
s.on('connect',()=>{status.textContent='Terhubung';const old=JSON.parse(sessionStorage.getItem('mt')||'null');if(old)s.emit('resume',old,res=>{if(res.error){sessionStorage.removeItem('mt');if(online)location.reload();return}goOnline(res);if(res.started){cam.position.set(res.x,1.65,res.z);$('panel').innerHTML='';btn('Lanjutkan permainan',resume)}})});
s.on('disconnect',()=>status.textContent='Terputus, mencoba lagi...');
s.on('lobby',d=>{L=d;sync();who.textContent='';for(const p of d.players){if(p.id===me.id)continue;el('button',p.name+(muted[p.id]?' (dibisukan)':''),who,e=>{muted[p.id]=!muted[p.id];e.target.textContent=p.name+(muted[p.id]?' (dibisukan)':'')})}if(!d.started)lobbyUI()});
s.on('start',()=>{down=false;hidden=false;inside=null;cam.position.set(0,1.65,8.5);for(const k in ghosts)vanish(ghosts[k]);resume();say('Tetap bersama, atau berpencar.')});
s.on('world',w=>{for(const k in doors)doors[k].open=!!w.doors[k];inv=w.inv;ammo=w.ammo;freed=w.freed;for(const a of acts)if(a.id)a.o.visible=!inv[a.id]});
s.on('msg',t=>say(t,5));s.on('fix',p=>{cam.position.x=p.x;cam.position.z=p.z});
s.on('down',k=>{down=true;inside=null;hidden=false;const h=ghosts[k];hiss(2500,.9,1,0);tone(1200,180,1,.5,0,'sawtooth');h.g.visible=true;h.g.position.set(cam.position.x-Math.sin(yaw),0,cam.position.z-Math.cos(yaw));h.g.rotation.y=yaw});
s.on('up',()=>down=false);
s.on('over',o=>{down=false;show('<h1></h1><p></p>');$('panel').children[0].textContent=o.title;$('panel').children[1].textContent=o.text;btn('Kembali ke lobby',lobbyUI)});
const move0=move;move=(x,z)=>{if(!down)move0(x,z)};
function avatar(name){const g=new T.Group();scene.add(g);const c=mat(0x4a5a6a),limb=(x,y,len,r)=>{const j=new T.Group();j.position.set(x,y,0);g.add(j);cyl(r,r*.8,len,c,0,-len/2,0,j);return j};
 cyl(.22,.18,.6,c,0,1.15,0,g);ball(.16,mat(0xa87858),0,1.62,0,g);const limbs=[limb(-.11,.85,.82,.09),limb(.11,.85,.82,.09),limb(-.29,1.42,.65,.065),limb(.29,1.42,.65,.065)];
 const l=new T.SpotLight(0xfff0d0,1.4,14,.45,.6);l.position.set(.2,1.3,.2);l.target.position.set(0,1,5);g.add(l,l.target);
 const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');x.font='32px Georgia';x.textAlign='center';x.fillStyle='#fff';x.fillText(name,128,42);
 const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv)}));tag.position.y=2.05;tag.scale.set(1.2,.3,1);g.add(tag);return{g,limbs,l,ph:0}}
s.on('tick',d=>{time=d.time;for(const q of d.g){const h=ghosts[q.k];if(q.on&&!h.on){h.g.position.set(q.x,0,q.z);whisper(q)}h.on=q.on;h.st=q.st;if(!down)h.g.visible=q.on;h.net=q}
 let lonely=true;const ids=new Set();
 for(const p of d.p){if(p.id===me.id){last.self=p;continue}ids.add(p.id);const a=av[p.id]||(av[p.id]=avatar(p.name));a.t=p;const far=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);if(far<9)lonely=false;
  for(const peerInfo of L.players)if(peerInfo.id===p.id&&peers[peerInfo.sid])peers[peerInfo.sid].audio.volume=muted[p.id]?0:Math.max(0,1-far/14)}
 for(const id in av)if(!ids.has(id)){scene.remove(av[id].g);delete av[id]}
 status.textContent=(s.ping||0)+' ms'+(ptt?' | mik menyala':'')+(ids.size&&lonely?' | Kamu terpisah dari kelompok':'')+(down?' | Kamu tumbang, tunggu bantuan':'')+Object.values(av).filter(a=>a.t.talk).map(a=>' | '+a.t.name+' bicara').join('')});
setInterval(()=>{const t=Date.now();s.emit('lat',{ms:s.ping||0},()=>s.ping=Date.now()-t)},2000);
// bungkus interaksi: server yang memutuskan
const near=(a,x,z)=>Math.hypot(a.x-x,a.z-z)<.5;
for(const a of acts){const f=a.f;a.f=()=>{if(!online)return f();if(down)return;const door=Object.keys(doors).find(k=>a.door&&near(a,doors[k].x,doors[k].z));
 const key=door||a.id||(near(a,-4,-11.3)?'chest':near(a,8,-19)?'well':near(a,-10,-26)?'grave':near(a,0,-33.8)?'gate':null);if(!key)return f();
 let code;if(key==='chest'){document.exitPointerLock&&document.exitPointerLock();code=prompt('Tiga angka')}s.emit('act',{key,code})}}
const revive={x:0,y:1,z:0,door:1,show:()=>false,l:()=>'Tolong teman',f:()=>s.emit('revive',{id:revive.id})};acts.push(revive);
revive.show=()=>{const a=Object.entries(av).find(([,a])=>a.t.down);if(!a)return false;revive.id=a[0];revive.x=a[1].t.x;revive.z=a[1].t.z;return true};
let prev=0;(function frame(ms){requestAnimationFrame(frame);const dt=Math.min(.05,(ms-prev)/1000);prev=ms;if(!online)return;
 if(ms-sent>66&&L&&L.started){sent=ms;s.emit('move',{x:cam.position.x,z:cam.position.z,yaw,crouch,run,hid:hidden,torch:torchOn,talk:!!ptt})}
 for(const k in ghosts){const h=ghosts[k],q=h.net;if(!q||!h.on||down)continue;const p=h.g.position,m=Math.min(1,dt*10);p.x+=(q.x-p.x)*m;p.z+=(q.z-p.z)*m;h.g.rotation.y=q.ry||0;p.y=k==='pocong'&&q.st!=='idle'?Math.max(0,Math.sin(ms*.006))*.4:0}
 for(const a of Object.values(av)){const t=a.t,p=a.g.position,dx=t.x-p.x,dz=t.z-p.z,v=Math.hypot(dx,dz),m=Math.min(1,dt*10);p.x+=dx*m;p.z+=dz*m;a.g.rotation.y=(t.yaw||0)+Math.PI;a.g.visible=t.online&&!t.hid;a.ph+=dt*(t.run?14:8);
  const sw=v>.03?Math.sin(a.ph)*(t.run?1:.55):0;a.limbs.forEach((l,i)=>l.rotation.x=(i===1||i===2?-sw:sw));a.g.scale.y=t.crouch?.7:1;a.g.rotation.x=t.down?-1.45:0;a.l.intensity=t.torch&&!t.down?1.4:0}})(0);
})();
