/* ═══════════════════════════════════════════════════════════════════
   datatable.js  —  Server-side DataTables
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

let dtInstance = null;

/* Helpers compartidos (usados también por detalle.html) */
function getFilters() {
  return {
    year:     document.getElementById('f-year')?.value     || '',
    region:   document.getElementById('f-region')?.value   || '',
    category: document.getElementById('f-category')?.value || '',
    segment:  document.getElementById('f-segment')?.value  || '',
  };
}

function buildQuery(f) {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => { if (v) p.set(k, v); });
  return p.toString() ? '?' + p.toString() : '';
}

function fetchJSON(url) {
  return fetch(url).then(r => r.json());
}

/* Render helpers */
function fmtUSD(v) {
  return '$' + parseFloat(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function profitBadge(v) {
  const n = parseFloat(v || 0);
  const cls = n >= 0 ? 'profit-pos' : 'profit-neg';
  return `<span class="${cls}">${fmtUSD(n)}</span>`;
}

function catBadge(v) {
  const slug = (v || '').split(' ')[0];
  return `<span class="badge-cat ${slug}">${v || '—'}</span>`;
}

function truncate(v, n = 32) {
  return v && v.length > n ? v.substring(0, n) + '…' : (v || '—');
}

/* Inicializar / recargar */
function initDataTable() {
  if (dtInstance) { dtInstance.destroy(); dtInstance = null; }

  dtInstance = $('#tablaDetalle').DataTable({
    serverSide: true,
    processing: true,
    pageLength: 25,
    lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
    order: [[6, 'desc']],

    ajax: {
      url: '/api/tabla',
      type: 'GET',
      data: function(d) {
        const f = getFilters();
        if (f.year)     d.year     = f.year;
        if (f.region)   d.region   = f.region;
        if (f.category) d.category = f.category;
        if (f.segment)  d.segment  = f.segment;
        return d;
      },
    },

    columns: [
      { data: 'order_id',      title: 'Order ID',   render: d => `<code style="color:#ff4444;font-size:0.75rem">${d}</code>` },
      { data: 'order_date',    title: 'Fecha',      render: d => d || '—' },
      { data: 'customer_name', title: 'Cliente',    render: d => truncate(d, 22) },
      { data: 'region',        title: 'Región',     render: d => d || '—' },
      { data: 'category',      title: 'Categoría',  render: d => catBadge(d) },
      { data: 'product_name',  title: 'Producto',   render: d => `<span title="${d}">${truncate(d, 30)}</span>` },
      { data: 'sales',         title: 'Ventas',     render: d => fmtUSD(d), className: 'dt-right' },
      { data: 'profit',        title: 'Ganancia',   render: d => profitBadge(d), className: 'dt-right' },
    ],

    language: {
      search:       'Buscar:',
      lengthMenu:   'Mostrar _MENU_ registros',
      info:         'Mostrando _START_ – _END_ de _TOTAL_ registros',
      infoEmpty:    'Sin resultados',
      infoFiltered: '(filtrado de _MAX_)',
      paginate:     { first: '«', last: '»', next: '›', previous: '‹' },
      zeroRecords:  'No se encontraron registros',
      processing:   '<div style="display:flex;align-items:center;gap:8px;color:#b0b0b0;font-size:0.8rem"><div class="spinner-ring" style="width:22px;height:22px;border-width:3px"></div> Cargando…</div>',
    },

    drawCallback: function() {
      // Resaltar filas con pérdida
      $('#tablaDetalle tbody tr').each(function() {
        const profitCell = $(this).find('td:eq(7)').text();
        if (profitCell.startsWith('-') || profitCell.startsWith('$-')) {
          $(this).css('background', 'rgba(255,26,26,0.04)');
        }
      });
    },
  });
}

function reloadTable() {
  if (dtInstance) {
    dtInstance.ajax.reload(null, false);
  } else {
    initDataTable();
  }
}

/* Arrancar al cargar el DOM */
document.addEventListener('DOMContentLoaded', () => {
  initDataTable();

  // Botones (si no los maneja dashboard.js)
  if (!window._dtButtonsBound) {
    window._dtButtonsBound = true;
    document.getElementById('btn-apply')?.addEventListener('click', reloadTable);
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      ['f-year','f-region','f-category','f-segment']
        .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      reloadTable();
    });
  }
});
