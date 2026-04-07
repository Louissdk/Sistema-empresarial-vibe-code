// ═══════════════════════════════════════════════════════════════
// KPIs DINÂMICOS — recalcular sempre que necessário
// ═══════════════════════════════════════════════════════════════
function calcKPIs(){
  var hoje=hojeStr();
  var allPeds=lastPeds.concat(DB.ped);
  
  // Pedidos de hoje
  var pedsHoje=allPeds.filter(function(p){return p.data===hoje;});
  
  // Total do dia
  var totalHoje=pedsHoje.reduce(function(s,p){return s+(p.total||p.tot||0);},0);
  
  // Pendências (status Pendente)
  var pendencias=allPeds.filter(function(p){return p.status==='Pendente';}).length;
  
  // Clientes cadastrados
  var totalCli=DB.cli.length;
  
  return {pedsHoje:pedsHoje.length, totalHoje:totalHoje, pendencias:pendencias, totalCli:totalCli};
}

function renderKPIs(){
  var k=calcKPIs();
  // Atualizar os 4 cards do dashboard
  var cards=document.querySelectorAll('#pg-dash .kval');
  if(cards.length>=4){
    cards[0].textContent=k.pedsHoje;
    cards[0].style.color='var(--acc)';
    cards[1].textContent='R$ '+k.totalHoje.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
    cards[1].style.color='var(--gn)';
    cards[1].style.fontSize='13px';
    cards[2].textContent=k.totalCli;
    cards[2].style.color='var(--gn)';
    cards[3].textContent=k.pendencias;
    cards[3].style.color=k.pendencias>0?'var(--am)':'var(--gn)';
  }
  // Atualizar kpi-cli (referenciado em alguns lugares)
  var kpiCli=document.getElementById('kpi-cli');
  if(kpiCli)kpiCli.textContent=k.totalCli;
}

// ═══════════════════════════════════════════════════════════════
// DATA DO TOPO — atualizar em tempo real
// ═══════════════════════════════════════════════════════════════
function atualizarDataTopo(){
  var el=document.getElementById('tdate');
  if(!el)return;
  el.textContent=hojeStr();
}

