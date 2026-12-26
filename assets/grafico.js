'use strict';
/* Lineas de ingresos y gastos por mes. meses: [{nombre, corto, ingresos, gastos}] con null donde no hay dato.
   alTocar(indice) se llama al tocar o deslizar sobre un mes. */
function dibujarGrafico(ancho, meses, elegido, alTocar) {
  const NS = 'http://www.w3.org/2000/svg';
  const alto = 230, izq = 46, der = 12, sup = 12, inf = 26;
  const nodo = (tag, at, texto) => {
    const n = document.createElementNS(NS, tag);
    Object.keys(at).forEach(k => n.setAttribute(k, at[k]));
    if (texto !== undefined) n.textContent = texto;
    return n;
  };
  const svg = nodo('svg', { class: 'trazo', width: ancho, height: alto, viewBox: '0 0 ' + ancho + ' ' + alto, role: 'img',
    'aria-label': 'Ingresos y gastos por mes. Los valores están en la tabla de abajo.' });
  const maximo = Math.max(100, ...meses.map(m => Math.max(m.ingresos || 0, m.gastos || 0))) / 100;
  // Escala con numeros redondos: 1, 2, 2.5 o 5 por una potencia de 10.
  const base = Math.pow(10, Math.floor(Math.log10(maximo / 4)));
  const paso = [1, 2, 2.5, 5, 10].map(f => f * base).find(p => p * 4 >= maximo);
  const x = i => izq + (ancho - izq - der) * (i + .5) / 12;
  const y = v => sup + (alto - sup - inf) * (1 - v / 100 / (paso * 4));
  const corto = v => paso * 4 >= 10000 ? (v / 1000).toLocaleString('es') + ' mil' : v.toLocaleString('es');

  for (let k = 0; k <= 4; k++) {
    const v = paso * k;
    svg.append(nodo('line', { x1: izq, x2: ancho - der, y1: y(v * 100), y2: y(v * 100), stroke: 'var(--linea)' }));
    svg.append(nodo('text', { x: izq - 6, y: y(v * 100) + 4, 'text-anchor': 'end' }, corto(v)));
  }
  meses.forEach((m, i) => svg.append(nodo('text', { x: x(i), y: alto - 6, 'text-anchor': 'middle' }, m.corto)));
  if (elegido >= 0) {
    svg.append(nodo('line', { x1: x(elegido), x2: x(elegido), y1: sup, y2: alto - inf, stroke: 'var(--suave)' }));
  }
  ['gastos', 'ingresos'].forEach(serie => {
    const color = serie === 'ingresos' ? 'var(--ingreso)' : 'var(--gasto)';
    const puntos = meses.map((m, i) => m[serie] === null ? null : [x(i), y(m[serie])]).filter(Boolean);
    svg.append(nodo('polyline', { points: puntos.map(p => p.join(',')).join(' '), fill: 'none', stroke: color,
      'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    puntos.forEach(p => svg.append(nodo('circle', { cx: p[0], cy: p[1], r: 4.5, fill: color, stroke: 'var(--tarjeta)', 'stroke-width': 2 })));
  });
  const tocar = e => {
    const px = (e.clientX - svg.getBoundingClientRect().left - izq) / (ancho - izq - der) * 12;
    const i = Math.max(0, Math.min(11, Math.floor(px)));
    if (meses[i].ingresos !== null && i !== elegido) alTocar(i);
  };
  svg.addEventListener('pointerdown', tocar);
  svg.addEventListener('pointermove', tocar);
  return svg;
}
