// ─── PEDIDOS EM ATRASO ──────────────────────────────────────
var atrasoSortField='num';
var atrasoSortDir='desc';
var atrasoPage=1;
var atrasoLimit=20;

function formatStatusBadge(status){
  var map={
    'INICIADO':'badge bok',
    'EM PRODUÇÃO':'badge wn',
    'EM ATRASO':'badge dng',
    'CONCLUÍDO':'badge gn'
  };
  var clazz = map[status] || 'badge bpend';
  return '<span class="'+clazz+'">'+status+'</span>';
}

function parseDateStr(str){
  if(!str) return null;
  var parts = str.split('/');
  if(parts.length!==3) return null;
  return new Date(Number(parts[2]),Number(parts[1])-1,Number(parts[0]));
}

function setAtrasoSort(field){
  if(atrasoSortField===field){
    atrasoSortDir = (atrasoSortDir==='asc'?'desc':'asc');
  } else {
    atrasoSortField = field;
    atrasoSortDir = 'asc';
  }
  renderAtrasoTable();
}

function renderAtrasoTable(){
  var atrasados = pedidosEmAtraso();
  var statusFilter = (document.getElementById('atraso-status-filter')||{}).value || '';
  var cliFilter = (document.getElementById('atraso-client-filter')||{}).value.trim().toLowerCase();
  var dtFrom = (document.getElementById('atraso-date-from')||{}).value;
  var dtTo = (document.getElementById('atraso-date-to')||{}).value;
  var dFrom = dtFrom ? new Date(dtFrom) : null;
  var dTo = dtTo ? new Date(dtTo) : null;

  if(statusFilter){
    atrasados = atrasados.filter(function(p){
      var st = (p.status||'Pendente').toUpperCase();
      if(st==='PENDENTE') st='EM ATRASO';
      return st===statusFilter;
    });
  }
  if(cliFilter){
    atrasados = atrasados.filter(function(p){ return (p.cli||'').toLowerCase().includes(cliFilter); });
  }
  if(dFrom){
    atrasados = atrasados.filter(function(p){
      var dt = parseDateStr(p.data); return dt && dt>=dFrom;
    });
  }
  if(dTo){
    atrasados = atrasados.filter(function(p){
      var dt = parseDateStr(p.data); return dt && dt<=dTo;
    });
  }

  atrasados.sort(function(a,b){
    var va = a[atrasoSortField] || '';
    var vb = b[atrasoSortField] || '';
    if(atrasoSortField==='data' || atrasoSortField==='dataEntrega'){
      va = parseDateStr(a[atrasoSortField]||a.data) || new Date(0);
      vb = parseDateStr(b[atrasoSortField]||b.data) || new Date(0);
      return atrasoSortDir==='asc' ? va - vb : vb - va;
    }
    if(atrasoSortField==='total'){
      va = Number(a.total||a.tot||0);
      vb = Number(b.total||b.tot||0);
      return atrasoSortDir==='asc' ? va - vb : vb - va;
    }
    if(atrasoSortField==='num'){
      va = Number(a.num||0); vb = Number(b.num||0);
      return atrasoSortDir==='asc' ? va-vb : vb-va;
    }
    va = String(va).toLowerCase(); vb = String(vb).toLowerCase();
    if(va<vb) return atrasoSortDir==='asc' ? -1 : 1;
    if(va>vb) return atrasoSortDir==='asc' ? 1 : -1;
    return 0;
  });

  var total = atrasados.length;
  var pages = Math.max(1, Math.ceil(total / atrasoLimit));
  if(atrasoPage > pages) atrasoPage = pages;
  var start = (atrasoPage-1)*atrasoLimit;
  var finish = start + atrasoLimit;
  var slice = atrasados.slice(start, finish);

  var tbody=document.getElementById('tbody-atraso');
  if(!tbody) return;
  if(!slice.length){
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:var(--mt);padding:14px">Nenhum pedido encontrado.</td></tr>';
  } else {
    tbody.innerHTML = slice.map(function(p){
      var dias = diasEmAtraso(p.dataEntrega||'');
      var status = (p.status||'Pendente').toUpperCase();
      if(status==='PENDENTE') status='EM ATRASO';
      var nf = p.nf || '—';
      var frete = p.frete || '—';
      var faturado = p.faturado ? '✔' : '✘';
      return '<tr>'
        +'<td>'+p.num+'</td>'
        +'<td>'+nf+'</td>'
        +'<td>'+ (p.pedidoCliente || ('#'+p.num)) +'</td>'
        +'<td>'+ (p.cli||'—') +'</td>'
        +'<td>'+ (p.data||'—') +'</td>'
        +'<td>'+ (p.dataEntrega||'—') +'</td>'
        +'<td>'+faturado+'</td>'
        +'<td>'+frete+'</td>'
        +'<td style="color:var(--gn);font-weight:600">R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td>'
        +'<td>'+formatStatusBadge(status)+'</td>'
        +'<td><button class="bedit" onclick="carregaPed('+p.num+');closeM(\'m-atraso\');showPg(\'pedido\')">Abrir</button></td>'
      +'</tr>';
    }).join('');
  }
  var pageEl=document.getElementById('atraso-page'); if(pageEl) pageEl.textContent=atrasoPage;
  var pagesEl=document.getElementById('atraso-pages'); if(pagesEl) pagesEl.textContent=pages;
}

function changeAtrasoPage(delta){
  atrasoPage = Math.max(1, atrasoPage + delta);
  renderAtrasoTable();
}

function exportAtrasoCSV(){
  var rows=document.querySelectorAll('#tbody-atraso tr');
  if(!rows.length){ showToast && showToast('Nada para exportar','warn',3200); return; }
  var csv = ['Cód.;NF;Pedido Cliente;Cliente;Data;Data Entrega;Faturado;Frete;Total;Status'];
  rows.forEach(function(r){
    var cols=r.querySelectorAll('td');
    if(cols.length<10) return;
    var line=[cols[0].textContent, cols[1].textContent, cols[2].textContent, cols[3].textContent, cols[4].textContent, cols[5].textContent, cols[6].textContent, cols[7].textContent, cols[8].textContent, cols[9].textContent];
    csv.push(line.map(function(c){return '"'+c.replace(/"/g,'""')+'"';}).join(';'));
  });
  var blob = new Blob([csv.join('\n')], {type:'text/csv;charset=utf-8;'});
  var link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='pedidos_atraso.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

function abrirModalAtraso(){
  var atrasados = pedidosEmAtraso();
  var cnt = document.getElementById('m-atraso-count');
  if(cnt) cnt.textContent = atrasados.length + ' pedido' + (atrasados.length !== 1 ? 's' : '');
  atrasoPage=1;
  renderAtrasoTable();
  openM('m-atraso');
}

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
  if(!btn) return;
  var previousCount = window.prevAtrasoCount || 0;
  if(atrasados.length > 0){
    btn.style.display = 'flex';
    btn.style.background = '#dc2626';
    btn.style.color = '#fff';
    btn.style.border = '1px solid #991b1b';
    btn.style.boxShadow = '0 0 10px rgba(220,38,38,0.4)';
    btn.classList.add('new-atraso');
    setTimeout(function(){ btn.classList.remove('new-atraso'); }, 500);
    var inner = '⚠ Existe Atraso! <span id="atraso-count" class="atraso-count">' + atrasados.length + '</span>';
    btn.innerHTML = inner;
    var cnt = document.getElementById('atraso-count');
    if(!cnt) cnt = document.querySelector('#btn-atraso .atraso-count');
    if(cnt && atrasados.length > previousCount){
      cnt.classList.add('animate-flip');
      setTimeout(function(){cnt.classList.remove('animate-flip');},400);
    }
  } else {
    btn.style.display = 'none';
    btn.classList.remove('new-atraso');
  }
  window.prevAtrasoCount = atrasados.length;
}

// Atalhos globais do teclado (ALT+8, ALT+9, ALT+M)
function initGlobalShortcuts(){
  document.addEventListener('keydown', function(e){
    if(!e.altKey || e.ctrlKey || e.metaKey) return;
    var key = e.key.toLowerCase();
    var current = window.currentPage || '';
    var permissive = current==='dash' || current==='pedido' || current==='pendencias';
    if(key === '8'){
      e.preventDefault();
      if(!permissive) return;
      if(typeof novoPedido === 'function') novoPedido();
      if(typeof showPg === 'function') showPg('pedido');
      return;
    }
    if(key === '9'){
      e.preventDefault();
      if(!permissive) return;
      if(typeof novoPedido === 'function') novoPedido();
      if(typeof showPg === 'function') showPg('pedido');
      return;
    }
    if(key === 'm'){
      e.preventDefault();
      if(typeof showPg === 'function') showPg('relatorio');
      return;
    }
    if(key === 'f2'){
      e.preventDefault();
      var prod = document.getElementById('ped-search');
      if(prod){ prod.focus(); prod.select(); }
      return;
    }
    if(e.key === 'Enter' && document.activeElement && (document.activeElement.id==='ped-qtd' || document.activeElement.id==='ped-vu')){
      if(typeof addItem === 'function'){ addItem(); }
      return;
    }
  });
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
var pollingIntervalId=null;
var pollingInProgress=false;

function startPolling(){
  stopPolling();
  pollingIntervalId=setInterval(async function(){
    if(document.visibilityState==='hidden') return;
    if(pollingInProgress) return;
    pollingInProgress=true;
    var now=new Date();
    console.log('[Polling] Atualização automática - '+now.toLocaleTimeString('pt-BR'));
    try{
      if(typeof loadDataFromSupabase==='function') await loadDataFromSupabase();
      if(typeof atualizarBotaoAtraso==='function') atualizarBotaoAtraso();
      if(typeof renderPedSideDebounced==='function') renderPedSideDebounced();
    }catch(e){ console.warn('[Polling] erro:',e); }
    finally{ pollingInProgress=false; }
  },30000);
}

function stopPolling(){
  if(pollingIntervalId){ clearInterval(pollingIntervalId); pollingIntervalId=null; }
}

function handleVisibilityChange(){
  if(document.visibilityState==='hidden'){
    stopPolling();
  }else{
    startPolling();
  }
}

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
      calInit('ac-d1','ac-d2');
      calInit('ac-d2','ac-d1');
    }
    document.addEventListener('click',function(e){
      if(!e.target.closest('.theme-wrap')){
        var tm=document.getElementById('themeMenu');
        if(tm) tm.classList.remove('op');
      }
    });
    if(typeof initGlobalShortcuts==='function') initGlobalShortcuts();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();
  }catch(e){ console.warn('initApp',e); }
}
document.addEventListener('DOMContentLoaded',initApp);
