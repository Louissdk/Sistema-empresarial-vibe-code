// supabaseClient.js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = 'https://seuxnezrtmvjyofjbcga.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_K2Grk1ukw8E-yQt3IlszSQ_Cvlq537L'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// 🔥 ESSA LINHA RESOLVE SEU ERRO
window.supabase = supabase

console.log('✅ Supabase carregado')

export { supabase }

// ==========================
// 🔐 AUTENTICAÇÃO
// ==========================

export const signUp = async (email, password) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    console.error('SignUp error:', error.message);
    throw error;
  }

  return data;
};

export const signIn = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error('SignIn error:', error.message);
    throw error;
  }

  return data;
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('Logout error:', error.message);
    throw error;
  }
};

export const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    console.error('Get user error:', error.message);
    throw error;
  }

  return data.user;
};

// ==========================
// 📦 CRUD GENÉRICO
// ==========================

export const inserirDados = async (table, data) => {
  const { data: inserted, error } = await supabase
    .from(table)
    .insert(data)
    .select();

  if (error) {
    console.error(`Insert error (${table}):`, error.message);
    throw error;
  }

  return inserted;
};

export const buscarDados = async (table, filters = {}) => {
  let query = supabase.from(table).select('*');

  Object.entries(filters).forEach(([key, value]) => {
    query = query.eq(key, value);
  });

  const { data, error } = await query;

  if (error) {
    console.error(`Fetch error (${table}):`, error.message);
    throw error;
  }

  return data;
};

export const atualizarDados = async (table, id, data) => {
  const { data: updated, error } = await supabase
    .from(table)
    .update(data)
    .eq('id', id)
    .select();

  if (error) {
    console.error(`Update error (${table}):`, error.message);
    throw error;
  }

  return updated;
};

export const deletarDados = async (table, id) => {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id);

  if (error) {
    console.error(`Delete error (${table}):`, error.message);
    throw error;
  }
};

// ==========================
// 🔄 SESSÃO
// ==========================

supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth state:', event);

  if (event === 'SIGNED_IN') {
    localStorage.setItem('supabase_session', JSON.stringify(session));
  }

  if (event === 'SIGNED_OUT') {
    localStorage.removeItem('supabase_session');
  }
});

// ==========================
// 🌐 GLOBAL (opcional)
// ==========================

window.supabase = supabase;
window.signUp = signUp;
window.signIn = signIn;
window.logout = logout;
window.getCurrentUser = getCurrentUser;
window.inserirDados = inserirDados;
window.buscarDados = buscarDados;
window.atualizarDados = atualizarDados;
window.deletarDados = deletarDados;