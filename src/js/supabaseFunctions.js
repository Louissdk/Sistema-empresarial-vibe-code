// supabaseFunctions.js
import { supabase } from './services/supabaseClient.js';

// Generic CRUD functions
async function inserirDados(tabela, dados) {
  try {
    const { data, error } = await supabase.from(tabela).insert(dados).select();
    if (error) throw error;
    console.log(`Dados inseridos na tabela ${tabela}:`, data);
    return data;
  } catch (error) {
    console.error(`Erro ao inserir em ${tabela}:`, error);
    throw error;
  }
}

async function buscarDados(tabela, filtros = {}) {
  try {
    let query = supabase.from(tabela).select('*');
    Object.keys(filtros).forEach(key => {
      query = query.eq(key, filtros[key]);
    });
    const { data, error } = await query;
    if (error) throw error;
    console.log(`Dados buscados da tabela ${tabela}:`, data);
    return data;
  } catch (error) {
    console.error(`Erro ao buscar em ${tabela}:`, error);
    throw error;
  }
}

async function atualizarDados(tabela, id, dados) {
  try {
    const { data, error } = await supabase.from(tabela).update(dados).eq('id', id).select();
    if (error) throw error;
    console.log(`Dados atualizados na tabela ${tabela}:`, data);
    return data;
  } catch (error) {
    console.error(`Erro ao atualizar em ${tabela}:`, error);
    throw error;
  }
}

async function deletarDados(tabela, id) {
  try {
    const { error } = await supabase.from(tabela).delete().eq('id', id);
    if (error) throw error;
    console.log(`Dados deletados da tabela ${tabela} com id ${id}`);
  } catch (error) {
    console.error(`Erro ao deletar em ${tabela}:`, error);
    throw error;
  }
}

// Specific functions
window.salvarClienteSupabase = async function(cliente, usuario_id) {
  const dbObj = {
    nome: (cliente.nome || '').trim(),
    cnpj: (cliente.cnpj || '').trim() || null,
    telefone: (cliente.telefone || cliente.tel1 || '').trim() || null,
    email: (cliente.email || '').trim() || null,
    usuario_id: usuario_id
  };
  if (!dbObj.nome || !dbObj.cnpj) {
    throw new Error('Nome e CNPJ são obrigatórios para salvar cliente.');
  }
  return await inserirDados('clientes', dbObj);
};

window.atualizarCliente = async function(id, cliente) {
  return await atualizarDados('clientes', id, cliente);
};

window.salvarProdutoSupabase = async function(produto, usuario_id) {
  const dbObj = {
    nome: (produto.nome || produto.desc || '').trim(),
    preco: Number(produto.preco || produto.custo || 0) || 0,
    estoque: Number(produto.estoque || produto.estq || 0) || 0,
    usuario_id: usuario_id
  };
  if (!dbObj.nome) {
    throw new Error('Nome de produto é obrigatório.');
  }
  return await inserirDados('produtos', dbObj);
};

window.atualizarProduto = async function(id, produto) {
  return await atualizarDados('produtos', id, produto);
};

window.deletarProduto = async function(id) {
  return await deletarDados('produtos', id);
};

window.criarPedido = async function(pedido) {
  return await inserirDados('pedidos', pedido);
};

window.atualizarPedido = async function(id, pedido) {
  return await atualizarDados('pedidos', id, pedido);
};

window.adicionarItemPedido = async function(item) {
  return await inserirDados('itens_pedido', item);
};

window.atualizarItemPedido = async function(id, item) {
  return await atualizarDados('itens_pedido', id, item);
};



window.buscarPedidos = async function(filtros = {}) {
  return await buscarDados('pedidos', filtros);
};

window.buscarItensPedido = async function(pedidoId) {
  return await buscarDados('itens_pedido', { pedido_id: pedidoId });
};

window.uploadImagemPedido = async function(pedidoId, file) {
  try {
    const fileName = `${pedidoId}/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage.from('fotos-pedido').upload(fileName, file);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from('fotos-pedido').getPublicUrl(fileName);
    const url = urlData.publicUrl;
    await inserirDados('fotos_pedido', { pedido_id: pedidoId, url });
    console.log('Imagem uploaded:', url);
    return url;
  } catch (error) {
    console.error('Erro ao fazer upload da imagem:', error);
    throw error;
  }
}

// Authentication functions
window.signUpComUsuario = async function(username, password, nome) {
  try {
    const dominio = window.DOMINIO || 'app.com';
    const email = username + '@' + dominio;
    // Check if username exists
    const { data: existing } = await supabase.from('profiles').select('id').eq('username', username);
    if (existing && existing.length > 0) {
      throw new Error('Username já existe');
    }
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    // Create profile
    await supabase.from('profiles').insert({ id: data.user.id, username, nome });
    console.log('User signed up:', data);
    return data;
  } catch (error) {
    console.error('Erro no signUp:', error);
    throw error;
  }
}

window.signInComUsuario = async function(username, password) {
  try {
    const dominio = window.DOMINIO || 'app.com';
    const email = username + '@' + dominio;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Fetch profile
    const { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
    if (profileError) throw profileError;
    console.log('User signed in:', data);
    return { ...data, profile };
  } catch (error) {
    console.error('Erro no signIn:', error);
    throw error;
  }
}

window.signOut = async function() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    console.log('User signed out');
  } catch (error) {
    console.error('Erro no signOut:', error);
    throw error;
  }
}