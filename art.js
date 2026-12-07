/* A LITTLE RITUAL — 手繪風 SVG 圖騰、牌面與收藏品 */
(function () {
  var INK = "var(--card-ink)", GOLD = "var(--gold)", PAPER = "var(--card-paper)";
  function S(w) { return ' fill="none" stroke="' + INK + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"'; }
  function G(w) { return ' fill="none" stroke="' + GOLD + '" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" stroke-linejoin="round"'; }
  function star(cx, cy, r, n, inner) {
    n = n || 8; inner = inner || r * 0.42; var p = [];
    for (var i = 0; i < n * 2; i++) { var a = Math.PI * i / n - Math.PI / 2, rr = i % 2 ? inner : r; p.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1)); }
    return p.join(" ");
  }
  function rays(cx, cy, r1, r2, n, attrs) {
    var o = ""; for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n; o += '<line x1="' + (cx + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (cy + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (cy + r2 * Math.sin(a)).toFixed(1) + '"' + attrs + "/>"; }
    return o;
  }
  // 所有圖騰以 (0,0) 為中心，約 ±50 範圍
  var GL = {
    sun: function () { return '<circle r="22" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + "/>" + rays(0, 0, 28, 46, 16, S(1.6)) + '<circle r="5" fill="' + INK + '"/>'; },
    moon: function () { return '<path d="M12,-40 A40,40 0 1,0 12,40 A30,30 0 1,1 12,-40Z" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + "/>" + '<polygon points="' + star(28, -24, 7, 4, 2.5) + '" fill="' + GOLD + '"/>'; },
    star: function () { return '<polygon points="' + star(0, 0, 46, 8, 18) + '" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + "/>" + '<circle r="6"' + S(1.5) + "/>"; },
    infinity: function () { return '<path d="M0,0 C-14,-20 -42,-20 -42,0 C-42,20 -14,20 0,0 C14,-20 42,-20 42,0 C42,20 14,20 0,0Z"' + S(2.2) + "/>" + '<line x1="0" y1="18" x2="0" y2="48"' + G(3) + '/><circle cy="-30" r="4" fill="' + GOLD + '"/>'; },
    flower: function () { var o = ""; for (var i = 0; i < 6; i++) o += '<ellipse cx="0" cy="-22" rx="11" ry="22" transform="rotate(' + i * 60 + ')" fill="' + GOLD + '" fill-opacity=".18"' + S(1.6) + "/>"; return o + '<circle r="8" fill="' + GOLD + '"' + S(1.5) + "/>"; },
    crown: function () { return '<path d="M-40,20 L-44,-22 L-20,0 L0,-34 L20,0 L44,-22 L40,20Z" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + '/><line x1="-40" y1="32" x2="40" y2="32"' + S(2) + '/><circle cx="0" cy="-34" r="4" fill="' + INK + '"/><circle cx="-44" cy="-22" r="3" fill="' + INK + '"/><circle cx="44" cy="-22" r="3" fill="' + INK + '"/>'; },
    key: function () { return '<circle cx="0" cy="-26" r="16"' + S(2.2) + '/><circle cx="0" cy="-26" r="6"' + G(2) + '/><line x1="0" y1="-10" x2="0" y2="44"' + S(2.4) + '/><path d="M0,26 h14 M0,36 h10"' + S(2.4) + "/>"; },
    heart: function () { return '<path d="M0,36 C-50,4 -36,-36 0,-14 C36,-36 50,4 0,36Z" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + '/><path d="M-50,-34 L50,34"' + G(1.6) + '/><polygon points="44,30 52,36 42,38" fill="' + GOLD + '"/>'; },
    lion: function () { var o = ""; for (var i = 0; i < 14; i++) { var a = i * Math.PI / 7; o += '<path d="M' + (26 * Math.cos(a)).toFixed(1) + "," + (26 * Math.sin(a)).toFixed(1) + " Q" + (46 * Math.cos(a + .2)).toFixed(1) + "," + (46 * Math.sin(a + .2)).toFixed(1) + " " + (40 * Math.cos(a + .35)).toFixed(1) + "," + (40 * Math.sin(a + .35)).toFixed(1) + '"' + G(2) + "/>"; } return o + '<circle r="24" fill="' + GOLD + '" fill-opacity=".2"' + S(2) + '/><circle cx="-8" cy="-4" r="2.5" fill="' + INK + '"/><circle cx="8" cy="-4" r="2.5" fill="' + INK + '"/><path d="M-6,8 Q0,14 6,8"' + S(1.6) + "/>"; },
    lantern: function () { return '<path d="M-14,-30 h28 l6,12 v34 l-6,10 h-28 l-6,-10 v-34z" fill="' + GOLD + '" fill-opacity=".2"' + S(2) + '/><path d="M0,-30 v-14 M-8,-44 h16"' + S(2) + '/><polygon points="' + star(0, 4, 10, 6, 4) + '" fill="' + GOLD + '"/>' + rays(0, 4, 32, 44, 8, G(1.2)); },
    wheel: function () { return '<circle r="40"' + S(2.2) + '/><circle r="28"' + G(1.6) + '/><circle r="7" fill="' + GOLD + '"' + S(1.5) + "/>" + rays(0, 0, 7, 40, 8, S(1.6)); },
    scales: function () { return '<line x1="0" y1="-40" x2="0" y2="40"' + S(2.2) + '/><line x1="-36" y1="-26" x2="36" y2="-26"' + S(2.2) + '/><path d="M-36,-26 l-12,26 h24z M36,-26 l-12,26 h24z" fill="' + GOLD + '" fill-opacity=".25"' + S(1.6) + '/><path d="M-16,40 h32"' + S(2.2) + '/><circle cy="-44" r="4" fill="' + GOLD + '"/>'; },
    eye: function () { return '<polygon points="0,-44 46,34 -46,34" fill="' + GOLD + '" fill-opacity=".15"' + S(2) + '/><path d="M-24,10 Q0,-14 24,10 Q0,34 -24,10Z"' + S(1.8) + '/><circle cy="10" r="7" fill="' + INK + '"/>'; },
    moth: function () { return '<path d="M0,-20 C-20,-50 -52,-36 -46,-8 C-42,8 -20,6 0,0 C20,6 42,8 46,-8 C52,-36 20,-50 0,-20Z" fill="' + GOLD + '" fill-opacity=".22"' + S(1.8) + '/><path d="M0,0 C-16,10 -34,30 -18,40 C-8,44 -2,26 0,14 C2,26 8,44 18,40 C34,30 16,10 0,0Z"' + S(1.8) + '/><line x1="0" y1="-24" x2="0" y2="22"' + S(3) + '/><circle cx="-28" cy="-18" r="6"' + G(1.5) + '/><circle cx="28" cy="-18" r="6"' + G(1.5) + "/>"; },
    cup: function () { return '<path d="M-30,-34 h60 q0,40 -30,48 q-30,-8 -30,-48z" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + '/><path d="M0,14 v20 M-18,40 h36"' + S(2.2) + '/><path d="M-22,-24 h44"' + G(1.4) + "/>"; },
    chain: function () { return '<ellipse cx="-22" cy="0" rx="18" ry="11"' + S(2.2) + '/><ellipse cx="0" cy="0" rx="18" ry="11"' + G(2.2) + '/><ellipse cx="22" cy="0" rx="18" ry="11"' + S(2.2) + '/><polygon points="' + star(0, -36, 10, 5, 4) + '"' + S(1.6) + "/>"; },
    tower: function () { return '<path d="M-18,44 L-14,-26 h28 L18,44z" fill="' + GOLD + '" fill-opacity=".18"' + S(2) + '/><path d="M-18,-26 h36 v-10 h-8 v6 h-6 v-6 h-8 v6 h-6 v-6 h-8z"' + S(2) + '/><path d="M30,-50 L12,-20 L24,-18 L4,8"' + G(2.4) + '/><rect x="-5" y="-6" width="10" height="14"' + S(1.6) + "/>"; },
    wings: function () { var o = ""; for (var i = 0; i < 4; i++) { o += '<path d="M-6,' + (-10 + i * 9) + " Q" + (-30 - i * 4) + "," + (-34 + i * 10) + " " + (-50 + i * 4) + "," + (-20 + i * 12) + '"' + S(1.8) + '/><path d="M6,' + (-10 + i * 9) + " Q" + (30 + i * 4) + "," + (-34 + i * 10) + " " + (50 - i * 4) + "," + (-20 + i * 12) + '"' + S(1.8) + "/>"; } return o + '<path d="M0,-30 v58"' + G(3) + '/><circle cy="-36" r="5" fill="' + GOLD + '"/>'; },
    laurel: function () { var o = '<circle r="40"' + G(1.4) + "/>"; for (var i = 0; i < 9; i++) { var a = Math.PI * (0.62 + i * 0.1); o += '<ellipse cx="' + (40 * Math.cos(a)).toFixed(1) + '" cy="' + (40 * Math.sin(a)).toFixed(1) + '" rx="4" ry="9" transform="rotate(' + (a * 180 / Math.PI).toFixed(0) + " " + (40 * Math.cos(a)).toFixed(1) + " " + (40 * Math.sin(a)).toFixed(1) + ')"' + S(1.5) + '/><ellipse cx="' + (-40 * Math.cos(a)).toFixed(1) + '" cy="' + (40 * Math.sin(a)).toFixed(1) + '" rx="4" ry="9" transform="rotate(' + (180 - a * 180 / Math.PI).toFixed(0) + " " + (-40 * Math.cos(a)).toFixed(1) + " " + (40 * Math.sin(a)).toFixed(1) + ')"' + S(1.5) + "/>"; } return o + '<polygon points="' + star(0, 0, 16, 4, 6) + '" fill="' + GOLD + '"' + S(1.4) + "/>"; },
    // 收藏品額外圖騰
    fullmoon: function () { return '<circle r="38" fill="' + GOLD + '" fill-opacity=".3"' + S(2) + '/><circle cx="-12" cy="-8" r="7"' + S(1.3) + '/><circle cx="12" cy="12" r="5"' + S(1.3) + '/><circle cx="14" cy="-16" r="3"' + S(1.3) + "/>"; },
    fern: function () { var o = '<path d="M0,44 Q-4,0 6,-44"' + S(2) + "/>"; for (var i = 0; i < 7; i++) { var y = 34 - i * 11, w = 30 - i * 3.5; o += '<path d="M' + (-1 + i * .9) + "," + y + " q" + (-w) + "," + (-4) + " " + (-w) + "," + (-14) + '"' + S(1.6) + '/><path d="M' + (0 + i * .9) + "," + y + " q" + w + "," + (-4) + " " + w + "," + (-14) + '"' + S(1.6) + "/>"; } return o; },
    rose: function () { return '<path d="M0,-6 C-10,-30 14,-34 12,-14 C26,-20 26,4 8,6 C6,22 -18,18 -14,0 C-30,-6 -18,-26 0,-6Z" fill="' + GOLD + '" fill-opacity=".25"' + S(1.8) + '/><path d="M-2,-4 q6,-6 2,-10 M2,0 q-8,4 -6,-6"' + S(1.4) + '/><path d="M0,10 Q-4,30 2,48"' + S(2) + '/><path d="M0,28 q-18,-6 -22,4 q12,6 22,-4"' + S(1.5) + "/>"; },
    daisy: function () { var o = ""; for (var i = 0; i < 14; i++) o += '<ellipse cx="0" cy="-26" rx="6" ry="16" transform="rotate(' + (i * 360 / 14).toFixed(1) + ')"' + S(1.4) + "/>"; return o + '<circle r="10" fill="' + GOLD + '"' + S(1.4) + "/>"; },
    tarotcard: function () { return '<rect x="-26" y="-42" width="52" height="84" rx="4" fill="' + GOLD + '" fill-opacity=".15"' + S(2) + '/><rect x="-20" y="-36" width="40" height="72" rx="2"' + G(1.3) + '/><polygon points="' + star(0, 0, 14, 8, 6) + '"' + S(1.5) + "/>"; },
    clover: function () { var o = ""; for (var i = 0; i < 4; i++) o += '<path d="M0,0 C-22,-6 -24,-30 -10,-32 C-2,-34 0,-24 0,-20 C0,-24 2,-34 10,-32 C24,-30 22,-6 0,0Z" transform="rotate(' + (i * 90 + 45) + ')" fill="' + GOLD + '" fill-opacity=".22"' + S(1.6) + "/>"; return o + '<path d="M0,0 Q8,26 18,44"' + S(2) + "/>"; },
    comet: function () { return '<polygon points="' + star(20, -20, 14, 5, 6) + '" fill="' + GOLD + '"' + S(1.6) + '/><path d="M10,-10 Q-14,14 -44,40 M18,-4 Q-4,22 -30,44 M4,-16 Q-20,4 -46,22"' + S(1.6) + "/>"; },
    candle: function () { return '<rect x="-12" y="-8" width="24" height="46" rx="2" fill="' + GOLD + '" fill-opacity=".18"' + S(2) + '/><path d="M0,-8 v-6"' + S(1.6) + '/><path d="M0,-40 C-10,-26 -6,-16 0,-14 C6,-16 10,-26 0,-40Z" fill="' + GOLD + '"' + S(1.4) + '/><path d="M-24,40 h48"' + S(2) + "/>"; },
    constellation: function () { var pts = [[-36, 20], [-16, -6], [4, 6], [22, -24], [38, -8], [10, 32]]; var o = '<polyline points="' + pts.slice(0, 5).map(function (p) { return p.join(","); }).join(" ") + '"' + G(1.4) + '/><line x1="4" y1="6" x2="10" y2="32"' + G(1.4) + "/>"; pts.forEach(function (p, i) { o += '<polygon points="' + star(p[0], p[1], i === 3 ? 7 : 5, 4, 2) + '" fill="' + INK + '"/>'; }); return o; },
    mushroom: function () { return '<path d="M-38,0 C-38,-34 38,-34 38,0Z" fill="' + GOLD + '" fill-opacity=".25"' + S(2) + '/><path d="M-12,0 C-14,20 -12,36 -16,42 h32 C12,36 14,20 12,0"' + S(2) + '/><circle cx="-16" cy="-14" r="5"' + S(1.4) + '/><circle cx="12" cy="-20" r="4"' + S(1.4) + '/><circle cx="22" cy="-6" r="3"' + S(1.4) + "/>"; },
    lavender: function () { var o = '<path d="M0,46 Q2,10 0,-46"' + S(2) + '/><path d="M0,30 q-16,-10 -18,-30 M0,26 q14,-8 16,-26"' + S(1.5) + "/>"; for (var i = 0; i < 8; i++) { o += '<ellipse cx="-5" cy="' + (-42 + i * 7) + '" rx="4" ry="6" transform="rotate(-20 -5 ' + (-42 + i * 7) + ')" fill="' + GOLD + '" fill-opacity=".3"' + S(1.2) + '/><ellipse cx="5" cy="' + (-39 + i * 7) + '" rx="4" ry="6" transform="rotate(20 5 ' + (-39 + i * 7) + ')" fill="' + GOLD + '" fill-opacity=".3"' + S(1.2) + "/>"; } return o; },
    // 小阿爾克那花色
    wands: function () { return '<line x1="-8" y1="40" x2="8" y2="-40"' + S(3) + '/><path d="M2,-12 q12,-4 14,-14 q-12,0 -14,14 M-3,12 q-12,-4 -14,-14 q12,0 14,14"' + G(1.6) + "/>"; },
    cups: function () { return GL.cup(); },
    swords: function () { return '<line x1="0" y1="-46" x2="0" y2="26"' + S(2.4) + '/><path d="M0,-46 l-5,10 v62 h10 v-62z" fill="' + GOLD + '" fill-opacity=".2"' + S(1.4) + '/><line x1="-18" y1="26" x2="18" y2="26"' + S(3) + '/><line x1="0" y1="26" x2="0" y2="44"' + S(4) + "/>"; },
    pentacles: function () { return '<circle r="36" fill="' + GOLD + '" fill-opacity=".2"' + S(2) + '/><polygon points="' + (function () { var p = []; for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 4 * Math.PI / 5; p.push((26 * Math.cos(a)).toFixed(1) + "," + (26 * Math.sin(a)).toFixed(1)); } return p.join(" "); })() + '"' + S(1.6) + "/>"; }
  };
  function glyph(name, x, y, s) { return '<g transform="translate(' + x + "," + y + ") scale(" + (s || 1) + ')">' + (GL[name] || GL.star)() + "</g>"; }

  var PIPS = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1.2], [0, 0], [0, 1.2]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1.2], [1, -1.2], [-1, 0], [1, 0], [-1, 1.2], [1, 1.2]], 7: [[-1, -1.3], [1, -1.3], [0, -.65], [-1, 0], [1, 0], [-1, 1.3], [1, 1.3]], 8: [[-1, -1.4], [1, -1.4], [-1, -.47], [1, -.47], [-1, .47], [1, .47], [-1, 1.4], [1, 1.4]], 9: [[-1, -1.4], [1, -1.4], [-1, -.47], [1, -.47], [0, 0], [-1, .47], [1, .47], [-1, 1.4], [1, 1.4]], 10: [[-1, -1.5], [1, -1.5], [0, -1], [-1, -.5], [1, -.5], [-1, .5], [1, .5], [0, 1], [-1, 1.5], [1, 1.5]] };
  var COURT = { 11: "侍者", 12: "騎士", 13: "皇后", 14: "國王" };

  function cardFace(c) {
    var body = "";
    if (c.arcana === "major") {
      body = glyph(c.glyph, 100, 158, 1.35);
    } else if (c.rank <= 10) {
      var pts = PIPS[c.rank], sc = c.rank === 1 ? 1.25 : c.rank <= 4 ? .55 : .42;
      pts.forEach(function (p) { body += glyph(c.suit, 100 + p[0] * 38, 158 + p[1] * 62, sc); });
    } else {
      body = glyph(c.suit, 100, 178, .85);
      var top = c.rank === 14 || c.rank === 13 ? glyph("crown", 100, 100, c.rank === 14 ? .62 : .48) : c.rank === 12 ? glyph("wings", 100, 100, .55) : glyph("star", 100, 100, .4);
      body += top;
    }
    var label = c.arcana === "major" ? c.roman : (c.rank <= 10 ? String(c.rank === 1 ? "ACE" : c.rank) : c.en.split(" ")[0].toUpperCase());
    var stars = ""; for (var i = 0; i < 14; i++) { var x = 26 + (i * 53) % 150, y = 46 + (i * 37) % 230; stars += '<circle cx="' + x + '" cy="' + y + '" r="' + (i % 3 ? .9 : 1.5) + '" fill="' + GOLD + '" opacity=".55"/>'; }
    return '<svg class="tcard" viewBox="0 0 200 340" role="img" aria-label="' + c.zh + " " + c.en + '">' +
      '<rect x="1" y="1" width="198" height="338" rx="12" fill="' + PAPER + '" stroke="' + GOLD + '" stroke-width="2"/>' +
      '<rect x="10" y="10" width="180" height="320" rx="7" fill="none" stroke="' + INK + '" stroke-width="1.2"/>' +
      '<rect x="15" y="15" width="170" height="310" rx="5" fill="none" stroke="' + GOLD + '" stroke-width=".8" stroke-dasharray="2 3"/>' + stars +
      '<text x="100" y="42" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="17" font-weight="600" fill="' + INK + '" letter-spacing="2">' + label + "</text>" +
      '<path d="M70,50 h60" stroke="' + GOLD + '" stroke-width="1"/>' + body +
      '<path d="M30,282 h140" stroke="' + GOLD + '" stroke-width="1"/>' +
      '<text x="100" y="302" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="' + (c.en.length > 16 ? 12.5 : 15) + '" font-style="italic" fill="' + INK + '">' + c.en + "</text>" +
      '<text x="100" y="318" text-anchor="middle" font-family="Noto Serif TC, serif" font-size="11" fill="' + INK + '" opacity=".75">' + c.zh + "</text></svg>";
  }
  function cardBack() {
    return '<svg class="tcard" viewBox="0 0 200 340" aria-hidden="true">' +
      '<rect x="1" y="1" width="198" height="338" rx="12" fill="var(--back)" stroke="' + GOLD + '" stroke-width="2"/>' +
      '<rect x="12" y="12" width="176" height="316" rx="7" fill="none" stroke="' + GOLD + '" stroke-width="1"/>' +
      '<g transform="translate(100,170)"><circle r="54" fill="none" stroke="' + GOLD + '" stroke-width="1"/><circle r="40" fill="none" stroke="' + GOLD + '" stroke-width=".7" stroke-dasharray="2 4"/>' +
      '<polygon points="' + star(0, 0, 30, 8, 11) + '" fill="' + GOLD + '" opacity=".9"/>' + rays(0, 0, 60, 76, 24, ' stroke="' + GOLD + '" stroke-width=".8"') + "</g>" +
      '<path d="M100,44 a14,14 0 1,0 0.1,0 M100,296 a14,14 0 1,0 0.1,0" fill="none" stroke="' + GOLD + '" stroke-width=".9"/>' +
      '<path d="M92,30 A12,12 0 1,0 92,58 A9,9 0 1,1 92,30Z" fill="' + GOLD + '" opacity=".8"/><polygon points="' + star(100, 310, 8, 4, 3) + '" fill="' + GOLD + '"/></svg>';
  }
  function collectible(id, size) {
    var map = { star: "star", crescent: "moon", fullmoon: "fullmoon", fern: "fern", rose: "rose", daisy: "daisy", tarotcard: "tarotcard", key: "key", clover: "clover", comet: "comet", candle: "candle", constellation: "constellation", mushroom: "mushroom", moth: "moth", sun: "sun", lavender: "lavender" };
    return '<svg class="relic" viewBox="0 0 140 140" width="' + (size || 120) + '" height="' + (size || 120) + '" aria-hidden="true">' +
      '<circle cx="70" cy="70" r="66" fill="var(--card-paper)" stroke="' + GOLD + '" stroke-width="1.6"/><circle cx="70" cy="70" r="59" fill="none" stroke="' + INK + '" stroke-width=".8" stroke-dasharray="1.5 3.5"/>' +
      glyph(map[id] || "star", 70, 70, .95) + "</svg>";
  }
  window.RITUAL_ART = { cardFace: cardFace, cardBack: cardBack, collectible: collectible, glyph: glyph, starPts: star };
})();
