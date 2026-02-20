/* FinMonitor - Main App Controller (Supabase Auth) */

/* ===================== MODAL ===================== */
const Modal = (() => {
  function open(title, bodyHTML) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHTML;
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
    document.body.style.overflow = '';
  }
  return { open, close };
})();

/* ===================== CONFIRM ===================== */
const Confirm = (() => {
  let _cb = null;
  function show(title, msg, cb) {
    _cb = cb;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-msg').textContent = msg;
    document.getElementById('confirm-overlay').classList.remove('hidden');
  }
  function _yes() { if (_cb) _cb(); _close(); }
  function _no() { _close(); }
  function _close() { document.getElementById('confirm-overlay').classList.add('hidden'); _cb = null; }
  return { show, _yes, _no };
})();

/* ===================== TOAST ===================== */
const Toast = (() => {
  const ICONS = {
    success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
    error:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info:    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  };
  function show(message, type = 'success', duration = 3500) {
    const wrap = document.getElementById('toast-wrap');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<span class="toast-icon">${ICONS[type] || ICONS.info}</span><span>${message}</span>`;
    wrap.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0'; t.style.transform = 'translateX(20px)'; t.style.transition = '.3s';
      setTimeout(() => t.remove(), 300);
    }, duration);
  }
  return { show };
})();

/* ===================== APP ===================== */
const App = (() => {
  const VIEWS = { dashboard: 'Dashboard', transactions: 'Lançamentos', history: 'Histórico', settings: 'Configurações' };

  /** Inicializa o app: dados locais + verifica sessão Supabase */
  async function init() {
    DB.init();
    setupEvents();
    updateTopbarDate();

    // Mostrar loading indicator enquanto verifica sessão
    showLoading(true);

    try {
      const user = await Auth.current();
      if (user) {
        showApp(user);
      } else {
        showLogin();
      }
    } catch (err) {
      console.error('[App] init error:', err);
      showLogin();
    } finally {
      showLoading(false);
    }

    // Ouvir mudanças de sessão (ex: expiração, logout em outra aba)
    Auth.onAuthStateChange((user) => {
      if (!user) {
        showLogin();
        Toast.show('Sessão encerrada. Faça login novamente.', 'info');
      }
    });
  }

  function showLoading(visible) {
    // Esconde ambas as telas durante o carregamento inicial
    if (visible) {
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('app-screen').classList.add('hidden');
    }
  }

  function showLogin() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-screen').classList.add('hidden');
    // Limpa campos do form
    const emailEl = document.getElementById('li-email');
    const pwEl = document.getElementById('li-pw');
    if (emailEl) emailEl.value = '';
    if (pwEl) pwEl.value = '';
  }

  function showApp(user) {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');

    // Atualiza UI com dados do usuário
    const name = user.name || user.email || 'Usuário';
    const initial = name[0].toUpperCase();
    const isAdmin = user.role === 'admin';

    document.getElementById('sb-avatar').textContent = initial;
    document.getElementById('topbar-avatar').textContent = initial;
    document.getElementById('sb-user-name').textContent = name;
    document.getElementById('sb-user-role').textContent = isAdmin ? 'Administrador' : 'Usuário';

    // Navega para a view adequada
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    navigate(hash);
  }

  function navigate(view) {
    if (!VIEWS[view]) view = 'dashboard';
    document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
    window.location.hash = view;
    closeSidebar();
    const ct = document.getElementById('content-area');
    if (ct) ct.innerHTML = '';
    if (view === 'dashboard') Dashboard.render();
    else if (view === 'transactions') Transactions.render();
    else if (view === 'history') History.render();
    else if (view === 'settings') Settings.render();
  }

  function setupEvents() {
    // ---- Login Form (async) ----
    document.getElementById('login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = document.getElementById('li-email').value.trim();
      const pw = document.getElementById('li-pw').value;
      const errEl = document.getElementById('login-error');
      const btn = document.getElementById('btn-login');

      if (!email || !pw) {
        errEl.textContent = 'Preencha e-mail e senha.';
        errEl.style.display = 'block';
        return;
      }

      // Estado de loading
      btn.disabled = true;
      btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation:spin 1s linear infinite"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg> Autenticando...`;
      errEl.style.display = 'none';

      try {
        const r = await Auth.login(email, pw);

        if (r.success) {
          errEl.style.display = 'none';
          showApp(r.user);
        } else {
          errEl.textContent = r.error;
          errEl.style.display = 'block';
        }
      } catch (err) {
        errEl.textContent = 'Erro inesperado. Verifique sua conexão.';
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.innerHTML = 'Entrar <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      }
    });

    // ---- Toggle password ----
    document.getElementById('btn-toggle-pw').addEventListener('click', () => {
      const inp = document.getElementById('li-pw');
      const open = document.getElementById('eye-open');
      const closed = document.getElementById('eye-closed');
      if (inp.type === 'password') {
        inp.type = 'text'; open.style.display = 'none'; closed.style.display = '';
      } else {
        inp.type = 'password'; open.style.display = ''; closed.style.display = 'none';
      }
    });

    // ---- Logout (async) ----
    document.getElementById('btn-logout').addEventListener('click', () => {
      Confirm.show('Sair do sistema', 'Deseja realmente encerrar sua sessão?', async () => {
        try {
          await Auth.logout();
          showLogin();
          Toast.show('Sessão encerrada com sucesso.', 'info');
        } catch (err) {
          DB.clearSession();
          showLogin();
        }
      });
    });

    // ---- Nav items ----
    document.querySelectorAll('.nav-item').forEach(el => {
      el.addEventListener('click', e => { e.preventDefault(); navigate(el.dataset.view); });
    });

    // ---- Hash change ----
    window.addEventListener('hashchange', () => navigate(window.location.hash.replace('#', '')));

    // ---- Sidebar ----
    document.getElementById('btn-sb-toggle').addEventListener('click', openSidebar);
    document.getElementById('btn-sb-close').addEventListener('click', closeSidebar);
    document.getElementById('sidebar-overlay').addEventListener('click', closeSidebar);

    // ---- Modal ----
    document.getElementById('btn-modal-close').addEventListener('click', Modal.close);
    document.getElementById('modal-overlay').addEventListener('click', e => {
      if (e.target.id === 'modal-overlay') Modal.close();
    });

    // ---- Confirm ----
    document.getElementById('btn-confirm-yes').addEventListener('click', Confirm._yes);
    document.getElementById('btn-confirm-no').addEventListener('click', Confirm._no);
    document.getElementById('confirm-overlay').addEventListener('click', e => {
      if (e.target.id === 'confirm-overlay') Confirm._no();
    });
  }

  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.remove('hidden');
  }
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.add('hidden');
  }

  function updateTopbarDate() {
    const el = document.getElementById('topbar-date');
    if (!el) return;
    el.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  return { init, navigate };
})();

/* ---- Spin animation for loading button ---- */
const _spinStyle = document.createElement('style');
_spinStyle.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(_spinStyle);

/* ===================== BOOT ===================== */
document.addEventListener('DOMContentLoaded', () => App.init());
