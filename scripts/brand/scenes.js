// The set of the home, 1920 x 1080. The invitation hangs in the cream arch, Ramiro stands in the butter one,
// behind the counter (its top is y 781: Home.module.css draws from there down again over him).
(function (g) {
  const { N, rect } = PZ;
  const P = (d, c, x = '') => `<path d="${K.d(d)}" fill="${c}"${x}/>`;
  const B = (d, w, c) => `<path d="${K.brush(d, w)}" fill="${c}"/>`;
  const C = { wall: '#ffead9', wall2: '#fcd9c4', wood: '#fcd68c', wood2: '#eda54c', wood3: '#c98236', pink: '#f59eb1', pink2: '#e98099', sky: '#fff5e7', leaf: '#87a35f', leaf2: '#64804a', leaf3: '#4a6238', pot: '#e5705c', pot2: '#c2503f', pot3: '#f3937f', cab: '#7a2f55', cab2: '#662e51', cab3: '#4f1d3f', tile: '#f78fa2', tile2: '#fdd8d0' };
  // an arch: feet at x0 and x1 on the counter, crown at top, shoulders r wide and s tall
  const arch = (x0, x1, top, r, s, bot = 790) => `M${x0} ${bot}V${top + s}C${x0} ${top + s * 0.36} ${x0 + r * 0.42} ${top} ${x0 + r} ${top}H${x1 - r}C${x1 - r * 0.42} ${top} ${x1} ${top + s * 0.36} ${x1} ${top + s}V${bot}Z`;
  const awning = () => {
    const w = 148;
    let shade = '', cloth = '';
    for (let i = 0; i < 14; i++) {
      const x = i * w - 76;
      const drop = (y, a) => `M${x} -20H${x + w}V${y}C${x + w} ${y + a} ${x} ${y + a} ${x} ${y}Z`;
      shade += `<path d="${drop(50, 58)}" transform="translate(16 20)" fill="${N.plum}"/>`;
      cloth += `<path d="${drop(38, 56)}" fill="${i % 2 ? N.guava : N.rose}"/>`;
      cloth += B(`${x + 26},-14 ${x + 24},20 ${x + 34},52`, [14, 12, 2], i % 2 ? '#fbc3cd' : '#cc5474');
    }
    return `<g opacity=".16">${shade}</g>${cloth}`;
  };
  const leaf = (spine, w, c, v) => B(spine, w, c) + B(spine, [2, 7, 2], v);
  const jar = (x, y, w, h, c, lid) => P(`${x - w * 0.34},${y - h}c ${x + w * 0.34},${y - h}c ${x + w * 0.5},${y - h * 0.74} ${x + w * 0.5},${y}r12 ${x - w * 0.5},${y}r12 ${x - w * 0.5},${y - h * 0.74}`, N.cream) + P(`${x - w * 0.38},${y - h * 0.62}c ${x},${y - h * 0.66} ${x + w * 0.38},${y - h * 0.62}c ${x + w * 0.38},${y - 10}r8 ${x - w * 0.38},${y - 10}r8`, c) + `<rect x="${x - w * 0.4}" y="${y - h - 14}" width="${w * 0.8}" height="20" rx="7" fill="${lid}"/>` + B(`${x - w * 0.27},${y - h * 0.56} ${x - w * 0.29},${y - h * 0.38} ${x - w * 0.27},${y - h * 0.2}`, [2, w * 0.09, 2], N.cream);
  g.SCENES_ = {
    casa: () => {
      let o = rect(0, 0, 1920, 1080, C.wall);
      // the window, the street behind it, the bricks under it
      o += `<path d="${arch(-150, 176, 178, 150, 160, 600)}" fill="${C.wood}"/><path d="${arch(-150, 150, 208, 132, 150, 580)}" fill="${C.wood2}"/><clipPath id="win"><path d="${arch(-150, 136, 222, 124, 146, 580)}"/></clipPath><g clip-path="url(#win)">${rect(-10, 200, 200, 400, C.sky)}`
        + P('52,600 40,480 74,452 92,424 128,432 150,470 190,600', C.pink) + P('-30,600 -30,470 6,448 40,466 56,488 84,470 112,486 128,512 170,500 200,600', C.leaf) + P('-30,620 -30,540 16,526 44,540 80,518 116,530 160,524 200,620', C.leaf2)
        + rect(28, 200, 20, 400, C.wood) + rect(-10, 346, 200, 20, C.wood) + '</g>';
      o += `<rect x="-20" y="576" width="220" height="40" rx="16" fill="${C.wood2}"/><rect x="-20" y="572" width="220" height="28" rx="14" fill="${C.wood}"/>`;
      for (const [x, y, w] of [[-20, 634, 84], [76, 634, 86], [-20, 682, 30], [22, 682, 92], [126, 682, 36], [-20, 730, 84], [76, 730, 86]]) o += `<rect x="${x}" y="${y}" width="${w}" height="36" rx="8" fill="${C.wall2}"/>`;
      // two arches
      o += `<path d="${arch(208, 1200, 96, 330, 250)}" fill="${C.pink}"/><path d="${arch(224, 1184, 112, 322, 240)}" fill="${C.wood}"/><path d="${arch(244, 1164, 132, 312, 228)}" fill="${N.cream}"/>`;
      const niche = arch(1282, 1824, 196, 158, 170);
      o += `<path d="${arch(1212, 1894, 122, 216, 214)}" fill="${C.pink}"/><path d="${arch(1242, 1864, 154, 194, 196)}" fill="${N.cream}"/><path d="${niche}" fill="${N.butter}"/><clipPath id="nicho"><path d="${niche}"/></clipPath><g clip-path="url(#nicho)">`
        + `<path d="M1282 190H1824V250H1330C1310 280 1306 320 1306 366V790H1282Z" fill="#eec673"/>`
        // the shelf in his arch
        + rect(1690, 402, 160, 10, '#eec673') + '</g>';
      o += `<rect x="1724" y="386" width="220" height="24" rx="9" fill="${C.wood2}"/><rect x="1724" y="380" width="220" height="18" rx="9" fill="${N.cream}"/>`
        + jar(1782, 380, 62, 78, N.guava, N.rose) + jar(1862, 380, 76, 104, '#b9541f', N.plum);
      // counter
      o += rect(208, 834, 1720, 190, C.cab) + rect(208, 834, 1720, 24, C.cab3);
      for (let i = 0; i < 9; i++) o += `<path d="${arch(292 + i * 196, 452 + i * 196, 878, 78, 74, 1016)}" fill="${C.cab3}"/><path d="${arch(302 + i * 196, 442 + i * 196, 888, 69, 66, 1016)}" fill="${C.cab2}"/>`;
      let scallops = `M206 800H1930V826`;
      for (let x = 1930; x > 215; x -= 43.1) scallops += `C${x.toFixed(1)} 846 ${(x - 43.1).toFixed(1)} 846 ${(x - 43.1).toFixed(1)} 826`;
      o += `<path d="${scallops}V800Z" fill="${C.wood2}"/><path d="M212 781H1930V812H212C186 812 186 781 212 781Z" fill="${C.wood}"/>` + B('226,790 420,789 640,790', [2, 6, 2], '#fff0c4');
      // floor, seen from the counter's side
      o += rect(0, 1012, 1920, 70, C.tile2) + `<g fill="${C.tile}">`;
      const X = (k, y) => 960 + (k - 6.5) * (150 + (y - 1012) * 0.55);
      for (const [r, y0, y1] of [[0, 1012, 1052], [1, 1052, 1092]]) for (let k = -1; k < 15; k++) if ((k + r) % 2) o += `<path d="M${X(k, y0).toFixed(1)} ${y0}H${X(k + 1, y0).toFixed(1)}L${X(k + 1, y1).toFixed(1)} ${y1}H${X(k, y1).toFixed(1)}Z"/>`;
      o += '</g>' + awning();
      // the plant by the door, nearer than everything
      o += leaf('60,960 8,820 -20,690', [46, 108, 4], C.leaf3, C.leaf2) + leaf('70,960 96,820 206,726', [30, 104, 3], C.leaf, C.leaf2) + leaf('84,968 150,876 268,930', [22, 84, 3], C.leaf2, C.leaf3)
        + P('-20,980c 140,980c 128,1100c -20,1100c', C.pot) + P('-20,980c 140,980c 137,1012c -20,1012c', C.pot2) + `<rect x="-20" y="940" width="184" height="52" rx="18" fill="${C.pot}"/>` + B('40,956 100,954 146,958', [2, 8, 2], C.pot3);
      return o;
    },
  };
})(globalThis);
