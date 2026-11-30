/* Sistema de gestión bibliotecaria (prototipo académico).
   Datos en LocalStorage (clave "bib_db"). La autenticación es DEMOSTRATIVA, no es seguridad real. */
'use strict';
/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s), K = 'bib_db';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (d, n) => { const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + n); return iso(x); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cap = s => s[0].toUpperCase() + s.slice(1);
const tag = s => `<span class="tag ${s.toLowerCase()}">${cap(s)}</span>`;
const btn = (a, id, t, c = '') => `<button class="btn sm ${c}" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const table = (h, rows) => rows.length ? `<div class="tw"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Sin resultados.</p>';

/* ---------- Datos y persistencia ---------- */
function seed() {
    const t = today(), r = (n, d, tl, m) => ({ id: uid(), name: n, doc: d, tel: tl, mail: m, active: true });
    const R = [r('Ana Torres', '1001', '3001112233', 'ana@mail.com'), r('Luis Pérez', '1002', '3002223344', 'luis@mail.com'), r('María Gómez', '1003', '3003334455', 'maria@mail.com')];
    const B = [
        { id: 'b1', title: 'Cien años de soledad', author: 'Gabriel García Márquez', isbn: '9780307474728', pub: 'Sudamericana', cat: 'Novela' },
        { id: 'b2', title: 'El principito', author: 'Antoine de Saint-Exupéry', isbn: '9780156012195', pub: 'Harcourt', cat: 'Infantil' },
        { id: 'b3', title: 'Don Quijote de la Mancha', author: 'Miguel de Cervantes', isbn: '9788420412146', pub: 'Alfaguara', cat: 'Clásicos' }];
    const st = ['disponible', 'disponible', 'prestado', 'disponible', 'prestado', 'disponible', 'extraviado'], bk = ['b1', 'b1', 'b1', 'b2', 'b2', 'b3', 'b3'];
    return {
        users: [{ id: 'u1', name: 'Administrador General', user: 'admin', pass: 'admin123', role: 'admin', active: true },
        { id: 'u2', name: 'Carla Ruiz', user: 'personal', pass: 'personal123', role: 'staff', active: true }],
        readers: R, books: B,
        copies: st.map((s, i) => ({ id: 'EJ-000' + (i + 1), book: bk[i], state: s, date: t })),
        loans: [
            { id: 'P-0001', reader: R[0].id, copy: 'EJ-0003', date: addDays(t, -5), due: addDays(t, 9), returned: null },
            { id: 'P-0002', reader: R[1].id, copy: 'EJ-0005', date: addDays(t, -20), due: addDays(t, -6), returned: null }, // vencido
            { id: 'P-0003', reader: R[2].id, copy: 'EJ-0001', date: addDays(t, -30), due: addDays(t, -16), returned: addDays(t, -18) }],
        log: [], cfg: { days: 14, max: 3 }, seq: { c: 7, l: 3 }
    };
}
let db; try { db = JSON.parse(localStorage.getItem(K)); } catch (e) { db = null; }
if (!db) { db = seed(); save(); }
function save() { localStorage.setItem(K, JSON.stringify(db)); }
const by = (a, k, v) => a.find(x => x[k] == v);
const reader = id => by(db.readers, 'id', id), copy = id => by(db.copies, 'id', id), book = id => by(db.books, 'id', id);
const ttl = cid => { const c = copy(cid); return c ? book(c.book)?.title : '—'; };
const rn = l => reader(l.reader)?.name ?? (l.rname ? l.rname + ' (eliminado)' : '—');
const ls = l => l.returned ? 'Devuelto' : (l.due < today() ? 'Vencido' : 'Activo'); // "vencido" se calcula, no se guarda
const nAct = rid => db.loans.filter(l => !l.returned && l.reader == rid).length;
const ME = () => by(db.users, 'id', sessionStorage.getItem('ses'));
const log = m => { db.log.unshift({ t: new Date().toLocaleString('es-CO'), u: ME().name, m }); db.log.length = Math.min(db.log.length, 50); };
function stats() {
    const c = s => db.copies.filter(x => x.state == s).length, a = db.loans.filter(l => !l.returned);
    return { books: db.books.length, copies: db.copies.length, disp: c('disponible'), prest: c('prestado'), lost: c('extraviado'), act: a.length, ven: a.filter(l => l.due < today()).length, rd: db.readers.length };
}

/* ---------- UI: toasts, modales, formularios ---------- */
function toast(m, t = 'ok') { const e = document.createElement('div'); e.className = 'toast ' + t; e.textContent = m; $('#toasts').append(e); setTimeout(() => e.remove(), 3800); }
function openModal(title, body) { $('#modal').innerHTML = `<div class="box"><h3>${title}</h3>${body}</div>`; $('#modal').classList.add('on'); }
function closeModal() { $('#modal').classList.remove('on'); }
let pending = null;
function confirmBox(msg, fn) { pending = fn; openModal('Confirmar', `<p>${esc(msg)}</p><div class="acts"><button class="btn" data-close>Cancelar</button><button class="btn pri" data-a="ok">Confirmar</button></div>`); }
// form(): genera un formulario modal; save(datos) devuelve un texto de error o nada si todo salió bien
function form(title, fields, v, save, ok = 'Guardar') {
    const f = fields.map(x => `<label>${x.l}${x.req ? ' *' : ''}${x.opts
        ? `<select name="${x.n}">${x.opts.map(o => `<option value="${esc(o[0])}"${o[0] == v[x.n] ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`
        : `<input name="${x.n}" type="${x.t || 'text'}" value="${esc(v[x.n])}"${x.min != null ? ` min="${x.min}"` : ''}>`}</label>`).join('');
    openModal(title, `<form novalidate>${f}<p class="err"></p><div class="acts"><button type="button" class="btn" data-close>Cancelar</button><button class="btn pri">${ok}</button></div></form>`);
    const fm = $('#modal form');
    fm.onsubmit = e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(fm)); for (const k in d) d[k] = d[k].trim();
        const miss = fields.find(x => x.req && !d[x.n]);
        const er = miss ? `Campo obligatorio: ${miss.l}.` : save(d);
        if (er) return void ($('#modal .err').textContent = er);
        closeModal();
    };
}
const done = (msg, t = 'ok') => { save(); toast(msg, t); go(cur); };

/* ---------- Vistas: montaje genérico (barra de filtros + tabla) ---------- */
let draw = () => '', cur = 'dash';
const refresh = () => { $('#tbl').innerHTML = draw(); };
const fv = id => ($('#' + id)?.value || '').toLowerCase();
function mount(title, btnHtml, filters, fn) {
    $('#main').innerHTML = `<div class="head"><h2>${title}</h2><div>${btnHtml || ''}</div></div><div class="bar">${filters || ''}</div><div id="tbl" class="card"></div>`;
    draw = fn; refresh();
}
document.addEventListener('input', e => { if (e.target.matches('.flt')) refresh(); });
document.addEventListener('change', e => {
    if (e.target.matches('.flt')) refresh();
});
const NAV = [
  ['dash', 'Dashboard', 'admin staff'],
  ['readers', 'Lectores', 'admin staff'],
  ['books', 'Libros', 'admin staff'],
  ['inv', 'Inventario y ejemplares', 'admin staff'],
  ['loans', 'Préstamos y devoluciones', 'admin staff'],
  ['rep', 'Reportes', 'admin staff'],
  ['activity', 'Historial de actividad', 'admin'],
  ['cfg', 'Configuración', 'admin'],
  ['users', 'Cuentas del personal', 'admin']
]; ['rep', 'Reportes', 'admin staff'], ['cfg', 'Configuración', 'admin'], ['users', 'Cuentas del personal', 'admin']];
const V = {}, A = {};

/* Dashboard */
V.dash = () => {
    const s = stats(), k = [['Total de libros', s.books], ['Total de ejemplares', s.copies], ['Disponibles', s.disp], ['Prestados', s.prest], ['Extraviados', s.lost], ['Préstamos activos', s.act], ['Préstamos vencidos', s.ven, 1], ['Lectores registrados', s.rd]];
    $('#main').innerHTML = `<div class="head"><h2>Dashboard</h2></div><div class="grid">${k.map(x => `<div class="card kpi ${x[2] ? 'warn' : ''}"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>
  <div class="head"><h2>Actividad reciente</h2></div><div class="card">${table(['Fecha', 'Usuario', 'Operación'], db.log.slice(0, 8).map(l => [l.t, esc(l.u), esc(l.m)]))}</div>`;
};

/* Lectores */
const RF = [{ n: 'name', l: 'Nombre completo', req: 1 }, { n: 'doc', l: 'Documento', req: 1 }, { n: 'tel', l: 'Teléfono', req: 1 }, { n: 'mail', l: 'Correo electrónico', t: 'email', req: 1 }];
V.readers = () => mount(
    'Lectores',
    '<button class="btn pri" data-a="newReader">Nuevo lector</button>',
    `<input id="q" class="flt" placeholder="Buscar por nombre, documento, teléfono o correo">
     <select id="status" class="flt">
        <option value="">Todos los estados</option>
        <option value="active">Activos</option>
        <option value="inactive">Inactivos</option>
     </select>`,
    () => table(
        ['Nombre', 'Documento', 'Teléfono', 'Correo', 'Estado', ''],
        db.readers.filter(r => {
            const search = (
                r.name + ' ' +
                r.doc + ' ' +
                r.tel + ' ' +
                r.mail
            ).toLowerCase().includes(fv('q'));

            const status = !fv('status') ||
                (fv('status') === 'active' && r.active) ||
                (fv('status') === 'inactive' && !r.active);

            return search && status;
        }).map(r => [
            esc(r.name),
            esc(r.doc),
            esc(r.tel),
            esc(r.mail),
            tag(r.active ? 'Activo' : 'Inactivo'),
            btn('editReader', r.id, 'Editar') +
            btn('togReader', r.id, r.active ? 'Desactivar' : 'Activar') +
            btn('delReader', r.id, 'Eliminar', 'dng')
        ])
    )
);
const readerSave = id => d => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.mail)) return 'El correo electrónico no tiene un formato válido.';
    if (db.readers.some(r => r.doc === d.doc && r.id != id)) return 'Ya existe un lector con ese documento.';
    if (id) Object.assign(reader(id), d); else db.readers.push({ id: uid(), ...d, active: true });
    log(`${id ? 'Edición' : 'Registro'} de lector ${d.name}`); done('Lector guardado.');
};
A.newReader = () => form('Nuevo lector', RF, {}, readerSave());
A.editReader = id => form('Editar lector', RF, reader(id), readerSave(id));
A.togReader = id => {
    const r = reader(id);
    if (r.active && nAct(id)) return toast('El lector tiene préstamos activos.', 'err');
    confirmBox(`¿${r.active ? 'Desactivar' : 'Activar'} a ${r.name}?`, () => { r.active = !r.active; log(`${r.active ? 'Activación' : 'Desactivación'} de lector ${r.name}`); done('Estado actualizado.'); });
};
A.delReader = id => {
    const r = reader(id);
    if (r.active) return toast('El lector está activo: desactívelo antes de eliminarlo.', 'warn');
    if (nAct(id)) return toast('No se puede eliminar: tiene préstamos activos.', 'err');
    confirmBox(`¿Eliminar a ${r.name}? Sus préstamos pasados se conservan en el historial.`, () => {
        db.loans.forEach(l => { if (l.reader == id) { l.rname = r.name; l.rdoc = r.doc; } }); // copia de respaldo para el historial
        db.readers = db.readers.filter(x => x.id != id); log(`Eliminación de lector ${r.name}`); done('Lector eliminado.');
    });
};

/* Libros */
const BF = [{ n: 'title', l: 'Título', req: 1 }, { n: 'author', l: 'Autor', req: 1 }, { n: 'isbn', l: 'ISBN (opcional)' }, { n: 'pub', l: 'Editorial' }, { n: 'cat', l: 'Categoría', req: 1 }];
V.books = () => mount(
    'Libros',
    '<button class="btn pri" data-a="newBook">Nuevo libro</button>',
    '<input id="q" class="flt" placeholder="Buscar por título, autor o ISBN">',
    () => table(
        [
            'Título',
            'Autor',
            'ISBN',
            'Editorial',
            'Categoría',
            'Total',
            'Disponibles',
            'Prestados',
            'Extraviados',
            ''
        ],
        db.books
            .filter(b =>
                (b.title + b.author + b.isbn)
                    .toLowerCase()
                    .includes(fv('q'))
            )
            .map(b => {
                const copies = db.copies.filter(c => c.book == b.id);

                const count = state =>
                    copies.filter(c => c.state === state).length;

                return [
                    esc(b.title),
                    esc(b.author),
                    esc(b.isbn),
                    esc(b.pub),
                    esc(b.cat),
                    copies.length,
                    count('disponible'),
                    count('prestado'),
                    count('extraviado'),
                    btn('editBook', b.id, 'Editar') +
                    btn('copiesOf', b.id, 'Ver ejemplares') +
                    btn('addCopies', b.id, '+ Ejemplares') +
                    btn('delBook', b.id, 'Eliminar', 'dng')
                ];
            })
    )
);
const bookSave = id => d => {
    d.isbn = d.isbn.replace(/[\s-]/g, '');
    if (d.isbn && db.books.some(b => b.isbn == d.isbn && b.id != id)) return 'Ya existe un libro con ese ISBN.';
    if (id) Object.assign(book(id), d); else db.books.push({ id: uid(), ...d });
    log(`${id ? 'Edición' : 'Registro'} de libro ${d.title}`); done('Libro guardado.');
};
A.newBook = () => form('Nuevo libro', BF, {}, bookSave());
A.editBook = id => form('Editar libro', BF, book(id), bookSave(id));
A.delBook = id => {
    if (db.copies.some(c => c.book == id)) return toast('El libro tiene ejemplares asociados.', 'err');
    confirmBox('¿Eliminar este libro?', () => { db.books = db.books.filter(b => b.id != id); log('Eliminación de libro'); done('Libro eliminado.'); });
};
A.copiesOf = id => openModal(`Ejemplares de «${esc(book(id).title)}»`, table(['ID', 'Estado', 'Registro'], db.copies.filter(c => c.book == id).map(c => [c.id, tag(c.state), c.date])) + '<div class="acts"><button class="btn" data-close>Cerrar</button></div>');
A.addCopies = id => form('Agregar ejemplares', [{ n: 'n', l: 'Cantidad de ejemplares', t: 'number', req: 1, min: 1 }], { n: 1 }, d => {
    const n = +d.n; if (!Number.isInteger(n) || n < 1 || n > 50) return 'Ingrese una cantidad entre 1 y 50.';
    for (let i = 0; i < n; i++) { let cid; do { cid = 'EJ-' + String(++db.seq.c).padStart(4, '0'); } while (copy(cid)); db.copies.push({ id: cid, book: id, state: 'disponible', date: today() }); }
    log(`${n} ejemplar(es) de ${book(id).title}`); done(`${n} ejemplar(es) registrado(s).`);
});

/* Inventario y ejemplares (incluye gestión de extraviados) */
V.inv = () => {
    const s = stats();
    mount('Inventario y ejemplares', '', `<input id="q" class="flt" placeholder="Buscar por título o identificador"><select id="st" class="flt"><option value="">Todos los estados</option><option value="disponible">Disponible</option><option value="prestado">Prestado</option><option value="extraviado">Extraviado</option></select>
    <span class="chip">Disponibles: ${s.disp}</span><span class="chip">Prestados: ${s.prest}</span><span class="chip">Extraviados: ${s.lost}</span>`,
        () => table(['Identificador', 'Título', 'Autor', 'Estado', 'Registro', ''], db.copies.filter(c => (c.id + ' ' + ttl(c.id)).toLowerCase().includes(fv('q')) && (!fv('st') || c.state == fv('st')))
            .map(c => [c.id, esc(ttl(c.id)), esc(book(c.book)?.author), tag(c.state), c.date, (c.state != 'extraviado' ? btn('lost', c.id, 'Marcar extraviado') : '') + btn('delCopy', c.id, 'Eliminar', 'dng')])));
};
A.lost = id => confirmBox(`¿Marcar ${id} como extraviado? No podrá prestarse.`, () => {
    const c = copy(id);
    if (c.state == 'extraviado') return toast('El ejemplar ya está extraviado.', 'warn');
    c.state = 'extraviado'; log(`Ejemplar ${id} marcado como extraviado`); done('Ejemplar marcado como extraviado.', 'warn');
});
A.delCopy = id => {
    if (db.loans.some(l => l.copy == id)) return toast('El ejemplar tiene préstamos asociados (activos o históricos); no se elimina para conservar el historial.', 'err');
    confirmBox(`¿Eliminar el ejemplar ${id}?`, () => { db.copies = db.copies.filter(c => c.id != id); log(`Eliminación de ejemplar ${id}`); done('Ejemplar eliminado.'); });
};

/* Préstamos, seguimiento y devoluciones */
V.loans = () => mount('Préstamos y devoluciones', '<button class="btn pri" data-a="newLoan">Nuevo préstamo</button>',
    `<input id="q" class="flt" placeholder="Buscar por código, lector o libro"><select id="st" class="flt"><option value="">Todos</option><option value="activo">Activos</option><option value="vencido">Vencidos</option><option value="devuelto">Devueltos</option></select>`,
    () => table(['Código', 'Lector', 'Libro / ejemplar', 'Préstamo', 'Límite', 'Estado', ''], db.loans.filter(l => `${l.id} ${rn(l)} ${ttl(l.copy)}`.toLowerCase().includes(fv('q')) && (!fv('st') || ls(l).toLowerCase() == fv('st')))
        .map(l => [
    l.id,
    esc(rn(l)),
    ${esc(ttl(l.copy))} (${l.copy}),
    l.date,
    l.due,
    tag(ls(l)),
    btn('seeLoan', l.id, 'Ver') +
    (!l.returned ? btn('ret', l.id, 'Devolver') : '') +
    (!l.returned && ls(l) === 'Activo' && !l.renewed
        ? btn('renewLoan', l.id, 'Renovar')
        : '')
])));
A.seeLoan = id => {
    const l = by(db.loans, 'id', id), r = reader(l.reader);
    openModal(`Préstamo ${l.id}`, `<dl><dt>Lector</dt><dd>${esc(rn(l))} (${esc(r ? r.doc : l.rdoc)})</dd><dt>Libro</dt><dd>${esc(ttl(l.copy))}</dd><dt>Ejemplar</dt><dd>${l.copy} · ${copy(l.copy)?.state}</dd><dt>Fecha de préstamo</dt><dd>${l.date}</dd><dt>Fecha límite</dt><dd>${l.due}</dd><dt>Devolución</dt><dd>${l.returned || '—'}</dd><dt>Estado</dt><dd>${tag(ls(l))}</dd></dl><div class="acts"><button class="btn" data-close>Cerrar</button></div>`);
};
A.newLoan = () => {
    const ro = db.readers.filter(r => r.active).map(r => [r.id, `${r.name} (${r.doc})`]), co = db.copies.filter(c => c.state == 'disponible').map(c => [c.id, `${c.id} — ${ttl(c.id)}`]);
    form(`Nuevo préstamo · plazo ${db.cfg.days} días · máx. ${db.cfg.max} por lector`, [{ n: 'reader', l: 'Lector', req: 1, opts: ro }, { n: 'copy', l: 'Ejemplar disponible', req: 1, opts: co }, { n: 'date', l: 'Fecha de préstamo', t: 'date', req: 1 }], { date: today() }, d => {
        const r = reader(d.reader), c = copy(d.copy);
        if (!r || !r.active) return 'El lector no está registrado o está inactivo.';
        if (!c || c.state !== 'disponible') return 'El ejemplar no está disponible para préstamo.';
        if (nAct(r.id) >= db.cfg.max) return `El lector alcanzó el máximo de ${db.cfg.max} préstamos activos.`;
        const id = 'P-' + String(++db.seq.l).padStart(4, '0'), due = addDays(d.date, db.cfg.days);
        db.loans.push({ id, reader: r.id, copy: c.id, date: d.date, due, returned: null }); c.state = 'prestado';
        log(`Préstamo ${id}: ${c.id} a ${r.name}`); done(`Préstamo ${id} registrado. Fecha límite: ${due}.`);
    }, 'Registrar');
};
A.ret = id => confirmBox(`¿Registrar la devolución del préstamo ${id}?`, () => {
    const l = by(db.loans, 'id', id);
    if (!l || l.returned) return toast('Este préstamo ya fue devuelto.', 'err');
    l.returned = today(); const c = copy(l.copy); if (c && c.state == 'prestado') c.state = 'disponible'; // si está extraviado, sigue extraviado
    log(`Devolución del préstamo ${id}`); done('Devolución registrada.');
});

A.renewLoan = id => {
    const l = by(db.loans, 'id', id);

    if (!l || l.returned) {
        return toast('El préstamo ya fue devuelto o no existe.', 'err');
    }

    if (ls(l) !== 'Activo') {
        return toast('No se pueden renovar préstamos vencidos.', 'err');
    }

    if (l.renewed) {
        return toast('Este préstamo ya fue renovado.', 'warn');
    }

    confirmBox(
        ¿Renovar el préstamo ${id} por ${db.cfg.days} días adicionales?,
        () => {
            l.due = addDays(l.due, db.cfg.days);
            l.renewed = true;

            log(Renovación del préstamo ${id});

            done(Préstamo renovado. Nueva fecha límite: ${l.due}.);
        }
    );
};

/* Reportes (tablas calculadas desde los mismos datos) */
const LH = ['Código', 'Lector', 'Libro / ejemplar', 'Préstamo', 'Límite', 'Devolución', 'Estado'];
const lr = l => [l.id, esc(rn(l)), `${esc(ttl(l.copy))} (${l.copy})`, l.date, l.due, l.returned || '—', tag(ls(l))];
const REP = [
    ['Lectores registrados', ['Nombre', 'Documento', 'Teléfono', 'Correo', 'Estado'], () => db.readers.map(r => [esc(r.name), esc(r.doc), esc(r.tel), esc(r.mail), tag(r.active ? 'Activo' : 'Inactivo')])],
    ['Libros y ejemplares', ['Título', 'Autor', 'Total', 'Disponibles', 'Prestados', 'Extraviados'], () => db.books.map(b => { const c = db.copies.filter(x => x.book == b.id), n = s => c.filter(x => x.state == s).length; return [esc(b.title), esc(b.author), c.length, n('disponible'), n('prestado'), n('extraviado')]; })],
    ['Inventario por estado', ['Estado', 'Cantidad'], () => ['disponible', 'prestado', 'extraviado'].map(s => [tag(s), db.copies.filter(c => c.state == s).length])],
    ['Préstamos activos', LH, () => db.loans.filter(l => !l.returned).map(lr)],
    ['Préstamos vencidos', LH, () => db.loans.filter(l => ls(l) == 'Vencido').map(lr)],
    ['Historial de devoluciones', LH, () => db.loans.filter(l => l.returned).map(lr)]];
V.rep = () => mount(
    'Reportes',
    '<button class="btn pri" data-a="exportReport">Exportar CSV</button>',
    `<select id="rp" class="flt">${REP.map((r, i) =>
        <option value="${i}">${r[0]}</option>
    ).join('')}</select>`,
    () => {
        const r = REP[+$('#rp').value || 0];
        return table(r[1], r[2]());
    }
);
A.exportReport = () => {
    const r = REP[+$('#rp').value || 0];
    const headers = r[1];
    const rows = r[2]();

    const clean = value => {
        const div = document.createElement('div');
        div.innerHTML = String(value ?? '');

        return div.textContent.trim();
    };

    const csvCell = value =>
        "${clean(value).replace(/"/g, '""')}";

    const content = [
        headers.map(csvCell).join(';'),
        ...rows.map(row => row.map(csvCell).join(';'))
    ].join('\r\n');

    const blob = new Blob(
        ['\uFEFF' + content],
        { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = r[0]
        .toLowerCase()
        .replace(/\s+/g, '_') + '.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    toast('Reporte exportado correctamente.');
};
V.activity = () => {
    const users = [...new Set(db.log.map(l => l.u))];

    const options = users.map(u =>
        <option value="${esc(u)}">${esc(u)}</option>
    ).join('');

    mount(
        'Historial de actividad',
        '',
        `
        <input
            id="aq"
            class="flt"
            placeholder="Buscar por operación"
        >

        <select id="au" class="flt">
            <option value="">Todos los usuarios</option>
            ${options}
        </select>
        `,
        () => {
            const q = fv('aq');
            const user = $('#au').value;

            const records = db.log.filter(l =>
                (!user || l.u === user) &&
                (!q || l.m.toLowerCase().includes(q))
            );

            return table(
                ['Fecha', 'Usuario', 'Operación'],
                records.map(l => [
                    esc(l.t),
                    esc(l.u),
                    esc(l.m)
                ])
            );
        }
    );
};
/* Configuración (solo administrador) */
V.cfg = () => { $('#main').innerHTML = `<div class="head"><h2>Configuración de préstamos</h2></div><div class="card pad"><label>Duración del préstamo (días)<input id="cd" type="number" min="1" value="${db.cfg.days}"></label><label>Máximo de ejemplares prestados por lector<input id="cm" type="number" min="1" value="${db.cfg.max}"></label><p class="muted small">Los cambios aplican solo a los préstamos nuevos.</p><button class="btn pri" data-a="saveCfg">Guardar configuración</button></div>`; };
A.saveCfg = () => {
    const d = +$('#cd').value, m = +$('#cm').value;
    if (!Number.isInteger(d) || !Number.isInteger(m) || d < 1 || m < 1 || d > 365 || m > 50) return toast('Ingrese números enteros válidos (días 1–365, máximo 1–50).', 'err');
    confirmBox('¿Guardar la nueva configuración?', () => { db.cfg = { days: d, max: m }; log('Configuración de préstamos actualizada'); done('Configuración guardada.'); });
};

/* Cuentas del personal (solo administrador) */
const UF = [{ n: 'name', l: 'Nombre', req: 1 }, { n: 'user', l: 'Usuario', req: 1 }, { n: 'pass', l: 'Contraseña de demostración', req: 1 }, { n: 'role', l: 'Rol', req: 1, opts: [['staff', 'Personal de biblioteca'], ['admin', 'Administrador']] }];
V.users = () => mount('Cuentas del personal', '<button class="btn pri" data-a="newUser">Nueva cuenta</button>', '',
    () => table(['Nombre', 'Usuario', 'Rol', 'Estado', ''], db.users.map(u => [esc(u.name), esc(u.user), u.role == 'admin' ? 'Administrador' : 'Personal', tag(u.active ? 'Activo' : 'Inactivo'), btn('editUser', u.id, 'Editar') + btn('togUser', u.id, u.active ? 'Desactivar' : 'Activar')])));
const userSave = id => d => {
    if (db.users.some(u => u.user.toLowerCase() == d.user.toLowerCase() && u.id != id)) return 'El nombre de usuario ya existe.';
    if (id) { if (id == ME().id && d.role != 'admin') return 'No puede quitarse su propio rol de administrador.'; Object.assign(by(db.users, 'id', id), d); }
    else db.users.push({ id: uid(), ...d, active: true });
    log(`${id ? 'Edición' : 'Registro'} de cuenta ${d.user}`); done('Cuenta guardada.');
};
A.newUser = () => form('Nueva cuenta', UF, {}, userSave());
A.editUser = id => form('Editar cuenta', UF, by(db.users, 'id', id), userSave(id));
A.togUser = id => {
    const u = by(db.users, 'id', id); if (id == ME().id) return toast('No puede desactivar su propia cuenta.', 'err');
    confirmBox(`¿${u.active ? 'Desactivar' : 'Activar'} la cuenta ${u.user}? El historial se conserva.`, () => { u.active = !u.active; log(`${u.active ? 'Activación' : 'Desactivación'} de cuenta ${u.user}`); done('Cuenta actualizada.'); });
};

/* ---------- Sesión y enrutador ---------- */
function showLogin() { $('#app').hidden = true; $('#login').hidden = false; }
function go(v) {
    const u = ME(); if (!u || !u.active) { sessionStorage.removeItem('ses'); return showLogin(); }
    if (!NAV.some(n => n[0] == v && n[2].includes(u.role))) v = 'dash'; // control de acceso por rol
    cur = v; $('#login').hidden = true; $('#app').hidden = false;
    $('#nav').innerHTML = NAV.filter(n => n[2].includes(u.role)).map(n => `<a class="${n[0] == v ? 'on' : ''}" data-a="nav" data-id="${n[0]}">${n[1]}</a>`).join('');
    $('#who').innerHTML = `<b>${esc(u.name)}</b><span>${u.role == 'admin' ? 'Administrador' : 'Personal de biblioteca'}</span>`;
    $('#side').classList.remove('open'); V[v]();
}
A.nav = go; A.menu = () => $('#side').classList.toggle('open');
A.out = () => { sessionStorage.removeItem('ses'); closeModal(); showLogin(); };
A.ok = () => { closeModal(); const f = pending; pending = null; if (f) f(); };
$('#lf').onsubmit = e => {
    e.preventDefault(); const u = db.users.find(x => x.user === $('#lu').value.trim() && x.pass === $('#lp').value);
    if (!u) return void ($('#le').textContent = 'Usuario o contraseña incorrectos.');
    if (!u.active) return void ($('#le').textContent = 'La cuenta está desactivada.');
    $('#le').textContent = ''; $('#lp').value = ''; sessionStorage.setItem('ses', u.id); go('dash');
};
document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return closeModal();
    const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.id);
});
go('dash');