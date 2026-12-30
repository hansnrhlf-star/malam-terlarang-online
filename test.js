const {spawn}=require('child_process'),{io}=require('socket.io-client'),assert=require('assert');
const srv=spawn('node',['server.js'],{env:{...process.env,PORT:3999}}),wait=ms=>new Promise(r=>setTimeout(r,ms));
const ask=(s,e,d)=>new Promise(r=>s.emit(e,d,r)),open=()=>io('http://localhost:3999',{transports:['websocket'],forceNew:true});
(async()=>{await wait(800);const a=open(),b=open(),got={};
for(const[n,s]of[['a',a],['b',b]])for(const e of['world','tick','lobby','start','fix'])s.on(e,d=>got[n+e]=d||true);
const A=await ask(a,'create',{name:'Ani'}),B=await ask(b,'join',{name:'Budi',code:A.code});assert(B.ok);
a.emit('start');await wait(200);assert(!got.astart,'tidak boleh mulai sebelum siap');
a.emit('ready');b.emit('ready');await wait(200);a.emit('start');await wait(300);assert(got.astart&&got.bstart);
a.emit('move',{x:17,z:-11,yaw:0});await wait(200);assert(got.afix,'teleport ditolak');
a.emit('act',{key:'n1'});await wait(200);assert(!got.bworld.inv.n1,'ambil jarak jauh ditolak');
for(const z of[7.9,7.3,6.7,6.1,5.5,5]){a.emit('move',{x:0,z,yaw:0});await wait(150)}
a.emit('act',{key:'tengah'});await wait(300);assert(got.bworld.doors.tengah,'pintu tersinkron');
assert.strictEqual(got.btick.p.find(p=>p.name==='Ani').z,5);
b.disconnect();await wait(200);const c=open();assert((await ask(c,'resume',{code:A.code,token:B.token})).ok,'reconnect');
console.log('LULUS: room, ready, start, validasi, sinkron pintu/posisi, reconnect');a.close();c.close();srv.kill();process.exit(0)})().catch(e=>{console.error('GAGAL',e.message);srv.kill();process.exit(1)});
