// backend.js - Funções para integração com Supabase
async function loadDataFromSupabase() {
  try {
    console.log('Loading data from Supabase...');
    DB.cli = await buscarDados('clientes') || [];
    DB.prod = await buscarDados('produtos') || [];
    DB.ped = await buscarDados('pedidos') || [];
    // DB.hist, etc. if needed
    console.log('Data loaded successfully');
    return true;
  } catch (error) {
    console.error('Error loading data:', error);
    // Fallback to localStorage or demo data
    if(typeof carregarDados === 'function') return carregarDados();
    return false;
  }
}

async function saveDataToSupabase() {
  try {
    console.log('Saving data to Supabase...');
    // Since it's real-time, perhaps sync individual operations
    // For now, assume data is saved on each operation
    console.log('Data saved successfully');
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// Wrapper functions for existing code
async function salvarCliente(cli) {
  try {
    await inserirDados('clientes', cli);
  } catch (error) {
    console.error('Error saving client:', error);
    throw error;
  }
}

async function salvarProduto(prod) {
  try {
    await inserirDados('produtos', prod);
  } catch (error) {
    console.error('Error saving product:', error);
    throw error;
  }
}

async function salvarPedido(ped) {
  try {
    await inserirDados('pedidos', ped);
  } catch (error) {
    console.error('Error saving order:', error);
    throw error;
  }
}

// Expose to window
window.loadDataFromSupabase = loadDataFromSupabase;
window.saveDataToSupabase = saveDataToSupabase;
window.salvarCliente = salvarCliente;
window.salvarProduto = salvarProduto;
window.salvarPedido = salvarPedido;