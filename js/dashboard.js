/* FinMonitor - Dashboard View */
const Dashboard = (() => {
  let charts = {};
  let filters = {
    month: new Date().getMonth() + 1,
    year:  new Date().getFullYear(),
    responsible: 'all', categoryId: 'all', accountId: 'all', status: 'all'
  };

  function render() {
    document.getElementById('topbar-title').textContent = 'Dashboard';
    document.getElementById('content-area').innerHTML = buildHTML();
    bindFilters();
    updateDashboard();
  }

  function buildHTML() {
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) =>
      `<option value="${i + 1}" ${i + 1 === filters.month ? 'selected' : ''}>${Utils.monthName(i + 1)}</option>`
    ).join('');
    const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]
      .map(y => `<option value="${y}" ${y === filters.year ? 'selected' : ''}>${y}</option>`).join('');
    return `
    <div class="page-header">
      <div><h2 class="page-title">Dashboard</h2><p class="page-subtitle">Visão geral das suas finanças</p></div>
    </div>
    <div class="filter-bar">
      <span class="filter-label">Filtros:</span>
      <select id="f-month">${months}</select>
      <select id="f-year">${years}</select>
      <select id="f-responsible">
        <option value="all">Todos</option>
        <option value="Jean"   ${filters.responsible==='Jean'   ?'selected':''}>Jean</option>
        <option value="Samara" ${filters.responsible==='Samara' ?'selected':''}>Samara</option>
      </select>
      <select id="f-status">
        <option value="all">Todos os status</option>
        <option value="aberto">Aberto</option>
        <option value="atrasado">Atrasado</option>
        <option value="deduzido">Deduzido</option>
        <option value="recebido">Recebido</option>
      </select>
    </div>
    <div class="cards-grid" id="dash-cards"></div>
    <div class="resp-grid"  id="dash-resp"></div>
    <div class="charts-grid">
      <div class="chart-card"><div class="chart-title">Despesas por Categoria</div><div class="chart-wrap" style="height:280px"><canvas id="ch-cat"></canvas></div></div>
      <div class="chart-card"><div class="chart-title">Jean vs Samara</div><div class="chart-wrap" style="height:280px"><canvas id="ch-resp"></canvas></div></div>
      <div class="chart-card"><div class="chart-title">Evolução Mensal (últimos 6 meses)</div><div class="chart-wrap" style="height:280px"><canvas id="ch-monthly"></canvas></div></div>
      <div class="chart-card"><div class="chart-title">Maiores Categorias de Gasto</div><div class="chart-wrap" style="height:280px"><canvas id="ch-top"></canvas></div></div>
    </div>`;
  }

  function bindFilters() {
    ['f-month','f-year','f-responsible','f-status'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        filters.month       = parseInt(document.getElementById('f-month').value);
        filters.year        = parseInt(document.getElementById('f-year').value);
        filters.responsible = document.getElementById('f-responsible').value;
        filters.status      = document.getElementById('f-status').value;
        updateDashboard();
      });
    });
  }

  /** Retorna lançamentos do período filtrado */
  function getFilteredTx() {
    return DB.getAll('transactions').filter(tx => {
      const my = Utils.getMonthYear(tx.dueDate);
      if (!my || my.month !== filters.month || my.year !== filters.year) return false;
      if (filters.responsible !== 'all' && tx.responsible !== filters.responsible) return false;
      const s = Utils.calcStatus(tx);
      if (filters.status !== 'all' && s !== filters.status) return false;
      return true;
    });
  }

  function updateDashboard() {
    const txs = DB.getAll('transactions').filter(tx => {
      const my = Utils.getMonthYear(tx.dueDate);
      return my && my.month === filters.month && my.year === filters.year &&
        (filters.responsible === 'all' || tx.responsible === filters.responsible);
    });

    /* ---------- CARDS ---------- */

    // A Pagar: despesas em aberto ou atrasadas
    const toPay = txs
      .filter(t => t.type === 'pagar' && ['aberto','atrasado'].includes(Utils.calcStatus(t)))
      .reduce((s, t) => s + t.amount, 0);

    // A Receber: receitas (receber) ainda em aberto
    const toReceive = txs
      .filter(t => t.type === 'receber' && Utils.calcStatus(t) === 'aberto')
      .reduce((s, t) => s + t.amount, 0);

    // Total deduzido no período: despesas quitadas (pagar→deduzido) + lançamentos tipo 'pago'
    const totalDeducted = txs
      .filter(t => Utils.calcStatus(t) === 'deduzido')
      .reduce((s, t) => s + t.amount, 0);

    // Total recebido no período: todas as receitas com status recebido
    const totalReceived = txs
      .filter(t => Utils.calcStatus(t) === 'recebido' && Utils.isIncomeType(t.type))
      .reduce((s, t) => s + t.amount, 0);

    // Salários lançados (recebidos ou abertos) no período
    const totalSalary = txs
      .filter(t => t.type === 'salario')
      .reduce((s, t) => s + t.amount, 0);

    const saldo = totalReceived - totalDeducted;

    document.getElementById('dash-cards').innerHTML = `
      ${card('A Pagar',          Utils.formatBRL(toPay),       'val-red',    'red',    svgDown())}
      ${card('A Receber',        Utils.formatBRL(toReceive),   'val-blue',   'blue',   svgUp())}
      ${card('Deduzido no Mês',  Utils.formatBRL(totalDeducted),'val-purple','purple', svgMinus())}
      ${card('Recebido no Mês',  Utils.formatBRL(totalReceived),'val-green', 'green',  svgCheck())}
      ${card('Saldo do Período', Utils.formatBRL(saldo), saldo>=0?'val-green':'val-red', saldo>=0?'green':'red', svgBal())}
    `;

    /* ---------- RESPONSÁVEIS ---------- */
    const respCard = (name, cls) => {
      const rTxs = txs.filter(t => t.responsible === name);
      const income  = rTxs.filter(t => Utils.isIncomeType(t.type)).reduce((s,t)=>s+t.amount,0);
      const expense = rTxs.filter(t => ['deduzido'].includes(Utils.calcStatus(t))).reduce((s,t)=>s+t.amount,0);
      const salary  = rTxs.filter(t => t.type==='salario').reduce((s,t)=>s+t.amount,0);
      const bal     = income - expense;
      return `<div class="resp-card">
        <div class="resp-av ${cls}">${name[0]}</div>
        <div class="resp-info">
          <div class="resp-name">${name}</div>
          <div class="resp-balance ${bal>=0?'val-green':'val-red'}">${Utils.formatBRL(bal)}</div>
          <div class="resp-details">
            <span class="val-green">↑ ${Utils.formatBRL(income)}</span>
            <span class="val-red">↓ ${Utils.formatBRL(expense)}</span>
            ${salary>0?`<span style="color:var(--yellow)">💰 Sal. ${Utils.formatBRL(salary)}</span>`:''}
          </div>
        </div>
      </div>`;
    };
    document.getElementById('dash-resp').innerHTML =
      respCard('Jean','') + respCard('Samara','samara');

    buildCharts(txs);
  }

  function card(label, value, valCls, colorCls, icon) {
    return `<div class="card card-${colorCls}">
      <div class="card-icon">${icon}</div>
      <div class="card-label">${label}</div>
      <div class="card-value ${valCls}">${value}</div>
    </div>`;
  }

  function destroyChart(id) {
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
  }

  function buildCharts(txs) {
    const cats = DB.getAll('categories');
    const all6 = DB.getAll('transactions');
    const now  = new Date();

    /* -- Chart 1: Despesas por categoria (donut) -- */
    destroyChart('cat');
    const expByCat = {};
    txs.filter(t => Utils.isExpenseType(t.type) || t.type === 'pago')
       .forEach(t => { expByCat[t.categoryId] = (expByCat[t.categoryId]||0) + t.amount; });
    const catIds    = Object.keys(expByCat);
    const catLabels = catIds.map(id => cats.find(c=>c.id===id)?.name || 'Outros');
    const catColors = catIds.map(id => cats.find(c=>c.id===id)?.color || '#6B7280');
    const catVals   = catIds.map(id => expByCat[id]);
    const ctx1 = document.getElementById('ch-cat');
    if (ctx1) {
      if (!catVals.length) {
        ctx1.parentElement.innerHTML = '<div class="empty-state" style="padding:40px"><div class="ei">📊</div><p>Sem despesas no período</p></div>';
      } else {
        charts['cat'] = new Chart(ctx1, {
          type: 'doughnut',
          data: { labels: catLabels, datasets: [{ data: catVals, backgroundColor: catColors, borderWidth: 0 }] },
          options: { responsive:true, maintainAspectRatio:false,
            plugins: { legend: { position:'right', labels:{ color:'#94A3B8', font:{size:11}, boxWidth:12 } } } }
        });
      }
    }

    /* -- Chart 2: Jean vs Samara (bar) -- */
    destroyChart('resp');
    const rIncome  = { Jean: 0, Samara: 0 };
    const rExpense = { Jean: 0, Samara: 0 };
    const rSalary  = { Jean: 0, Samara: 0 };
    txs.forEach(t => {
      const r = t.responsible;
      if (r !== 'Jean' && r !== 'Samara') return;
      if (Utils.isIncomeType(t.type)) rIncome[r]   += t.amount;
      if (t.type === 'salario')        rSalary[r]   += t.amount;
      if (Utils.isExpenseType(t.type) || t.type==='pago') rExpense[r] += t.amount;
    });
    const ctx2 = document.getElementById('ch-resp');
    if (ctx2) {
      charts['resp'] = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: ['Jean','Samara'],
          datasets: [
            { label:'Receitas',  data:[rIncome.Jean, rIncome.Samara],  backgroundColor:'#10B981', borderRadius:6 },
            { label:'Despesas',  data:[rExpense.Jean,rExpense.Samara], backgroundColor:'#EF4444', borderRadius:6 },
            { label:'Salário',   data:[rSalary.Jean, rSalary.Samara],  backgroundColor:'#F59E0B', borderRadius:6 },
          ]
        },
        options: { responsive:true, maintainAspectRatio:false,
          plugins:{ legend:{ labels:{ color:'#94A3B8', font:{size:11} } } },
          scales:{
            x:{ ticks:{color:'#94A3B8'}, grid:{color:'rgba(148,163,184,.08)'} },
            y:{ ticks:{color:'#94A3B8', callback:v=>'R$'+v.toLocaleString('pt-BR')}, grid:{color:'rgba(148,163,184,.08)'} }
          }
        }
      });
    }

    /* -- Chart 3: Evolução mensal (line, últimos 6 meses) -- */
    destroyChart('monthly');
    const months6 = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5-i), 1);
      return { year:d.getFullYear(), month:d.getMonth()+1, label:Utils.monthName(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2) };
    });
    const incomeByM = months6.map(m =>
      all6.filter(t => { const my=Utils.getMonthYear(t.dueDate); return my&&my.year===m.year&&my.month===m.month&&Utils.isIncomeType(t.type); })
          .reduce((s,t)=>s+t.amount,0)
    );
    const expByM = months6.map(m =>
      all6.filter(t => { const my=Utils.getMonthYear(t.dueDate); return my&&my.year===m.year&&my.month===m.month&&(Utils.isExpenseType(t.type)||t.type==='pago'); })
          .reduce((s,t)=>s+t.amount,0)
    );
    const ctx3 = document.getElementById('ch-monthly');
    if (ctx3) {
      charts['monthly'] = new Chart(ctx3, {
        type: 'line',
        data: {
          labels: months6.map(m=>m.label),
          datasets: [
            { label:'Receitas', data:incomeByM, borderColor:'#10B981', backgroundColor:'rgba(16,185,129,.1)', fill:true, tension:.4, pointRadius:4, pointBackgroundColor:'#10B981' },
            { label:'Despesas', data:expByM,    borderColor:'#EF4444', backgroundColor:'rgba(239,68,68,.1)',  fill:true, tension:.4, pointRadius:4, pointBackgroundColor:'#EF4444' },
          ]
        },
        options: { responsive:true, maintainAspectRatio:false,
          plugins:{ legend:{ labels:{ color:'#94A3B8', font:{size:11} } } },
          scales:{
            x:{ ticks:{color:'#94A3B8'}, grid:{color:'rgba(148,163,184,.08)'} },
            y:{ ticks:{color:'#94A3B8'}, grid:{color:'rgba(148,163,184,.08)'} }
          }
        }
      });
    }

    /* -- Chart 4: Top categorias de gasto (horizontal bar) -- */
    destroyChart('top');
    const sorted = Object.entries(expByCat).sort((a,b)=>b[1]-a[1]).slice(0,6);
    const ctx4 = document.getElementById('ch-top');
    if (ctx4) {
      if (!sorted.length) {
        ctx4.parentElement.innerHTML = '<div class="empty-state" style="padding:40px"><div class="ei">📉</div><p>Sem gastos no período</p></div>';
      } else {
        charts['top'] = new Chart(ctx4, {
          type: 'bar',
          data: {
            labels: sorted.map(([id])=>cats.find(c=>c.id===id)?.name||'Outros'),
            datasets: [{ data:sorted.map(([,v])=>v), backgroundColor:sorted.map(([id])=>cats.find(c=>c.id===id)?.color||'#6B7280'), borderRadius:6 }]
          },
          options: { indexAxis:'y', responsive:true, maintainAspectRatio:false,
            plugins:{ legend:{display:false} },
            scales:{
              x:{ ticks:{color:'#94A3B8'}, grid:{color:'rgba(148,163,184,.08)'} },
              y:{ ticks:{color:'#94A3B8'}, grid:{display:false} }
            }
          }
        });
      }
    }
  }

  function svgDown()  { return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>`; }
  function svgUp()    { return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`; }
  function svgCheck() { return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`; }
  function svgMinus() { return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>`; }
  function svgBal()   { return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>`; }

  return { render };
})();
