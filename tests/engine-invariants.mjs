import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newGame, createDeck, playCard, collectTrick, beats, chooseBotCard } from '../src/briscola.js';
import { LEGENDS } from '../src/personality.js';
const deck=createDeck(), card=(id)=>deck.find(c=>c.id===id);
assert(beats(card('2-spades'),card('A-hearts'),'hearts','spades'));
assert(!beats(card('A-hearts'),card('2-spades'),'spades','spades'));
assert(beats(card('3-hearts'),card('K-hearts'),'hearts','clubs'));
assert(!beats(card('A-diamonds'),card('2-hearts'),'hearts','clubs'));
let game=newGame(['Pavel','Sid'],0);
assert.strictEqual(playCard(game,1,game.hands[1][0].id),game);
assert.strictEqual(playCard(game,-1,'anything'),game);
assert.strictEqual(playCard(game,0,'invalid'),game);
let played=playCard(game,0,game.hands[0][0].id);
assert.equal(game.hands[0].length,3); // immutable engine shared by server and client
played=playCard(played,1,played.hands[1][0].id);
assert.strictEqual(playCard(played,0,game.hands[0][1].id),played);
let collected=collectTrick(played);
assert.strictEqual(collectTrick(collected),collected);
assert.equal(collected.hands[collected.turn][2].id,game.deck[0].id);
// Expert choices must not depend on actual hidden cards or stock order.
const alternate=structuredClone(game);alternate.hands[1].reverse();alternate.deck.reverse();
assert.equal(chooseBotCard(game,0,'extra-hard'),chooseBotCard(alternate,0,'extra-hard'));
for(const legend of LEGENDS)for(const resource of [legend.image,legend.audio].filter(Boolean))assert(fs.existsSync(new URL('../public'+resource,import.meta.url)),resource);
const allIds=new Set(deck.map(c=>c.id));
for(let i=0;i<100;i++){
 let g=newGame();const collectedIds=[];
 while(!g.winner){
  g=playCard(g,g.turn,chooseBotCard(g,g.turn,'expert-75'));
  if(g.pendingTrick){collectedIds.push(...g.pendingTrick.cards.map(p=>p.card.id));g=collectTrick(g);}
  const remaining=[...g.deck,...g.hands.flat(),...g.table.map(p=>p.card)].map(c=>c.id);
  assert.equal(new Set([...collectedIds,...remaining]).size,40);
  assert.equal(collectedIds.length+remaining.length,40);
 }
 assert.deepEqual(new Set(collectedIds),allIds);
 assert.equal(g.scores[0]+g.scores[1],120);
}
console.log('Passed: trump/strength, invalid turns, immutable state, draw order, no hidden-card peeking, 100 card-conservation games, all original Easter-egg assets.');
