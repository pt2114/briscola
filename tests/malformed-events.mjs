import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { randomUUID } from 'node:crypto';
const baseURL=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const socket=io(baseURL,{transports:['websocket']});
try{
 await new Promise((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject);});
 const state=new Promise(resolve=>socket.once('state',resolve));
 socket.emit('join',{room:`BAD${Date.now().toString(36)}`.slice(0,12),name:'Test',token:randomUUID()});await state;
 for(const event of ['join','play','chatMessage','voiceSignal','reaction'])socket.emit(event,null);
 const reply=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server stopped responding')),3000);socket.once('state',s=>{clearTimeout(timer);resolve(s);});});
 socket.emit('chatMessage',{text:'Still here.'});
 assert.equal((await reply).chat.at(-1).text,'Still here.');
 console.log('PASS malformed socket events are ignored without crashing the room server.');
}finally{socket.disconnect();}
