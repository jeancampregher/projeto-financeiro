/**
 * FinMonitor - Auth Module (Supabase)
 *
 * Integra supabase.auth.signInWithPassword para autenticação.
 * Mantém compatibilidade com DB.setSession/clearSession para dados locais.
 */
const Auth = (() => {

  /**
   * Login via Supabase Auth.
   * Se o usuário admin padrão não existir no Supabase, realiza o sign-up automático
   * no primeiro acesso (apenas para o e-mail administrador configurado).
   * @returns {Promise<{success: boolean, user?: object, error?: string}>}
   */
  const DEFAULT_ADMIN_EMAIL = 'jeoncampregher@gmail.com';

  async function login(email, password) {
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        // Se as credenciais são inválidas e é o admin padrão,
        // tenta criar a conta automaticamente no primeiro acesso
        const isInvalidCred = error.message.includes('Invalid login credentials') ||
                              error.message.includes('invalid_grant');

        if (isInvalidCred && email.trim().toLowerCase() === DEFAULT_ADMIN_EMAIL) {
          return await _autoProvisionAdmin(email.trim(), password);
        }

        // Mensagens de erro amigáveis em PT-BR
        const errMap = {
          'Invalid login credentials':  'E-mail ou senha incorretos.',
          'Email not confirmed':        'Confirme seu e-mail antes de entrar.',
          'User not found':             'Usuário não encontrado.',
          'Too many requests':          'Muitas tentativas. Tente novamente em breve.',
          'Email logins are disabled':  'Login por e-mail desabilitado no projeto.',
        };
        const msg = errMap[error.message] || error.message || 'Erro ao autenticar.';
        console.error('[Auth] login error:', error);
        return { success: false, error: msg };
      }

      return _buildResult(data.user);

    } catch (err) {
      console.error('[Auth] unexpected error:', err);
      return { success: false, error: 'Erro inesperado. Verifique sua conexão.' };
    }
  }

  /** Provisiona o administrador padrão no primeiro acesso */
  async function _autoProvisionAdmin(email, password) {
    try {
      console.log('[Auth] Provisionando admin no primeiro acesso...');
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { name: 'Jean', role: 'admin' }
        }
      });

      if (error) {
        console.error('[Auth] signUp error:', error);
        return { success: false, error: 'Não foi possível criar o usuário admin. Verifique o Supabase Dashboard.' };
      }

      // Se e-mail de confirmação está desabilitado, o usuário já está logado
      if (data.session) {
        return _buildResult(data.user);
      }

      return {
        success: false,
        error: 'Conta criada! Verifique seu e-mail para confirmar antes de entrar, ou desative "Confirm email" no Supabase Dashboard.'
      };

    } catch (err) {
      console.error('[Auth] _autoProvisionAdmin error:', err);
      return { success: false, error: 'Erro ao provisionar usuário admin.' };
    }
  }

  function _buildResult(user) {
    const normalized = {
      id:    user.id,
      email: user.email,
      name:  user.user_metadata?.name || user.email.split('@')[0],
      role:  user.user_metadata?.role || user.app_metadata?.role || 'user',
    };
    DB.setSession(normalized);
    return { success: true, user: normalized };
  }

  /**
   * Encerra sessão no Supabase e limpa dados locais.
   */
  async function logout() {
    try {
      await supabaseClient.auth.signOut();
    } catch (err) {
      console.warn('[Auth] signOut error (ignored):', err);
    } finally {
      DB.clearSession();
    }
  }

  /**
   * Retorna o usuário da sessão ativa (Supabase → fallback LocalStorage).
   * @returns {Promise<object|null>}
   */
  async function current() {
    try {
      const { data: { session }, error } = await supabaseClient.auth.getSession();

      if (error) {
        console.warn('[Auth] getSession error:', error);
        return DB.getSession(); // fallback
      }

      if (session && session.user) {
        const u = session.user;
        const normalized = {
          id:    u.id,
          email: u.email,
          name:  u.user_metadata?.name || u.email.split('@')[0],
          role:  u.user_metadata?.role || u.app_metadata?.role || 'user',
        };
        DB.setSession(normalized); // atualiza cache local
        return normalized;
      }

      return null;

    } catch (err) {
      console.warn('[Auth] current() error, using local session:', err);
      return DB.getSession();
    }
  }

  /**
   * Listener para mudanças de estado da sessão Supabase.
   * Útil para detectar expiração de token ou logout em outra aba.
   */
  function onAuthStateChange(callback) {
    supabaseClient.auth.onAuthStateChange((event, session) => {
      console.log('[Auth] state changed:', event);
      if (event === 'SIGNED_OUT' || !session) {
        DB.clearSession();
        callback(null);
      } else if (event === 'SIGNED_IN' && session.user) {
        callback({
          id:    session.user.id,
          email: session.user.email,
          name:  session.user.user_metadata?.name || session.user.email.split('@')[0],
          role:  session.user.user_metadata?.role || 'user',
        });
      }
    });
  }

  return { login, logout, current, onAuthStateChange };
})();
