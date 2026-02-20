/**
 * FinMonitor - Supabase Client
 *
 * Equivalente a src/lib/supabaseClient.ts em projetos Next.js/Vite.
 *
 * Em Next.js/Vite, estas constantes viriam de:
 *   process.env.NEXT_PUBLIC_SUPABASE_URL
 *   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Neste projeto HTML puro, os valores são definidos diretamente aqui.
 * A chave abaixo é a ANON/PUBLISHABLE KEY — segura para uso no frontend.
 * NUNCA utilize a Service Role Key no código do navegador.
 */

// Equivalente a: process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_URL = 'https://sxgqraggmmbbibrynsem.supabase.co';

// Equivalente a: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SUPABASE_ANON_KEY = 'sb_publishable_grjM26t5tjcUCBUO1saBTA_EeiDL8-t';

/**
 * Instância global do cliente Supabase.
 * Carregada via CDN: @supabase/supabase-js (UMD build)
 * CDN: https://cdn.jsdelivr.net/npm/@supabase/supabase-js/dist/umd/supabase.js
 */
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,       // Mantém sessão no localStorage
    autoRefreshToken: true,     // Renova token automaticamente
    detectSessionInUrl: false,  // Não ler token da URL (sem magic link por ora)
  }
});
