import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { playCard, collectTrick } from '../src/briscola.js';
import { newSeriesGame, nextSeriesGame, settleSeries, addSeriesRecord } from '../src/series.js';
import { reactionFor, REACTION_COOLDOWN } from '../src/reactions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const recordsFile = process.env.BRISCOLA_RECORDS_FILE || path.resolve(__dirname, '../data/head-to-head-records.json');
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' }, maxHttpBufferSize: 32 * 1024 });
const rooms = new Map();
function loadRecords() { try { return new Map(Object.entries(JSON.parse(fs.readFileSync(recordsFile, 'utf8')))); } catch { return new Map(); } }
const records = loadRecords();
const recordKey = players => players.map(p => p.trim().toLowerCase()).sort().join('::');
const emptyRecord = players => ({ players, games: 0, ties: 0, wins: {}, losses: {} });
function saveRecords() {
  try { fs.mkdirSync(path.dirname(recordsFile), { recursive: true }); fs.writeFileSync(`${recordsFile}.tmp`, JSON.stringify(Object.fromEntries(records), null, 2)); fs.renameSync(`${recordsFile}.tmp`, recordsFile); }
  catch (error) { console.error('Could not save head-to-head records:', error.message); }
}
function recordResult(game) {
  if (!game.result || game.recordedResultId === game.id) return;
  const key = recordKey(game.players), r = records.get(key) || emptyRecord(game.players);
  r.games += 1;
  if (game.result.tie) r.ties += 1;
  else {
    const winner = game.players[game.result.winnerIndex], loser = game.players[game.result.loserIndex];
    r.wins[winner] = (r.wins[winner] || 0) + 1;
    r.losses[loser] = (r.losses[loser] || 0) + 1;
  }
  addSeriesRecord(r, game);
  records.set(key, r); game.recordedResultId = game.id; saveRecords();
}
function publicState(r, index) {
  const common = { room: r.code, me: index, chat: r.chat, opponentOnline: Boolean(r.players[1-index]?.online), playersOnline: r.players.filter(p => p.online).map(p => p.name) };
  if (!r.game) return { ...common, players: r.players.map(p => p.name), waiting: true };
  const { deck, hands, recordedResultId, ...visible } = r.game;
  // No opponent card IDs, future draw order, or session tokens cross the wire.
  return { ...visible, ...common, deckCount: deck.length, hands: hands.map((hand, i) => i === index ? hand : hand.map((_, n) => ({ id: `hidden-${n}`, hidden: true }))), record: records.get(recordKey(visible.players)) || emptyRecord(visible.players) };
}
function emitRoom(r) { r.players.forEach((p, i) => { if (p.online) io.to(p.socketId).emit('state', publicState(r, i)); }); }
function membership(socket) {
  const r = rooms.get(socket.data.room);
  const index = r?.players.findIndex(p => p.socketId === socket.id) ?? -1;
  return index >= 0 ? { r, index, player: r.players[index] } : null;
}
function leave(socket) {
  const member = membership(socket);
  if (!member) return;
  member.player.online = false; member.r.touched = Date.now();
  socket.to(member.r.code).emit('voiceSignal', { type: 'hangup' });
  socket.leave(member.r.code); socket.data.room = null; emitRoom(member.r);
}

io.on('connection', socket => {
  socket.on('join', (payload = {}) => {
    if (!payload || typeof payload !== 'object') return;
    const code = String(payload.room || 'MILAN').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12) || 'MILAN';
    const name = String(payload.name || 'Player').trim().slice(0, 20) || 'Player';
    const token = typeof payload.token === 'string' ? payload.token.slice(0, 100) : '';
    if (!token) return socket.emit('errorMessage', 'Please refresh to join the updated club.');
    if (socket.data.room) leave(socket);
    if (!rooms.has(code)) rooms.set(code, { code, players: [], game: null, chat: [], timer: null, touched: Date.now() });
    const r = rooms.get(code);
    let seat = r.players.find(p => p.name.toLowerCase() === name.toLowerCase());
    const sharedTable = code === 'PAVEL-SID';
    if (sharedTable && !['Pavel', 'Sid'].includes(name)) return socket.emit('errorMessage', 'Choose Pavel or Sid to join your table.');
    if (seat && seat.token !== token) {
      if (sharedTable && (!seat.online || payload.takeover === true)) {
        // A personal, name-based table: explicit device switching, never an accidental live takeover.
        seat.token = token;
      } else {
        if (sharedTable) socket.emit('seatBusy');
        return socket.emit('errorMessage', sharedTable ? `${seat.name} is playing on another device. Continue there, or move your seat here.` : `${seat.name} already has this seat. Choose the other name or a different room.`);
      }
    }
    if (!seat && r.players.length >= 2) return socket.emit('errorMessage', 'Both seats are taken. Choose a different room.');
    if (seat) {
      if (seat.socketId !== socket.id && seat.online) {
        // A refresh can arrive before a proxy notices the old transport closed.
        // The same private seat token may replace that connection, never the hand.
        const previous = io.sockets.sockets.get(seat.socketId);
        if (previous) {
          previous.to(code).emit('voiceSignal', { type: 'hangup' });
          previous.emit('errorMessage', 'Your seat moved to another tab. Continue playing there, or rejoin here.');
          previous.data.room = null;
          previous.leave(code);
          previous.disconnect(true);
        }
      }
      seat.socketId = socket.id; seat.online = true;
    } else { seat = { name, token, socketId: socket.id, online: true }; r.players.push(seat); }
    socket.join(code); socket.data.room = code; r.touched = Date.now();
    if (r.players.length === 2 && !r.game) r.game = newSeriesGame(r.players.map(p => p.name));
    emitRoom(r);
  });
  socket.on('play', (data) => {
    if (!data || typeof data !== 'object') return;
    const { cardId } = data;
    const m = membership(socket); if (!m?.r.game || !m.r.players.every(p => p.online)) return;
    const { r, index } = m, before = r.game;
    r.game = playCard(before, index, cardId);
    if (r.game === before) return;
    r.touched = Date.now(); emitRoom(r);
    if (r.game.pendingTrick && !r.timer) {
      const gameId = r.game.id;
      r.timer = setTimeout(() => {
        r.timer = null;
        if (r.game.id !== gameId) return;
        r.game = settleSeries(collectTrick(r.game)); recordResult(r.game); emitRoom(r);
      }, 1150);
    }
  });
  socket.on('chatMessage', (data) => {
    if (!data || typeof data !== 'object') return;
    const { text } = data;
    const m = membership(socket); if (!m) return;
    const clean = String(text || '').trim().slice(0, 180); if (!clean) return;
    if (Date.now() - (socket.data.lastChat || 0) < 350) return;
    socket.data.lastChat = Date.now();
    m.r.chat = [...m.r.chat, { id: randomUUID(), sender: m.player.name, text: clean, ts: Date.now() }].slice(-30);
    emitRoom(m.r);
  });
  socket.on('voiceSignal', (data) => {
    if (!data || typeof data !== 'object') return;
    const { type, payload } = data;
    const m = membership(socket); if (!m || !['offer', 'answer', 'ice', 'hangup'].includes(type)) return;
    socket.to(m.r.code).emit('voiceSignal', { type, payload, sender: m.player.name });
  });
  socket.on('reaction', (data) => {
    if (!data || typeof data !== 'object') return;
    const { type } = data;
    const m = membership(socket); if (!m || !m.r.game) return;
    if (type !== 'stacked' && (type !== 'voice' || !reactionFor(m.player.name, data.reactionId))) return;
    if (Date.now() - (m.player.lastReaction || 0) < REACTION_COOLDOWN) return;
    m.player.lastReaction = Date.now();
    io.to(m.r.code).emit('reaction', { type, ...(type === 'voice' ? { reactionId: data.reactionId } : {}), sender: m.player.name });
  });
  socket.on('newGame', (data) => {
    const m = membership(socket); if (!m || m.r.players.length !== 2 || !m.r.players.every(p => p.online)) return;
    const r = m.r;
    // Two taps from the same result screen may advance the series only once.
    if (data?.gameId && data.gameId !== r.game.id) return;
    if (Date.now() - (r.lastDeal || 0) < 1000) return;
    clearTimeout(r.timer); r.timer = null; r.lastDeal = Date.now(); r.touched = Date.now();
    r.game = nextSeriesGame(r.game); emitRoom(r);
  });
  socket.on('disconnect', () => leave(socket));
});
setInterval(() => {
  for (const [code, r] of rooms) if (!r.players.some(p => p.online) && Date.now() - r.touched > 6 * 60 * 60 * 1000) { clearTimeout(r.timer); rooms.delete(code); }
}, 60000).unref();
const distDir = path.resolve(__dirname, '../dist');
app.get('/health', (req, res) => res.json({ status: 'ok', edition: 'club-2026', revision: 'series-reactions-1' }));
app.use(express.static(distDir));
app.use((req, res, next) => {
  if (req.path.startsWith('/socket.io')) return next();
  // A missing audio/image should fail explicitly, not return the app HTML.
  if (path.extname(req.path)) return res.sendStatus(404);
  res.set('Cache-Control', 'no-cache'); return res.sendFile(path.join(distDir, 'index.html'));
});
const port = process.env.PORT || 4174;
httpServer.listen(port, () => console.log(`Briscola club listening on ${port}`));
