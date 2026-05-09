/* ═══════════════════════════════════════════════════════════════════
   dashboard.js  —  KPIs + Gráficos (Fetch API / Promises)
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

/* ─── PALETA ─────────────────────────────────── */
const C = {
  r1: '#ff1a1a', r2: '#cc0000', r3: '#ff4444',
  r4: '#ff6b35', r5: '#e63946', r6: '#c9184a',
  grey: '#6a6a6a', text: '#b0b0b0', border: '#2a2a2a', bg: '#1e1e1e',
  MULTI: ['#ff1a1a','#ff4444','#ff6b35','#e63946','#c9184a',
          '#cc0000','#ff8080','#ff9966','#e57373','#ef5350'],
};

/* ─── Chart.js defaults ──────────────────────── */
Chart.defaults.color          = C.text;
Chart.defaults.borderColor    = C.border;
Chart.defaults.font.family    = "'Segoe UI', system-ui, sans-serif";
Chart.defaults.font.size      = 12;

const charts  = {};
const TOOLTIP = {
  backgroundColor: '#161616',
  borderColor: C.r1, borderWidth: 1,
  titleColor: '#f5f5f5', bodyColor: C.text,
  padding: 10, cornerRadius: 8,
};

/* ─── HELPERS ────────────────────────────────── */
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

// Fetch API (Promise-based)
function fetchJSON(url) {
  return fetch(url)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
}

function setLoading(v) {
  document.getElementById('loading')?.classList.toggle('hidden', !v);
}

function fmtUSD(n) {
  return '$' + parseFloat(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* ─── KPIs ───────────────────────────────────── */
function loadKPIs(qs) {
  return fetchJSON('/api/kpis' + qs).then(d => {
    document.getElementById('kpi-sales').textContent   = fmtUSD(d.total_sales);
    document.getElementById('kpi-profit').textContent  = fmtUSD(d.total_profit);
    document.getElementById('kpi-orders').textContent  = d.total_orders.toLocaleString('es');
    document.getElementById('kpi-margin').textContent  = d.margin + '%';
  });
}

/* ─── CHART FACTORIES ────────────────────────── */
function kill(k) { if (charts[k]) { charts[k].destroy(); delete charts[k]; } }

function makeDonut(id, labels, data) {
  kill(id);
  const ctx = document.getElementById(id).getContext('2d');
  charts[id] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: C.MULTI.slice(0, labels.length),
        borderColor: '#161616',
        borderWidth: 3,
        hoverOffset: 10,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'right', labels: { color: C.text, boxWidth: 12, padding: 12, font: { size: 11 } } },
        tooltip: { ...TOOLTIP, callbacks: { label: c => ` ${c.label}: ${fmtUSD(c.parsed)}` } },
      },
    },
  });
}

function makeBar(id, labels, data, horizontal = false) {
  kill(id);
  const ctx = document.getElementById(id).getContext('2d');
  const scaleX = horizontal
    ? { grid: { color: C.border }, ticks: { color: C.text, callback: v => '$' + v } }
    : { grid: { display: false }, ticks: { color: C.text, maxRotation: 35 } };
  const scaleY = horizontal
    ? { grid: { display: false }, ticks: { color: C.text, font: { size: 10 } } }
    : { grid: { color: C.border }, ticks: { color: C.text, callback: v => '$' + v } };

  charts[id] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: ctx => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
          g.addColorStop(0, C.r1 + 'ee');
          g.addColorStop(1, C.r2 + '55');
          return g;
        },
        borderColor: C.r1,
        borderWidth: 1,
        borderRadius: 5,
        hoverBackgroundColor: C.r3 + 'cc',
      }],
    },
    options: {
      indexAxis: horizontal ? 'y' : 'x',
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...TOOLTIP, callbacks: { label: c => ` ${fmtUSD(c.parsed[horizontal ? 'x' : 'y'])}` } },
      },
      scales: { x: scaleX, y: scaleY },
    },
  });
}

function makeLine(id, labels, data) {
  kill(id);
  const ctx = document.getElementById(id).getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 280);
  grad.addColorStop(0, 'rgba(255,26,26,0.30)');
  grad.addColorStop(1, 'rgba(255,26,26,0.00)');

  charts[id] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        borderColor: C.r1,
        backgroundColor: grad,
        tension: 0.42,
        fill: true,
        pointBackgroundColor: C.r1,
        pointBorderColor: '#fff',
        pointRadius: 3,
        pointHoverRadius: 6,
        borderWidth: 2.5,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...TOOLTIP, callbacks: { label: c => ` ${fmtUSD(c.parsed.y)}` } },
      },
      scales: {
        x: { grid: { color: C.border }, ticks: { color: C.text, maxTicksLimit: 14, maxRotation: 35 } },
        y: { grid: { color: C.border }, ticks: { color: C.text, callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(0)+'K' : v) } },
      },
    },
  });
}

/* ─── CARGAR GRÁFICOS ────────────────────────── */
function loadCharts(qs) {
  return Promise.all([
    fetchJSON('/api/sales-category'  + qs),
    fetchJSON('/api/profit-region'   + qs),
    fetchJSON('/api/monthly-sales'   + qs),
    fetchJSON('/api/top10-products'  + qs),
  ]).then(([cat, reg, mon, top]) => {
    makeDonut('chartCategory', cat.labels, cat.data);
    makeBar('chartRegion',     reg.labels, reg.data, false);
    makeLine('chartMonthly',   mon.labels, mon.data);
    makeBar('chartTop10',      top.labels, top.data, true);
  });
}

/* ─── CARGA PRINCIPAL ────────────────────────── */
function loadAll() {
  setLoading(true);
  const qs = buildQuery(getFilters());

  Promise.all([
    loadKPIs(qs).catch(e => console.error('KPIs:', e)),
    loadCharts(qs).catch(e => console.error('Charts:', e)),
  ]).finally(() => setLoading(false));
}

/* ─── EVENTOS ────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-apply')?.addEventListener('click', loadAll);
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    ['f-year','f-region','f-category','f-segment']
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    loadAll();
  });

  // Actualizar contador del sidebar
  fetch('/api/kpis')
    .then(r => r.json())
    .then(d => {
      const el = document.getElementById('sb-total');
      if (el) el.textContent = d.total_orders.toLocaleString('es') + ' pedidos';
    });

  loadAll();
});
