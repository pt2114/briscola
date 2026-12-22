import assert from 'node:assert/strict';
import {newSeriesGame,nextSeriesGame,settleSeries} from '../src/series.js';
import {chooseBotCard,coachMove,playCard,collectTrick} from '../src/briscola.js';
const result=(g,w)=>settleSeries({...g,winner:w===null?'Tie':'Winner',result:w===null?{tie:true}:{winnerIndex:w,loserIndex:1-w}});
for(const sequence of [[0,0],[1,1],[0,1,0],[1,0,1],[null,0,null,1,null,0]]){
 let g=newSeriesGame(['Pavel','Sid'],0),wins=[0,0];const match=g.series.id;
 for(const w of sequence){
  const id=g.id;g=result(g,w);if(w!==null)wins[w]++;
  assert.deepEqual(g.series.wins,wins);assert.deepEqual(settleSeries(g),g);
  assert.deepEqual(settleSeries(JSON.parse(JSON.stringify(g))),g);
  if(wins.every(n=>n<2)){
   g=nextSeriesGame(g);assert.notEqual(g.id,id);assert.equal(g.series.id,match);
   assert.equal(g.series.round,wins[0]+wins[1]+1);assert.deepEqual(g.series.wins,wins);
  }
 }
 assert(wins.includes(2));assert.equal(g.series.winnerIndex,wins.indexOf(2));
 const fresh=nextSeriesGame(g);assert.deepEqual(fresh.series.wins,[0,0]);assert.notEqual(fresh.series.id,match);
}
let g=nextSeriesGame(result(newSeriesGame(['Pavel','Sid'],0),0));
assert.deepEqual(nextSeriesGame(g).series.wins,[1,0]);
// The active fair AI neither peeks nor intentionally chooses a weaker move.
let positions=0;
for(let n=0;n<25;n++){
 g=newSeriesGame(['Pavel','Sid'],n%2);
 while(!g.winner){
  if(g.pendingTrick){g=settleSeries(collectTrick(g));continue;}
  const p=g.turn,expected=coachMove(g,p).cardId;
  for(let repeat=0;repeat<3;repeat++)assert.equal(chooseBotCard(g,p,'extra-hard'),expected);
  const hidden=structuredClone(g);hidden.hands[1-p]=hidden.hands[1-p].map(()=>({id:'unseen'}));hidden.deck=hidden.deck.map(()=>({id:'unseen'}));
  assert.equal(chooseBotCard(hidden,p,'extra-hard'),expected);positions++;
  g=playCard(g,p,expected);
 }
 assert.equal(g.scores[0]+g.scores[1],120);
}
console.log(`PASS series: 2–0/2–1, ties, replay, reload, redeal, fresh match; fair AI in ${positions} positions with no hidden-card influence or deliberate misses.`);
