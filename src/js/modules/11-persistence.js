// ═══════════════════════════════════════════════════════════════
// PERSISTÊNCIA — Supabase + localStorage fallback
// ═══════════════════════════════════════════════════════════════
// using global buscarDados, inserirDados, atualizarDados, deletarDados

window.lastSupabaseFetch = 0;
window.isLoadingData = false;

function showLoading(){
  window.isLoadingData = true;
  var ld = document.getElementById('dashboard-loading');
  if(ld) ld.style.display = 'block';
  var err = document.getElementById('dashboard-error');
  if(err) err.style.display = 'none';
  renderPedSide();
}

function hideLoading(){
  window.isLoadingData = false;
  var ld = document.getElementById('dashboard-loading');
  if(ld) ld.style.display = 'none';
  renderPedSide();
}

window.loadDataFromSupabase = async function() {
  showLoading();
  try {
    var now = Date.now();
    // Cache in-memory/localStorage por 2 minutos
    if(now - window.lastSupabaseFetch < 2 * 60 * 1000 && DB.cli.length && DB.prod.length && DB.ped.length){
      console.log('Usando cache local Supabase, evitando requisição redundante');
      return;
    }

    const usuario_id = window.usuarioAtual.id;
    // Load clientes
    DB.cli = await buscarDados('clientes', { usuario_id }) || [];
    // Load produtos
    DB.prod = await buscarDados('produtos', { usuario_id }) || [];
    // Load pedidos
    DB.ped = await buscarDados('pedidos', { usuario_id }) || [];
    window.lastSupabaseFetch = now;
    console.log('Dados carregados do Supabase');
  } catch (error) {
    console.error('Erro ao carregar dados do Supabase, usando localStorage:', error);
    var err = document.getElementById('dashboard-error');
    if(err) err.style.display = 'block';
    carregarDados(); // Fallback
  } finally {
    hideLoading();
  }
}

function retryLoadDataFromSupabase(){
  var err = document.getElementById('dashboard-error');
  if(err) err.style.display = 'none';
  loadDataFromSupabase().then(function(){
    if(typeof atualizarBotaoAtraso==='function') atualizarBotaoAtraso();
    if(typeof renderPedSideDebounced==='function') renderPedSideDebounced();
  });
}

function salvarDados(){
  try{
    if(!LS_OK){
      console.warn('localStorage indisponível — dados não salvos.');
      return;
    }
    var payload={
      DB:DB,
      lastPeds:lastPeds,
      memos:memos,
      USERS:USERS,
      ts:new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }catch(e){
    console.warn('Não foi possível salvar no localStorage:',e);
  }
}

function carregarDados(){
  try{
    if(!LS_OK)return false;
    var raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return false;
    var payload=JSON.parse(raw);
    if(!payload||typeof payload!=='object'||!payload.DB)return false;
    // Restaurar DB
    DB.cli  = payload.DB.cli  || [];
    DB.prod = payload.DB.prod || [];
    DB.ped  = payload.DB.ped  || [];
    DB.hist = payload.DB.hist || [];
    DB.transp   = payload.DB.transp   || [];
    DB.np   = payload.DB.np   || 1;
    DB.nped = payload.DB.nped || 6956;
    // Restaurar lastPeds (pedidos recentes do painel)
    if(payload.lastPeds && payload.lastPeds.length){
      lastPeds=payload.lastPeds;
    }
    // Restaurar memos
    if(payload.memos && payload.memos.length){
      memos=payload.memos;
    }
    // Restaurar usuários (preservar senhas)
    if(Array.isArray(payload.USERS)&&payload.USERS.length){
      payload.USERS.forEach(function(u){
        if(!u||!u.login)return;
        var exists=USERS.find(function(x){return x.login===u.login;});
        if(exists){
          exists.pw=u.pw;
          exists.perfil=u.perfil;
          exists.ativo=u.ativo;
        }else{
          USERS.push(u);
        }
      });
    }
    console.log('DB carregado: '+DB.cli.length+' clientes, '+DB.prod.length+' produtos, '+DB.ped.length+' pedidos');
    return true;
  }catch(e){
    console.warn('Erro ao carregar dados (storage pode estar corrompido):',e);
    try{
      localStorage.removeItem(STORAGE_KEY);
    }catch(_){ }
    return false;
  }
}

function carregarDB(){ return carregarDados(); }

function limparDB(){
  if(!confirm('ATENÇÃO: Isso apagará TODOS os dados cadastrados (clientes, produtos, pedidos, histórico).\nEsta ação é irreversível!\n\nDeseja continuar?'))return;
  try{
    if(LS_OK) localStorage.removeItem(STORAGE_KEY);
    DB={cli:[],prod:[],ped:[],hist:[],transp:[],nc:1,np:1,nped:6956};
    lastPeds=_lastPedsDemo.slice();
    memos=_memosDemo.slice();
    alert('Dados resetados. Recarregue a página.');
    location.reload();
  }catch(e){alert('Erro ao limpar dados.');}
}

function exportarDB(){
  try{
    var json=JSON.stringify({DB:DB,lastPeds:lastPeds,memos:memos,USERS:USERS,exportedAt:new Date().toISOString()},null,2);
    var blob=new Blob([json],{type:'application/json'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;
    a.download='dynatec_backup_'+hojeStr().replace(/\//g,'-')+'.json';
    a.click();
    URL.revokeObjectURL(url);
    logH('Backup','Dados exportados em JSON');
  }catch(e){alert('Erro ao exportar: '+e.message);}
}

function importarDB(){
  var input=document.createElement('input');
  input.type='file';input.accept='.json';
  input.onchange=function(e){
    var f=e.target.files[0];if(!f)return;
    var r=new FileReader();
    r.onload=function(ev){
      try{
        var payload=JSON.parse(ev.target.result);
        if(!payload.DB)throw new Error('Formato inválido');
        if(!confirm('Importar dados de '+f.name+'?\nIsso substituirá todos os dados atuais.'))return;
        DB=payload.DB;
        if(payload.lastPeds)lastPeds=payload.lastPeds;
        if(payload.memos)memos=payload.memos;
        salvarDados();
        logH('Importação','Dados importados de '+f.name);
        alert('Dados importados com sucesso!');
        location.reload();
      }catch(err){alert('Erro ao importar: '+err.message);}
    };
    r.readAsText(f);
  };
  input.click();
}

// Auto-save a cada 30 segundos e antes de fechar a aba (apenas com sessão ativa)
setInterval(function(){
  if(usuarioAtual) salvarDados();
},30000);
window.addEventListener('beforeunload',function(){
  if(usuarioAtual) salvarDados();
});

