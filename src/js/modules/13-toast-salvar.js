
// ── TOAST ──
var _toastTimer=null;
function showToast(msg,tipo,dur){
  var el=document.getElementById('toast');
  var msgEl=document.getElementById('toast-msg');
  var barEl=el?el.querySelector('.bar'):null;
  if(!el||!msgEl)return;
  msgEl.textContent=msg;
  el.className='show '+(tipo||'');
  if(barEl){ barEl.style.animation = 'none'; void barEl.offsetWidth; barEl.style.animation = 'toastProgress '+((dur||2800)/1000)+'s linear forwards'; }
  if(_toastTimer) clearTimeout(_toastTimer);
  _toastTimer=setTimeout(function(){
    if(el){ el.className=''; }
  }, dur||2800);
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

