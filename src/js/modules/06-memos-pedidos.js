// ===== LEMBRETES =====
function renderMemos(){
  var el=document.getElementById('memo-list');if(!el)return;
  if(!memos.length){el.innerHTML='<div class="memo-empty">Nenhum lembrete. Clique em + para adicionar.</div>';return;}
  el.innerHTML=memos.map(function(m,i){
    return'<div class="memo-item" style="background:'+m.cor+'">'
      +'<div class="memo-btns">'
      +'<button class="memo-btn" onclick="openMemoEdit('+i+')" title="Editar">✏</button>'
      +'<button class="memo-btn" onclick="delMemo('+i+')" title="Excluir">×</button>'
      +'</div>'
      +'<div class="memo-text-d">'+escH(m.text)+'</div>'
      +'<div class="memo-colors">'
      +MCOLORS.map(function(c){return'<span style="background:'+c+'" class="'+(c===m.cor?'sel':'')+'" onclick="changeMemoColor('+i+',\''+c+'\')" title="Mudar cor"></span>';}).join('')
      +'</div>'
      +'</div>';
  }).join('');
}
function addMemo(){
  memos.push({text:'Novo lembrete — clique em ✏ para editar',cor:MCOLORS[memos.length%MCOLORS.length]});
  renderMemos();
  // Auto-abre edição do novo memo
  setTimeout(function(){openMemoEdit(memos.length-1);},100);
}
function delMemo(i){
  if(!confirm('Remover lembrete?')) return;
  const memo = memos[i];
  if (memo && memo.id) {
    deletarMemo(memo.id).catch(error => console.error('Erro ao deletar memo:', error));
  }
  memos.splice(i,1);
  if(typeof renderMemos==='function') renderMemos();
}
function changeMemoColor(i,c){
  if(!memos[i]) return;
  memos[i].cor=c;
  if(typeof renderMemos==='function') renderMemos();
  if (memos[i].id) {
    atualizarMemo(memos[i].id, { cor: c }).catch(error => console.error('Erro ao atualizar cor do memo:', error));
  }
}
function openMemoEdit(i){
  memoEditIdx=i;
  var ta=document.getElementById('memo-edit-txt');
  if(ta) ta.value=memos[i].text||'';
  var cc=document.getElementById('memo-edit-colors');
  if(cc){
    cc.innerHTML=MCOLORS.map(function(col,ci){
      var active=col===memos[i].cor?'border-color:rgba(0,0,0,.5)':'border-color:transparent';
      return'<div data-col="'+col+'" data-idx="'+i+'" onclick="pickMemoColor(this)"'
        +' style="width:22px;height:22px;border-radius:50%;background:'+col+';cursor:pointer;border:2.5px solid transparent;'+active+'"></div>';
    }).join('');
  }
  openM('m-memo-edit');
  setTimeout(function(){
    var t=document.getElementById('memo-edit-txt');
    if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}
  },150);
}
function saveMemoEdit(){
  if(memoEditIdx>=0){
    const newText = document.getElementById('memo-edit-txt').value||'Lembrete vazio';
    memos[memoEditIdx].text = newText;
    renderMemos();
    if (memos[memoEditIdx].id) {
      atualizarMemo(memos[memoEditIdx].id, { text: newText }).catch(error => console.error('Erro ao atualizar memo:', error));
    } else {
      // New memo, save to Supabase
      salvarMemo({ text: newText, cor: memos[memoEditIdx].cor }, usuarioAtual.id).then(saved => {
        memos[memoEditIdx].id = saved[0].id;
      }).catch(error => console.error('Erro ao salvar novo memo:', error));
    }
  }
  closeM('m-memo-edit');
  memoEditIdx=-1;
}
function escH(t){return(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

var pedSidePage = 1;
var pedSideLimit = 5;
var pedSideFilter = '';
var renderPedSideDebounced = debounce(function(){ renderPedSide(); }, 180);

function debounce(func, delay){
  var timeout;
  return function(){
    var context=this; var args=arguments;
    clearTimeout(timeout);
    timeout = setTimeout(function(){ func.apply(context,args); }, delay);
  }
}

// ===== PEDIDOS LATERAL =====
function renderPedSide(){
  var el=document.getElementById('ped-side'); if(!el) return;
  if(window.isLoadingData){
    var skeletonHtml='';
    for(var s=0;s<pedSideLimit;s++){
      skeletonHtml += '<div class="pcard skeleton"><div class="pcnum">&nbsp;</div><div class="pcrow">&nbsp;</div><div class="pcrow">&nbsp;</div><div class="pcrow">&nbsp;</div><div class="pctot">&nbsp;</div></div>';
    }
    el.innerHTML = skeletonHtml;
    return;
  }
  var filterValue = document.getElementById('ped-side-filter') ? document.getElementById('ped-side-filter').value.trim().toLowerCase() : '';
  pedSideFilter = filterValue;

  // Combinar dados de pedidos recentes e do DB, sem duplicar num
  var combined = lastPeds.concat(DB.ped || []);
  var unique = {};
  combined.forEach(function(p){ if(p && p.num!=null){ unique[p.num] = p; }});
  var arr = Object.values(unique);

  // Filtro por responsável/vendedor
  if(filterValue){
    arr = arr.filter(function(p){
      return (p.resp||'').toLowerCase().includes(filterValue)
        || (p.cli||'').toLowerCase().includes(filterValue);
    });
  }

  // Ordenar por data+hora desc (validar formatos)
  arr.sort(function(a,b){
    var da = dataHoraParaDate(a.data,a.hora);
    var db = dataHoraParaDate(b.data,b.hora);
    return db - da;
  });

  var total = arr.length;
  var pages = Math.max(1, Math.ceil(total / pedSideLimit));
  if(pedSidePage > pages) pedSidePage = pages;

  var start = (pedSidePage - 1) * pedSideLimit;
  var pageItems = arr.slice(start, start + pedSideLimit);

  var pageSpan = document.getElementById('ped-side-page');
  var pageTotalSpan = document.getElementById('ped-side-pages');
  if(pageSpan) pageSpan.textContent = pedSidePage;
  if(pageTotalSpan) pageTotalSpan.textContent = pages;

  if(!pageItems.length){
    el.innerHTML='<div style="font-size:11px;text-align:center;padding:12px;color:#888">Nenhum pedido encontrado.</div>';
    return;
  }

  var html='';
  pageItems.forEach(function(p,j){
    var cls=p.tipo==='orc'?' orc':'';
    var numCls=p.tipo==='orc'?' or':'';
    var isDraft = (p.num===7242 || ((''+(p.cli||'')).toLowerCase().includes('balcão') && Number(p.total||p.tot)==0));
    var draftClass = isDraft ? ' draft' : '';
    var dataFmt = (p.data||'').substring(0,5);
    var animDelay = (j*80)+'ms';
    html += '<div class="pcard'+cls+draftClass+'" style="animation-delay:'+animDelay+'" data-num="'+p.num+'" onclick="carregaPed('+p.num+');this.classList.add(\'click-anim\');setTimeout(()=>this.classList.remove(\'click-anim\'),250);showPg(\'pedido\')">';
    html += '<div class="pcnum'+numCls+'">#'+p.num+'</div>';
    html += '<div class="pcrow">Data: <strong>'+dataFmt+' '+(p.hora||'')+'</strong></div>';
    html += '<div class="pcrow">Resp.: <strong>'+((p.resp||'—'))+'</strong></div>';
    html += '<div class="pcrow">Cliente: <strong>'+((p.cli||'—'))+'</strong></div>';
    html += '<div class="pctot">R$ '+((Number(p.total||p.tot)||0).toFixed(2).replace('.',','))+'</div>';
    if(isDraft){ html += '<div class="pcrow" style="font-size:10px;color:#6b7280">Badge: Rascunho</div>'; }
    html += '</div>';
  });
  el.innerHTML = html;

  // atualiza KPI de pendencias para manter sincronia e destaque
  if(typeof renderKPIs==='function') renderKPIs();
}

function changePedSidePage(delta){
  pedSidePage = Math.max(1, pedSidePage + delta);
  renderPedSide();
}

function dataHoraParaDate(data,hora){
  if(!data) return new Date(0);
  var parts = data.split('/');
  if(parts.length !== 3) return new Date(0);
  var d = Number(parts[0]), m = Number(parts[1])-1, y = Number(parts[2]);
  var h=0, min=0;
  if(hora){ var hh=hora.split(':'); if(hh.length>=2){ h=Number(hh[0]); min=Number(hh[1]); }}
  return new Date(y,m,d,h,min);
}

function buscarGlobal(){
  var q = (document.getElementById('global-search-input')||{value:''}).value.trim();
  var out = document.getElementById('global-search-results');
  if(!out) return;
  if(!q){ out.innerHTML = '<div style="font-size:11px;color:#666">Digite termos para pesquisar.</div>'; return; }
  var ql = q.toLowerCase();

  var pedRes = (lastPeds.concat(DB.ped||[])).filter(function(p){
    return String(p.num||'').toLowerCase().includes(ql)
      || (p.cli||'').toLowerCase().includes(ql)
      || (p.resp||'').toLowerCase().includes(ql);
  }).slice(0, 12);

  var cliRes = (DB.cli||[]).filter(function(c){
    return (c.nome||'').toLowerCase().includes(ql)
      || (String(c.cod||'')||'').toLowerCase().includes(ql); 
  }).slice(0, 12);

  var prodRes = (DB.prod||[]).filter(function(prod){
    return (prod.nome||'').toLowerCase().includes(ql)
      || (String(prod.cod||'')||'').toLowerCase().includes(ql);
  }).slice(0, 12);

  var html = '<div style="font-size:11px;color:var(--mt);margin-bottom:6px">Resultados rápidos para: <strong>'+escH(q)+'</strong></div>';
  html += '<div style="display:grid;gap:6px">';

  if(pedRes.length){
    html += '<div><strong>Pedidos</strong> ('+pedRes.length+'):</div>';
    pedRes.forEach(function(p){
      html += '<div style="font-size:11px;margin-left:8px;cursor:pointer;" onclick="carregaPed('+p.num+');showPg(\'pedido\')">#'+p.num+' | '+(p.cli||'—')+' | '+(p.resp||'—')+' | R$ '+((Number(p.total||p.tot)||0).toFixed(2).replace('.',','))+'</div>';
    });
  }
  if(cliRes.length){
    html += '<div><strong>Clientes</strong> ('+cliRes.length+'):</div>';
    cliRes.forEach(function(c){
      html += '<div style="font-size:11px;margin-left:8px;" title="'+escH(c.cnpj||'')+'">'+escH(c.nome||'')+'</div>';
    });
  }
  if(prodRes.length){
    html += '<div><strong>Produtos</strong> ('+prodRes.length+'):</div>';
    prodRes.forEach(function(prod){
      html += '<div style="font-size:11px;margin-left:8px;" title="'+escH(prod.cod||'')+'">'+escH(prod.nome||'')+'</div>';
    });
  }
  if(!pedRes.length && !cliRes.length && !prodRes.length){
    html += '<div style="font-size:11px;color:#888">Nenhum registro encontrado.</div>';
  }
  html += '</div>';
  out.innerHTML = html;
}
