
// ===== NAVBAR =====
function tNav(el){
  document.querySelectorAll('.nl.op').forEach(function(x){
    if(x!==el){x.classList.remove('op');if(x.nextElementSibling)x.nextElementSibling.classList.remove('op');}
  });
  el.classList.toggle('op');
  var dd=el.nextElementSibling;if(dd)dd.classList.toggle('op');
}
document.addEventListener('click',function(e){
  if(!e.target.closest('.ni')){
    document.querySelectorAll('.nl.op').forEach(function(x){x.classList.remove('op');});
    document.querySelectorAll('.dd.op').forEach(function(x){x.classList.remove('op');});
  }
});


function openM(id){ try{ var el=document.getElementById(id); if(el) el.classList.add('op'); }catch(e){ console.warn('openM',id,e); } }
function closeM(id){ try{ var el=document.getElementById(id); if(el) el.classList.remove('op'); }catch(e){ console.warn('closeM',id,e); } }
function wip(n){
  document.getElementById('wip-t').textContent=n||'Em Desenvolvimento';
  document.getElementById('wip-m').textContent='"'+n+'" está em desenvolvimento e será disponibilizado em breve.';
  openM('m-wip');
}
function logH(a,d){var u=usuarioAtual?usuarioAtual.nome:'Sistema';DB.hist.unshift({data:hojeStr(),hora:agoraStr(),user:u,acao:a,det:d});}
function gv(id){var el=document.getElementById(id);return el?el.value:'';}
function sv(id,v){var el=document.getElementById(id);if(el)el.value=(v===null||v===undefined)?'':v;}

document.addEventListener('DOMContentLoaded', function(){
  var gs = document.getElementById('global-search-input');
  if(gs){
    gs.addEventListener('focus',function(){this.classList.add('focus-input');});
    gs.addEventListener('blur',function(){this.classList.remove('focus-input');});
    gs.addEventListener('input',function(){this.classList.toggle('typed', this.value.length>0);});
  }
});

