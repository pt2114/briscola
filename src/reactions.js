import { legendById } from './personality.js';
export const REACTION_COOLDOWN = 4000;
const choices = { pavel: ['diablo', 'superstar', 'rock', 'navel'], sid: ['stallion', 'freeze', 'djemba', 'uncle'] };
export function reactionsFor(name) {
  const person = String(name).toLowerCase().includes('sid') ? 'sid' : 'pavel';
  return choices[person].map(legendById);
}
export function reactionFor(name, id) {
  return reactionsFor(name).find(item => item.id === id);
}
