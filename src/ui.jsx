import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { suitPaths } from './suitDesign.js';
function SuitMark({ card }) {
  return suitPaths[card.suit] ? <svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><path d={suitPaths[card.suit]}/></svg> : card.suitSymbol;
}
export function Icon({ name, size = 20 }) {
  const paths = {
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    back: <path d="m14 6-6 6 6 6" />,
    settings: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" /></>,
    sound: <path d="M11 5 6 9H3v6l5 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />,
    mute: <path d="M11 5 6 9H3v6l5 4ZM16 9l5 6m0-6-5 6" />,
    chat: <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 3-2Z" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    refresh: <path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6" />,
    cup: <path d="M5 8h12v5a6 6 0 0 1-12 0ZM17 9h2a3 3 0 0 1 0 6h-2M3 21h16M8 2v2m5-2v2" />,
    book: <path d="M12 5C8 2 3 3 3 3v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2ZM12 5v16" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.arrow}</svg>;
}
let openModalCount = 0;
let originalBodyOverflow = '';
export function Modal({ title, children, onClose, className = '' }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab') return;
      const list = [...ref.current.querySelectorAll('button:not([disabled]), input, select, a[href], [tabindex="0"]')];
      const first = list[0], last = list.at(-1);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    if(openModalCount++ === 0) originalBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); if(--openModalCount === 0){document.body.style.overflow = originalBodyOverflow; if(before?.isConnected)before.focus?.({preventScroll:true});} };
  }, []);
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
    <motion.section ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={`modal ${className}`} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 15, opacity: 0 }} onClick={e => e.stopPropagation()}>
      <header className="modal-header"><div><span className="eyebrow">Pavel & Sid’s card club</span><h2>{title}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>{children}
    </motion.section>
  </motion.div>;
}
export function Card({ card, onClick, disabled, showPoints, small, recommended, index = 0, layout = false }) {
  if (!card) return <div className="card ghost" />;
  if (card.hidden) return <div className={`card back ${small ? 'small' : ''}`} data-card="back" data-back="true" aria-label="Face-down card"><div className="back-frame"><span>♠</span><b>P · S</b><small>BRISCOLA</small></div></div>;
  const count = Number(card.rank);
  const content = <>
    <span className="corner">{card.rank}<i><SuitMark card={card}/></i></span>
    <span className="corner inverted" aria-hidden="true">{card.rank}<i><SuitMark card={card}/></i></span>
    {Number.isFinite(count) ? <span className={`pips pips-${count}`} aria-hidden="true">{Array.from({length: count}, (_, i) => <i key={i}>{card.suitSymbol}</i>)}</span> : <span className={`face-art ${card.rank === 'A' ? 'ace-art' : ''}`} aria-hidden="true"><span>{card.rank === 'A' ? card.suitSymbol : card.rank === 'K' ? '♚' : card.rank === 'Q' ? '♛' : '♜'}</span><small>{card.suitSymbol}</small></span>}
    <span className="suit-emblem" aria-hidden="true"><SuitMark card={card}/></span>
    {showPoints && <span className="points">{card.points} <small>pt</small></span>}
    {recommended && <span className="pick-dot" aria-label="Buddy recommended" />}
  </>;
  const sceneData = {'data-card':card.id || `${card.rank}-${card.suit}`, 'data-rank':card.rank, 'data-suit':card.suit, 'data-points':card.points, 'data-show-points':String(Boolean(showPoints))};
  const cls = `card ${card.color} ${small ? 'small' : ''} ${recommended ? 'recommended' : ''}`;
  if (!onClick) return <div {...sceneData} className={cls} role="img" aria-label={`${card.rank} of ${card.suit}, ${card.points} points`}>{content}</div>;
  return <motion.button {...sceneData} layout={layout ? 'position' : false} className={cls} onClick={onClick} disabled={disabled} aria-label={`Play ${card.rank} of ${card.suit}, ${card.points} points${recommended ? ', Buddy recommended' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25, delay: index * .025 }} whileHover={!disabled && !layout ? { y: -12, rotate: 0 } : undefined} whileTap={!disabled ? { scale: .96 } : undefined}>{content}</motion.button>;
}
export function Rules() {
  return <div className="rules-content"><p className="intro">Forty cards. Two old rivals.<br />One very Italian way to spend an evening.</p><div className="rule-step"><b>01</b><div><h3>Play any card</h3><p>Take turns playing one card. You don’t have to follow suit. The higher card of the opening suit wins, unless a trump is played.</p></div></div><div className="rule-step"><b>02</b><div><h3>Know your briscola</h3><p>The face-up card beside the deck sets trump for the whole game. Any trump beats any non-trump.</p></div></div><div className="rule-step"><b>03</b><div><h3>Collect points, not just tricks</h3><p>The trick winner draws first, then leads. The face-up trump is drawn last. Win more than 60 of the 120 points.</p></div></div><div className="rule-step"><b>04</b><div><h3>Best of three</h3><p>First to two game wins takes the match. A 60–60 tie is replayed and doesn’t count. The opening player alternates each game. Tap your own character to send a personal voice-line reaction.</p></div></div><div className="rank-guide">{[['A',11],['3',10],['K',4],['Q',3],['J',2],['7–2',0]].map(([r,p])=><div key={r}><b>{r}</b><span>{p} points</span></div>)}</div><p className="fine-print">Strength: A · 3 · K · Q · J · 7 · 6 · 5 · 4 · 2.<br />American suits. Italian rules. House banter.</p></div>;
}
