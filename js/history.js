/* FinMonitor - History View */
const History = (() => {
  let filters = { month: new Date().getMonth() + 1, year: new Date().getFullYear(), responsible: 'all', categoryId: 'all' };
  let page = 1;
  const perPage = 20;

  function render() {
    document.getElementById('topbar-title').textContent = 'Histórico de Pagamentos';
    document.getElementById('content-area').innerHTML = buildHTML();
    bindEvents();
    renderTable();
  }

  function buildHTML() {
    const cats = DB.getAll('categories');
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i + 1 === filters.month ? 'selected' : ''}>${Utils.monthName(i + 1)}</option>`).join('');
    const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => `<option value="${y}" ${y === filters.year ? 'selected' : ''}>${y}</option>`).join('');
    const catOpts = cats.map(c => `<option value="${c.id}" ${c.id === filters.categoryId ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('');
    return `
    <div class="page-header">
      <div><h2 class="page-title">Histórico de Pagamentos</h2><p class="page-subtitle">Lançamentos pagos e recebidos</p></div>
    </div>
    <div class="filter-bar">
      <span class="filter-label">Filtros:</span>
      <select class="fi" id="hf-month">${months}</select>
      <select class="fi" id="hf-year">${years}</select>
      <select class="fi" id="hf-resp">
        <option value="all">Todos</option>
        <option value="Jean" ${filters.responsible==='Jean'?'selected':''}>Jean</option>
        <option value="Samara" ${filters.responsible==='Samara'?'selected':''}>Samara</option>
      </select>
      <select class="fi" id="hf-cat"><option value="all">Categorias</option>${catOpts}</select>
    </div>
    <div class="table-card">
      <div class="table-toolbar">
        <div style="display:flex;gap:16px;flex-wrap:wrap" id="hist-summary"></div>
        <span id="hist-count" style="font-size:13px;color:var(--text3)"></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Data Pagamento</th><th>Vencimento</th><th>Descrição</th><th>Tipo</th>
            <th>Categoria</th><th>Conta</th><th>Responsável</th><th>Valor</th>
          </tr></thead>
          <tbody id="hist-tbody"></tbody>
        </table>
      </div>
      <div class="pagination" id="hist-pagination"></div>
    </div>`;
  }

  function bindEvents() {
    ['hf-month','hf-year','hf-resp','hf-cat'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { readFilters(); page = 1; renderTable(); });
    });
  }

  function readFilters() {
    filters.month = parseInt(document.getElementById('hf-month').value);
    filters.year = parseInt(document.getElementById('hf-year').value);
    filters.responsible = document.getElementById('hf-resp').value;
    filters.categoryId = document.getElementById('hf-cat').value;
  }

  function getFiltered() {
    return DB.getAll('transactions').filter(tx => {
      const status = Utils.calcStatus(tx);
      if (status !== 'pago' && status !== 'recebido') return false;
      // Filter by paidAt month/year if available, else dueDate
      const refDate = tx.paidAt || tx.dueDate;
      const my = Utils.getMonthYear(refDate);
      if (!my || my.month !== filters.month || my.year !== filters.year) return false;
      if (filters.responsible !== 'all' && tx.responsible !== filters.responsible) return false;
      if (filters.categoryId !== 'all' && tx.categoryId !== filters.categoryId) return false;
      return true;
    }).sort((a, b) => new Date(b.paidAt || b.dueDate) - new Date(a.paidAt || a.dueDate));
  }

  function renderTable() {
    const cats = DB.getAll('categories');
    const accs = DB.getAll('accounts');
    const all = getFiltered();
    const total = all.length;
    const pages = Math.ceil(total / perPage) || 1;
    if (page > pages) page = pages;
    const slice = all.slice((page - 1) * perPage, page * perPage);

    // Summary
    const totalPaid = all.filter(t => Utils.calcStatus(t) === 'pago').reduce((s, t) => s + t.amount, 0);
    const totalRec = all.filter(t => Utils.calcStatus(t) === 'recebido').reduce((s, t) => s + t.amount, 0);
    const summary = document.getElementById('hist-summary');
    if (summary) {
      summary.innerHTML = `
        <span style="font-size:13px"><span style="color:var(--text3)">Total pago:</span> <strong style="color:var(--red)">${Utils.formatBRL(totalPaid)}</strong></span>
        <span style="font-size:13px"><span style="color:var(--text3)">Total recebido:</span> <strong style="color:var(--green)">${Utils.formatBRL(totalRec)}</strong></span>
        <span style="font-size:13px"><span style="color:var(--text3)">Saldo:</span> <strong style="${totalRec-totalPaid>=0?'color:var(--green)':'color:var(--red)'}">${Utils.formatBRL(totalRec - totalPaid)}</strong></span>`;
    }

    const countEl = document.getElementById('hist-count');
    if (countEl) countEl.textContent = `${total} registro${total !== 1 ? 's' : ''}`;

    const tbody = document.getElementById('hist-tbody');
    if (!tbody) return;
    if (slice.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="ei">📜</div><h3>Nenhum registro encontrado</h3><p>Não há pagamentos ou recebimentos no período selecionado.</p></div></td></tr>`;
    } else {
      tbody.innerHTML = slice.map(tx => {
        const cat = cats.find(c => c.id === tx.categoryId);
        const acc = accs.find(a => a.id === tx.accountId);
        const s = Utils.calcStatus(tx);
        const isExp = s === 'pago';
        return `<tr>
          <td>${Utils.formatDate(tx.paidAt || tx.dueDate)}</td>
          <td>${Utils.formatDate(tx.dueDate)}</td>
          <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis">${tx.description}</td>
          <td>${Utils.typeBadge(tx.type)}</td>
          <td><span class="category-chip">${cat ? `<span class="cat-dot" style="background:${cat.color}"></span>${cat.icon} ${cat.name}` : '-'}</span></td>
          <td>${acc ? acc.name : '-'}</td>
          <td>${Utils.responsibleChip(tx.responsible)}</td>
          <td class="${isExp ? 'amount-neg' : 'amount-pos'}">${isExp ? '- ' : '+ '}${Utils.formatBRL(tx.amount)}</td>
        </tr>`;
      }).join('');
    }

    const pagEl = document.getElementById('hist-pagination');
    if (pagEl) {
      if (all.length === 0) { pagEl.innerHTML = ''; return; }
      const start = (page - 1) * perPage + 1;
      const end = Math.min(page * perPage, all.length);
      let btns = '';
      for (let i = 1; i <= pages; i++) btns += `<button class="pag-btn ${i === page ? 'active' : ''}" onclick="History._goPage(${i})">${i}</button>`;
      pagEl.innerHTML = `<span>Mostrando ${start}–${end} de ${all.length}</span><div class="pag-btns">${btns}</div>`;
    }
  }

  function _goPage(p) { page = p; renderTable(); }

  return { render, _goPage };
})();
