// What the drawings share: the curves and Ramiro, straight from the app's own source.
// The files of this folder are plain scripts (they also run in a page), so they meet on globalThis.
import { brush, parse, shape } from '../../src/art/ramiro/draw/curve.ts';
import { figure, markup, REST } from '../../src/art/ramiro/draw/figure.ts';
import { ACTS, PORTRAITS, SCENES } from '../../src/art/ramiro/draw/performances.ts';

globalThis.K = { d: shape, brush, parse: (s) => (typeof s === 'string' ? parse(s) : s) };
globalThis.POSES = { ...ACTS, ...SCENES, ...PORTRAITS };
globalThis.REST = REST;
let n = 0;
globalThis.ramiro = (pose, o = {}) => markup(figure(pose, { shadow: o.shadow }).shapes, `r${++n}-`);
await import('./word.js');
await import('./sweets.js');
await import('./type.js');
await import('./qr.js');
await import('./pieces.js');
await import('./scenes.js');
await import('./motion.js');
