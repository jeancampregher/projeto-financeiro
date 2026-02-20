/* FinMonitor - Settings View */
const Settings = (() => {
  let activeTab = 'categories';

  const ICONS = ['🍽️','❤️','🚗','🎮','📚','🏠','👕','🛒','📦','💰','💼','📈','💵','🏦','👛','💳','✈️','🎬','💊','🛡️','📱','💡','🚿','🍕','☕','🍺','🎵','🎨','🏋️','📷','🐾','🎁','🏪','⛽','🚌','🎒','📝','💈','🎓','🏥','🌿','🍔','🌏','💻','🖥️','📊','🔧','🏗️','🧾','💸'];
  const COLORS = ['#EF4444','#F97316','#F59E0B','#84CC16','#10B981','#14B8A6','#06B6D4','#3B82F6','#6366F1','#8B5CF6','#A855F7','#EC4899','#F43F5E','#64748B','#22C55E','#0EA5E9'];

  let editingCatId = null;
  let editingAccId = null;

  function render() {
    document.getElementById('topbar-title').textContent = 'Configurações';
    document.getElementById('content-area').innerHTML = buildHTML();
    bindEvents();
    renderActive();
  }

  function buildHTML() {
    return `
    <div class="page-header">
      <div><h2 class="page-title">Configurações</h2><p class="page-subtitle">Gerencie categorias e contas</p></div>
    </div>
    <div class="tabs">
      <button class="tab-btn ${activeTab === 'categories' ? 'active' : ''}" id="tab-cats">Categorias</button>
      <button class="tab-btn ${activeTab === 'accounts' ? 'active' : ''}" id="tab-accs">Contas</button>
    </div>
    <div id="tab-content"></div>`;
  }

  function bindEvents() {
    document.getElementById('tab-cats').addEventListener('click', () => { activeTab = 'categories'; document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active')); document.getElementById('tab-cats').classList.add('active'); renderActive(); });
    document.getElementById('tab-accs').addEventListener('click', () => { activeTab = 'accounts'; document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active')); document.getElementById('tab-accs').classList.add('active'); renderActive(); });
  }

  function renderActive() {
    if (activeTab === 'categories') renderCategories();
    else renderAccounts();
  }

  /* ---- CATEGORIES ---- */
  function renderCategories() {
    const cats = DB.getAll('categories');
    const content = document.getElementById('tab-content');
    content.innerHTML = `
      <div class="section-header">
        <span class="section-title">Categorias (${cats.length})</span>
        <button class="btn-success btn-sm" id="btn-new-cat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Nova Categoria</button>
      </div>
      <div id="cat-list">${cats.map(catItem).join('')}</div>`;
    document.getElementById('btn-new-cat').addEventListener('click', () => openCatModal(null));
  }

  function catItem(c) {
    const typeLabel = { despesa: 'Despesa', receita: 'Receita', ambos: 'Ambos' }[c.type] || c.type;
    return `<div class="list-item">
      <div class="list-item-icon" style="background:${c.color}22">${c.icon}</div>
      <div class="list-item-info">
        <div class="list-item-name">${c.name}</div>
        <div class="list-item-sub">${typeLabel}</div>
      </div>
      <div class="list-item-actions">
        <button class="action-btn" onclick="Settings.editCat('${c.id}')" title="Editar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button class="action-btn danger" onclick="Settings.deleteCat('${c.id}')" title="Excluir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>
      </div>
    </div>`;
  }

  function openCatModal(id) {
    editingCatId = id;
    const cat = id ? DB.getById('categories', id) : null;
    const typeOpts = [['despesa','Despesa'],['receita','Receita'],['ambos','Ambos']].map(([v, l]) => `<option value="${v}" ${cat && cat.type === v ? 'selected' : ''}>${l}</option>`).join('');
    Modal.open(cat ? 'Editar Categoria' : 'Nova Categoria', `
      <form id="cat-form">
        <div class="fg"><label class="flabel">Nome *</label><input type="text" class="fi" id="cat-name" value="${cat ? cat.name : ''}" placeholder="Ex: Alimentação" required/></div>
        <div class="fg"><label class="flabel">Tipo *</label><select class="fi" id="cat-type" required><option value="">Selecione...</option>${typeOpts}</select></div>
        <div class="fg">
          <label class="flabel">Ícone *</label>
          <div style="margin-bottom:8px;display:flex;align-items:center;gap:8px">
            <span id="selected-icon" style="font-size:24px">${cat ? cat.icon : '📦'}</span>
            <span style="font-size:12px;color:var(--text3)">Ícone selecionado</span>
          </div>
          <div class="icon-picker-wrap" id="icon-picker">
            ${ICONS.map(ico => `<div class="icon-opt ${cat && cat.icon === ico ? 'selected' : ''}" data-icon="${ico}" onclick="Settings._selectIcon(this,'${ico}')">${ico}</div>`).join('')}
          </div>
        </div>
        <div class="fg">
          <label class="flabel">Cor *</label>
          <div class="color-picker-wrap" id="color-picker">
            ${COLORS.map(col => `<div class="color-opt ${cat && cat.color === col ? 'selected' : ''}" style="background:${col}" data-color="${col}" onclick="Settings._selectColor(this,'${col}')"></div>`).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn-primary">Salvar</button>
        </div>
      </form>`);
    // Default icon/color selection
    if (!cat) {
      const firstIcon = document.querySelector('.icon-opt');
      if (firstIcon) { firstIcon.classList.add('selected'); }
      const firstColor = document.querySelector('.color-opt');
      if (firstColor) { firstColor.classList.add('selected'); }
    }
    document.getElementById('cat-form').addEventListener('submit', e => { e.preventDefault(); saveCat(); });
  }

  function _selectIcon(el, icon) {
    document.querySelectorAll('.icon-opt').forEach(x => x.classList.remove('selected'));
    el.classList.add('selected');
    document.getElementById('selected-icon').textContent = icon;
  }

  function _selectColor(el, color) {
    document.querySelectorAll('.color-opt').forEach(x => x.classList.remove('selected'));
    el.classList.add('selected');
  }

  function saveCat() {
    const name = document.getElementById('cat-name').value.trim();
    const type = document.getElementById('cat-type').value;
    const icon = document.querySelector('.icon-opt.selected')?.dataset.icon || '📦';
    const color = document.querySelector('.color-opt.selected')?.dataset.color || '#6B7280';
    if (!name || !type) return Toast.show('Preencha nome e tipo.', 'error');
    if (editingCatId) {
      DB.update('categories', editingCatId, { name, type, icon, color });
      Toast.show('Categoria atualizada!', 'success');
    } else {
      DB.create('categories', { name, type, icon, color });
      Toast.show('Categoria criada!', 'success');
    }
    Modal.close();
    renderCategories();
  }

  function editCat(id) { openCatModal(id); }

  function deleteCat(id) {
    Confirm.show('Excluir categoria', 'Tem certeza? Os lançamentos vinculados perderão a categoria.', () => {
      DB.remove('categories', id);
      Toast.show('Categoria excluída.', 'info');
      renderCategories();
    });
  }

  /* ---- ACCOUNTS ---- */
  function renderAccounts() {
    const accs = DB.getAll('accounts');
    const content = document.getElementById('tab-content');
    content.innerHTML = `
      <div class="section-header">
        <span class="section-title">Contas (${accs.length})</span>
        <button class="btn-success btn-sm" id="btn-new-acc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Nova Conta</button>
      </div>
      <div id="acc-list">${accs.map(accItem).join('')}</div>`;
    document.getElementById('btn-new-acc').addEventListener('click', () => openAccModal(null));
  }

  function accItem(a) {
    const typeLabel = { banco: 'Banco', carteira: 'Carteira', cartao: 'Cartão' }[a.type] || a.type;
    return `<div class="list-item">
      <div class="list-item-icon" style="background:var(--primary-l)">${a.icon || '🏦'}</div>
      <div class="list-item-info">
        <div class="list-item-name">${a.name}</div>
        <div class="list-item-sub">${typeLabel}</div>
      </div>
      <div class="list-item-actions">
        <button class="action-btn" onclick="Settings.editAcc('${a.id}')" title="Editar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button class="action-btn danger" onclick="Settings.deleteAcc('${a.id}')" title="Excluir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>
      </div>
    </div>`;
  }

  function openAccModal(id) {
    editingAccId = id;
    const acc = id ? DB.getById('accounts', id) : null;
    const typeOpts = [['banco','Banco'],['carteira','Carteira'],['cartao','Cartão']].map(([v, l]) => `<option value="${v}" ${acc && acc.type === v ? 'selected' : ''}>${l}</option>`).join('');
    const accIcons = ['🏦','👛','💳','💰','🏧','📒'];
    Modal.open(acc ? 'Editar Conta' : 'Nova Conta', `
      <form id="acc-form">
        <div class="fg"><label class="flabel">Nome *</label><input type="text" class="fi" id="acc-name" value="${acc ? acc.name : ''}" placeholder="Ex: Banco do Brasil" required/></div>
        <div class="fg"><label class="flabel">Tipo *</label><select class="fi" id="acc-type" required><option value="">Selecione...</option>${typeOpts}</select></div>
        <div class="fg">
          <label class="flabel">Ícone</label>
          <div class="icon-picker-wrap" id="acc-icon-picker" style="max-height:80px">
            ${accIcons.map(ico => `<div class="icon-opt ${acc && acc.icon === ico ? 'selected' : ico === '🏦' && !acc ? 'selected' : ''}" data-icon="${ico}" onclick="Settings._selectAccIcon(this)">${ico}</div>`).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" onclick="Modal.close()">Cancelar</button>
          <button type="submit" class="btn-primary">Salvar</button>
        </div>
      </form>`);
    document.getElementById('acc-form').addEventListener('submit', e => { e.preventDefault(); saveAcc(); });
  }

  function _selectAccIcon(el) {
    document.querySelectorAll('#acc-icon-picker .icon-opt').forEach(x => x.classList.remove('selected'));
    el.classList.add('selected');
  }

  function saveAcc() {
    const name = document.getElementById('acc-name').value.trim();
    const type = document.getElementById('acc-type').value;
    const icon = document.querySelector('#acc-icon-picker .icon-opt.selected')?.dataset.icon || '🏦';
    if (!name || !type) return Toast.show('Preencha nome e tipo.', 'error');
    if (editingAccId) {
      DB.update('accounts', editingAccId, { name, type, icon });
      Toast.show('Conta atualizada!', 'success');
    } else {
      DB.create('accounts', { name, type, icon });
      Toast.show('Conta criada!', 'success');
    }
    Modal.close();
    renderAccounts();
  }

  function editAcc(id) { openAccModal(id); }

  function deleteAcc(id) {
    Confirm.show('Excluir conta', 'Tem certeza? Os lançamentos vinculados perderão a conta.', () => {
      DB.remove('accounts', id);
      Toast.show('Conta excluída.', 'info');
      renderAccounts();
    });
  }

  return { render, editCat, deleteCat, editAcc, deleteAcc, _selectIcon, _selectColor, _selectAccIcon };
})();
