
// ── TOAST ──
var _toastTimer=null;
function showToast(msg,tipo,dur){
  var el=document.getElementById('toast');
  if(!el)return;
  el.textContent=msg;
  el.className='show '+(tipo||'');
  if(_toastTimer)clearTimeout(_toastTimer);
  _toastTimer=setTimeout(function(){el.className='';},dur||2800);
}

// Toast após salvar (sessão logada)
var _salvarDadosCore=salvarDados;
salvarDados=function(){
  _salvarDadosCore();
  if(usuarioAtual && typeof showToast==='function'){
    try{ showToast('💾 Dados salvos automaticamente','ok',2000); }catch(_){ }
  }
};
salvarDB=function(){ salvarDados(); };

