// ─── PEDIDOS EM ATRASO ──────────────────────────────────────
function pedidosEmAtraso(){
  var hoje = new Date();
  hoje.setHours(0,0,0,0);
  var all = lastPeds.concat(DB.ped);
  return all.filter(function(p){
    // Só considera Pendente (não Confirmado, não Cancelado)
    if(p.status === 'Confirmado' || p.status === 'Cancelado') return false;
    // Precisa ter data de entrega
    var entregaStr = p.dataEntrega || '';
    if(!entregaStr || entregaStr === '—') return false;
    var entrega = strToDate(entregaStr);
    if(!entrega) return false;
    entrega.setHours(0,0,0,0);
    return entrega < hoje;
  });
}

function diasEmAtraso(dataEntregaStr){
  var hoje = new Date(); hoje.setHours(0,0,0,0);
  var entrega = strToDate(dataEntregaStr);
  if(!entrega) return 0;
  entrega.setHours(0,0,0,0);
  return Math.floor((hoje - entrega) / (1000 * 60 * 60 * 24));
}

function atualizarBotaoAtraso(){
  var atrasados = pedidosEmAtraso();
  var btn = document.getElementById('btn-atraso');
  var cnt = document.getElementById('atraso-count');
  if(!btn) return;
  if(atrasados.length > 0){
    btn.style.display = 'flex';
    if(cnt) cnt.textContent = atrasados.length;
    // Pulsar mais forte se muitos atrasos
    btn.style.background = atrasados.length >= 5 ? '#dc2626' : '#f59e0b';
  } else {
    btn.style.display = 'none';
  }
}

function abrirModalAtraso(){
  var atrasados = pedidosEmAtraso();
  var cnt = document.getElementById('m-atraso-count');
  if(cnt) cnt.textContent = atrasados.length + ' pedido' + (atrasados.length !== 1 ? 's' : '');

  var tbody = document.getElementById('tbody-atraso');
  if(!tbody) return;

  if(!atrasados.length){
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--mt);padding:20px">Nenhum pedido em atraso! 🎉</td></tr>';
    openM('m-atraso'); return;
  }

  // Ordenar do mais atrasado para o menos
  atrasados.sort(function(a,b){
    return diasEmAtraso(b.dataEntrega||'') - diasEmAtraso(a.dataEntrega||'');
  });

  tbody.innerHTML = atrasados.map(function(p){
    var dias = diasEmAtraso(p.dataEntrega || '');
    var urgencia = dias >= 7
      ? 'background:#fef2f2;font-weight:700'
      : dias >= 3
        ? 'background:#fffbeb'
        : '';
    var diasStyle = dias >= 7
      ? 'color:#dc2626;font-weight:700'
      : dias >= 3
        ? 'color:#d97706;font-weight:600'
        : 'color:#b45309;font-weight:500';
    var criado = p.criadoEm || (p.data + ' ' + (p.hora||''));
    return '<tr style="'+urgencia+'">'
      + '<td style="color:var(--acc);font-weight:700;cursor:pointer" onclick="carregaPed('+p.num+');closeM(&quot;m-atraso&quot;);showPg(&quot;pedido&quot;)">#'+p.num+'</td>'
      + '<td style="font-size:10px">'+criado+'</td>'
      + '<td>'+p.cli+'</td>'
      + '<td>'+p.resp+'</td>'
      + '<td style="color:#dc2626;font-weight:600">'+( p.dataEntrega||'—' )+'</td>'
      + '<td><span style="'+diasStyle+'">'+dias+' dia'+(dias!==1?'s':'')+'</span></td>'
      + '<td style="color:var(--gn);font-weight:600">R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td>'
      + '<td style="white-space:nowrap">'
        + '<button class="bedit" onclick="carregaPed('+p.num+');closeM(&quot;m-atraso&quot;);showPg(&quot;pedido&quot;)">Abrir</button> '
        + '<button class="bedit" style="background:var(--gnbg);color:var(--gn);border-color:#86efac" '
          + 'onclick="marcarConcluido('+p.num+')">✓ Concluir</button>'
        + '</td>'
      + '</tr>';
  }).join('');

  openM('m-atraso');
}

function marcarConcluido(num){
  if(!confirm('Marcar pedido #'+num+' como Confirmado?')) return;
  // Atualizar em DB.ped
  var ped = DB.ped.find(function(p){ return p.num===num; });
  if(ped) ped.status = 'Confirmado';
  // Atualizar em lastPeds
  var lp = lastPeds.find(function(p){ return p.num===num; });
  if(lp) lp.status = 'Confirmado';
  logH('Pedido','#'+num+' marcado como Confirmado');
  salvarDB();
  renderKPIs();
  atualizarBotaoAtraso();
  // Re-renderizar o modal com dados atualizados
  abrirModalAtraso();
  showToast('✅ Pedido #'+num+' marcado como Confirmado','ok',3000);
}

// ═══════════════════════════════════════════════════════════════════
// INICIALIZAÇÃO ÚNICA (tema, relógio, calendários, menu de tema)
// ═══════════════════════════════════════════════════════════════════
function initApp(){
  try{
    if(typeof initTheme==='function') initTheme();
    if(typeof tickClock==='function') tickClock();
    if(_clockInterval) clearInterval(_clockInterval);
    _clockInterval=setInterval(function(){
      if(typeof tickClock==='function') tickClock();
    },1000);
    if(typeof atualizarDataTopo==='function') atualizarDataTopo();
    if(typeof calInit==='function'){
      calInit('rd1','rd2');
      calInit('rd2','rd1');
    }
    document.addEventListener('click',function(e){
      if(!e.target.closest('.theme-wrap')){
        var tm=document.getElementById('themeMenu');
        if(tm) tm.classList.remove('op');
      }
    });
  }catch(e){ console.warn('initApp',e); }
}
document.addEventListener('DOMContentLoaded',initApp);
