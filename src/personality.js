export const LEGENDS = [
  { id: 'lucky', title: 'On the house.', subtitle: 'Seven taps. Two founding members. One very lucky table.', flavor: 'gold', symbol: '✦' },
  { id: 'ace', title: 'ACE OF SPADES', subtitle: 'The card. The man. The legend.', image: '/ace-of-spades-pavel.jpg', audio: '/audio/ace-of-spades-chant.m4a', flavor: 'pavel' },
  { id: 'diablo', title: 'Pablo El Diablo!', image: '/pablo-el-diablo.jpg', audio: '/audio/catchphrases/pablo-el-diablo.m4a', flavor: 'pavel' },
  { id: 'superstar', title: 'Pavel superstar!', audio: '/audio/catchphrases/pavel-superstar.m4a', flavor: 'pavel' },
  { id: 'rock', title: 'Pavel rock and roll!', audio: '/audio/catchphrases/pavel-rock-and-roll.m4a', flavor: 'pavel' },
  { id: 'navel', title: 'Pavel the navel takes the table!', audio: '/audio/catchphrases/pavel-navel-table.m4a', flavor: 'pavel' },
  { id: 'stallion', title: 'Italian Stallion!', image: '/italian-stallion.jpg', audio: '/audio/catchphrases/italian-stallion.m4a', flavor: 'sid' },
  { id: 'djemba', title: 'Djemba Djemba!', image: '/djemba-djemba.jpg', audio: '/audio/catchphrases/djemba-djemba.m4a', flavor: 'sid' },
  { id: 'uncle', title: 'In the land of Uncle Sid’s!', image: '/uncle-sids.jpg', audio: '/audio/catchphrases/uncle-sids.m4a', flavor: 'sid' },
  { id: 'freeze', title: 'Mr. Freeze!', image: '/mr-freeze.jpg', audio: '/audio/catchphrases/mr-freeze.m4a', flavor: 'sid' },
  { id: 'casanova', title: 'Casanova', audio: '/audio/catchphrases/casanova.m4a', flavor: 'sid' },
  { id: 'alert', title: 'Sid has a big cock!', audio: '/audio/catchphrases/big-cock-alert.m4a', flavor: 'sid' },
  { id: 'stacked', title: 'He’s stacked!!!', subtitle: 'An extremely modest announcement.', audio: '/audio/reactions/stacked.m4a', flavor: 'gold' },
  { id: 'espresso', title: 'Un altro espresso?', subtitle: 'Three little coffees. Absolutely no regrets.', flavor: 'gold', symbol: '☕' },
  { id: 'streak', title: 'The table is yours.', subtitle: 'Three tricks in a row. Try to look surprised.', flavor: 'gold', symbol: '♛' },
  { id: 'heist', title: 'The velvet heist', subtitle: 'A little trump. A very big entrance.', flavor: 'gold', symbol: '♠' },
  { id: 'sixty', title: 'Perfectly unreasonable.', subtitle: '60–60. Naturally, you both insist you won.', flavor: 'gold', symbol: '∞' },
  { id: 'club', title: 'Founding members', subtitle: 'Pavel & Sid. Same table. A thousand stories.', flavor: 'gold', symbol: '✦' },
];
export const legendById = (id) => LEGENDS.find((legend) => legend.id === id);
export function readStored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function writeStored(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing is still playable. */ }
}
