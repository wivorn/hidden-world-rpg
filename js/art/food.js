// Fruit: apples, pears, bananas, berries, coconuts, cherries, plums, peaches, oranges, lemons and pineapples.

import { PAL, ellipse, line, poly, px, rect, sprite } from '../game.js';

export function buildApple() {
  return sprite(11, 11, (g) => {
    ellipse(g, 5, 6, 4, 3.5, '#c8322a');
    ellipse(g, 4, 5, 2, 1.5, '#e2564a');
    px(g, 3, 4, '#f6a090');
    rect(g, 5, 1, 1, 2, PAL.woodDark);
    rect(g, 6, 1, 2, 1, PAL.leaf);
  });
}

export function buildPear() {
  return sprite(11, 13, (g) => {
    ellipse(g, 5, 8, 4, 3.5, '#b6c23e');
    ellipse(g, 5, 4.5, 2.5, 2.5, '#b6c23e');
    ellipse(g, 4, 7, 1.5, 2, '#d4dc6a');
    px(g, 7, 10, '#8f9a2a');
    rect(g, 5, 1, 1, 2, PAL.woodDark);
  });
}

export function buildBanana() {
  return sprite(13, 10, (g) => {
    poly(
      g,
      [
        [1, 3],
        [4, 6],
        [8, 6],
        [11, 2],
        [12, 3],
        [10, 7],
        [7, 9],
        [3, 8],
      ],
      '#f2cf3a',
    );
    poly(
      g,
      [
        [3, 7],
        [7, 8],
        [10, 5],
        [10, 7],
        [7, 9],
        [3, 8],
      ],
      '#d4a828',
    );
    rect(g, 1, 2, 1, 2, '#6a4a1a');
    px(g, 12, 3, '#6a4a1a');
  });
}

export function buildBerries() {
  return sprite(12, 11, (g) => {
    for (const [x, y] of [
      [4, 6],
      [7, 6],
      [5, 8],
      [8, 8],
      [6, 4],
    ]) {
      ellipse(g, x, y, 1.5, 1.5, '#a8264a');
      px(g, x - 1, y - 1, '#e2607e');
    }
    rect(g, 6, 1, 3, 1, PAL.leaf);
    px(g, 6, 2, PAL.leafDark);
  });
}

export function buildCoconut() {
  return sprite(11, 11, (g) => {
    ellipse(g, 5, 5, 4, 4, '#6b4a2a');
    ellipse(g, 4, 4, 2, 2, '#8a6438');
    for (const [x, y] of [
      [4, 6],
      [6, 6],
      [5, 8],
    ])
      px(g, x, y, '#3a2414');
  });
}

export function buildCherries() {
  return sprite(11, 12, (g) => {
    line(g, 6, 1, 3, 7, PAL.woodDark);
    line(g, 6, 1, 8, 8, PAL.woodDark);
    rect(g, 6, 1, 2, 1, PAL.leaf);
    for (const [x, y] of [
      [3, 8],
      [8, 9],
    ]) {
      ellipse(g, x, y, 2, 2, '#a01830');
      px(g, x - 1, y - 1, '#e05068');
    }
  });
}

export function buildPlum() {
  return sprite(11, 12, (g) => {
    ellipse(g, 5, 7, 3.5, 4, '#5a2466');
    ellipse(g, 4, 6, 1.5, 2, '#7a4288');
    rect(g, 6, 4, 1, 6, '#46184e');
    px(g, 3, 5, '#b48ac0');
    rect(g, 5, 1, 1, 2, PAL.woodDark);
  });
}

export function buildPeach() {
  return sprite(11, 11, (g) => {
    ellipse(g, 5, 6, 4, 3.5, '#f09a5a');
    ellipse(g, 6, 7, 2.5, 2, '#e0704a');
    rect(g, 5, 3, 1, 6, '#d8583e');
    px(g, 3, 4, '#fcd0a0');
    rect(g, 5, 1, 1, 2, PAL.woodDark);
    rect(g, 6, 1, 2, 1, PAL.leaf);
  });
}

export function buildOrange() {
  return sprite(11, 11, (g) => {
    ellipse(g, 5, 6, 4, 4, '#ee8a1a');
    ellipse(g, 4, 5, 2, 2, '#f8a83a');
    px(g, 3, 4, '#fcd090');
    for (const [x, y] of [
      [7, 7],
      [5, 9],
      [8, 5],
    ])
      px(g, x, y, '#d0700e');
    rect(g, 5, 1, 2, 1, PAL.leafDark);
  });
}

export function buildLemon() {
  return sprite(12, 9, (g) => {
    ellipse(g, 6, 5, 4.5, 3, '#e8d02a');
    px(g, 1, 5, '#d8bc1a');
    px(g, 11, 4, '#d8bc1a');
    ellipse(g, 5, 4, 2, 1, '#fbf090');
  });
}

export function buildPineapple() {
  return sprite(11, 16, (g) => {
    poly(
      g,
      [
        [5, 0],
        [7, 5],
        [3, 5],
      ],
      PAL.leaf,
    );
    poly(
      g,
      [
        [1, 2],
        [5, 6],
        [3, 6],
      ],
      PAL.leafLight,
    );
    poly(
      g,
      [
        [9, 2],
        [7, 6],
        [5, 6],
      ],
      PAL.leafLight,
    );
    ellipse(g, 5, 10, 4, 4.5, '#d8962a');
    for (let y = 7; y < 15; y += 2) for (let x = 2 + (y % 4 ? 1 : 0); x < 9; x += 2) px(g, x, y, '#9a5c16');
    px(g, 3, 8, '#f2c45a');
  });
}
