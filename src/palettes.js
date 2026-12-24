// Regions of the world. The first is taken from the reference painting; the rest are variations in the same gouache key.
const P = (name, moon, ...c) => ({ name, moon, c: c.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)) });
export const KEYS = ['top', 'mid', 'low', 'haze', 'lilac', 'cream', 'litA', 'litB', 'shA', 'shB', 'mossA', 'mossB', 'mossC', 'leaf', 'ink'];
export const PALETTES = [
  P('The Cinnabar Reach', 0, '#3f8092', '#4f9299', '#7da79f', '#7fa3a4', '#8e8fa6', '#ecd7b2', '#d98f3f', '#b4704a', '#4a6072', '#3b4557', '#b3345c', '#d9673a', '#c99a45', '#4c6468', '#17161b'),
  P('Violet Hours', 1, '#3b2f66', '#7a4f8c', '#d98a86', '#a77a9e', '#8a6fa8', '#f4c9a2', '#e88a5a', '#c25f74', '#4b4a80', '#352f58', '#2f8f8b', '#d9507a', '#e8b04f', '#5a4a7c', '#171226'),
  P('Jade Morning', 0, '#2f7a6e', '#6fb08e', '#d9d79a', '#a3c3a0', '#7fae9f', '#f6ecc0', '#e6c065', '#c98a55', '#3f7470', '#2d4e58', '#d9573f', '#8fb04a', '#e39a3c', '#3f7a5c', '#10201f'),
  P('Lantern Night', 2, '#0f1b3d', '#1d3a63', '#3f7488', '#3a6480', '#4a5a92', '#b9c4c0', '#6f8fb0', '#7d6aa0', '#263a66', '#1b2347', '#a03f8c', '#2f9a94', '#d98a4a', '#2c5a70', '#080a18'),
  P('The Ember Shelf', 1, '#a63d3a', '#d96a45', '#f2b066', '#dd9a78', '#a8607c', '#ffe2ac', '#f2a64e', '#d3694a', '#6d3f62', '#472a4b', '#2f7f8a', '#8a3a6e', '#f0c050', '#6e3f58', '#1f0f1c'),
];
