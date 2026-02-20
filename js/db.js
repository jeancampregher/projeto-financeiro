/* FinMonitor - Database Layer */
const DB = (() => {
  const K = {
    users: 'fm_users', session: 'fm_session',
    categories: 'fm_categories', accounts: 'fm_accounts', transactions: 'fm_transactions'
  };

  const DEFAULT_ADMIN = {
    id: 'u-admin', email: 'jeoncampregher@gmail.com',
    password: '@Jean123', role: 'admin', name: 'Jean'
  };

  const DEFAULT_CATEGORIES = [
    { id: 'c1', name: 'Alimentação',    type: 'despesa', icon: '🍽️', color: '#F97316' },
    { id: 'c2', name: 'Saúde',          type: 'despesa', icon: '❤️',  color: '#EF4444' },
    { id: 'c3', name: 'Transporte',     type: 'despesa', icon: '🚗', color: '#3B82F6' },
    { id: 'c4', name: 'Lazer',          type: 'despesa', icon: '🎮', color: '#8B5CF6' },
    { id: 'c5', name: 'Educação',       type: 'despesa', icon: '📚', color: '#06B6D4' },
    { id: 'c6', name: 'Moradia',        type: 'despesa', icon: '🏠', color: '#84CC16' },
    { id: 'c7', name: 'Roupas',         type: 'despesa', icon: '👕', color: '#EC4899' },
    { id: 'c8', name: 'Supermercado',   type: 'despesa', icon: '🛒', color: '#14B8A6' },
    { id: 'c9', name: 'Outros',         type: 'despesa', icon: '📦', color: '#6B7280' },
    { id: 'c10', name: 'Salário',       type: 'receita', icon: '💰', color: '#10B981' },
    { id: 'c11', name: 'Freelance',     type: 'receita', icon: '💼', color: '#F59E0B' },
    { id: 'c12', name: 'Investimentos', type: 'receita', icon: '📈', color: '#22C55E' },
    { id: 'c13', name: 'Outras Rendas', type: 'receita', icon: '💵', color: '#A3E635' },
  ];

  const DEFAULT_ACCOUNTS = [
    { id: 'a1', name: 'Banco', type: 'banco', icon: '🏦' },
    { id: 'a2', name: 'Carteira', type: 'carteira', icon: '👛' },
    { id: 'a3', name: 'Cartão de Crédito', type: 'cartao', icon: '💳' },
  ];

  function init() {
    if (!ls(K.users)) save(K.users, [DEFAULT_ADMIN]);
    if (!ls(K.categories)) save(K.categories, DEFAULT_CATEGORIES);
    if (!ls(K.accounts)) save(K.accounts, DEFAULT_ACCOUNTS);
    if (!ls(K.transactions)) save(K.transactions, []);
  }

  function ls(key) { return localStorage.getItem(key); }
  function save(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
  function load(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }

  function getAll(key) { return load(K[key]); }
  function getById(key, id) { return getAll(key).find(x => x.id === id) || null; }

  function create(key, data) {
    const items = getAll(key);
    const item = { ...data, id: data.id || uid(), createdAt: now(), updatedAt: now() };
    items.push(item);
    save(K[key], items);
    return item;
  }

  function update(key, id, data) {
    const items = getAll(key);
    const i = items.findIndex(x => x.id === id);
    if (i < 0) return null;
    items[i] = { ...items[i], ...data, updatedAt: now() };
    save(K[key], items);
    return items[i];
  }

  function remove(key, id) {
    const items = getAll(key).filter(x => x.id !== id);
    save(K[key], items);
  }

  function getSession() {
    const s = ls(K.session); return s ? JSON.parse(s) : null;
  }
  function setSession(user) { save(K.session, { ...user, loginAt: now() }); }
  function clearSession() { localStorage.removeItem(K.session); }

  function uid() { return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8); }
  function now() { return new Date().toISOString(); }

  return { init, getAll, getById, create, update, remove, getSession, setSession, clearSession, uid };
})();
