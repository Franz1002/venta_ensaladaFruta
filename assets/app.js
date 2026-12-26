'use strict';
/* La app completa. Guarda y lee con Celular.xxx() (ver MainActivity.java).
   Importes en centavos, dias como texto AAAA-MM-DD. */

const $ = id => document.getElementById(id);
const PASTELES = ['#FFC533', '#FF9F68', '#B5DB5A', '#FF9AA8', '#CDB6F2', '#8FDCC2'];
const COLORES = ['#1F5FBF', '#C62F3B', '#F08A24', '#F5C842', '#3E9B4F', '#1C9A9A', '#7A4FBF', '#E86AA6', '#8A5A3B', '#8C9590', '#1B2620', '#A5D65A'];

/* ---------- Construir elementos ---------- */
// Los textos entran como texto, nunca como HTML. css y aria son atajos para style y aria-label.
function el(tag, props, ...hijos) {
  const e = document.createElement(tag);
  Object.keys(props || {}).forEach(k => {
    if (k === 'css') e.style.cssText = props.css;
    else if (k === 'aria') e.setAttribute('aria-label', props.aria);
    else e[k] = props[k];
  });
  hijos.forEach(h => { if (h !== null && h !== undefined && h !== false) e.append(h); });
  return e;
}
function poner(caja, hijos) { caja.textContent = ''; caja.append(...hijos.filter(Boolean)); }
function icono(nombre) {
  const s = el('span', { className: 'ico' });
  s.innerHTML = '<svg aria-hidden="true"><use href="#i-' + nombre + '"/></svg>';
  return s;
}
const boton = (texto, accion, clase, ico) =>
  el('button', { className: 'accion ' + (clase || ''), onclick: accion }, ico && icono(ico), texto);
const tarjeta = (...h) => el('div', { className: 'tarjeta' }, ...h);
const titulo = t => el('h2', { textContent: t });
const nota = t => el('p', { className: 'nota', textContent: t });
function segmentos(opciones, valor, alCambiar) {
  return el('div', { className: 'seg' }, ...opciones.map(o =>
    el('button', { className: o[0] === valor ? 'on' : '', textContent: o[1], onclick: () => alCambiar(o[0]) })));
}
// Blanco o negro, lo que se lea mejor sobre el color.
function letraSobre(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= .04 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .22 ? '#1B2620' : '#FFFFFF';
}
const conColor = hex => 'background:' + hex + ';color:' + letraSobre(hex);

/* ---------- Dinero y fechas ---------- */
let moneda = Celular.leer('moneda') || 'Bs';
const dos = n => String(n).padStart(2, '0');
function plata(c) {
  const a = Math.abs(c);
  return (c < 0 ? '−' : '') + moneda + '\u00a0' + String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '.' + dos(a % 100);
}
// "12", "12.5" o "12,50" -> centavos. Devuelve 0 si no es un importe valido.
function aCentavos(t) {
  const m = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(t.trim());
  return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : 0;
}
const aDia = d => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
const deDia = s => new Date(Number(s.substr(0, 4)), Number(s.substr(5, 2)) - 1, Number(s.substr(8, 2)) || 1, 12);
const hoy = () => aDia(new Date());
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const escribir = (s, op) => deDia(s).toLocaleDateString('es', op).replace(',', '');
const diaCorto = s => escribir(s, { day: 'numeric', month: 'short' });
const nombreMes = s => escribir(s, { month: 'long' });
function diaLargo(s) {
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  const t = escribir(s, { weekday: 'long', day: 'numeric', month: 'long' }) + (s.substr(0, 4) === hoy().substr(0, 4) ? '' : ' de ' + s.substr(0, 4));
  return s === hoy() ? 'Hoy, ' + t : s === aDia(ayer) ? 'Ayer, ' + t : mayus(t);
}
const rangoMes = s => [s.substr(0, 7) + '-01', s.substr(0, 7) + '-31'];
// La semana va de domingo a sabado, porque el conteo se hace los sabados.
function rangoSemana(s) {
  const d = deDia(s);
  d.setDate(d.getDate() - d.getDay());
  return [aDia(d), sumarDias(aDia(d), 6)];
}
function sumarDias(s, n) { const d = deDia(s); d.setDate(d.getDate() + n); return aDia(d); }
const diasDeSemana = rango => [0, 1, 2, 3, 4, 5, 6].map(n => sumarDias(rango[0], n));
const textoSemana = rango => escribir(rango[0], rango[0].substr(0, 7) === rango[1].substr(0, 7) ? { day: 'numeric' } : { day: 'numeric', month: 'long' }) +
  ' al ' + escribir(rango[1], { day: 'numeric', month: 'long' });
const rangoAnio = s => [s.substr(0, 4) + '-01-01', s.substr(0, 4) + '-12-31'];
// tipo: 'date' o 'month'. Tocar la fila abre el calendario del celular.
function calendario(valor, texto, tipo, alCambiar, resaltar) {
  const tope = tipo === 'month' ? hoy().substr(0, 7) : hoy();
  return el('label', { className: 'fecha' + (resaltar ? ' otra' : '') }, icono('calendario'), el('b', { textContent: texto }),
    resaltar !== undefined && el('u', { textContent: 'Cambiar' }),
    el('input', { type: tipo, max: tope, value: valor, aria: 'Elegir fecha', onchange: e => {
      const v = e.target.value || tope;
      alCambiar(v > tope ? tope : v);
    } }));
}

/* ---------- Leer datos ---------- */
const total = lista => lista.reduce((t, x) => t + x.total, 0);
const fichas = tabla => JSON.parse(Celular.fichas(tabla));
const movimientos = (desde, hasta, proveedor) => JSON.parse(Celular.movimientos(desde, hasta, proveedor || 0));
function resumen(rango) {
  const r = JSON.parse(Celular.resumen(rango[0], rango[1]));
  r.ingresos = total(r.pagos);
  r.totalGastos = total(r.gastos);
  r.ganancia = r.ingresos - r.totalGastos;
  r.pago = p => total(r.pagos.filter(x => x.pago === p));
  return r;
}
const NEGOCIO = 'Snack Energía';
let productos = [], negocio = '', logo = '';
function cargar() {
  productos = JSON.parse(Celular.leer('productos') || 'null') || [
    { id: 1, nombre: 'Ensalada pequeña', precio: 0 },
    { id: 2, nombre: 'Ensalada mediana', precio: 0 },
    { id: 3, nombre: 'Ensalada grande', precio: 0 }];
  moneda = Celular.leer('moneda') || 'Bs';
  negocio = Celular.leer('negocio') || NEGOCIO;
  logo = Celular.leer('logo');
  if (!Celular.leer('ultimaCopia') && !Celular.leer('contarDesde')) Celular.guardar('contarDesde', hoy());
  document.documentElement.setAttribute('data-tema', Celular.leer('tema') || 'claro');
}
function marca() {
  if (logo) return el('img', { className: 'marca', src: logo, alt: '' });
  const s = el('span', { className: 'marca' });
  s.innerHTML = '<svg width="100%" height="100%" aria-hidden="true"><use href="#logo"/></svg>';
  return s;
}

// En la entrada va el logo completo. Si el negocio puso otra imagen u otro nombre, se usa lo suyo.
function marcaEntrada() {
  if (!logo && negocio === NEGOCIO) return [el('div', { className: 'placa' }, el('img', { src: 'logo.webp', alt: negocio }))];
  return [marca(), el('h1', { textContent: negocio })];
}

/* ---------- Registrar y anular ---------- */
// Si se anota un dia anterior, la hora de ahora no significa nada: queda vacia.
function horaPara(dia) { const d = new Date(); return dia === hoy() ? dos(d.getHours()) + ':' + dos(d.getMinutes()) : ''; }
// datos: {tipo, monto, pago, categoria, proveedor, nota, items}. Devuelve true si se guardo.
function registrar(datos) {
  let id;
  try {
    id = Celular.registrar(JSON.stringify(Object.assign({ dia: fecha(), hora: horaPara(fecha()) }, datos)));
  } catch (e) {
    avisar('No se pudo guardar. Revisa el espacio del celular.');
    return false;
  }
  avisar((datos.tipo === 'I' ? 'Ingreso guardado: ' : 'Gasto guardado: ') + plata(datos.monto), 'Deshacer', () => {
    Celular.anular(id, 'Deshecho al momento de guardar'); pintar(); avisar('Movimiento anulado');
  });
  return true;
}
const PAGOS = { efectivo: 'Efectivo', qr: 'QR' };
function filaMovimiento(m, conDia) {
  const items = JSON.parse(m.items);
  const que = m.tipo === 'G' ? m.nombre || 'Gasto' : items.length ? items.map(i => i.cant + ' × ' + i.nombre).join(', ') : 'Tienda en general';
  const detalle = [conDia ? diaCorto(m.dia) : '', m.hora, PAGOS[m.pago], m.nota].filter(Boolean).join(' · ');
  return el('div', { className: 'fila' + (m.anulado ? ' anulado' : '') },
    m.color && el('span', { className: 'punto', css: 'background:' + m.color }),
    el('span', { className: 'n' }, que, detalle && el('small', { textContent: detalle }),
      m.motivo && el('small', { className: 'motivo', textContent: 'Anulado: ' + m.motivo })),
    el('span', { className: 'm', textContent: (m.tipo === 'G' ? '−' : '') + plata(m.monto) }),
    m.anulado ? null : el('button', { className: 'chico', textContent: 'Anular', onclick: () => pedirMotivo(m, que) }));
}
const MOTIVOS = { I: ['Monto equivocado', 'Registro repetido', 'El cliente canceló'], G: ['Monto equivocado', 'Registro repetido', 'Se devolvió la compra'] };
function pedirMotivo(m, que) {
  const motivo = el('input', { maxLength: 80, placeholder: 'Elige uno o escríbelo' });
  const error = el('p', { className: 'error', hidden: true, textContent: 'Pon el motivo para poder anular.' });
  abrir(el('h3', { textContent: '¿Anular ' + que + ' por ' + plata(m.monto) + '?' }), nota('Deja de sumar en los reportes, pero queda en el historial con su motivo.'),
    el('div', { className: 'opciones' }, ...MOTIVOS[m.tipo].map(t => el('button', { textContent: t, onclick: () => { motivo.value = t; error.hidden = true; } }))),
    el('label', {}, 'Motivo', motivo), error,
    boton('Anular', () => {
      const t = motivo.value.trim();
      if (!t) { error.hidden = false; return; }
      Celular.anular(m.id, t); cerrar(); pintar();
    }, 'mal'), boton('Volver', cerrar, 'sec'));
}
function listaDelDia(tipo, texto) {
  const ms = movimientos(fecha(), fecha()).filter(m => m.tipo === tipo);
  if (!ms.length) return [];
  return [titulo(texto + ': ' + plata(ms.reduce((t, m) => t + (m.anulado ? 0 : m.monto), 0))),
    tarjeta(...ms.map(m => filaMovimiento(m)))];
}

/* ---------- Pantallas ---------- */
let ruta = { n: 'inicio' }, camino = [];
let elegida = null;                    // fecha elegida para registrar; null = hoy
const fecha = () => elegida || hoy();
const campoFecha = () => calendario(fecha(), diaLargo(fecha()), 'date', v => { elegida = v === hoy() ? null : v; pintar(); }, fecha() !== hoy());
let carrito = {};                      // id de producto -> cantidad
let semanaElegida = null;              // un dia de la semana que se esta anotando; null = esta semana
let semanaEscrita = {};                // 'AAAA-MM-DD efectivo' -> texto; se conserva al cambiar de pantalla
let montoEscrito = '', detalleEscrito = '';   // lo que se esta escribiendo sobrevive a un cambio de fecha
let periodo = { tipo: 'semana', dia: hoy() };
let tipoReporte = 'semana';            // el que se eligio arriba; entrar al detalle de un dia no lo cambia
let anioGrafico = '', mesTocado = -1;

const PANTALLAS = {
  inicio: { titulo: () => negocio, menu: 'inicio', cuerpo: () => {
    const semana = rangoSemana(hoy()), r = resumen(semana);
    const acceso = (n, ico, nombre, detalle) => el('button', { onclick: () => ir(n) }, icono(ico), el('b', { textContent: nombre }), el('small', { textContent: detalle }));
    return [avisoCopia(),
      el('div', { className: 'balance' }, el('small', { textContent: 'Balance de esta semana, ' + textoSemana(semana) }), el('div', { className: 'cifra', textContent: plata(r.ganancia) }),
        el('div', { className: 'dos' },
          el('div', {}, el('small', { textContent: 'Ingresos' }), el('b', { textContent: plata(r.ingresos) })),
          el('div', {}, el('small', { textContent: 'Gastos' }), el('b', { textContent: plata(r.totalGastos) })))),
      titulo('Accesos rápidos'),
      el('div', { className: 'accesos' },
        acceso('ingresos', 'sube', 'Ingresos', 'Registrar ventas'), acceso('gastos', 'recibo', 'Gastos', 'Registrar compras'),
        acceso('proveedores', 'proveedores', 'Proveedores', 'Control de proveedores'), acceso('reportes', 'reportes', 'Reportes', 'Ver ganancias'),
        acceso('graficos', 'grafico', 'Gráficos', 'Meses altos y bajos'), usaProductos() && acceso('productos', 'productos', 'Productos', 'Menú y precios'))];
  } },

  ingresos: { titulo: () => 'Ingresos', menu: 'ingresos', cuerpo: () => {
    const modo = modoIngreso(), modos = modosIngreso();
    const elegir = segmentos(modos, modo, v => { Celular.guardar('modoIngreso', v); pintar(); });
    if (modo === 'semana') return [elegir, ...formularioSemana()];
    return [elegir, campoFecha(),
      ...(modo === 'dia' ? formularioGeneral() : [grilla()]),
      ...listaDelDia('I', 'Ingresos de este día')];
  }, pie: () => modoIngreso() === 'producto' ? cuentaProductos() : [] },

  gastos: { titulo: () => 'Gastos', menu: 'gastos', cuerpo: () => {
    const cats = fichas('categorias'), mes = resumen(rangoMes(fecha())).gastos;
    const fila = c => {
      const g = mes.find(x => x.categoria === c.id && !x.proveedor);
      const estado = c.fijo
        ? (g ? 'Pagado el ' + diaCorto(g.ultimo) + ' · ' + plata(g.total) : 'Sin pago en ' + nombreMes(fecha()))
        : (g ? plata(g.total) + ' en ' + nombreMes(fecha()) : 'Sin compras en ' + nombreMes(fecha()));
      return el('div', { className: 'fila' },
        el('button', { className: 'n dos', css: 'display:flex;align-items:center;min-height:44px', onclick: () => registrarGasto(c) },
          el('span', { className: 'punto', css: 'flex:none;background:' + c.color }), el('span', {}, c.nombre, el('small', { textContent: estado }))),
        el('button', { className: 'chico', css: 'color:var(--suave)', aria: 'Editar ' + c.nombre, onclick: () => editarCategoria(c) }, icono('editar')));
    };
    const grupo = (texto, fijo) => { const l = cats.filter(c => !!c.fijo === fijo); return l.length ? [titulo(texto), tarjeta(...l.map(fila))] : []; };
    return [campoFecha(), nota('Toca un gasto para anotar cuánto pagaste.'),
      ...grupo('Gastos fijos', true), ...grupo('Gastos operativos (variables)', false),
      boton('Agregar tipo de gasto', () => editarCategoria(null), 'sec'),
      titulo('¿Le compraste a un proveedor?'),
      tarjeta(el('button', { className: 'fila', onclick: () => ir('proveedores') }, icono('proveedores'),
        el('span', { className: 'n' }, 'Ir a Proveedores', el('small', { textContent: 'Anótalo solo ahí. Se suma a los gastos automáticamente.' })))),
      ...listaDelDia('G', 'Gastos de este día')];
  } },

  proveedores: { titulo: () => 'Proveedores', menu: 'otros', cuerpo: () => {
    const de = r => { const t = {}; r.gastos.forEach(g => { if (g.proveedor) t[g.proveedor] = g.total; }); return t; };
    const mes = de(resumen(rangoMes(hoy()))), anio = de(resumen(rangoAnio(hoy())));
    const suma = t => Object.keys(t).reduce((s, k) => s + t[k], 0);
    const ps = fichas('proveedores');
    return [
      el('div', { className: 'tarjeta resumen' }, el('div', { className: 'dos', css: 'margin:0' },
        el('div', {}, el('span', { className: 'suave', textContent: 'Invertido en ' + nombreMes(hoy()) }), el('b', { textContent: plata(suma(mes)) })),
        el('div', {}, el('span', { className: 'suave', textContent: 'Invertido en ' + hoy().substr(0, 4) }), el('b', { textContent: plata(suma(anio)) })))),
      ...ps.map(p => el('button', { className: 'prov', css: 'border-color:' + p.color, onclick: () => ir('proveedor', { id: p.id }) }, logoDe(p),
        el('span', { className: 'n' }, el('b', { textContent: p.nombre }), p.telefono && el('small', { textContent: p.telefono }),
          el('small', { textContent: 'Este mes: ' + plata(mes[p.id] || 0) }), el('small', { textContent: 'Este año: ' + plata(anio[p.id] || 0) })))),
      boton('Agregar proveedor', () => editarProveedor(null))];
  } },

  proveedor: { titulo: r => (fichas('proveedores').find(p => p.id === r.id) || {}).nombre || 'Proveedor', menu: 'otros', cuerpo: r => {
    const p = fichas('proveedores').find(x => x.id === r.id);
    if (!p) return [nota('Este proveedor fue eliminado.')];
    const anio = r.anio || hoy().substr(0, 4);
    const ms = movimientos(anio + '-01-01', anio + '-12-31', p.id);
    const suma = desde => ms.reduce((t, m) => t + (!m.anulado && m.dia.indexOf(desde) === 0 ? m.monto : 0), 0);
    const f = formularioGasto({ proveedor: p.id });
    return [
      el('div', { className: 'prov', css: 'margin:0 0 10px;border-color:' + p.color }, logoDe(p, 'xl'),
        el('div', { className: 'n' }, el('b', { textContent: p.nombre }), el('small', { textContent: p.telefono || 'Sin teléfono' }),
          el('div', { className: 'dos', css: 'margin-top:4px' },
            p.telefono && el('button', { css: 'min-height:44px;padding:0;color:var(--acento);font-weight:700', textContent: 'Llamar', onclick: () => Celular.llamar(p.telefono) }),
            el('button', { css: 'min-height:44px;padding:0;color:var(--acento);font-weight:700', textContent: 'Editar', onclick: () => editarProveedor(p) })))),
      campoFecha(), ...f,
      titulo('Cuánto se invirtió'),
      flechas(anio, null, anio < hoy().substr(0, 4), n => { r.anio = String(Number(anio) + n); pintar(); }),
      el('div', { className: 'tarjeta resumen', css: 'margin-top:10px' }, el('div', { className: 'dos', css: 'margin:0' },
        anio === hoy().substr(0, 4) && el('div', {}, el('span', { className: 'suave', textContent: mayus(nombreMes(hoy())) }), el('b', { textContent: plata(suma(hoy().substr(0, 7))) })),
        el('div', {}, el('span', { className: 'suave', textContent: 'Todo ' + anio }), el('b', { textContent: plata(suma(anio)) })))),
      ms.length ? tarjeta(...ms.map(m => filaMovimiento(Object.assign({}, m, { color: '' }), true))) : nota('Sin compras en ' + anio + '.')];
  } },

  reportes: { titulo: () => 'Reportes y ganancias', menu: 'reportes', cuerpo: cuerpoReporte },

  graficos: { titulo: () => 'Gráficos', menu: 'otros', cuerpo: cuerpoGraficos },

  productos: { titulo: () => 'Productos', menu: 'otros', cuerpo: () => [
    productos.length ? tarjeta(...productos.map(p => el('button', { className: 'fila', onclick: () => editarProducto(p) },
      el('span', { className: 'n', textContent: p.nombre }), el('span', { className: 'm', textContent: p.precio ? plata(p.precio) : 'Sin precio' }))))
      : nota('Todavía no hay productos.'),
    boton('Agregar producto', () => editarProducto(null))] },

  otros: { titulo: () => 'Otros', menu: 'otros', cuerpo: () => {
    const fila = (ico, texto, detalle, accion) => el('button', { className: 'fila', onclick: accion }, icono(ico),
      el('span', { className: 'n' }, texto, detalle && el('small', { textContent: detalle })));
    const oscuro = Celular.leer('tema') === 'oscuro', ultima = Celular.leer('ultimaCopia');
    return [
      tarjeta(fila('proveedores', 'Proveedores', '', () => ir('proveedores')), fila('grafico', 'Gráficos', '', () => ir('graficos')),
        usaProductos() && fila('productos', 'Productos y precios', '', () => ir('productos'))),
      titulo('Copia de seguridad'),
      tarjeta(fila('copia', 'Guardar copia', ultima ? 'Última: ' + diaLargo(ultima) : 'Todavía no hiciste ninguna', guardarCopia),
        fila('restaurar', 'Restaurar una copia', 'Para pasar todo a otro celular', restaurarCopia)),
      nota('Los datos están solo en este celular. Guarda una copia cada semana y pásala a Drive o a la computadora.'),
      titulo('Ajustes'),
      tarjeta(fila('tienda', 'Nombre y logo', negocio, editarNegocio), fila('moneda', 'Moneda', moneda, editarMoneda),
        fila('productos', 'Vender por producto', usaProductos() ? 'Encendido: se elige del menú' : 'Apagado: solo se anota el monto', () => {
          Celular.guardar('usarProductos', usaProductos() ? '' : 'si'); pintar();
        }),
        fila(oscuro ? 'sol' : 'luna', oscuro ? 'Usar modo claro' : 'Usar modo oscuro', '', cambiarTema),
        fila('candado', 'Cambiar contraseña', '', cambiarClave), fila('candado', 'Bloquear ahora', '', mostrarEntrada)),
      titulo('Empezar de cero'),
      tarjeta(fila('borrar', 'Borrar ingresos y gastos', 'Quedan productos, proveedores y ajustes', borrarMovimientos))];
  } }
};
const MENU = [['inicio', 'Inicio'], ['ingresos', 'Ingresos'], ['gastos', 'Gastos'], ['reportes', 'Reportes'], ['otros', 'Otros']];

function pintar() {
  const p = PANTALLAS[ruta.n], enInicio = ruta.n === 'inicio', oscuro = Celular.leer('tema') === 'oscuro';
  poner($('cabeza'), [
    enInicio ? marca() : el('button', { className: 'volver', aria: 'Volver', onclick: atras }, icono('atras')),
    el('h1', { textContent: p.titulo(ruta) }),
    enInicio ? el('button', { aria: oscuro ? 'Usar modo claro' : 'Usar modo oscuro', onclick: cambiarTema }, icono(oscuro ? 'sol' : 'luna'))
      : el('button', { textContent: 'Inicio', onclick: () => ir('inicio') })]);
  const alto = $('cuerpo').scrollTop;
  poner($('cuerpo'), p.cuerpo(ruta));
  $('cuerpo').scrollTop = alto;
  const pie = p.pie ? p.pie() : [];
  $('pie').hidden = !pie.length;
  poner($('pie'), pie);
  poner($('menu'), MENU.map(m => el('button', { className: p.menu === m[0] ? 'on' : '', onclick: () => ir(m[0]) }, icono(m[0]), m[1])));
}
function ir(n, datos) {
  if (n === 'inicio') camino = [];
  else if (ruta.n !== n) camino.push(ruta);
  ruta = Object.assign({ n: n }, datos);
  entrar();
}
function entrar() {
  elegida = null; semanaElegida = null; montoEscrito = ''; detalleEscrito = ''; mesTocado = -1; anioGrafico = hoy().substr(0, 4);
  if (ruta.n === 'reportes') periodo = ruta.dia ? { tipo: 'dia', dia: ruta.dia } : { tipo: tipoReporte, dia: hoy() };
  $('aviso').hidden = true;
  pintar();
  $('cuerpo').scrollTop = 0;
}
// Boton "atras" del celular: true si la pantalla lo atendio.
function atras() {
  if (!$('entrada').hidden) return false;
  if (!$('capa').hidden) { cerrar(); return true; }
  if (ruta.n === 'inicio') return false;
  ruta = camino.pop() || { n: 'inicio' };
  entrar();
  return true;
}

/* ---------- Ingresos ---------- */
// El menu de productos esta apagado hasta que el negocio lo necesite (Otros, Ajustes).
const usaProductos = () => Celular.leer('usarProductos') === 'si';
const modosIngreso = () => [['semana', 'Toda la semana'], ['dia', 'Un día']].concat(usaProductos() ? [['producto', 'Por producto']] : []);
function modoIngreso() {
  const m = Celular.leer('modoIngreso'), modos = modosIngreso();
  return modos.some(x => x[0] === m) ? m : modos[0][0];
}
const botonesCobro = accion => el('div', { className: 'dos' }, boton('Efectivo', () => accion('efectivo')), boton('QR', () => accion('qr')));
function formularioGeneral() {
  const monto = el('input', { className: 'grande', inputMode: 'decimal', placeholder: '0.00', value: montoEscrito, oninput: e => { montoEscrito = e.target.value; } });
  const error = el('p', { className: 'error', hidden: true, textContent: 'Escribe un monto mayor a 0, por ejemplo 150 o 12.50' });
  return [el('label', {}, 'Tienda en general, monto en ' + moneda, monto), error,
    nota('¿Cómo pagaron? Toca una opción para guardar.'),
    botonesCobro(pago => {
      const c = aCentavos(monto.value);
      if (!c) { error.hidden = false; monto.focus(); return; }
      if (registrar({ tipo: 'I', monto: c, pago: pago })) { montoEscrito = ''; pintar(); }
    })];
}
// Un renglon por dia, con efectivo y QR, para anotar toda la semana de una vez.
function formularioSemana() {
  const rango = rangoSemana(semanaElegida || hoy()), dias = diasDeSemana(rango).filter(d => d <= hoy());
  const anotado = {};
  movimientos(rango[0], rango[1]).forEach(m => { if (m.tipo === 'I' && !m.anulado) anotado[m.dia] = (anotado[m.dia] || 0) + m.monto; });
  const nombreDia = d => escribir(d, { weekday: 'long', day: 'numeric' });
  const suma = el('span'), error = el('p', { className: 'error', hidden: true });
  const campos = [];
  dias.forEach(d => ['efectivo', 'qr'].forEach(pago => {
    const clave = d + ' ' + pago;
    const campo = el('input', { inputMode: 'decimal', placeholder: '0', value: semanaEscrita[clave] || '', aria: PAGOS[pago] + ' del ' + nombreDia(d),
      oninput: () => { semanaEscrita[clave] = campo.value; error.hidden = true; sumar(); },
      onkeydown: e => { if (e.key === 'Enter') { const s = campos[campos.findIndex(c => c.campo === campo) + 1]; if (s) s.campo.focus(); else campo.blur(); } } });
    campos.push({ dia: d, pago: pago, clave: clave, campo: campo });
  }));
  const sumar = () => { suma.textContent = plata(campos.reduce((t, c) => t + aCentavos(c.campo.value), 0)); };
  sumar();
  const vacio = t => /^0*([.,]0*)?$/.test(t.trim());       // un 0 es un dia sin ventas
  const guardar = () => {
    const llenos = campos.filter(c => !vacio(c.campo.value)), malo = llenos.find(c => !aCentavos(c.campo.value));
    if (malo || !llenos.length) {
      fallo(error, malo ? 'Revisa el monto en ' + PAGOS[malo.pago] + ' del ' + nombreDia(malo.dia) + '. Usa solo números, por ejemplo 350 o 120.50' : 'Escribe al menos un monto.');
      if (malo) malo.campo.focus();
      return;
    }
    const lista = llenos.map(c => ({ tipo: 'I', dia: c.dia, hora: horaPara(c.dia), monto: aCentavos(c.campo.value), pago: c.pago }));
    const anotar = () => {
      let ids;
      try { ids = JSON.parse(Celular.registrarVarios(JSON.stringify(lista))); } catch (e) { avisar('No se pudo guardar. Revisa el espacio del celular.'); return; }
      campos.forEach(c => { delete semanaEscrita[c.clave]; });
      pintar();
      avisar('Ingresos guardados: ' + plata(lista.reduce((t, m) => t + m.monto, 0)), 'Deshacer', () => {
        ids.forEach(id => Celular.anular(id, 'Deshecho al momento de guardar')); pintar(); avisar('Movimientos anulados');
      });
    };
    const repetidos = dias.filter(d => anotado[d] && lista.some(m => m.dia === d));
    if (!repetidos.length) { anotar(); return; }
    confirmar('Ya habías anotado ' + repetidos.map(d => 'el ' + nombreDia(d) + ' (' + plata(anotado[d]) + ')').join(', ') + '. ¿Sumar también lo nuevo?', 'Sí, sumar', anotar);
  };
  return [
    flechas('', calendario(semanaElegida || hoy(), mayus(textoSemana(rango)), 'date', v => { semanaElegida = v; pintar(); }), rango[1] < hoy(),
      n => { semanaElegida = sumarDias(rango[0], 7 * n); pintar(); }),
    el('div', { className: 'tarjeta semana' },
      el('div', { className: 'renglon titulos' }, el('span'), el('b', { textContent: 'Efectivo' }), el('b', { textContent: 'QR' })),
      ...dias.map(d => el('div', { className: 'renglon' },
        el('button', { disabled: !anotado[d], onclick: () => ir('reportes', { dia: d }) }, mayus(nombreDia(d)), anotado[d] && el('small', { textContent: 'Anotado ' + plata(anotado[d]) })),
        ...campos.filter(c => c.dia === d).map(c => c.campo)))),
    el('div', { className: 'cuenta', css: 'padding:12px 4px 0' }, el('span', { textContent: 'Por guardar' }), suma), error,
    boton('Guardar ingresos', guardar),
    nota('Deja vacíos los días sin ventas. Toca un día ya anotado para ver el detalle o anularlo.')];
}
const lineas = () => productos.filter(p => carrito[p.id]).map(p => ({ id: p.id, nombre: p.nombre, precio: p.precio, cant: carrito[p.id] }));
function cambiar(id, n) {
  carrito[id] = (carrito[id] || 0) + n;
  if (carrito[id] <= 0) delete carrito[id];
  $('aviso').hidden = true;
  pintar();
}
function grilla() {
  if (!productos.length) return nota('Agrega tus productos en Otros, Productos y precios.');
  return el('div', { className: 'grilla' }, ...productos.map((p, i) => el('button', {
    className: 'prod' + (p.precio ? '' : ' sin'), css: 'background:' + PASTELES[i % PASTELES.length],
    onclick: () => p.precio ? cambiar(p.id, 1) : editarProducto(p) },
    el('span', { textContent: p.nombre }), el('b', { textContent: p.precio ? plata(p.precio) : 'Poner precio' }),
    carrito[p.id] && el('i', { textContent: carrito[p.id] }))));
}
function cuentaProductos() {
  const ls = lineas();
  if (!ls.length) return [];
  const suma = ls.reduce((t, l) => t + l.precio * l.cant, 0);
  return [
    el('div', { className: 'lineas' }, ...ls.map(l => el('div', { className: 'fila' }, el('span', { className: 'n', textContent: l.nombre }),
      el('button', { className: 'mas', textContent: '−', aria: 'Quitar uno', onclick: () => cambiar(l.id, -1) }),
      el('span', { className: 'cant', textContent: l.cant }),
      el('button', { className: 'mas', textContent: '+', aria: 'Agregar uno', onclick: () => cambiar(l.id, 1) }),
      el('span', { className: 'm', textContent: plata(l.precio * l.cant) })))),
    el('div', { className: 'cuenta' }, el('span', { textContent: 'Cobrar' }), el('span', { textContent: plata(suma) })),
    botonesCobro(pago => {
      const items = ls.map(l => ({ nombre: l.nombre, precio: l.precio, cant: l.cant }));
      if (registrar({ tipo: 'I', monto: suma, pago: pago, items: JSON.stringify(items) })) { carrito = {}; pintar(); }
    })];
}

/* ---------- Gastos ---------- */
// destino: {categoria: id} o {proveedor: id}
function formularioGasto(destino, alGuardar) {
  const monto = el('input', { className: 'grande', inputMode: 'decimal', placeholder: '0.00', value: montoEscrito, oninput: e => { montoEscrito = e.target.value; } });
  const detalle = el('input', { maxLength: 80, placeholder: 'Opcional', value: detalleEscrito, oninput: e => { detalleEscrito = e.target.value; } });
  const error = el('p', { className: 'error', hidden: true, textContent: 'Escribe un monto mayor a 0, por ejemplo 150 o 12.50' });
  return [el('label', {}, 'Monto en ' + moneda, monto), el('label', {}, 'Detalle', detalle), error,
    boton('Guardar gasto', () => {
      const c = aCentavos(monto.value);
      if (!c) { error.hidden = false; monto.focus(); return; }
      if (registrar(Object.assign({ tipo: 'G', monto: c, nota: detalle.value.trim() }, destino))) { montoEscrito = ''; detalleEscrito = ''; if (alGuardar) alGuardar(); pintar(); }
    })];
}
function registrarGasto(c) {
  montoEscrito = ''; detalleEscrito = '';
  abrir(el('h3', { textContent: c.nombre }), nota(diaLargo(fecha())), ...formularioGasto({ categoria: c.id }, cerrar));
  $('ventana').querySelector('input').focus();
}
function elegirColor(actual, alElegir) {
  const caja = el('div', { className: 'colores' });
  const dibujar = c => {
    poner(caja, COLORES.map((h, i) => el('button', { css: conColor(h), textContent: h === c ? '✓' : '', aria: 'Color ' + (i + 1), onclick: () => { alElegir(h); dibujar(h); } })));
  };
  dibujar(actual);
  return caja;
}
function ficha(tabla, texto, campos, datos, quitar) {
  const error = el('p', { className: 'error', hidden: true, textContent: 'Escribe el nombre.' });
  abrir(el('h3', { textContent: texto }), ...campos, error,
    boton('Guardar', () => {
      if (!datos().nombre) { error.hidden = false; return; }
      Celular.guardarFicha(tabla, JSON.stringify(datos())); cerrar(); pintar();
    }),
    quitar && boton('Eliminar', () => confirmar('¿Eliminar ' + quitar.nombre + '? Lo ya registrado se conserva en los reportes.', 'Eliminar', () => {
      Celular.quitarFicha(tabla, quitar.id);
      if (ruta.n === 'proveedor') atras(); else pintar();
    }), 'sec'));
}
function editarCategoria(c) {
  const nombre = el('input', { value: c ? c.nombre : '', maxLength: 40 });
  let color = c ? c.color : COLORES[0], fijo = c ? c.fijo : 0;
  const tipo = el('div');
  const dibujar = () => poner(tipo, [segmentos([[0, 'Variable'], [1, 'Fijo, cada mes']], fijo, v => { fijo = v; dibujar(); })]);
  dibujar();
  ficha('categorias', c ? 'Editar gasto' : 'Nuevo tipo de gasto',
    [el('label', {}, 'Nombre', nombre), tipo, el('label', { textContent: 'Color en los reportes' }), elegirColor(color, h => { color = h; })],
    () => ({ id: c ? c.id : 0, nombre: nombre.value.trim(), color: color, fijo: fijo }), c);
}

/* ---------- Proveedores ---------- */
function logoDe(p, clase) {
  const k = 'logo ' + (clase || '');
  return p.logo ? el('img', { className: k, src: p.logo, alt: '' }) : el('span', { className: k, css: conColor(p.color), textContent: p.nombre.charAt(0).toUpperCase() });
}
// Boton que abre la galeria. Achica la foto a 256 px para que la app siga liviana.
function elegirImagen(actual, alElegir) {
  const vista = el('span');
  const mostrar = src => poner(vista, [src ? el('img', { className: 'logo', src: src, alt: '' }) : el('span', { className: 'logo', css: 'background:var(--linea)' }, icono('imagen'))]);
  const archivo = el('input', { type: 'file', accept: 'image/*', onchange: () => {
    if (!archivo.files[0]) return;
    const lector = new FileReader();
    lector.onload = () => {
      const img = new Image();
      img.onload = () => {
        const e = Math.min(1, 256 / Math.max(img.width, img.height));
        const c = el('canvas', { width: Math.max(1, Math.round(img.width * e)), height: Math.max(1, Math.round(img.height * e)) });
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        const src = c.toDataURL('image/jpeg', .88);
        mostrar(src); alElegir(src);
      };
      img.onerror = () => avisar('No se pudo abrir esa imagen. Prueba con otra.');
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo.files[0]);
  } });
  mostrar(actual);
  return el('div', { className: 'elegir' }, vista, archivo, boton('Elegir imagen', () => { archivo.value = ''; archivo.click(); }, 'sec'));
}
function editarProveedor(p) {
  const nombre = el('input', { value: p ? p.nombre : '', maxLength: 40 });
  const telefono = el('input', { type: 'tel', value: p ? p.telefono : '', maxLength: 20 });
  let color = p ? p.color : COLORES[4], imagen = p ? p.logo : '';
  ficha('proveedores', p ? 'Editar proveedor' : 'Nuevo proveedor',
    [elegirImagen(imagen, s => { imagen = s; }), el('label', {}, 'Nombre del proveedor', nombre), el('label', {}, 'Número de teléfono', telefono),
      el('label', { textContent: 'Color en los reportes' }), elegirColor(color, h => { color = h; })],
    () => ({ id: p ? p.id : 0, nombre: nombre.value.trim(), telefono: telefono.value.trim(), color: color, logo: imagen }), p);
}

/* ---------- Reportes ---------- */
// Flechas para cambiar de periodo. cal: calendario para elegir directo; si es null se muestra el texto.
function flechas(texto, cal, haySiguiente, mover) {
  return el('div', { className: 'periodo' }, el('button', { textContent: '‹', aria: 'Anterior', onclick: () => mover(-1) }),
    cal || el('div', { className: 'fecha' }, el('b', { textContent: texto })),
    el('button', { textContent: '›', aria: 'Siguiente', disabled: !haySiguiente, onclick: () => mover(1) }));
}
const cuantos = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
function cuerpoReporte() {
  const { tipo, dia } = periodo, rango = { dia: [dia, dia], semana: rangoSemana(dia), mes: rangoMes(dia), anio: rangoAnio(dia) }[tipo];
  const nombre = { dia: diaLargo(dia), semana: 'Semana del ' + textoSemana(rango), mes: mayus(escribir(dia, { month: 'long', year: 'numeric' })), anio: dia.substr(0, 4) }[tipo];
  const r = resumen(rango);
  const mover = n => {
    const d = deDia(dia);
    if (tipo === 'dia' || tipo === 'semana') d.setDate(d.getDate() + n * (tipo === 'dia' ? 1 : 7));
    else { d.setDate(1); d.setMonth(d.getMonth() + n * (tipo === 'mes' ? 1 : 12)); }
    periodo.dia = aDia(d); pintar();
  };
  const elegir = v => { periodo.dia = v.length === 7 ? v + '-01' : v; pintar(); };
  const cal = tipo === 'dia' || tipo === 'semana' ? calendario(dia, nombre, 'date', elegir) : tipo === 'mes' ? calendario(dia.substr(0, 7), nombre, 'month', elegir) : null;
  const ventas = r.productos.slice().sort((a, b) => b.total - a.total).map(p => [p.cant + ' × ' + p.nombre, p.total]);
  if (r.general) ventas.push(['Tienda en general', r.general]);
  const sinPago = r.pago('');
  const partes = [['Efectivo', r.pago('efectivo')], ['QR', r.pago('qr')]].concat(sinPago ? [['Sin especificar', sinPago]] : []);

  let movs = tipo === 'dia' ? movimientos(dia, dia) : JSON.parse(Celular.agrupado(rango[0], rango[1], tipo === 'anio' ? 7 : 10)).reverse();
  // En la semana salen todos los dias en orden, para notar si falta anotar alguno.
  if (tipo === 'semana' && movs.length) {
    movs = diasDeSemana(rango).filter(d => d <= hoy()).map(d => movs.find(m => m.periodo === d) || { periodo: d, ingresos: 0, gastos: 0, vacio: true });
  }
  const nombreDia = d => mayus(escribir(d, { weekday: 'long', day: 'numeric' }));
  const detalle = tipo === 'semana' ? movs.filter(m => m.ingresos).map(m => [nombreDia(m.periodo), m.ingresos]) : r.productos.length ? ventas : [];

  const nombreCompleto = tipo === 'dia' ? mayus(escribir(dia, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : nombre;
  const bloque = (t, suma, filas) => ['', '*' + t + ': ' + plata(suma) + '*'].concat(filas.map(f => f[0] + ': ' + plata(f[1])));
  const texto = ['*' + negocio + '*', nombreCompleto].concat(
    bloque('Ingresos', r.ingresos, detalle), r.ingresos ? ['', 'Forma de pago'].concat(partes.map(p => p[0] + ': ' + plata(p[1]))) : [],
    bloque('Gastos', r.totalGastos, r.gastos.map(g => [g.nombre, g.total])), bloque('Ganancia neta', r.ganancia, [])).join('\n');

  const cuerpo = [
    segmentos([['dia', 'Diario'], ['semana', 'Semanal'], ['mes', 'Mensual'], ['anio', 'Anual']], tipo, v => { periodo.tipo = tipoReporte = v; pintar(); }),
    flechas(nombre, cal, rango[1] < hoy(), mover)];
  if (!movs.length) return cuerpo.concat(el('p', { className: 'vacio', textContent: 'No hay movimientos en este periodo.' }));

  cuerpo.push(
    el('div', { className: 'tarjeta resumen', css: 'margin-top:10px' }, el('span', { className: 'suave', textContent: 'Ganancia neta' }),
      el('div', { className: 'cifra', textContent: plata(r.ganancia) }),
      el('div', { className: 'dos' },
        el('div', {}, el('span', { className: 'suave', textContent: 'Total de ingresos' }), el('b', { textContent: plata(r.ingresos) })),
        el('div', {}, el('span', { className: 'suave', textContent: 'Total de gastos' }), el('b', { textContent: plata(r.totalGastos) })))),
    boton('Compartir reporte', () => Celular.compartir(texto), 'sec'));
  const simple = (n, v) => el('div', { className: 'fila' }, el('span', { className: 'n', textContent: n }), el('span', { className: 'm', textContent: plata(v) }));
  if (r.ingresos) cuerpo.push(titulo('Forma de pago'), tarjeta(...partes.map(p => simple(p[0], p[1]))));
  if (r.productos.length) cuerpo.push(titulo('Ingresos'), tarjeta(...ventas.map(v => simple(v[0], v[1]))));
  if (r.gastos.length) cuerpo.push(titulo('Gastos'), ...r.gastos.map(g => el('div', { className: 'marcada', css: conColor(g.color) }, el('span', { textContent: g.nombre }), el('b', { className: 'm', textContent: plata(g.total) }))));
  cuerpo.push(titulo(tipo === 'semana' ? 'Día por día' : 'Historial de movimientos'));
  if (tipo === 'dia') cuerpo.push(tarjeta(...movs.map(m => filaMovimiento(m))));
  else {
    cuerpo.push(nota(tipo === 'anio' ? 'Toca un mes para ver el detalle.' : 'Toca un día para ver el detalle.'),
      tarjeta(...movs.map(m => el('button', { className: 'fila', onclick: () => {
        periodo = tipo === 'anio' ? { tipo: 'mes', dia: m.periodo + '-01' } : { tipo: 'dia', dia: m.periodo };
        pintar(); $('cuerpo').scrollTop = 0;
      } }, el('span', { className: 'n' }, tipo === 'anio' ? mayus(nombreMes(m.periodo)) : nombreDia(m.periodo),
        el('small', { textContent: [m.ingresos && 'Ingresos ' + plata(m.ingresos), m.gastos && 'Gastos ' + plata(m.gastos)].filter(Boolean).join(' · ') || 'Nada anotado' })),
      m.vacio ? null : el('span', { className: 'm', textContent: plata(m.ingresos - m.gastos) })))));
  }
  return cuerpo;
}

/* ---------- Graficos ---------- */
function cuerpoGraficos() {
  const anio = anioGrafico, actual = hoy().substr(0, 7);
  const datos = JSON.parse(Celular.agrupado(anio + '-01-01', anio + '-12-31', 7));
  const nav = flechas(anio, null, anio < hoy().substr(0, 4), n => { anioGrafico = String(Number(anio) + n); mesTocado = -1; pintar(); });
  if (!datos.length) return [nav, el('p', { className: 'vacio', textContent: 'No hay movimientos en ' + anio + '.' })];
  const meses = [];
  for (let i = 1; i <= 12; i++) {
    const clave = anio + '-' + dos(i), d = datos.find(x => x.periodo === clave);
    const vive = clave >= datos[0].periodo && clave <= actual;     // antes de empezar y a futuro no se dibuja
    meses.push({ clave: clave, nombre: mayus(nombreMes(clave)), corto: nombreMes(clave).charAt(0).toUpperCase(),
      ingresos: vive ? (d ? d.ingresos : 0) : null, gastos: vive ? (d ? d.gastos : 0) : null });
  }
  const vivos = meses.filter(m => m.ingresos !== null);
  // El mes en curso todavia no termina: compararlo como "mas bajo" enganaria.
  const cerrados = vivos.filter(m => m.clave < actual).sort((a, b) => b.ingresos - a.ingresos);
  const alto = cerrados.length > 1 ? cerrados[0] : null, bajo = alto ? cerrados[cerrados.length - 1] : null;
  const distintos = alto && alto.ingresos !== bajo.ingresos;
  const i = mesTocado >= 0 ? mesTocado : meses.indexOf(vivos[vivos.length - 1]), m = meses[i];
  const etiqueta = x => distintos && x === alto ? 'Más alto' : distintos && x === bajo ? 'Más bajo' : x.clave === actual ? 'En curso' : '';
  return [nav,
    distintos ? el('div', { className: 'tarjeta resumen', css: 'margin-top:10px' }, el('div', { className: 'dos', css: 'margin:0' },
      el('div', {}, el('span', { className: 'suave', textContent: 'Mes más alto' }), el('b', { textContent: alto.nombre }), plata(alto.ingresos)),
      el('div', {}, el('span', { className: 'suave', textContent: 'Mes más bajo' }), el('b', { textContent: bajo.nombre }), plata(bajo.ingresos))))
      : nota('El mes más alto y el más bajo aparecen cuando haya dos meses completos para comparar.'),
    el('div', { className: 'tarjeta', css: 'margin-top:10px;padding-bottom:10px' },
      el('div', { className: 'lectura' }, el('b', { textContent: m.nombre + (m.clave === actual ? ' (en curso)' : '') }),
        el('p', { textContent: 'Ingresos ' + plata(m.ingresos) + ' · Gastos ' + plata(m.gastos) }), el('p', { textContent: 'Ganancia ' + plata(m.ingresos - m.gastos) })),
      el('div', { className: 'leyenda' }, el('span', {}, el('i', { css: 'background:var(--ingreso)' }), 'Ingresos'), el('span', {}, el('i', { css: 'background:var(--gasto)' }), 'Gastos')),
      dibujarGrafico($('cuerpo').clientWidth - 52, meses, i, n => { mesTocado = n; pintar(); })),
    nota('Toca el gráfico para ver cada mes.'),
    tarjeta(el('table', {}, el('thead', {}, el('tr', {}, ...['Mes', 'Ingresos', 'Gastos', 'Ganancia'].map(t => el('th', { textContent: t })))),
      el('tbody', {}, ...vivos.map(x => el('tr', {}, el('td', {}, x.nombre, etiqueta(x) && el('small', { textContent: etiqueta(x) })),
        ...[x.ingresos, x.gastos, x.ingresos - x.gastos].map(v => el('td', { textContent: plata(v).replace(moneda + '\u00a0', '') })))))))];
}

/* ---------- Productos y ajustes ---------- */
function guardarProductos() { Celular.guardar('productos', JSON.stringify(productos)); pintar(); }
function editarProducto(p) {
  const nombre = el('input', { value: p ? p.nombre : '', maxLength: 40 });
  const precio = el('input', { value: p && p.precio ? (p.precio / 100).toFixed(2) : '', inputMode: 'decimal', placeholder: '0.00' });
  const error = el('p', { className: 'error', hidden: true });
  abrir(el('h3', { textContent: p ? 'Editar producto' : 'Nuevo producto' }),
    el('label', {}, 'Nombre', nombre), el('label', {}, 'Precio en ' + moneda, precio), error,
    boton('Guardar', () => {
      const n = nombre.value.trim(), c = aCentavos(precio.value);
      error.textContent = !n ? 'Escribe el nombre.' : 'Escribe un precio mayor a 0, por ejemplo 12.50';
      if (!n || !c) { error.hidden = false; return; }
      if (p) { p.nombre = n; p.precio = c; }
      else productos.push({ id: productos.reduce((m, x) => Math.max(m, x.id), 0) + 1, nombre: n, precio: c });
      cerrar(); guardarProductos();
    }),
    p && boton('Eliminar', () => confirmar('¿Eliminar ' + p.nombre + '? Las ventas ya hechas se conservan.', 'Eliminar', () => {
      productos = productos.filter(x => x !== p); delete carrito[p.id]; guardarProductos();
    }), 'sec'));
  (p ? precio : nombre).focus();
}
function editarNegocio() {
  const nombre = el('input', { value: negocio, maxLength: 30 });
  let imagen = logo;
  abrir(el('h3', { textContent: 'Nombre y logo' }), elegirImagen(imagen, s => { imagen = s; }), el('label', {}, 'Nombre del negocio', nombre),
    boton('Guardar', () => { Celular.guardar('negocio', nombre.value.trim()); Celular.guardar('logo', imagen); cargar(); cerrar(); pintar(); }),
    logo && boton('Volver al logo original', () => { Celular.guardar('logo', ''); cargar(); cerrar(); pintar(); }, 'sec'));
}
function editarMoneda() {
  const simbolo = el('input', { value: moneda, maxLength: 5 });
  abrir(el('h3', { textContent: 'Moneda' }), el('label', {}, 'Símbolo, por ejemplo Bs o $', simbolo),
    boton('Guardar', () => { Celular.guardar('moneda', simbolo.value.trim()); cargar(); cerrar(); pintar(); }));
}
function cambiarTema() { Celular.guardar('tema', Celular.leer('tema') === 'oscuro' ? 'claro' : 'oscuro'); cargar(); pintar(); }

// Para entregar la app limpia despues de las pruebas.
function borrarMovimientos() {
  const n = Celular.contarMovimientos();
  if (!n) { avisar('No hay ingresos ni gastos para borrar.'); return; }
  const contra = campoClave(), error = mensaje();
  abrir(el('h3', { textContent: '¿Borrar ' + cuantos(n, 'movimiento', 'movimientos') + '?' }),
    nota('Se borran todos los ingresos y gastos, de todas las fechas. No se puede deshacer: si tienes dudas, guarda antes una copia de seguridad.'),
    nota('Quedan los productos, proveedores, tipos de gasto, el logo y los ajustes.'),
    el('label', {}, 'Escribe tu contraseña para confirmar', contra), error,
    boton('Borrar todo', () => {
      if (!Celular.borrarMovimientos(contra.value)) { contra.value = ''; fallo(error, 'Contraseña incorrecta.'); return; }
      cerrar(); carrito = {}; pintar(); avisar('Listo, la app quedó sin ingresos ni gastos');
    }, 'mal'), boton('Volver', cerrar, 'sec'));
}

/* ---------- Copia de seguridad ---------- */
const DIAS_SIN_COPIA = 7;
// Se cuenta desde la ultima copia o, si nunca hubo, desde que se empezo a usar la app.
function avisoCopia() {
  const ultima = Celular.leer('ultimaCopia'), inicio = Celular.leer('contarDesde');
  const desde = ultima > inicio ? ultima : inicio;
  const dias = Math.round((deDia(hoy()) - deDia(desde)) / 86400000);
  if (dias < DIAS_SIN_COPIA || !Celular.contarMovimientos()) return null;
  return el('div', { className: 'recordar' },
    el('b', { textContent: ultima ? 'Hace ' + dias + ' días que no guardas una copia' : 'Todavía no guardaste ninguna copia' }),
    el('p', { textContent: 'Si el celular se pierde o se daña, se pierden las ventas.' }),
    boton('Guardar copia ahora', guardarCopia));
}
const guardarCopia = () => Celular.guardarCopia('copia-snack-' + hoy() + '.json');
function copiaTerminada(ok) {           // la llama MainActivity.java
  if (ok) { Celular.guardar('ultimaCopia', hoy()); pintar(); }
  avisar(ok ? 'Copia guardada. Si quedó en este celular, pásala a Drive o a la computadora.' : 'No se pudo guardar la copia. Prueba en otra carpeta.');
}
function restaurarCopia() {
  const archivo = el('input', { type: 'file', accept: '*/*', onchange: () => {
    const lector = new FileReader();
    lector.onload = () => {
      let d = null;
      try { d = JSON.parse(lector.result); } catch (e) { /* se avisa abajo */ }
      if (!d || d.app !== 'ventasfruta' || !Array.isArray(d.movimientos)) { avisar('Ese archivo no es una copia de esta app.'); return; }
      const ultimo = d.movimientos.map(m => m.dia).sort().pop();
      confirmar('Esta copia tiene ' + cuantos(d.movimientos.length, 'movimiento', 'movimientos') + (ultimo ? ', el último del ' + escribir(ultimo, { day: 'numeric', month: 'long', year: 'numeric' }) : '') +
        '. Va a reemplazar todo lo que hay ahora en la app.', 'Reemplazar todo', () => {
        const ok = Celular.restaurar(lector.result);
        if (ok) Celular.guardar('contarDesde', hoy());
        cargar(); carrito = {}; pintar();
        avisar(ok ? 'Copia restaurada' : 'No se pudo restaurar. Tus datos siguen como estaban.');
      });
    };
    lector.readAsText(archivo.files[0]);
  } });
  $('ventana').textContent = '';
  $('ventana').append(archivo);         // algunos celulares piden que el campo este en la pagina
  archivo.click();
}

/* ---------- Entrada con contrasena ---------- */
const CERROS = '<svg class="cerros" viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120C80 70 150 110 230 260H0z" fill="#17704F"/><path d="M190 260C240 120 300 70 360 40V260z" fill="#2B8559"/><path d="M0 230C60 150 160 150 270 260H0z" fill="#7FA62B"/></svg>';
function vistaEntrada(...hijos) {
  $('entrada').innerHTML = CERROS;
  $('entrada').append(el('div', { className: 'caja' }, ...marcaEntrada(), ...hijos));
  $('entrada').hidden = false;
}
const campoClave = nuevo => el('input', { type: 'password', autocomplete: nuevo ? 'new-password' : 'off', maxLength: 40 });
const mensaje = () => el('p', { className: 'error', hidden: true });
function fallo(e, texto) { e.textContent = texto; e.hidden = false; }
function alEnter(campo, accion) { campo.onkeydown = e => { if (e.key === 'Enter') accion(); }; }
// Lee las dos contrasenas nuevas; devuelve '' y muestra el motivo si no sirven.
function nuevaValida(a, b, error) {
  const t = a.value.length < 4 ? 'Usa al menos 4 letras o números.' : a.value !== b.value ? 'Las dos contraseñas no son iguales.' : '';
  if (t) fallo(error, t);
  return t ? '' : a.value;
}
function entrarApp() { if (document.activeElement) document.activeElement.blur(); $('entrada').hidden = true; $('entrada').textContent = ''; pintar(); }
function mostrarEntrada() {
  cerrar();
  const a = campoClave(!Celular.hayClave()), error = mensaje();
  if (Celular.hayClave()) {
    const probar = () => { if (Celular.verificarClave(a.value)) entrarApp(); else { a.value = ''; fallo(error, 'Contraseña incorrecta.'); } };
    alEnter(a, probar);
    vistaEntrada(el('label', {}, 'Contraseña', a), error, boton('Entrar', probar),
      el('button', { className: 'enlace', textContent: 'Olvidé mi contraseña', onclick: olvide }));
    return;
  }
  const b = campoClave(true);
  const crear = () => {
    const nueva = nuevaValida(a, b, error);
    if (!nueva) return;
    const codigo = Celular.crearClave(nueva);
    vistaEntrada(el('p', { textContent: 'Este es tu código de recuperación. Anótalo en papel: es la única forma de entrar si olvidas la contraseña.' }),
      el('p', { className: 'codigo', textContent: codigo.substr(0, 4) + ' ' + codigo.substr(4) }), boton('Ya lo anoté', entrarApp));
  };
  alEnter(b, crear);
  vistaEntrada(el('label', {}, 'Crea tu contraseña', a), el('label', {}, 'Repítela', b), error, boton('Crear contraseña', crear));
}
function olvide() {
  const codigo = el('input', { inputMode: 'numeric', maxLength: 9 }), a = campoClave(true), b = campoClave(true), error = mensaje();
  vistaEntrada(el('label', {}, 'Código de recuperación', codigo), el('label', {}, 'Contraseña nueva', a), el('label', {}, 'Repítela', b), error,
    boton('Cambiar y entrar', () => {
      const nueva = nuevaValida(a, b, error);
      if (!nueva) return;
      if (Celular.cambiarClave(codigo.value.replace(/\s/g, ''), nueva)) { entrarApp(); avisar('Contraseña cambiada'); } else fallo(error, 'Ese código no es correcto.');
    }), el('button', { className: 'enlace', textContent: 'Volver', onclick: mostrarEntrada }));
}
function cambiarClave() {
  const actual = campoClave(), a = campoClave(true), b = campoClave(true), error = mensaje();
  abrir(el('h3', { textContent: 'Cambiar contraseña' }), el('label', {}, 'Contraseña actual', actual), el('label', {}, 'Contraseña nueva', a), el('label', {}, 'Repítela', b), error,
    boton('Guardar', () => {
      const nueva = nuevaValida(a, b, error);
      if (!nueva) return;
      if (Celular.cambiarClave(actual.value, nueva)) { cerrar(); avisar('Contraseña cambiada'); } else fallo(error, 'La contraseña actual no es correcta.');
    }));
}

/* ---------- Ventanas y avisos ---------- */
function abrir(...hijos) { poner($('ventana'), hijos); $('capa').hidden = false; $('ventana').scrollTop = 0; }
function cerrar() { $('capa').hidden = true; }
$('capa').onclick = e => { if (e.target === $('capa')) cerrar(); };
function confirmar(texto, si, accion) {
  abrir(el('h3', { textContent: texto }), boton(si, () => { cerrar(); accion(); }, 'mal'), boton('Volver', cerrar, 'sec'));
}
let reloj;
function avisar(texto, textoBoton, accion) {
  poner($('aviso'), [el('span', { textContent: texto }), textoBoton && el('button', { textContent: textoBoton, onclick: accion })]);
  $('aviso').hidden = false;
  clearTimeout(reloj);
  reloj = setTimeout(() => { $('aviso').hidden = true; }, 5000);
}

/* ---------- Arranque ---------- */
// Al volver a la app se actualiza "Hoy". Pasados 5 minutos afuera pide la contrasena otra vez.
let salida = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { salida = Date.now(); return; }
  if (!$('entrada').hidden) return;
  if (Date.now() - salida > 300000) mostrarEntrada();
  else if (!document.activeElement || document.activeElement.tagName !== 'INPUT') pintar();
});
let anchoAntes = window.innerWidth;
window.addEventListener('resize', () => { if (window.innerWidth !== anchoAntes) { anchoAntes = window.innerWidth; if (ruta.n === 'graficos') pintar(); } });
cargar();
pintar();
mostrarEntrada();
