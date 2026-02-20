/* FinMonitor - Transactions View */
const Transactions = (() => {
  let filters = { search: '', type: 'all', status: 'all', categoryId: 'all', accountId: 'all', responsible: 'all', month: new Date().getMonth() + 1, year: new Date().getFullYear() };
  let page = 1;
  const perPage = 15;

  function render() {
    document.getElementById('topbar-title').textContent = 'Lançamentos';
    document.getElementById('content-area').innerHTML = buildHTML();
    bindEvents();
    renderTable();
  }

  function buildHTML() {
    const cats = DB.getAll('categories');
    const accs = DB.getAll('accounts');
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i + 1 === filters.month ? 'selected' : ''}>${Utils.monthName(i + 1)}</option>`).join('');
    const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => `<option value="${y}" ${y === filters.year ? 'selected' : ''}>${y}</option>`).join('');
    const catOpts = cats.map(c => `<option value="${c.id}" ${c.id === filters.categoryId ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('');
    const accOpts = accs.map(a => `<option value="${a.id}" ${a.id === filters.accountId ? 'selected' : ''}>${a.name}</option>`).join('');
    return `
    <div class="page-header">
      <div><h2 class="page-title">Lançamentos</h2><p class="page-subtitle">Gerencie suas receitas e despesas</p></div>
      <button class="btn-success" id="btn-new-tx"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Novo Lançamento</button>
    </div>
    <div class="filter-bar">
      <span class="filter-label">Filtros:</span>
      <select class="fi" id="tf-month">${months}</select>
      <select class="fi" id="tf-year">${years}</select>
      <select class="fi" id="tf-type">
        <option value="all">Todos tipos</option>
        <option value="pagar" ${filters.type==='pagar'?'selected':''}>Pagar</option>
        <option value="receber" ${filters.type==='receber'?'selected':''}>Receber</option>
        <option value="pago" ${filters.type==='pago'?'selected':''}>Pago</option>
        <option value="salario" ${filters.type==='salario'?'selected':''}>Salário</option>
        <option value="outras_rendas" ${filters.type==='outras_rendas'?'selected':''}>Outras Rendas</option>
      </select>
      <select class="fi" id="tf-status">
        <option value="all">Todos status</option>
        <option value="aberto">Aberto</option>
        <option value="atrasado">Atrasado</option>
        <option value="pago">Pago</option>
        <option value="recebido">Recebido</option>
      </select>
      <select class="fi" id="tf-cat"><option value="all">Categorias</option>${catOpts}</select>
      <select class="fi" id="tf-acc"><option value="all">Contas</option>${accOpts}</select>
      <select class="fi" id="tf-resp">
        <option value="all">Responsáveis</option>
        <option value="Jean" ${filters.responsible==='Jean'?'selected':''}>Jean</option>
        <option value="Samara" ${filters.responsible==='Samara'?'selected':''}>Samara</option>
      </select>
    </div>
    <div class="table-card">
      <div class="table-toolbar">
        <div class="search-box">
          <span class="ii"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>
          <input type="text" class="fi" id="tf-search" placeholder="Buscar..." value="${filters.search}"/>
        </div>
        <span class="total-count" id="tx-count" style="font-size:13px;color:var(--text3)"></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Vencimento</th><th>Descrição</th><th>Tipo</th><th>Categoria</th>
            <th>Conta</th><th>Responsável</th><th>Valor</th><th>Status</th><th>Ações</th>
          </tr></thead>
          <tbody id="tx-tbody"></tbody>
        </table>
      </div>
      <div class="pagination" id="tx-pagination"></div>
    </div>`;
  }

  function bindEvents() {
    document.getElementById('btn-new-tx').addEventListener('click', () => openModal(null));
    ['tf-month','tf-year','tf-type','tf-status','tf-cat','tf-acc','tf-resp'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { readFilters(); page = 1; renderTable(); });
    });
    document.getElementById('tf-search').addEventListener('input', e => { filters.search = e.target.value; page = 1; renderTable(); });
  }

  function readFilters() {
    filters.month = parseInt(document.getElementById('tf-month').value);
    filters.year = parseInt(document.getElementById('tf-year').value);
    filters.type = document.getElementById('tf-type').value;
    filters.status = document.getElementById('tf-status').value;
    filters.categoryId = document.getElementById('tf-cat').value;
    filters.accountId = document.getElementById('tf-acc').value;
    filters.responsible = document.getElementById('tf-resp').value;
  }

  function getFiltered() {
    return DB.getAll('transactions').filter(tx => {
      const my = Utils.getMonthYear(tx.dueDate);
      if (!my || my.month !== filters.month || my.year !== filters.year) return false;
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      const s = Utils.calcStatus(tx);
      if (filters.status !== 'all' && s !== filters.status) return false;
      if (filters.categoryId !== 'all' && tx.categoryId !== filters.categoryId) return false;
      if (filters.accountId !== 'all' && tx.accountId !== filters.accountId) return false;
      if (filters.responsible !== 'all' && tx.responsible !== filters.responsible) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!tx.description.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }

  function renderTable() {
    const cats = DB.getAll('categories');
    const accs = DB.getAll('accounts');
    const all = getFiltered();
    const total = all.length;
    const pages = Math.ceil(total / perPage) || 1;
    if (page > pages) page = pages;
    const slice = all.slice((page - 1) * perPage, page * perPage);

    const count = document.getElementById('tx-count');
    if (count) count.textContent = `${total} lançamento${total !== 1 ? 's' : ''}`;

    const tbody = document.getElementById('tx-tbody');
    if (!tbody) return;

    if (slice.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="ei">📋</div><h3>Nenhum lançamento encontrado</h3><p>Tente ajustar os filtros ou crie um novo lançamento.</p></div></td></tr>`;
    } else {
      tbody.innerHTML = slice.map(tx => {
        const cat = cats.find(c => c.id === tx.categoryId);
        const acc = accs.find(a => a.id === tx.accountId);
        const s = Utils.calcStatus(tx);
        const isExp = tx.type === 'pagar';
        const amtCls = isExp ? 'amount-neg' : 'amount-pos';
        const amtPrefix = isExp ? '- ' : '+ ';
        const isPaidable = (tx.type === 'pagar' && s !== 'pago') || (tx.type === 'receber' && s !== 'recebido');
        const paidIcon = tx.type === 'pagar'
          ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`
          : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`;
        return `<tr>
          <td>${Utils.formatDate(tx.dueDate)}</td>
          <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis" title="${tx.description}">${tx.description}</td>
          <td>${Utils.typeBadge(tx.type)}</td>
          <td><span class="category-chip">${cat ? `<span class="cat-dot" style="background:${cat.color}"></span>${cat.icon} ${cat.name}` : '-'}</span></td>
          <td>${acc ? acc.name : '-'}</td>
          <td>${Utils.responsibleChip(tx.responsible)}</td>
          <td class="${amtCls}">${amtPrefix}${Utils.formatBRL(tx.amount)}</td>
          <td>${Utils.statusBadge(s)}</td>
          <td><div class="actions-cell">
            ${isPaidable ? `<button class="action-btn success" onclick="Transactions.markPaid('${tx.id}')" title="${tx.type==='pagar'?'Marcar como pago':'Marcar como recebido'}">${paidIcon}</button>` : ''}
            <button class="action-btn" onclick="Transactions.duplicate('${tx.id}')" title="Duplicar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg></button>
            <button class="action-btn" onclick="Transactions.edit('${tx.id}')" title="Editar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="action-btn danger" onclick="Transactions.remove('${tx.id}')" title="Excluir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
          </div></td>
        </tr>`;
      }).join('');
    }
    renderPagination(pages);
  }

  function renderPagination(pages) {
    const el = document.getElementById('tx-pagination');
    if (!el) return;
    const all = getFiltered();
    const start = (page - 1) * perPage + 1;
    const end = Math.min(page * perPage, all.length);
    if (all.length === 0) { el.innerHTML = ''; return; }
    let btns = '';
    for (let i = 1; i <= pages; i++) btns += `<button class="pag-btn ${i === page ? 'active' : ''}" onclick="Transactions.goPage(${i})">${i}</button>`;
    el.innerHTML = `<span>Mostrando ${start}–${end} de ${all.length}</span><div class="pag-btns">${btns}</div>`;
  }

  function goPage(p) { page = p; renderTable(); }

  function openModal(txId) {
    const tx = txId ? DB.getById('transactions', txId) : null;
    const cats = DB.getAll('categories');
    const accs = DB.getAll('accounts');
    const catOpts = cats.map(c => `<option value="${c.id}" ${tx && tx.categoryId === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('');
    const accOpts = accs.map(a => `<option value="${a.id}" ${tx && tx.accountId === a.id ? 'selected' : ''}>${a.name}</option>`).join('');
    const types = [['pagar','Pagar'],['receber','Receber'],['pago','Pago (Manual)'],['salario','Salário'],['outras_rendas','Outras Rendas']];
    const typeOpts = types.map(([v, l]) => `<option value="${v}" ${tx && tx.type === v ? 'selected' : ''}>${l}</option>`).join('');
    const respOpts = ['Jean','Samara'].map(r => `<option value="${r}" ${tx && tx.responsible === r ? 'selected' : ''}>${r}</option>`).join('');
    const fmtAmt = tx ? tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
    Modal.open(tx ? 'Editar Lançamento' : 'Novo Lançamento', `
      <form id="tx-form">
        <div class="modal-row">
          <div class="fg"><label class="flabel">Tipo *</label><select class="fi" id="tx-type" required><option value="">Selecione...</option>${typeOpts}</select></div>
          <div class="fg"><label class="flabel">Responsável *</label><select class="fi" id="tx-resp" required><option value="">Selecione...</option>${respOpts}</select></div>
        </div>
        <div class="fg"><label class="flabel">Descrição *</label><input type="text" class="fi" id="tx-desc" value="${tx ? tx.description : ''}" placeholder="Ex: Aluguel, Salário..." required/></div>
        <div class="modal-row">
          <div class="fg"><label class="flabel">Valor (R$) *</label><input type="text" class="fi" id="tx-amount" value="${fmtAmt}" placeholder="0,00" required inputmode="numeric"/></div>
          <div class="fg"><label class="flabel">Vencimento *</label><input type="date" class="fi" id="tx-due" value="${tx ? tx.dueDate : Utils.todayStr()}" required/></div>
        </div>
        <div class="modal-row">
          <div class="fg"><label class="flabel">Categoria *</label><select class="fi" id="tx-cat" required><option value="">Selecione...</option>${catOpts}</select></div>
          <div class="fg"><label class="flabel">Conta *</label><select class="fi" id="tx-acc" required><option value="">Selecione...</option>${accOpts}</select></div>
        </div>
        ${!tx ? `<div class="fg">
          <label class="checkbox-wrap"><input type="checkbox" id="tx-parcelado"/><span class="checkbox-custom"></span><span class="checkbox-label">Parcelamento</span></label>
          <div id="parcelas-wrap" style="display:none;margin-top:10px">
            <label class="flabel">Quantidade de Parcelas</label>
            <select class="fi" id="tx-parcelas">${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1}x</option>`).join('')}</select>
          </div>
        </div>` : ''}
        <div class="fg"><label class="flabel">Observações</label><textarea class="fi" id="tx-notes" rows="2" placeholder="Opcional...">${tx ? (tx.notes || '') : ''}</textarea></div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn-primary">Salvar</button>
        </div>
      </form>`);

    Utils.applyMoneyMask(document.getElementById('tx-amount'));
    if (!tx) {
      document.getElementById('tx-parcelado').addEventListener('change', e => {
        document.getElementById('parcelas-wrap').style.display = e.target.checked ? 'block' : 'none';
      });
    }
    document.getElementById('tx-form').addEventListener('submit', e => { e.preventDefault(); save(txId); });
  }

  function save(txId) {
    const type = document.getElementById('tx-type').value;
    const desc = document.getElementById('tx-desc').value.trim();
    const amount = Utils.parseBRL(document.getElementById('tx-amount').value);
    const dueDate = document.getElementById('tx-due').value;
    const categoryId = document.getElementById('tx-cat').value;
    const accountId = document.getElementById('tx-acc').value;
    const responsible = document.getElementById('tx-resp').value;
    const notes = document.getElementById('tx-notes').value.trim();
    if (!type || !desc || !amount || !dueDate || !categoryId || !accountId || !responsible) return Toast.show('Preencha todos os campos obrigatórios.', 'error');
    if (txId) {
      DB.update('transactions', txId, { type, description: desc, amount, dueDate, categoryId, accountId, responsible, notes });
      Toast.show('Lançamento atualizado!', 'success');
    } else {
      const parcelado = document.getElementById('tx-parcelado')?.checked;
      const parcelas = parcelado ? parseInt(document.getElementById('tx-parcelas').value) : 1;
      const baseAmount = parcelado ? parseFloat((amount / parcelas).toFixed(2)) : amount;
      for (let i = 0; i < parcelas; i++) {
        const d = parcelas > 1 ? Utils.addMonths(dueDate, i) : dueDate;
        const descFull = parcelas > 1 ? `${desc} (${i + 1}/${parcelas})` : desc;
        DB.create('transactions', { type, description: descFull, amount: baseAmount, dueDate: d, categoryId, accountId, responsible, notes, status: 'aberto' });
      }
      Toast.show(parcelas > 1 ? `${parcelas} parcelas criadas!` : 'Lançamento criado!', 'success');
    }
    Modal.close();
    renderTable();
  }

  function edit(id) { openModal(id); }

  function remove(id) {
    Confirm.show('Excluir lançamento', 'Tem certeza que deseja excluir este lançamento?', () => {
      DB.remove('transactions', id);
      Toast.show('Lançamento excluído.', 'info');
      renderTable();
    });
  }

  function duplicate(id) {
    const tx = DB.getById('transactions', id);
    if (!tx) return;
    const { id: _, createdAt, updatedAt, ...rest } = tx;
    DB.create('transactions', { ...rest, description: tx.description + ' (cópia)', status: 'aberto', paidAt: null });
    Toast.show('Lançamento duplicado!', 'success');
    renderTable();
  }

  function markPaid(id) {
    const tx = DB.getById('transactions', id);
    if (!tx) return;
    const newStatus = tx.type === 'pagar' ? 'pago' : 'recebido';
    DB.update('transactions', id, { status: newStatus, paidAt: Utils.todayStr() });
    Toast.show(`Marcado como ${newStatus}!`, 'success');
    renderTable();
  }

  return { render, edit, remove, duplicate, markPaid, goPage };
})();
