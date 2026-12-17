// How each prize is won (Mau, 16 dic 2026: «algunos por puntos, otros por centros, otros por objetos
// desbloqueables… igual para poses»). Every coat, accessory and pose has `by`:
//   { best: n }     your record reaches n
//   { centres: n }  the centres of all your games add up to n
//   { piece: k }    piece k is in your album (you landed on its centre)
//   { xbest: n }    your Experto record reaches n (17 dic 2026, Mau: the Experto-only prizes)
// A piece prize goes with a piece that fits it (the chef's hat with the recipe book, the wings with the balloons).
// No imports, so js/cover.js can use it: the piece's name comes from the caller (nameOf).
// P: { best, bestX, centres, pieces (Set), all }
export function got(key, by, P) {
  if (P.all) return true;
  if (by.best !== undefined) return P.best >= by.best;
  if (by.xbest !== undefined) return (P.bestX || 0) >= by.xbest;
  if (by.centres !== undefined) return P.centres >= by.centres;
  return P.pieces.has(by.piece);
}
// How far along: have / need (a piece is 0 or 1).
export function along(by, P) {
  if (by.best !== undefined) return { have: P.best, need: by.best };
  if (by.xbest !== undefined) return { have: P.bestX || 0, need: by.xbest };
  if (by.centres !== undefined) return { have: P.centres, need: by.centres };
  return { have: P.pieces.has(by.piece) ? 1 : 0, need: 1 };
}
const fmt = n => n.toLocaleString('es-MX');
// The line under a locked prize: «Récord 1,500 · llevas 820», «120 centros · llevas 47», «Tele de bulto: cae en su centro».
export function howLine(by, P, nameOf) {
  if (by.best !== undefined) return `Récord ${fmt(by.best)} · llevas ${fmt(P.best)}`;
  if (by.xbest !== undefined) return `Récord Experto ${fmt(by.xbest)} · llevas ${fmt(P.bestX || 0)}`;
  if (by.centres !== undefined) return `${fmt(by.centres)} centros · llevas ${fmt(P.shownCentres ?? P.centres)}`;
  return `${nameOf(by.piece)}: cae en su centro`;
}
// The end card's progress line: «Récord 820 de 1,500», «47 de 120 centros», «Estufa: cae en su centro».
export function cardLine(by, P, nameOf) {
  if (by.best !== undefined) return `Récord ${fmt(P.best)} de ${fmt(by.best)}`;
  if (by.xbest !== undefined) return `Récord Experto ${fmt(P.bestX || 0)} de ${fmt(by.xbest)}`;
  if (by.centres !== undefined) return `${fmt(P.centres)} de ${fmt(by.centres)} centros`;
  return `${nameOf(by.piece)}: cae en su centro`;
}

