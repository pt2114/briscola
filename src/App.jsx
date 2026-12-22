import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import { chooseBotCard, coachFeedback, coachMove, collectTrick, playCard } from './briscola.js';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Card, Icon, Modal, Rules } from './ui.jsx';
import { LEGENDS, legendById, readStored, writeStored } from './personality.js';
import './styles.css';
import TableScene from './TableScene.jsx';
import './table-scene.css';
import { HeroPortrait, AdventureWorld, WorldBackdrop } from './AdventureArt.jsx';
import './adventure.css';
import './phone.css';
import './series-reactions.css';
import { newSeriesGame, nextSeriesGame, settleSeries, addSeriesRecord } from './series.js';
import { reactionsFor, reactionFor, REACTION_COOLDOWN } from './reactions.js';

const SHARED_TABLE = 'PAVEL-SID';
const SERVER_URL = import.meta.env.VITE_BRISCOLA_SERVER || window.location.origin;

let sharedAudioContext = null;
const mediaAudioCache = new Map();
let activeMediaAudio = null;
let activeBufferSource = null, mediaPlaybackToken = 0;
const decodedMediaCache = new Map();
function stopMediaAudio() {
  mediaPlaybackToken++;
  activeMediaAudio?.pause();
  if (activeBufferSource) { try { activeBufferSource.stop(); } catch {} activeBufferSource = null; }
}

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') sharedAudioContext = new AudioCtx();
  if (sharedAudioContext.state === 'suspended') sharedAudioContext.resume?.().catch(() => {});
  return sharedAudioContext;
}

function playMediaAudio(src) {
  if (!src) return;
  stopMediaAudio();
  const token = mediaPlaybackToken;
  let audio = mediaAudioCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audio.preload = 'auto';
    mediaAudioCache.set(src, audio);
  }
  activeMediaAudio = audio;
  audio.currentTime = 0;
  audio.volume = 1;
  audio.play().catch(async () => {
    // Phone browsers can block a new media element for an incoming reaction.
    // Reuse the AudioContext unlocked by joining/tapping the table instead.
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state !== 'running') await ctx.resume();
      if (ctx.state !== 'running' || token !== mediaPlaybackToken) return;
      if (!decodedMediaCache.has(src)) decodedMediaCache.set(src,
        fetch(src).then(r => { if (!r.ok) throw Error('Audio unavailable'); return r.arrayBuffer(); })
          .then(bytes => ctx.decodeAudioData(bytes))
          .catch(error => { decodedMediaCache.delete(src); throw error; }));
      const buffer = await decodedMediaCache.get(src);
      if (token !== mediaPlaybackToken) return;
      const source = ctx.createBufferSource(); source.buffer = buffer;
      source.connect(ctx.destination); activeBufferSource = source; source.start();
      source.onended = () => { source.disconnect(); if (activeBufferSource === source) activeBufferSource = null; };
    } catch { /* The visible reaction remains available if audio cannot load. */ }
  });
}

function playSfx(kind, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.0001, now);

  if (kind === 'card') {
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 700;
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    noise.buffer = buffer;
    noise.connect(filter).connect(gain);
    noise.start(now);
    noise.stop(now + 0.09);
  }

  if (kind === 'take') {
    [392, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(now + i * 0.055);
      osc.stop(now + 0.22 + i * 0.04);
    });
    gain.gain.exponentialRampToValueAtTime(0.095, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  }

  if (kind === 'win') {
    [261.63, 329.63, 392, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(now + i * 0.08);
      osc.stop(now + 0.55);
    });
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
  }

  setTimeout(() => gain.disconnect(), 1200);
}


const VOICE_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

function VoiceChat({ socket }) {
  const [status, setStatus] = useState('idle');
  const [incoming, setIncoming] = useState(null);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const localStreamRef = useRef(null);
  const peerRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const incomingOfferRef = useRef(null);
  const pendingIceRef = useRef([]);
  const callGeneration = useRef(0);

  const closeCall = useCallback((stopMic = true) => {
    callGeneration.current += 1;
    peerRef.current?.close();
    peerRef.current = null;
    pendingIceRef.current = [];
    incomingOfferRef.current = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (stopMic) {
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setMuted(false);
    }
  }, []);

  const ensureLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice chat needs a browser with microphone support.');
    const generation = callGeneration.current;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    if (generation !== callGeneration.current) { stream.getTracks().forEach(track => track.stop()); throw new Error('Call cancelled.'); }
    localStreamRef.current = stream;
    stream.getAudioTracks().forEach((track) => { track.enabled = !muted; });
    return stream;
  }, [muted]);

  const flushPendingIce = useCallback(async () => {
    const peer = peerRef.current;
    if (!peer?.remoteDescription) return;
    const candidates = pendingIceRef.current.splice(0);
    for (const candidate of candidates) {
      try { await peer.addIceCandidate(candidate); }
      catch { /* Ignore stale candidates after reconnects. */ }
    }
  }, []);

  const ensurePeer = useCallback(async () => {
    if (peerRef.current) return peerRef.current;
    const peer = new RTCPeerConnection({ iceServers: VOICE_ICE_SERVERS });
    peerRef.current = peer;
    const stream = await ensureLocalStream();
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (event.candidate) socket.emit('voiceSignal', { type: 'ice', payload: event.candidate });
    };
    peer.ontrack = (event) => {
      if (remoteAudioRef.current && event.streams[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play?.().catch(() => {});
      }
    };
    peer.onconnectionstatechange = () => {
      if (['connected', 'completed'].includes(peer.connectionState)) setStatus('connected');
      if (['failed', 'disconnected'].includes(peer.connectionState)) setStatus('trouble');
      if (peer.connectionState === 'closed') setStatus('idle');
    };
    return peer;
  }, [ensureLocalStream, socket]);

  const answerOffer = useCallback(async (offer) => {
    setError('');
    setStatus('connecting');
    const peer = await ensurePeer();
    await peer.setRemoteDescription(new RTCSessionDescription(offer));
    await flushPendingIce();
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    socket.emit('voiceSignal', { type: 'answer', payload: answer });
    setIncoming(null);
    setStatus('connecting');
  }, [ensurePeer, flushPendingIce, socket]);

  const startCall = useCallback(async () => {
    try {
      setError('');
      setIncoming(null);
      setStatus('connecting');
      closeCall(false);
      const peer = await ensurePeer();
      const offer = await peer.createOffer({ offerToReceiveAudio: true });
      await peer.setLocalDescription(offer);
      socket.emit('voiceSignal', { type: 'offer', payload: offer });
    } catch (err) {
      closeCall(true);
      setStatus('idle');
      setError(err?.message || 'Could not start voice chat.');
    }
  }, [closeCall, ensurePeer, socket]);

  const joinCall = useCallback(async () => {
    try {
      if (!incomingOfferRef.current) return startCall();
      await answerOffer(incomingOfferRef.current);
    } catch (err) {
      closeCall(true);
      setStatus('idle');
      setError(err?.message || 'Could not join voice chat.');
    }
  }, [answerOffer, closeCall, startCall]);

  const endCall = useCallback(() => {
    socket.emit('voiceSignal', { type: 'hangup' });
    closeCall(true);
    setIncoming(null);
    setStatus('idle');
    setError('');
  }, [closeCall, socket]);

  useEffect(() => {
    const onSignal = async ({ type, payload, sender }) => {
      try {
        if (type === 'offer') {
          incomingOfferRef.current = payload;
          setIncoming(sender || 'Other player');
          setStatus((current) => current === 'idle' ? 'ringing' : current);
        }
        if (type === 'answer') {
          const peer = peerRef.current;
          if (peer && !peer.remoteDescription) {
            await peer.setRemoteDescription(new RTCSessionDescription(payload));
            await flushPendingIce();
            setStatus('connecting');
          }
        }
        if (type === 'ice') {
          const candidate = new RTCIceCandidate(payload);
          const peer = peerRef.current;
          if (peer?.remoteDescription) await peer.addIceCandidate(candidate);
          else pendingIceRef.current.push(candidate);
        }
        if (type === 'hangup') {
          closeCall(true);
          setIncoming(null);
          setStatus('idle');
        }
      } catch (err) {
        setError(err?.message || 'Voice chat connection problem.');
      }
    };
    const onDisconnect = () => { closeCall(true); setStatus('idle'); setIncoming(null); };
    socket.on('disconnect', onDisconnect);
    socket.on('voiceSignal', onSignal);
    return () => {
      socket.off('disconnect', onDisconnect);
      socket.off('voiceSignal', onSignal);
      closeCall(true);
    };
  }, [closeCall, flushPendingIce, socket]);

  function toggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    localStreamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !nextMuted; });
  }

  const label = status === 'connected' ? 'Voice connected' : status === 'connecting' ? 'Connecting…' : status === 'trouble' ? 'Voice trouble' : incoming ? `${incoming} wants to talk` : 'Voice chat';

  return <section className={`voice-chat voice-${status}`}>
    <audio ref={remoteAudioRef} autoPlay playsInline />
    <span className="voice-status" role="status" aria-live="polite"><i />{label}</span>
    {incoming && status !== 'connected' && <button disabled={status === 'connecting'} onClick={joinCall}>Join</button>}
    {!incoming && status !== 'connected' && <button disabled={status === 'connecting'} onClick={startCall}>Start talking</button>}
    {status === 'connected' && <button onClick={toggleMute}>{muted ? 'Unmute' : 'Mute'}</button>}
    {status !== 'idle' && <button className="voice-end" onClick={endCall}>Hang up</button>}
    {error && <small>{error}</small>}
  </section>;
}


const shortName = (name) => String(name || '').replace(/ Computer| AI/g, '');
const alias = (name) => String(name).toLowerCase().includes('sid') ? 'Italian Stallion · Djemba Djembs' : 'Pablo El Diablo · Pavel the Navel';
const EMPTY_RECORDS = {};
function useRecord(game, enabled) {
  const [records, setRecords] = useState(() => readStored('briscolaHeadToHeadRecords', EMPTY_RECORDS));
  useEffect(() => {
    if (!enabled || !game.result) return;
    const ids = readStored('briscolaRecordedGames', []);
    if (ids.includes(game.id)) return;
    const key = [...game.players].map(p => p.trim().toLowerCase()).sort().join('::');
    const all = readStored('briscolaHeadToHeadRecords', {});
    const r = all[key] || { games: 0, ties: 0, wins: {}, losses: {} };
    r.games += 1; r.players = game.players;
    if (game.result.tie) r.ties += 1;
    else {
      const winner = game.players[game.result.winnerIndex], loser = game.players[game.result.loserIndex];
      r.wins[winner] = (r.wins[winner] || 0) + 1;
      r.losses[loser] = (r.losses[loser] || 0) + 1;
    }
    addSeriesRecord(r, game);
    all[key] = r;
    writeStored('briscolaRecordedGames', [...ids, game.id].slice(-300));
    writeStored('briscolaHeadToHeadRecords', all);
    setRecords(all);
  }, [enabled, game.id, game.result]);
  const key = [...game.players].map(p => p.trim().toLowerCase()).sort().join('::');
  return records[key] || { games: 0, ties: 0, wins: {}, losses: {} };
}

function useClub(soundEnabled) {
  const [discovered, setDiscovered] = useState(() => readStored('briscolaClubLegends', []));
  const [toast, setToast] = useState(null);
  const timer = useRef(null), soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  useEffect(() => () => { clearTimeout(timer.current); stopMediaAudio(); }, []);
  useEffect(() => { if (!soundEnabled) stopMediaAudio(); }, [soundEnabled]);
  const celebrate = useCallback((id, subtitle) => {
    const legend = legendById(id);
    if (!legend) return;
    const saved = readStored('briscolaClubLegends', []);
    if (!saved.includes(id)) { saved.push(id); writeStored('briscolaClubLegends', saved); setDiscovered(saved); }
    clearTimeout(timer.current);
    setToast({ ...legend, subtitle: subtitle || legend.subtitle, nonce: Date.now() });
    if (soundRef.current) {
      if (legend.audio) playMediaAudio(legend.audio);
      else playSfx('take', true);
    }
    timer.current = setTimeout(() => setToast(null), legend.image ? 4500 : 2800);
  }, []);
  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
    stopMediaAudio();
  }, []);
  return { discovered, toast, celebrate, dismiss };
}

function FullscreenLegend({ toast, onDismiss }) {
  const button = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    button.current?.focus({ preventScroll: true });
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onDismiss(); }
      else if (e.key === 'Tab') { e.preventDefault(); button.current?.focus(); }
      else if (['1', '2', '3'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      (previous?.isConnected ? previous : document.querySelector('.brand-mark'))?.focus?.({ preventScroll: true });
    };
  }, [onDismiss]);
  return <motion.aside className={`legend-takeover ${toast.flavor || ''}`} role="dialog" aria-modal="true" aria-label={toast.title}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .22 }}>
    <div className="legend-atmosphere" style={{ backgroundImage: `url(${toast.image})` }} aria-hidden="true" />
    <img className="legend-portrait" src={toast.image} alt={toast.title} />
    <div className="legend-caption"><h2>{toast.title}</h2>{toast.subtitle && <p>{toast.subtitle}</p>}</div>
    <button ref={button} className="legend-dismiss" onClick={onDismiss} aria-label={`Dismiss ${toast.title}`}><span>Tap anywhere to return to the table · Esc</span></button>
  </motion.aside>;
}

function Celebration({ toast, onDismiss }) {
  return <AnimatePresence>{toast && (toast.image ? <FullscreenLegend key={toast.nonce} toast={toast} onDismiss={onDismiss}/> : <motion.aside key={toast.nonce} className={`club-toast ${toast.flavor || ''}`} role="status" initial={{ opacity: 0, y: -14, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}>
    {toast.image ? <img src={toast.image} alt="" /> : <span className="toast-symbol">{toast.symbol || '✦'}</span>}
    <div><small>ONLY AT THIS TABLE</small><strong>{toast.title}</strong>{toast.subtitle && <p>{toast.subtitle}</p>}</div>
    {toast.id === 'stacked' && <div className="coin-shower" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} style={{'--x': `${i*6}%`, '--delay': `${i*.04}s`, '--drift': `${(i%3-1)*45}px`}}>✦</i>)}</div>}
  </motion.aside>)}</AnimatePresence>;
}

function ChatTray({ messages = [], onSend, onClose }) {
  const [text, setText] = useState('');
  const bottom = useRef(null);
  useEffect(() => { bottom.current?.scrollIntoView({block:'nearest'}); }, [messages.length]);
  return <Modal title="Across the table" onClose={onClose} className="chat-modal"><div className="chat-messages">{messages.length ? messages.map(m=><p key={m.id}><b>{m.sender}</b><span>{m.text}</span></p>) : <p className="muted">The table is quiet. Suspiciously quiet.</p>}<div ref={bottom}/></div><form className="chat-form" onSubmit={e=>{e.preventDefault();if(text.trim()){onSend(text.trim());setText('');}}}><input aria-label="Message" placeholder="A little friendly rivalry…" value={text} maxLength={180} onChange={e=>setText(e.target.value)}/><button className="primary" type="submit">Send <Icon name="arrow"/></button></form></Modal>;
}

function PlayerBadge({ name, turn, computer = false, onReact }) {
  const Tag = onReact ? 'button' : 'div';
  return <Tag className={`nameplate ${turn ? 'active' : ''} ${onReact ? 'reaction-trigger' : ''}`} {...(onReact ? {type:'button', onClick:onReact, 'aria-label':`${shortName(name)} reactions`} : {})}><span className={`avatar ${shortName(name).toLowerCase().includes('sid') ? 'sid' : ''}`}><HeroPortrait name={shortName(name)}/></span><div><b>{shortName(name)} {computer && <small>AI</small>}</b><span>{alias(name)}</span></div>{onReact && <small className="react-hint">♪ React</small>}<i className="turn-dot" /></Tag>;
}

function GameTable({ game, setGame, mode, socket, showPoints, soundEnabled, educationMode, myIndex=0, onNewGame, club, connected=true, onRules, onLegends }) {
  const [panel, setPanel] = useState(null);
  const [coachNote, setCoachNote] = useState(null);
  const [coffee, setCoffee] = useState(0);
  const [chips,setChips]=useState(0);
  const [restart, setRestart] = useState(false);
  const [reactionBubble, setReactionBubble] = useState(null);
  const [reactionCooling, setReactionCooling] = useState(false);
  const reactionTimer = useRef(null), cooldownTimer = useRef(null), lastReaction = useRef(0);
  const series = settleSeries(game).series;
  const seriesComplete = series.winnerIndex !== null;
  const nextLabel = seriesComplete ? 'New match' : game.result?.tie ? 'Replay game' : 'Next game';
  useEffect(() => () => { clearTimeout(reactionTimer.current); clearTimeout(cooldownTimer.current); }, []);
  const showReaction = useCallback(({sender, reactionId}) => {
    const choice = reactionFor(sender, reactionId);
    if (!choice) return;
    setReactionBubble({sender, ...choice});
    clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReactionBubble(null), 3000);
    // Personal reactions never interrupt a full-screen Easter egg's original voice.
    if (soundEnabled && !document.querySelector('.legend-takeover')) playMediaAudio(choice.audio);
  }, [soundEnabled]);
  const beginReaction = () => {
    if (!connected || Date.now() - lastReaction.current < REACTION_COOLDOWN) return false;
    getAudioContext();
    lastReaction.current = Date.now(); setReactionCooling(true);
    clearTimeout(cooldownTimer.current);
    cooldownTimer.current = setTimeout(() => setReactionCooling(false), REACTION_COOLDOWN);
    return true;
  };
  const sendReaction = id => {
    if (!beginReaction()) return;
    setPanel(null);
    if (mode === 'multi') socket.emit('reaction', {type:'voice', reactionId:id});
    else showReaction({sender:game.players[myIndex], reactionId:id});
  };
  const localRecord = useRecord(game, mode==='single');
  const record = mode==='multi' ? game.record || localRecord : localRecord;
  const topIndex = 1-myIndex, bottomIndex = myIndex;
  const isMyTurn = game.turn===myIndex && !game.winner && !game.pendingTrick && connected;
  const currentCoach = useMemo(() => educationMode && mode==='single' && isMyTurn ? coachMove(game, myIndex) : null,[educationMode,mode,isMyTurn,game,myIndex]);
  const coach = coachNote || (currentCoach && {title:currentCoach.label,text:currentCoach.reason});
  const stock = game.deckCount ?? game.deck.length;
  const remaining = stock + game.hands.flat().length + game.table.length;
  const trickNumber = Math.min(20, 21-Math.ceil(remaining/2));
  const seen = useRef(new Set());
  const streak = useRef({player:-1,count:0});
  const audioState = useRef({table:'', trick:'',winner:false});

  function play(cardId) {
    if (!isMyTurn) return;
    if (mode==='multi') socket.emit('play',{cardId});
    else { if(educationMode) setCoachNote(coachFeedback(game,myIndex,cardId)); setGame(g=>playCard(g,myIndex,cardId)); }
  }
  useEffect(() => {
    const onKey = e => {
      if(document.querySelector('[role="dialog"]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if(['1','2','3'].includes(e.key) && isMyTurn) {const card=game.hands[myIndex][Number(e.key)-1]; if(card){e.preventDefault();play(card.id);}}
    };
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
  });
  useEffect(() => {
    if(mode!=='single' || game.winner || game.pendingTrick || game.turn!==1) return;
    const id=game.id;
    const timer=setTimeout(()=>{setCoachNote(null);setGame(g=>g.id===id && g.turn===1 && !g.pendingTrick ? playCard(g,1,chooseBotCard(g,1,'extra-hard')):g);},620);
    return()=>clearTimeout(timer);
  },[game.id,game.turn,game.pendingTrick,game.winner,mode,setGame]);
  useEffect(() => {
    if(mode!=='single' || !game.pendingTrick) return;
    const id=game.id;
    const timer=setTimeout(()=>setGame(g=>g.id===id?settleSeries(collectTrick(g)):g),1150);
    return()=>clearTimeout(timer);
  },[game.id,game.pendingTrick,mode,setGame]);
  useEffect(()=>{
    if(!socket) return;
    const reaction=data=>{if(data.type==='stacked')club.celebrate('stacked');else if(data.type==='voice')showReaction(data);};
    socket.on('reaction',reaction);return()=>socket.off('reaction',reaction);
  },[socket,club.celebrate,showReaction]);
  useEffect(()=>{
    streak.current={player:-1,count:0};
    seen.current.clear();
    setCoachNote(null);
  },[game.id]);
  useEffect(()=>{
    const tableKey=game.table.map(p=>p.card.id).join('|');
    const lastKey=game.lastTrick?.cards.map(p=>p.card.id).join('|');
    if(tableKey && tableKey!==audioState.current.table) playSfx('card',soundEnabled);
    if(lastKey && lastKey!==audioState.current.trick) playSfx('take',soundEnabled);
    if(game.winner && !audioState.current.winner) playSfx('win',soundEnabled);
    audioState.current={table:tableKey,trick:lastKey,winner:Boolean(game.winner)};
    for(const p of game.table){
      const key=`${game.id}:ace:${p.card.id}`;
      if(p.card.id==='A-spades' && !seen.current.has(key)){seen.current.add(key);club.celebrate('ace');}
    }
    if(game.pendingTrick){
      const key=`${game.id}:trick:${tableKey}`;
      if(!seen.current.has(key)){
        seen.current.add(key);
        const {wonBy,points,cards}=game.pendingTrick;
        streak.current=streak.current.player===wonBy?{player:wonBy,count:streak.current.count+1}:{player:wonBy,count:1};
        const winnerCard=cards.find(p=>p.playerIndex===wonBy)?.card;
        if(points>=10 && winnerCard?.suit===game.trumpSuit && winnerCard.points===0)club.celebrate('heist',`${shortName(game.players[wonBy])} steals ${points} points with ${winnerCard.rank}${winnerCard.suitSymbol}.`);
        else if(points>14 && !cards.some(p=>p.card.id==='A-spades')){
          const options=LEGENDS.filter(l=>l.flavor===(shortName(game.players[wonBy]).toLowerCase().includes('sid')?'sid':'pavel') && l.id!=='ace');
          const chosen=options[Math.floor(Math.random()*options.length)];club.celebrate(chosen.id,`${shortName(game.players[wonBy])} takes ${points} points.`);
        }else if(streak.current.count===3)club.celebrate('streak');
      }
    }
    if(game.result?.tie && !seen.current.has(`${game.id}:tie`)){seen.current.add(`${game.id}:tie`);club.celebrate('sixty');}
  },[game,soundEnabled,club.celebrate]);

  const status=!connected?'Reconnecting to your table…':game.winner?'A good game deserves another.':game.pendingTrick?`${shortName(game.players[game.pendingTrick.wonBy])} takes the trick · +${game.pendingTrick.points}`:isMyTurn?'Your move. Take your time.':`${shortName(game.players[topIndex])}${mode==='single'?' is thinking…':' is choosing a card…'}`;
  const espresso=()=>{const n=coffee+1;setCoffee(n);if(n%3===0)club.celebrate('espresso');};
  const newDeal=()=>{setRestart(false);setCoachNote(null);streak.current={player:-1,count:0};onNewGame();};
  return <main className="game-shell">
    <div className="match-bar"><div className="match-label"><span className="live-dot"/><span>BEST OF THREE</span></div><div className="scoreboard">{game.players.map((p,i)=><React.Fragment key={p}>{i===1&&<span className="score-divider">:</span>}<div className={`score-row ${i===myIndex?'you':''}`}><span className="score-identity">{shortName(p)}<span className="series-pips" aria-label={`${shortName(p)}: ${series.wins[i]} of 2 games won`}>{[0,1].map(n=><i key={n} className={series.wins[i]>n?'won':''}/>)}</span></span><motion.b key={`${game.id}-${game.scores[i]}`} initial={{opacity:.3,y:3}} animate={{opacity:1,y:0}}>{game.scores[i]}</motion.b></div></React.Fragment>)}</div><span className="match-target">GAME {series.round}<i>FIRST TO 61</i></span></div>
    <div className="game-grid">
      <section className="felt" aria-label="Briscola table" data-coffee={coffee} data-chips={chips} data-collect={(game.pendingTrick?.wonBy ?? game.lastTrick?.wonBy)===topIndex?"top":"bottom"}>
        <TableScene gameId={game.id}/>
        <AnimatePresence>{game.pendingTrick && <motion.div key={`reward-${game.id}-${trickNumber}`} className="trick-reward" aria-hidden="true" initial={{opacity:0,y:12,scale:.65}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-20}} transition={{type:'spring',stiffness:340,damping:22}}><span>✦</span> +{game.pendingTrick.points}<small>{shortName(game.players[game.pendingTrick.wonBy])}</small></motion.div>}</AnimatePresence>
        <button className="table-coffee" aria-label="Have a table espresso" title="Un espresso?" onClick={espresso}><Icon name="cup"/></button>
        <button className="table-chip" aria-label="Tap the lucky club chips" title="Feeling lucky?" onClick={()=>{const n=chips+1;setChips(n);if(n%7===0)club.celebrate('lucky');}}>✦</button>
        <div className="table-watermark" aria-hidden="true"><span>PS</span><small>IL DOLCE FAR NIENTE</small></div>
        <div className="player top"><PlayerBadge name={game.players[topIndex]} turn={game.turn===topIndex} computer={mode==='single'}/><div className="hand opponent-hand">{game.hands[topIndex].map((c,i)=><Card key={i} card={{hidden:true}} small/>)}</div></div>
        <div className="table-zone">
          <div className="stock-area"><div className="stock-cards">{stock>0&&<div className="stock-stack"><Card card={{hidden:true}} small/><span>{stock}</span></div>}<div className={`trump-card ${stock===0?'drawn':''}`}><Card card={game.trumpCard} small showPoints={showPoints}/></div></div><small>BRISCOLA <b>{game.trumpCard.suitSymbol}</b></small>{stock===0&&<span className="stock-empty">Deck finished</span>}</div>
          {game.winner?<motion.div className={`winner ${seriesComplete?'series-champion':''}`} initial={{opacity:0,scale:.94}} animate={{opacity:1,scale:1}}><span className="eyebrow">{seriesComplete?'MATCH CHAMPION':game.result.tie?'TIE · REPLAY THIS GAME':`GAME ${series.round} COMPLETE`}</span><span className="winner-symbol">{game.result.tie?'∞':'♛'}</span><h2>{seriesComplete?`${shortName(game.players[series.winnerIndex])} wins the match!`:game.result.tie?'Even legends draw.':`${shortName(game.players[game.result.winnerIndex])} takes the table.`}</h2><p>{game.scores[0]} — {game.scores[1]}<span className="series-result">Match: {series.wins[0]} — {series.wins[1]} · First to 2</span></p><button className="primary" disabled={!connected} onClick={newDeal}>{nextLabel} <Icon name="arrow"/></button></motion.div>:<div className={`played-cards ${game.pendingTrick?'collecting':''} ${game.pendingTrick?.wonBy===topIndex?'collect-top':'collect-bottom'}`}>
            {game.table.length===0?<div className="table-invitation"><span>♠</span><p>{isMyTurn?'The table is yours.':'Let the evening unfold.'}</p><small>TRICK {trickNumber} OF 20</small></div>:game.table.map(p=><div className={`played ${p.playerIndex===bottomIndex?'from-bottom':'from-top'}`} key={`${game.id}-${p.card.id}`}><Card card={p.card} showPoints={showPoints}/><small>{shortName(game.players[p.playerIndex])}</small></div>)}
          </div>}
        </div>
        <div className="player bottom"><div className="turn-banner" role="status" aria-live="polite"><i className={isMyTurn?'ready':''}/>{status}</div><div className="hand your-hand">{game.hands[myIndex].map((c,i)=><div className="hand-slot" key={c.id}><Card card={c} index={i} layout onClick={()=>play(c.id)} disabled={!isMyTurn} showPoints={showPoints} recommended={currentCoach?.cardId===c.id}/><kbd>{i+1}</kbd></div>)}</div><PlayerBadge name={game.players[myIndex]} turn={isMyTurn} onReact={()=>setPanel('reactions')}/></div>
      </section>
      <aside className="table-sidebar"><div className="sidebar-heading"><span className="eyebrow">THE HEROES</span><h2>A friendly quest.</h2></div>{game.players.map((p,i)=><div className="rival" key={p}><div><span className={`avatar ${shortName(p).toLowerCase().includes('sid')?'sid':''}`}><HeroPortrait name={shortName(p)}/></span><div><b>{shortName(p)}</b><small>{i===myIndex?'That’s you':mode==='single'?'Your familiar rival':'Across the table'}</small></div><strong>{game.scores[i]}</strong></div><div className="score-track"><i style={{width:`${game.scores[i]/120*100}%`}}/></div><small>{record.wins?.[p]||0} wins · {record.losses?.[p]||0} losses</small></div>)}<div className="record-summary">{record.games||0} games together{record.ties?` · ${record.ties} draws`:''}</div>
      <div className="last-trick"><span className="eyebrow">THE LAST WORD</span>{game.lastTrick?<><p>{shortName(game.players[game.lastTrick.wonBy])} <b>+{game.lastTrick.points}</b></p><div>{game.lastTrick.cards.map(p=><span key={p.card.id} className={p.card.color}>{p.card.rank}{p.card.suitSymbol}</span>)}</div></>:<p>A fresh deck. A clean slate.<br />The same old rivalry.</p>}</div>
      {educationMode&&mode==='single'&&coach?<div className="coach-panel"><span className="eyebrow">BUDDY’S CORNER</span><h3>{coach.title}</h3><p>{coach.text}</p></div>:<div className="table-note"><span className="eyebrow">A LITTLE REMINDER</span><p>Aces and threes pay the bills.<br/>Trump keeps the peace.</p><button className="text-button" onClick={onRules}>The house rules <Icon name="arrow" size={15}/></button></div>}
      <button className="espresso" aria-label="Have an espresso" onClick={espresso}><Icon name="cup" size={26}/><span>Life’s short.<br/><b>Stay for another.</b></span></button></aside>
    </div>
    <footer className="table-actions"><div className="actions-left"><button aria-label="Stacked" className="stacked-reaction" disabled={reactionCooling||!connected} onClick={()=>{if(beginReaction()){mode==='multi'?socket.emit('reaction',{type:'stacked'}):club.celebrate('stacked');}}}>✦ <span>Stacked</span></button>{mode==='multi'&&<button aria-label="Open chat" onClick={()=>setPanel('chat')}><Icon name="chat"/><span>Chat {game.chat?.length?`· ${game.chat.length}`:''}</span></button>}{educationMode&&mode==='single'&&<button className="mobile-coach" onClick={()=>setPanel('coach')}><Icon name="book"/><span>Buddy</span></button>}<button className="legends-action" onClick={onLegends}>♠ <span>Legends</span></button></div>{mode==='multi'&&socket&&<VoiceChat socket={socket}/>}<button className="phone-more" onClick={()=>setPanel('more')} aria-label="More table options">••• <span>More</span></button><button className="new-game" onClick={()=>game.winner?newDeal():setRestart(true)}><Icon name="refresh" size={16}/><span>New game</span></button></footer>
    <AnimatePresence>{reactionBubble && <motion.div className="personal-reaction" role="status" key={`${reactionBubble.sender}-${reactionBubble.id}`} initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}}><HeroPortrait name={shortName(reactionBubble.sender)}/><div><small>{shortName(reactionBubble.sender)} says</small><strong>{reactionBubble.title}</strong></div></motion.div>}</AnimatePresence>
    <AnimatePresence>{panel==='reactions'&&<Modal title={`${shortName(game.players[myIndex])}’s reactions`} className="reactions-modal" onClose={()=>setPanel(null)}><p className="muted">Your voice. A little friendly rivalry.</p><div className="reaction-choices">{reactionsFor(game.players[myIndex]).map(r=><button key={r.id} disabled={reactionCooling||!connected} onClick={()=>sendReaction(r.id)}><span aria-hidden="true">♪</span>{r.title}</button>)}</div><p className="reaction-help" role="status">{!connected?'Waiting for your rival to reconnect.':reactionCooling?'Give your rival a moment…':soundEnabled?'Both players hear it when table sounds are on.':'Your sound is muted; your rival can still hear you.'}</p></Modal>}{panel==='more'&&<Modal title="Your table" className="table-menu" onClose={()=>setPanel(null)}><div className="phone-table-summary">{game.lastTrick?<><strong>{shortName(game.players[game.lastTrick.wonBy])} took the last trick · +{game.lastTrick.points}</strong><span>{game.lastTrick.cards.map(p=>`${p.card.rank}${p.card.suitSymbol}`).join('  ·  ')}</span></>:<strong>First to 61 points wins.</strong>}<small>Best of three · {shortName(game.players[0])} {series.wins[0]} — {series.wins[1]} {shortName(game.players[1])}</small><small>{record.matches||0} completed matches · {record.games||0} games</small></div><div className="phone-menu-actions"><button onClick={()=>setPanel('reactions')}>♪ Your reactions</button><button onClick={()=>{setPanel(null);onLegends();}}>♠ Club legends</button><button onClick={()=>{setPanel(null);onRules();}}>How to play</button><button onClick={()=>{setPanel(null);game.winner?newDeal():setRestart(true);}}>New game</button></div></Modal>}{panel==='chat' &&<ChatTray messages={game.chat||[]} onSend={text=>socket.emit('chatMessage',{text})} onClose={()=>setPanel(null)}/ >}{panel==='coach'&&<Modal title="Buddy’s corner" onClose={()=>setPanel(null)}><h3>{coach?.title||'One card at a time.'}</h3><p>{coach?.text||'Your next tip appears when it’s your turn.'}</p></Modal>}{restart&&<Modal title="A fresh deal?" onClose={()=>setRestart(false)}><p>This ends the current game without recording a result. Your match score stays the same; this game will be redealt.</p><div className="dialog-actions"><button onClick={()=>setRestart(false)}>Keep playing</button><button className="primary" onClick={newDeal}>Deal again</button></div></Modal>}</AnimatePresence>
  </main>;
}

function Lobby({ onSingle, onMulti, onRules, onLegends, onResume, hasSaved, club }) {
  const [name,setName]=useState(()=>{const invited=new URLSearchParams(location.search).get('seat');const saved=readStored('briscolaPlayerName','Pavel');return invited==='Sid'||invited==='Pavel'?invited:saved==='Sid'?'Sid':'Pavel';});
  const chooseName=value=>{setName(value);writeStored('briscolaPlayerName',value);};
  return <main className="lobby"><div className="lobby-main"><section className="lobby-copy"><div className="club-tag"><i/> YOUR NEXT LITTLE ADVENTURE</div><h1>Pavel & Sid.<br/><em>Legendary rivals.</em></h1><p className="lobby-description">A small deck. A big adventure. Forty cards, two familiar heroes, and all your favourite inside jokes.</p><form className="login-card together-card" onSubmit={e=>{e.preventDefault();writeStored('briscolaPlayerName',name);onMulti(name,SHARED_TABLE);}}><div className="join-heading"><div><span className="eyebrow">JUST THE TWO OF YOU</span><h2>Play together.</h2></div><span>02 <small>seats</small></span></div><div className="together-fields"><label>Your seat<select value={name} onChange={e=>chooseName(e.target.value)}><option>Pavel</option><option>Sid</option></select></label><button type="submit" className="primary" aria-label="Play together"><span>Play together<small>with {name==='Pavel'?'Sid':'Pavel'}</small></span><Icon name="arrow"/></button></div><p>One shared table. Pick your name and you’re in.</p></form><span className="solo-heading">OR PRACTICE AGAINST THE COMPUTER</span><div className="single-actions"><button className="primary" aria-label="Play as Pavel against Sid AI" onClick={()=>onSingle('pavel')}><span>Play as Pavel<small>vs. the Italian Stallion</small></span><Icon name="arrow"/></button><button className="secondary" aria-label="Play as Sid against Pavel AI" onClick={()=>onSingle('sid')}><span>Play as Sid<small>vs. Pablo El Diablo</small></span><Icon name="arrow"/></button></div>{hasSaved&&<button className="resume-button text-button" onClick={onResume}>↳ Return to your unfinished game</button>}<div className="lobby-meta"><span>NO RUSH.</span><span>NO DOWNLOAD.</span><span>JUST ONE MORE.</span></div></section>
    <section className="club-table-preview" aria-label="Pavel and Sid’s adventure island"><div className="world-label"><span>THE BRISCOLA ISLANDS</span><b>✦</b><span>EST. 2026</span></div><AdventureWorld/><div className="hero-introductions"><div><span className="avatar"><HeroPortrait name="Pavel"/></span><span><b>Pavel</b><small>Pablo El Diablo</small></span></div><span className="rivalry-symbol">×</span><div><span className="avatar sid"><HeroPortrait name="Sid"/></span><span><b>Sid</b><small>Italian Stallion</small></span></div></div></section></div>
    <footer className="lobby-footer"><span><b>♠</b> SAME FRIENDS. SAME LEGENDS. A WHOLE NEW WORLD.</span><div><button className="text-button" onClick={onRules}>How to play <Icon name="arrow" size={15}/></button><button className="text-button" onClick={onLegends}>Club legends <span className="count-badge">{club.discovered.length}</span></button></div></footer></main>;
}

function Multiplayer({name,room,...props}) {
  const [socket]=useState(()=>io(SERVER_URL,{autoConnect:false,transports:['websocket','polling']}));
  const [state,setState]=useState(null),[error,setError]=useState(''),[connected,setConnected]=useState(false),[copied,setCopied]=useState(false),[seatBusy,setSeatBusy]=useState(false);
  const joinRef=useRef(null);
  useEffect(()=>{
    let token;
    try {token=localStorage.getItem('briscolaSeatToken')||sessionStorage.getItem('briscolaSeatToken');if(!token)token=crypto.randomUUID();localStorage.setItem('briscolaSeatToken',token);} catch {token=crypto.randomUUID();}
    const join=(takeover=false)=>{setError('');setSeatBusy(false);setConnected(true);socket.emit('join',{name,room,token,takeover:takeover===true});};
    joinRef.current=join;
    const busy=()=>setSeatBusy(true);
    const disconnect=()=>setConnected(false);
    const fail=()=>{setConnected(false);setError('The club is waking up. Reconnecting…');};
    socket.on('seatBusy',busy);socket.on('connect',join);socket.on('disconnect',disconnect);socket.on('connect_error',fail);socket.on('state',setState);socket.on('errorMessage',setError);socket.connect();
    return()=>{joinRef.current=null;socket.off('seatBusy',busy);socket.off('connect',join);socket.off('disconnect',disconnect);socket.off('connect_error',fail);socket.off('state',setState);socket.off('errorMessage',setError);socket.disconnect();};
  },[socket,name,room]);
  if(!state||state.waiting||error)return <main className="waiting-room"><div className="waiting-crest">♠</div><span className="eyebrow">PAVEL & SID’S TABLE</span><h1>{error?'Just a moment.':connected?`Waiting for ${name==='Pavel'?'Sid':'Pavel'}…`:'Opening the club…'}</h1><p>{error||`You’re seated as ${name}. ${name==='Pavel'?'Sid':'Pavel'} just opens the game, chooses their name and taps Play together.`}</p>{seatBusy?<button className="primary" onClick={()=>joinRef.current?.(true)}>Use this device instead <Icon name="arrow"/></button>:error?<button className="primary" onClick={()=>{if(socket.connected)joinRef.current?.();else socket.connect();}}>Try again <Icon name="refresh"/></button>:<button className="primary" onClick={async()=>{const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('seat',name==='Pavel'?'Sid':'Pavel');try{await navigator.clipboard.writeText(url.href);setCopied(true);}catch{setCopied(url.href);}}}>{copied===true?'Game link copied':'Copy game link'} <Icon name="arrow"/></button>}{typeof copied==='string'&&<a href={copied}>{copied}</a>}<small className="muted">The cards are dealt automatically when you’re both here.</small></main>;
  return <><GameTable {...props} game={state} mode="multi" socket={socket} connected={connected&&state.opponentOnline!==false} myIndex={state.me} onNewGame={()=>socket.emit('newGame',{gameId:state.id})}/>{!connected&&<div className="connection-note" role="status">Connection paused. Your cards are waiting.</div>}</>;
}

function App() {
  const [mode,setMode]=useState('lobby');
  useEffect(()=>{
    const viewport=window.visualViewport;
    if(!viewport)return;
    const update=()=>{
      document.documentElement.style.setProperty('--visual-height',`${viewport.height}px`);
      document.documentElement.style.setProperty('--visual-top',`${viewport.offsetTop}px`);
    };
    update();viewport.addEventListener('resize',update);viewport.addEventListener('scroll',update);
    return ()=>{viewport.removeEventListener('resize',update);viewport.removeEventListener('scroll',update);};
  },[]);
  const [showPoints,setShowPoints]=useState(()=>readStored('briscolaShowPoints',true));
  const [soundEnabled,setSoundEnabled]=useState(()=>readStored('briscolaSoundEnabled',true));
  const [educationMode,setEducationMode]=useState(()=>readStored('briscolaEducationMode',false));
  const [ambience,setAmbience]=useState(()=>readStored('briscolaAmbience','evening'));
  const [modal,setModal]=useState(null);
  const [singleGame,setSingleGame]=useState(()=>{const g=readStored('briscolaSavedGame',null);return g?.id&&g.hands?.length===2&&Array.isArray(g.deck)&&g.players?.length===2?settleSeries(g):newSeriesGame(['Pavel','Sid Computer']);});
  const [hasSaved,setHasSaved]=useState(()=>{const g=readStored('briscolaSavedGame',null);return Boolean(g?.id&&(!g.winner||settleSeries(g).series.winnerIndex===null));});
  const [login,setLogin]=useState({name:'Pavel',room:SHARED_TABLE});
  const crestClicks=useRef(0);
  const club=useClub(soundEnabled);
  useEffect(()=>writeStored('briscolaShowPoints',showPoints),[showPoints]);
  useEffect(()=>writeStored('briscolaSoundEnabled',soundEnabled),[soundEnabled]);
  useEffect(()=>writeStored('briscolaEducationMode',educationMode),[educationMode]);
  useEffect(()=>writeStored('briscolaAmbience',ambience),[ambience]);
  useEffect(()=>{if(mode==='single'){writeStored('briscolaSavedGame',singleGame);setHasSaved(!singleGame.winner||singleGame.series.winnerIndex===null);}},[singleGame,mode]);
  const rules=()=>setModal('rules'),legends=()=>setModal('legends');
  const start=player=>{getAudioContext();setSingleGame(newSeriesGame(player==='sid'?['Sid','Pavel Computer']:['Pavel','Sid Computer']));setMode('single');};
  return <MotionConfig reducedMotion="user"><div className={`app adventure-game ${mode==='lobby'?'at-home':'at-play'} ambience-${ambience}`}>
    <WorldBackdrop/>
    <header className="app-header"><div className="brand"><button className="brand-mark" aria-label="Club crest" onClick={()=>{crestClicks.current++;if(crestClicks.current%5===0)club.celebrate('club');}}>♠</button><div><strong>Pavel & Sid’s</strong><span>BRISCOLA ADVENTURES</span></div></div><nav>{mode!=='lobby'&&<button className="text-button" aria-label="The club" onClick={()=>setModal('leave')}><Icon name="back" size={16}/><span>The club</span></button>}<button className="header-rules text-button" onClick={rules}>House rules</button><button className="icon-button" aria-label={soundEnabled?'Mute sound':'Enable sound'} onClick={()=>{if(!soundEnabled)getAudioContext();setSoundEnabled(v=>!v);}}><Icon name={soundEnabled?'sound':'mute'}/></button><button className="icon-button" aria-label="Settings" onClick={()=>setModal('settings')}><Icon name="settings"/></button></nav></header>
    {mode==='lobby'&&<Lobby onSingle={start} onMulti={(name,room)=>{getAudioContext();setLogin({name,room});setMode('multi');}} onRules={rules} onLegends={legends} hasSaved={hasSaved} onResume={()=>{getAudioContext();setMode('single');}} club={club}/>}
    {mode==='single'&&<GameTable game={singleGame} setGame={setSingleGame} mode="single" showPoints={showPoints} soundEnabled={soundEnabled} educationMode={educationMode} club={club} onRules={rules} onLegends={legends} onNewGame={()=>setSingleGame(g=>nextSeriesGame(g))}/>}
    {mode==='multi'&&<Multiplayer name={login.name} room={login.room} showPoints={showPoints} soundEnabled={soundEnabled} educationMode={false} club={club} onRules={rules} onLegends={legends}/>}
    <AnimatePresence>{modal==='settings'&&<Modal title="Make yourself at home." onClose={()=>setModal(null)}><label className="setting-row"><span>Card point values<small>A little arithmetic, taken care of.</small></span><input type="checkbox" checked={showPoints} onChange={e=>setShowPoints(e.target.checked)}/></label><label className="setting-row"><span>Table sounds & voice lines<small>The shuffle, the celebrations, the familiar voices.</small></span><input type="checkbox" checked={soundEnabled} onChange={e=>setSoundEnabled(e.target.checked)}/></label><label className="setting-row"><span>Education Mode<small>Buddy’s advice, when you play against the computer.</small></span><input type="checkbox" checked={educationMode} onChange={e=>setEducationMode(e.target.checked)}/></label><div className="setting-row"><span>The light<small>A mood for your table.</small></span><div className="segmented"><button aria-pressed={ambience==='evening'} onClick={()=>setAmbience('evening')}>Evening</button><button aria-pressed={ambience==='golden'} onClick={()=>setAmbience('golden')}>Golden hour</button></div></div><button className="text-button" onClick={legends}>Your club legends <Icon name="arrow"/></button></Modal>}
    {modal==='rules'&&<Modal title="The house rules." onClose={()=>setModal(null)}><Rules/></Modal>}
    {modal==='legends'&&<Modal title="Legends of the table." onClose={()=>setModal(null)} className="legends-modal"><p className="muted">Your adventure scrapbook. Every familiar face, every original voice. Find a legend, then relive it here.</p><div className="legends-progress"><span>{club.discovered.length} / {LEGENDS.length} discovered</span><span>♠ ♥ ♣ ♦</span></div><div className="legends-grid">{LEGENDS.map(l=>{const found=club.discovered.includes(l.id);return <button key={l.id} className={`legend-tile ${found?'found':''}`} disabled={!found} onClick={()=>{setModal(null);club.celebrate(l.id);}}>{found&&l.image?<img src={l.image} alt=""/>:<span>{found?l.symbol||'✦':'?'}</span>}<strong>{found?l.title:'A story to discover'}</strong><small>{found?'Tap to relive it':l.id==='espresso'?'Coffee is a ritual.':l.id==='club'?'The crest knows something.':'Keep playing. It’ll find you.'}</small></button>;})}</div></Modal>}
    {modal==='leave'&&<Modal title="Back to the club?" onClose={()=>setModal(null)}><p>{mode==='single'?'Your hand will be saved here for later.':'You’ll leave the live table. Choose your name and tap Play together to return.'}</p><div className="dialog-actions"><button onClick={()=>setModal(null)}>Stay at the table</button><button className="primary" onClick={()=>{setMode('lobby');setModal(null);}}>Back to the club</button></div></Modal>}</AnimatePresence>
    <Celebration toast={club.toast} onDismiss={club.dismiss}/>
  </div></MotionConfig>;
}
createRoot(document.getElementById('root')).render(<App />);
