import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
const run=(command,args,env=process.env)=>new Promise((resolve,reject)=>{const child=spawn(command,args,{stdio:'inherit',env});child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(`${command} ${args.join(' ')} exited ${code}`)));});
await run(process.execPath,['tests/game-simulation.mjs']);
await run(process.execPath,['tests/engine-invariants.mjs']);
await run(process.execPath,['tests/series.mjs']);
await run('npm',['run','build']);
const temp=await mkdtemp(path.join(tmpdir(),'briscola-test-'));
const reservation=net.createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const env={...process.env,PORT:String(port),BRISCOLA_URL:`http://127.0.0.1:${port}`,BRISCOLA_RECORDS_FILE:path.join(temp,'records.json')};
const server=spawn(process.execPath,['server/index.js'],{stdio:'inherit',env});
try{
 let ready=false;for(let n=0;n<50;n++){try{ready=(await fetch(`${env.BRISCOLA_URL}/health`)).ok;}catch{}if(ready)break;await new Promise(r=>setTimeout(r,100));}
 if(!ready)throw Error('Test server did not start');
 for(const file of ['fullscreen-legends.mjs','three-scene.mjs','adventure-preview.mjs','phone-first.mjs','series-reactions.mjs','ui-smoke.mjs','multiplayer.mjs','multiplayer-ui.mjs','malformed-events.mjs'])await run(process.execPath,[`tests/${file}`],env);
}finally{server.kill();await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));await rm(temp,{recursive:true,force:true});}
