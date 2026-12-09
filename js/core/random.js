// Random numbers for the game, all from one seed, so a run can be played again: rand() in place of Math.random().
// The seed is picked at random as the page loads, or taken from the address (?seed=123), which has to be there before
// anything is drawn to replay a whole run; dev.seed(n) starts the numbers again from n. Sound effects keep
// Math.random, since when they start depends on the player's first click.

import { mulberry32 } from '../game.js';

export let randomSeed =
  Number(new URLSearchParams(location.search).get('seed')) >>> 0 || (Math.random() * 2 ** 31) >>> 0;
let randomNext = mulberry32(randomSeed);

export const rand = () => randomNext();

export function seedRandom(seed) {
  randomSeed = seed >>> 0;
  randomNext = mulberry32(randomSeed);
}
