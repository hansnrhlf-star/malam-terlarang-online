const express=require('express'),http=require('http'),{Server}=require('socket.io'),{v4:uuid}=require('uuid');
const app=express(),srv=http.createServer(app),io=new Server(srv,{maxHttpBufferSize:2e4});
app.use(express.static(__dirname+'/public'));
app.get('/ice',(q,r)=>{const e=process.env,s=[{urls:'stun:stun.l.google.com:19302'}];if(e.TURN_URL)s.push({urls:e.TURN_URL,username:e.TURN_USER,credential:e.TURN_PASS});r.json(s)});
// peta (harus sama dengan klien)
const walls=[],wall=(a,c,b,d)=>walls.push({a:a-.12,b:b+.12,c:c-.12,d:d+.12});
wall(-18,10,-1,10);wall(1,10,18,10);wall(-18,-12,-1,-12);wall(1,-12,18,-12);wall(-18,-12,-18,10);wall(18,-12,18,10);
for(const x of[-18,10])for(const z of[-4,2]){wall(x,z,x+3.2,z);wall(x+4.8,z,x+8,z)}
for(const x of[-10,-2,2,10]){wall(x,-12,x,-7.8);wall(x,-6.2,x,4.2);wall(x,5.8,x,10)}
wall(-10,0,-2,0);wall(2,0,10,0);
const DOORS={front:[0,10,'x'],back:[0,-12,'kBelakang'],kamar:[-2,5],tengah:[2,5],dapur:[-2,-7],gudang:[2,-7,'kGudang']};
for(const x of[-10,10])for(const z of[5,-7])DOORS['s'+x+z]=[x,z];
for(const x of[-14,14])for(const z of[2,-4])DOORS['r'+x+z]=[x,z];
const ITEMS={n1:[6,5],n2:[-14,8],n3:[-6,-6],tusuk:[-14,-1],kBelakang:[5,-9],senjata:[15,-1],p0:[-16,-10],p1:[16,8],p2:[-4,9],p3:[11,1],chest:[-4,-11.3],well:[8,-20],grave:[-10,-26],gate:[0,-33.8]};
const HIDES=[[-9.3,2],[9.3,8.5],[-9.3,-2.5],[17.3,-1],[-17.3,-2]];
const WP=[[0,8],[0,5],[0,-1],[0,-7],[0,-10.5],[-4,5],[4,5],[-4,-7],[4,-7],[0,-14],[0,-22],[-9,-22],[9,-22],[0,-30],[-14,5],[-14,-1],[-14,-7],[14,5],[14,-1],[14,-7]].map(([x,z])=>({x,z}));
const E=[[0,1],[1,2],[2,3],[3,4],[1,5],[1,6],[3,7],[3,8],[4,9],[9,10],[10,11],[10,12],[10,13],[5,14],[14,15],[15,16],[16,7],[6,17],[17,18],[18,19],[19,8]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=a=>a[Math.random()*a.length|0];
function los(a,b,r){for(let i=1;i<40;i++){const x=a.x+(b.x-a.x)*i/40,z=a.z+(b.z-a.z)*i/40;if(walls.some(w=>x>w.a&&x<w.b&&z>w.c&&z<w.d))return false;if(r&&Object.entries(DOORS).some(([k,[dx,dz]])=>!r.doors[k]&&Math.hypot(x-dx,z-dz)<.8))return false}return true}
function route(p,t){if(los(p,t))return t;const near=q=>WP.reduce((m,w,i)=>{const s=dist(w,q)+(los(q,w)?0:100);return s<m[1]?[i,s]:m},[0,1e9])[0],s=near(p),e=near(t),Q=[[s]],seen=new Set([s]);while(Q.length){const path=Q.shift(),n=path.at(-1);if(n===e)return path[1]!==undefined&&los(p,WP[path[1]])?WP[path[1]]:WP[s];for(const[a,b]of E){const m=a===n?b:b===n?a:-1;if(m>=0&&!seen.has(m)){seen.add(m);Q.push([...path,m])}}}return t}
const rooms=new Map(),SPEED={pocong:1.7,kunti:2.2,gende:1.5,tuyul:3,bana:2,leak:1.9};
const list=r=>[...r.players.values()];
const lobby=r=>io.to(r.code).emit('lobby',{code:r.code,host:r.host,started:r.started,players:list(r).map(p=>({id:p.id,name:p.name,ready:p.ready,online:!!p.sid,sid:p.sid,ping:p.ping,down:p.down}))});
const world=r=>io.to(r.code).emit('world',{doors:r.doors,inv:r.inv,ammo:r.ammo,freed:r.freed});
const say=(r,t)=>io.to(r.code).emit('msg',String(t));
function reset(r){Object.assign(r,{started:false,doors:{},inv:{},ammo:0,freed:false,time:0,ghosts:{}});for(const k in SPEED)r.ghosts[k]={k,x:0,z:-10,on:false,st:'patrol',cool:0,t:0,goal:{x:0,z:-10}};for(const p of list(r))Object.assign(p,{ready:false,down:false,hid:false,x:0,z:8.5,last:Date.now()})}
function spawn(r,k){const g=r.ghosts[k],all=Object.values(r.ghosts);if(g.on||g.cool>r.time||all.filter(a=>a.on).length>=2)return;const yard=k==='gende'||k==='bana',w=pick(WP.filter(w=>(w.z<-12)===yard&&list(r).every(p=>dist(p,w)>5)));if(w)Object.assign(g,{on:true,x:w.x,z:w.z,goal:w,st:'patrol',t:0})}
const noise=(r,p,range)=>{for(const g of Object.values(r.ghosts))if(g.on&&g.st!=='chase'&&dist(g,p)<range){g.st='investigate';g.goal={x:p.x,z:p.z}}};
function finish(r,title,text){io.to(r.code).emit('over',{title,text});reset(r);lobby(r)}
function act(r,p,key,code){const d=DOORS[key],pos=d||ITEMS[key];if(!pos||p.down||p.hid||Math.hypot(p.x-pos[0],p.z-pos[1])>2.8)return;
if(d){if(d[2]==='x'||d[2]&&!r.inv[d[2]])return say(r,'Pintu terkunci.');r.doors[key]=!r.doors[key];noise(r,p,9);if(key==='back')spawn(r,'gende')}
else if(key==='chest'){if(code!=='714')return noise(r,p,12);r.inv.kGudang=1;say(r,p.name+' membuka peti: kunci gudang.');spawn(r,'pocong')}
else if(key==='well'){if(!r.inv.n3||r.inv.kGerbang)return;r.inv.kGerbang=1;say(r,p.name+' mendapat kunci gerbang.')}
else if(key==='grave'){if(!r.inv.tusuk)return;r.freed=true;r.ghosts.kunti.on=false;say(r,'Sekar sudah tenang.')}
else if(key==='gate'){if(!r.inv.kGerbang)return say(r,'Gerbang digembok.');return finish(r,'Kalian selamat',r.freed?'Akhir sejati: Sekar beristirahat.':'Kalian lolos, tetapi ia masih menunggu.')}
else{if(r.inv[key])return;r.inv[key]=1;if(key==='senjata')r.ammo+=2;if(key[0]==='p')r.ammo+=3;say(r,p.name+' mengambil sesuatu.');if(key==='n1')spawn(r,'tuyul');if(key==='n2')spawn(r,'kunti');if(key==='n3')spawn(r,'leak')}
world(r)}
function ai(r,g,dt){const alive=list(r).filter(p=>p.sid&&!p.down);let best,score=1e9;
for(const p of alive){const d=dist(g,p);if(p.hid||d>(p.crouch?6:11)*(p.torch?1:.7)||!los(g,p,r))continue;const lonely=alive.every(o=>o===p||dist(o,p)>8);const s=d-(lonely?4:0);if(s<score){score=s;best=p}}
g.t+=dt;if(best){g.st='chase';g.goal={x:best.x,z:best.z}}else if(g.st==='chase'){g.st='search';g.t=0}
if(dist(g,g.goal)<.6&&g.st!=='chase'){const out=g.z<-12;g.goal=pick(WP.filter(w=>(w.z<-12)===out));g.st='patrol'}
const to=route(g,g.goal),l=dist(g,to);if(l>.1){const v=Math.min(l,SPEED[g.k]*(g.st==='chase'?1.2:.6)*dt);g.ry=Math.atan2(to.x-g.x,to.z-g.z);g.x+=(to.x-g.x)/l*v;g.z+=(to.z-g.z)/l*v}
for(const p of alive)if(!p.hid&&dist(g,p)<.9){p.down=true;g.on=false;g.cool=r.time+30;io.to(p.sid).emit('down',g.k);say(r,p.name+' tumbang! Dekati dan tekan E untuk menolong.');lobby(r)}
if(g.st!=='chase'&&g.t>40&&alive.every(p=>dist(g,p)>7)){g.on=false;g.cool=r.time+20}}
setInterval(()=>{for(const r of rooms.values()){if(!r.started)continue;r.time+=1/15;const on=list(r).filter(p=>p.sid);if(!on.length)continue;
for(const g of Object.values(r.ghosts))if(g.on)ai(r,g,1/15);if(Math.random()<1/(15*30))spawn(r,pick(r.inv.n1?['pocong','tuyul','leak','bana']:['pocong']));
if(on.every(p=>p.down)){finish(r,'Semua tumbang','Tidak ada yang keluar dari rumah itu.');continue}if(r.time>900){finish(r,'Fajar terlambat','Rumah itu tidak melepaskan kalian.');continue}
io.to(r.code).volatile.emit('tick',{time:r.time,g:Object.values(r.ghosts).map(({k,x,z,on,st,ry})=>({k,x,z,on,st,ry})),p:list(r).map(({id,name,x,z,yaw,crouch,run,torch,talk,down,hid,sid})=>({id,name,x,z,yaw,crouch,run,torch,talk,down,hid,online:!!sid}))})}},1000/15);
io.on('connection',s=>{let r,p;
const on=(ev,fn)=>s.on(ev,(d,cb)=>{try{fn(d||{},typeof cb==='function'?cb:()=>{})}catch(e){console.error(ev,e.message)}});
const enter=(room,name,cb)=>{p={id:uuid(),token:uuid(),name:String(name||'Tamu').replace(/[<>&]/g,'').slice(0,16),sid:s.id,ping:0};r=room;r.players.set(p.token,p);Object.assign(p,{ready:false,x:0,z:8.5,last:Date.now()});s.join(r.code);cb({ok:1,code:r.code,id:p.id,token:p.token});lobby(r)};
const leave=()=>{if(!p)return;s.leave(r.code);r.players.delete(p.token);if(!r.players.size)rooms.delete(r.code);else{if(r.host===p.id)r.host=list(r)[0].id;lobby(r)}p=r=null};
on('create',(d,cb)=>{leave();if(rooms.size>=200)return cb({error:'Server penuh'});let code;do code=uuid().slice(0,6).toUpperCase();while(rooms.has(code));const room={code,public:!!d.public,players:new Map()};reset(room);rooms.set(code,room);enter(room,d.name,cb);room.host=p.id;lobby(room)});
on('join',(d,cb)=>{leave();const room=rooms.get(String(d.code).toUpperCase());if(!room)return cb({error:'Kode tidak ditemukan'});if(room.started)return cb({error:'Sudah dimulai'});if(room.players.size>=4)return cb({error:'Room penuh'});enter(room,d.name,cb)});
on('public',(d,cb)=>cb([...rooms.values()].filter(x=>x.public&&!x.started&&x.players.size<4).map(x=>({code:x.code,n:x.players.size}))));
on('resume',(d,cb)=>{const room=rooms.get(d.code),q=room&&room.players.get(d.token);if(!q)return cb({error:'Sesi berakhir'});r=room;p=q;p.sid=s.id;s.join(r.code);cb({ok:1,id:p.id,code:r.code,token:p.token,started:r.started,x:p.x,z:p.z});lobby(r);world(r)});
on('leave',leave);
on('ready',()=>{if(p){p.ready=!p.ready;lobby(r)}});
on('start',()=>{if(!p||r.started||r.host!==p.id||!list(r).every(q=>q.ready&&q.sid))return;reset(r);r.started=true;io.to(r.code).emit('start');world(r);lobby(r)});
on('move',d=>{if(!p||!r.started||p.down||![d.x,d.z,d.yaw].every(Number.isFinite))return;const now=Date.now(),max=5*Math.min(1,(now-p.last)/1000)+.7;p.last=now;
const hid=!!d.hid&&HIDES.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<1.8);
if(!hid&&!p.hid){if(Math.hypot(d.x-p.x,d.z-p.z)>max||!los(p,d,r))return s.emit('fix',{x:p.x,z:p.z});p.x=d.x;p.z=d.z}
Object.assign(p,{hid,yaw:d.yaw,crouch:!!d.crouch,run:!!d.run,torch:!!d.torch,talk:!!d.talk});if(p.run)noise(r,p,8);if(p.talk)noise(r,p,6)});
on('act',d=>p&&r.started&&act(r,p,String(d.key),d.code));
on('revive',d=>{if(!p||p.down)return;const q=list(r).find(q=>q.id===d.id);if(q&&q.down&&dist(p,q)<2.2){q.down=false;say(r,p.name+' menolong '+q.name+'.');io.to(q.sid).emit('up');lobby(r)}});
on('shoot',()=>{if(!p||p.down||!r.inv.senjata||r.ammo<1)return;r.ammo--;noise(r,p,18);for(const g of Object.values(r.ghosts)){const d=dist(p,g);if(g.on&&d<15&&los(p,g,r)&&(-(g.x-p.x)*Math.sin(p.yaw)-(g.z-p.z)*Math.cos(p.yaw))/d>.93){g.on=false;g.cool=r.time+45}}world(r)});
on('spot',()=>{if(p)say(r,p.name+': Ada hantu di dekatku!')});
on('rtc',d=>{if(p&&list(r).some(q=>q.sid===d.to))io.to(d.to).emit('rtc',{from:s.id,data:d.data})});
on('lat',(d,cb)=>{if(p&&Number.isFinite(d.ms))p.ping=d.ms|0;cb()});
s.on('disconnect',()=>{if(!p||p.sid!==s.id)return;const q=p,room=r;q.sid=null;lobby(room);setTimeout(()=>{if(q.sid)return;room.players.delete(q.token);if(!room.players.size)rooms.delete(room.code);else{if(room.host===q.id)room.host=list(room)[0].id;lobby(room)}},60000)})});
srv.listen(process.env.PORT||3000,()=>console.log('Server di port',process.env.PORT||3000));
