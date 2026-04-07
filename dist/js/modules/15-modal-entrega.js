// ─── EDITAR DATA DE ENTREGA ───────────────────────────────
function abrirEditarEntrega(){
  var dc=document.getElementById('m-entrega-criacao');
  if(dc)dc.textContent=_pedCriadoEm||'—';
  var inp=document.getElementById('m-entrega-data');
  if(inp){
    inp.value=_pedEntrega||calcDataEntregaPadrao();
    inp.setAttribute('data-cal-init','');  // reset cal para reinicializar
  }
  openM('m-entrega');
  // Inicializar calendário do campo de entrega
  setTimeout(function(){
    var inp2=document.getElementById('m-entrega-data');
    if(inp2&&!inp2.getAttribute('data-cal-init2')){
      inp2.setAttribute('data-cal-init2','1');
      inp2.addEventListener('click',function(){calOpen('m-entrega-data',null);});
    }
  },100);
}

function setEntregaDias(dias){
  var base=new Date();base.setHours(0,0,0,0);
  var nova;
  if(dias<=25){
    nova=adicionarDiasUteis(base,dias);
  }else{
    // dias corridos para prazos longos
    nova=new Date(base.getTime());
    nova.setDate(nova.getDate()+dias);
  }
  var inp=document.getElementById('m-entrega-data');
  if(inp)inp.value=dateToStr(nova);
}

function confirmarEntrega(){
  var inp=document.getElementById('m-entrega-data');
  if(!inp||!inp.value){showToast('⚠ Informe a data de entrega.','err',2500);return;}
  _pedEntrega=inp.value;
  var de=document.getElementById('pdata-entrega');
  if(de)de.textContent=_pedEntrega;
  // Se já tem um pedido salvo, atualizar
  var num=parseInt((document.getElementById('pnl')||{}).textContent)||0;
  if(num>0){
    var ped=DB.ped.find(function(p){return p.num===num;});
    if(ped){ped.dataEntrega=_pedEntrega;salvarDB();}
    var lp=lastPeds.find(function(p){return p.num===num;});
    if(lp)lp.dataEntrega=_pedEntrega;
  }
  atualizarBotaoAtraso();
  showToast('✅ Data de entrega: '+_pedEntrega,'ok',3000);
  closeM('m-entrega');
}

