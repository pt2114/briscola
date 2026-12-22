import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { randomUUID } from 'node:crypto';
const url=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const room=`TEST${Date.now().toString(36)}`.toUpperCase().slice(0,12);
const clients=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){const end=Date.now()+8000;while(Date.now()<end){if(fn())return;await pause(15);}throw Error(`Timeout: ${label}`);}
function client(name,token=randomUUID()){
 const c={name,token,state:null,errors:[],socket:io(url,{autoConnect:false,transports:['websocket']})};clients.push(c);
 c.socket.on('state',s=>c.state=s);c.socket.on('errorMessage',e=>c.errors.push(e));
 c.socket.on('connect',()=>c.socket.emit('join',{room,name,token}));c.socket.connect();return c;
}
try{
 let a=client('Pavel');const b=client('Sid');
 await until(()=>a.state?.id&&b.state?.id,'initial deal');
 assert.equal(a.state.id,b.state.id);
 for(const c of [a,b]){assert(!('deck' in c.state));assert.equal(c.state.deckCount,34);assert(c.state.hands[1-c.state.me].every(card=>card.hidden&&Object.keys(card).length===2));assert(!JSON.stringify(c.state).includes(a.token));}
 const hijack=client('Pavel'),third=client('Guest');
 await until(()=>hijack.errors.length&&third.errors.length,'seat guards');
 assert.match(hijack.errors[0],/already has this seat/);assert.match(third.errors[0],/Both seats/);
 const turn=()=>[a,b].find(c=>c.state.me===a.state.turn);
 let c=turn(),card=c.state.hands[c.state.me][0].id;c.socket.emit('play',{cardId:card});c.socket.emit('play',{cardId:card});
 await until(()=>a.state.table.length===1&&b.state.table.length===1,'one play');assert.equal(a.state.table.length,1);
 c=turn();c.socket.emit('play',{cardId:c.state.hands[c.state.me][0].id});
 await until(()=>a.state.pendingTrick,'pending trick');
 const oldId=a.state.id;a.socket.emit('newGame');await until(()=>a.state.id!==oldId&&b.state.id===a.state.id,'restart');
 const restartedId=a.state.id;await pause(1300);assert.equal(a.state.id,restartedId);assert.equal(a.state.table.length,0);assert.deepEqual(a.state.scores,[0,0]);
 const hand=a.state.hands[0].map(c=>c.id);a.socket.disconnect();await until(()=>b.state.opponentOnline===false,'disconnect');
 a.socket.connect();await until(()=>a.socket.connected&&b.state.opponentOnline&&a.state.id===restartedId,'reconnect');assert.deepEqual(a.state.hands[0].map(c=>c.id),hand);
 const oldConnection=a;a=client('Pavel',oldConnection.token);
 await until(()=>a.state?.id===restartedId&&!oldConnection.socket.connected,'stale transport takeover');
 assert.deepEqual(a.state.hands[0].map(c=>c.id),hand);
 a.socket.emit('chatMessage',{text:'A little friendly rivalry.'});await until(()=>b.state.chat.at(-1)?.text==='A little friendly rivalry.','chat');
 let reaction=false;b.socket.on('reaction',r=>reaction=r.type==='stacked');a.socket.emit('reaction',{type:'stacked'});await until(()=>reaction,'reaction');
 const voiceEvents=[];b.socket.on('reaction',r=>voiceEvents.push(r));
 // Cross-character and unknown IDs are ignored. Server derives the sender.
 b.socket.emit('reaction',{type:'voice',reactionId:'diablo'});
 b.socket.emit('reaction',{type:'voice',reactionId:'unknown'});await pause(100);assert.equal(voiceEvents.length,0);
 b.socket.emit('reaction',{type:'voice',reactionId:'freeze',sender:'Pavel'});
 await until(()=>voiceEvents.length===1,'personal reaction');assert.deepEqual(voiceEvents[0],{type:'voice',reactionId:'freeze',sender:'Sid'});
 b.socket.emit('reaction',{type:'voice',reactionId:'stallion'});await pause(100);assert.equal(voiceEvents.length,1);
 const games=a.state.record.games;let plays=0;
 while(!a.state.winner){
  if(a.state.pendingTrick){await until(()=>!a.state.pendingTrick,'collect trick');continue;}
  await until(()=>a.state.turn===b.state.turn&&a.state.table.length===b.state.table.length,'sync');
  c=turn();const before=a.state.table.length;
  c.socket.emit('play',{cardId:c.state.hands[c.state.me][0].id});plays++;
  await until(()=>a.state.table.length!==before,'play update');
  assert(plays<=40);
 }
 assert.equal(plays,40);assert.equal(a.state.scores.reduce((x,y)=>x+y),120);assert.equal(a.state.record.games,games+1);
 a.socket.disconnect();a.socket.connect();await until(()=>a.socket.connected&&a.state.winner&&b.state.opponentOnline,'finished reconnect');await pause(100);assert.equal(a.state.record.games,games+1);
 const series=a.state.series;assert.equal(series.wins.reduce((x,y)=>x+y),a.state.result.tie?0:1);
 const finishedId=a.state.id;
 a.socket.emit('newGame',{gameId:finishedId});b.socket.emit('newGame',{gameId:finishedId});
 await until(()=>a.state.id!==finishedId&&a.state.id===b.state.id,'next series game');
 assert.deepEqual(a.state.series.wins,series.wins);assert.equal(a.state.series.id,series.id);
 const nextId=a.state.id;await pause(1100);b.socket.emit('newGame',{gameId:finishedId});await pause(100);assert.equal(a.state.id,nextId);
 console.log('PASS multiplayer: hidden hands/deck, seat guards, duplicate play, restart timer, reconnect/stale transport takeover, chat/reaction, complete 120-point game and single record.');
}finally{clients.forEach(c=>c.socket.disconnect());}
