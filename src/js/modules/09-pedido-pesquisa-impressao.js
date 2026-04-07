// ===== ITENS PEDIDO =====
// using global criarPedido, adicionarItemPedido, uploadImagemPedido

var selectedImageFile = null;
function addItem(){
  var pid=gv('ped-prod');
  var qtd=parseInt(gv('ped-qtd'))||1;
  var vuRaw=(gv('ped-vu')||'0').replace(/[R$\s]/g,'').replace(/\./g,'').replace(',','.');
  var vu=parseFloat(vuRaw)||0;
  if(!pid){alert('Selecione um produto na busca acima.');return;}
  var prod=DB.prod.find(function(p){return String(p.cod)===String(pid);});
  if(!prod){alert('Produto não encontrado. Selecione novamente.');return;}
  if(!vu){
    var vistaRaw=(prod.vista||'0').replace(/[R$\s]/g,'').replace(/\./g,'').replace(',','.');
    vu=parseFloat(vistaRaw)||0;
  }
  var fotoMode = window.fotoMode || 'C';
  pI.push({n:pI.length+1,prod:prod,qtd:qtd,vu:vu,tot:qtd*vu,imgs:[null,null],cfop:prod.cfop||'',foto:fotoMode,observacao:'',extraInfo:pembaGetExtraInfo(prod.cod) || null});
  renderI();
  // Limpar seleção para próximo item
  sv('ped-prod','');
  sv('ped-qtd','1');
  sv('ped-vu','');
  limparProdSel();
}
function renderI(){
  var tot=0;
  var cc=document.getElementById('col-custo');
  if(cc) cc.style.display=showC?'':'none';
  var cols=showC?10:9;
  var tbody=document.getElementById('bi');
  if(!tbody)return;
  if(!pI.length){
    tbody.innerHTML='<tr><td colspan="'+cols+'" style="text-align:center;color:var(--mt);padding:20px">Nenhum item adicionado.</td></tr>';
    document.getElementById('ped-total').textContent='R$ 0,00';
    document.getElementById('ptl').textContent='R$ 0,00';
    return;
  }
  var html='';
  pI.forEach(function(item,i){
    tot+=item.tot;
    var s0=item.imgs[0]
      ?'<img src="'+item.imgs[0]+'" style="width:44px;height:38px;object-fit:cover;border-radius:5px">'
      :'<div style="width:44px;height:38px;border:1.5px dashed var(--bd);border-radius:6px;display:flex;align-items:center;justify-content:center;cursor:pointer" onclick="pickImg('+i+',0)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg></div>';
    var s1=item.imgs[1]
      ?'<img src="'+item.imgs[1]+'" style="width:44px;height:38px;object-fit:cover;border-radius:5px">'
      :'<div style="width:44px;height:38px;border:1.5px dashed var(--bd);border-radius:6px;display:flex;align-items:center;justify-content:center;cursor:pointer" onclick="pickImg('+i+',1)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></div>';
    var ct=showC?'<td style="color:var(--am);font-size:10px">'+(item.prod.custo||'—')+'</td>':'';
    html+='<tr>'
      +'<td style="text-align:center;font-weight:700;color:var(--acc)">'+(i+1)+'</td>'
      +'<td><div style="display:flex;gap:3px">'+s0+s1+'</div></td>'
      +'<td><strong>'+item.prod.cod+' — '+item.prod.desc+'</strong>'
        +(item.cfop?'<div style="font-size:10px;color:var(--mt)">CFOP: '+item.cfop+'</div>':'')
        +'</td>'
      +'<td style="font-size:10px">'+(item.prod.ncm||'—')+'</td>'
      +'<td style="text-align:center">'+item.qtd+'</td>'
      +'<td style="font-size:10px">'+(item.prod.un||'PC')+'</td>'
      +'<td style="font-weight:600">R$ '+item.vu.toFixed(2).replace('.',',')+'</td>'
      +'<td style="font-weight:700;color:var(--gn)">R$ '+item.tot.toFixed(2).replace('.',',')+'</td>'
      +ct
      +'<td><div style="display:flex;gap:3px">'
        +'<button class="bedit" data-i="'+i+'" onclick="toggleItemRowEdit('+i+')">✎</button>'
        +'<button class="bnote" data-i="'+i+'" onclick="toggleItemNote('+i+')">📝</button>'
        +'<button class="bdoc" data-i="'+i+'" onclick="openExtraInfoModal('+i+')">📄</button>'
        +'<button class="bdel" data-i="'+i+'" onclick="rmItem(this)">✕</button>'
        +'</div></td>'
      +'</tr>';
  });
  tbody.innerHTML=html;
  var fmt='R$ '+tot.toFixed(2).replace('.',',');
  document.getElementById('ped-total').textContent=fmt;
  document.getElementById('ptl').textContent=fmt;
  if(document.getElementById('ped-total-footer')) document.getElementById('ped-total-footer').textContent=fmt;
  if(document.getElementById('ped-items-count')) document.getElementById('ped-items-count').textContent=pI.length;
  if(document.getElementById('ped-items-count-summary')) document.getElementById('ped-items-count-summary').textContent=pI.length;
  syncPedidoResumo();
}
function syncPedidoResumo(){
  var pnlText=document.getElementById('pnl')?document.getElementById('pnl').textContent:'—';
  var pclText=document.getElementById('pcl')?document.getElementById('pcl').textContent:'—';
  var prespText=document.getElementById('presp')?document.getElementById('presp').textContent:'—';
  var ptlText=document.getElementById('ptl')?document.getElementById('ptl').textContent:'R$ 0,00';
  var pgtoText=document.getElementById('pgto-lbl')?document.getElementById('pgto-lbl').textContent:'—';
  var freteText=document.getElementById('frete-lbl')?document.getElementById('frete-lbl').textContent:'—';
  var entregaText=document.getElementById('pdata-entrega')?document.getElementById('pdata-entrega').textContent:'—';
  var statusText=document.getElementById('pedido-status')?document.getElementById('pedido-status').textContent:'Iniciado';
  var createdText=document.getElementById('pdata-criacao')?document.getElementById('pdata-criacao').textContent:'—';
  if(document.getElementById('pnl-summary')) document.getElementById('pnl-summary').textContent=pnlText;
  if(document.getElementById('pcl-summary')) document.getElementById('pcl-summary').textContent=pclText;
  if(document.getElementById('presp-summary')) document.getElementById('presp-summary').textContent=prespText;
  if(document.getElementById('ptl')) document.getElementById('ptl').textContent=ptlText;
  if(document.getElementById('ped-total-footer')) document.getElementById('ped-total-footer').textContent=ptlText;
  if(document.getElementById('pgto-summary')) document.getElementById('pgto-summary').textContent=pgtoText;
  if(document.getElementById('frete-summary')) document.getElementById('frete-summary').textContent=freteText;
  if(document.getElementById('pdata-entrega-summary')) document.getElementById('pdata-entrega-summary').textContent=entregaText;
  if(document.getElementById('pdata-entrega-secondary')) document.getElementById('pdata-entrega-secondary').textContent=entregaText;
  if(document.getElementById('pedido-status-summary')) document.getElementById('pedido-status-summary').textContent=statusText;
  if(document.getElementById('pdata-criacao-summary')) document.getElementById('pdata-criacao-summary').textContent=createdText;
}

function setOrderStatus(status){
  var el = document.getElementById('order-status');
  if(el) el.value = status;
  window.pedidoStatus = status;
  var badge = document.getElementById('pedido-status');
  if(badge) badge.textContent = status;
  if(status === 'INICIADO') badge && (badge.className = 'status-badge status-init');
  if(status === 'EM PRODUÇÃO') badge && (badge.className = 'status-badge status-warn');
  if(status === 'EM ATRASO') badge && (badge.className = 'status-badge status-dng');
  if(status === 'CONCLUÍDO') badge && (badge.className = 'status-badge status-gz');
}

function setDeliveryDate(value){
  if(!value) return;
  var target=document.getElementById('order-delivery-date');
  if(target) target.value = value;
  var pde=document.getElementById('pdata-entrega');
  if(pde) pde.textContent = value;
  _pedEntrega = value;
}

function setDeliveryType(value){
  if(!value) return;
  var el=document.getElementById('order-delivery-type');
  if(el) el.value = value;
}

function openClientProfile(){
  var c=document.getElementById('pcl');
  if(c && c.textContent && c.textContent !== '—'){
    showPg('clientes');
    var code = c.textContent.split(' — ')[0];
    if(code){
      var idx=DB.cli.findIndex(function(cli){return String(cli.cod)===String(code);});
      if(idx>=0){
        editClient(DB.cli[idx]);
      }
    }
  } else {
    showToast && showToast('Nenhum cliente selecionado.','warn',2500);
  }
}

function updateOrderHeader(){
  var num=document.getElementById('pnl')?document.getElementById('pnl').textContent:'—';
  var cli=document.getElementById('pcl')?document.getElementById('pcl').textContent:'—';
  var resp=document.getElementById('presp')?document.getElementById('presp').textContent:'—';
  var created=document.getElementById('pdata-criacao')?document.getElementById('pdata-criacao').textContent:'—';
  var entrega=document.getElementById('pdata-entrega')?document.getElementById('pdata-entrega').textContent:'—';
  var total=document.getElementById('ptl')?document.getElementById('ptl').textContent:'R$ 0,00';

  if(document.getElementById('order-id')) document.getElementById('order-id').textContent=num;
  if(document.getElementById('order-id-compact')) document.getElementById('order-id-compact').textContent=num;
  if(document.getElementById('order-client')) document.getElementById('order-client').textContent=cli;
  if(document.getElementById('order-operator')) document.getElementById('order-operator').textContent=resp;
  if(document.getElementById('order-date-time')) document.getElementById('order-date-time').textContent=created;
  if(document.getElementById('order-delivery-date')) document.getElementById('order-delivery-date').value=enviarDataEntregaFormato(entrega);
  if(document.getElementById('order-total')) document.getElementById('order-total').textContent=total;
  if(window.pedidoStatus) setOrderStatus(window.pedidoStatus);
}

function enviarDataEntregaFormato(str){
  if(!str || str==='—') return '';
  var d = str.split('/');
  if(d.length<3) return '';
  return d[2] + '-' + d[1].padStart(2,'0') + '-' + d[0].padStart(2,'0');
}

// EXTRA INFO persistence localstorage / supabase
window.prodExtraInfos = JSON.parse(localStorage.getItem('prodExtraInfos') || '{}');

function pembaGetExtraInfo(prodCod){
  return window.prodExtraInfos[prodCod] || null;
}

function saveProdExtraInfo(prodCod, data){
  window.prodExtraInfos[prodCod] = data;
  localStorage.setItem('prodExtraInfos', JSON.stringify(window.prodExtraInfos));
  if(typeof atualizarDados==='function'){
    atualizarDados('produtos', prodCod, { extra_info: JSON.stringify(data) }).catch(function(e){ console.warn('Erro ao salvar extra info', e); });
  }
}

function editProductExtraInfo(cod){
  var existing = pembaGetExtraInfo(cod) || {};
  var fio = prompt('Fio', existing.fio||''); if(fio===null) return;
  var resist1 = prompt('Resistência Ohmica 1', existing.resist1||''); if(resist1===null) return;
  var resist2 = prompt('Resistência Ohmica 2', existing.resist2||''); if(resist2===null) return;
  var pino = prompt('Pino', existing.pino||''); if(pino===null) return;
  var area = prompt('Área Fria', existing.area||''); if(area===null) return;
  var tubo = prompt('Tubo', existing.tubo||''); if(tubo===null) return;
  var gravacao = prompt('Gravação', existing.gravacao||''); if(gravacao===null) return;
  var data = {fio:fio,resist1:resist1,resist2:resist2,pino:pino,area:area,tubo:tubo,gravacao:gravacao};
  saveProdExtraInfo(cod,data);
  alert('Informações adicionais de produto salvas.');
}

function toggleItemNote(i){
  var item = pI[i]; if(!item) return;
  item.observacao = item.observacao ? '' : (item.observacao || '');
  var note = prompt('Observação do item', item.observacao || '');
  if(note!==null){ item.observacao = note; renderI(); }
}

function toggleItemRowEdit(i){
  var item = pI[i];
  if(!item) return;
  var newQtd = prompt('Editar quantidade', item.qtd);
  if(newQtd===null) return;
  var newVu = prompt('Editar valor unitário', item.vu.toFixed(2));
  if(newVu===null) return;
  item.qtd = parseInt(newQtd)||item.qtd;
  item.vu = parseFloat(newVu.replace(',','.'))||item.vu;
  item.tot = item.qtd * item.vu;
  renderI();
}

function openExtraInfoModal(i){
  var item = pI[i]; if(!item) return;
  var existing = pembaGetExtraInfo(item.prod.cod)||{};
  var fio = prompt('Fio', existing.fio||''); if(fio===null) return;
  var resist1 = prompt('Resistência Ohmica 1', existing.resist1||''); if(resist1===null) return;
  var resist2 = prompt('Resistência Ohmica 2', existing.resist2||''); if(resist2===null) return;
  var pino = prompt('Pino', existing.pino||''); if(pino===null) return;
  var area = prompt('Área Fria', existing.area||''); if(area===null) return;
  var tubo = prompt('Tubo', existing.tubo||''); if(tubo===null) return;
  var gravacao = prompt('Gravação', existing.gravacao||''); if(gravacao===null) return;
  var data = {fio:fio,resist1:resist1,resist2:resist2,pino:pino,area:area,tubo:tubo,gravacao:gravacao};
  saveProdExtraInfo(item.prod.cod,data);
  item.extraInfo=data;
  renderI();
}

function rmI(i){pI.splice(i,1);pI.forEach(function(x,n){x.n=n+1;});renderI();}
  var item=pI[i];
  var nq=prompt('Quantidade (atual: '+item.qtd+'):',item.qtd);if(nq===null)return;
  var nv=prompt('Valor unitário (atual: '+item.vu.toFixed(2)+'):',item.vu.toFixed(2));if(nv===null)return;
  item.qtd=parseInt(nq)||item.qtd;
  item.vu=parseFloat(nv.replace(',','.'))||item.vu;
  item.tot=item.qtd*item.vu;renderI();
}
var prodImageUploadTarget=null;
function pickImg(ii,si){imgT={ii:ii,si:si};prodImageUploadTarget=null;document.getElementById('fi').click();}
function uploadProductImage(cod){prodImageUploadTarget=cod;imgT=null;document.getElementById('fi').click();}
function handleImg(e){
  var f=e.target.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(ev){
    if(prodImageUploadTarget){
      var prod = DB.prod.find(function(p){return p.cod===prodImageUploadTarget;});
      if(prod){prod.foto = ev.target.result; alert('Foto do produto '+prod.cod+' atualizada.');}
      prodImageUploadTarget=null;
    } else if(imgT){
      pI[imgT.ii].imgs[imgT.si]=ev.target.result; renderI(); imgT=null;
    }
    document.getElementById('fi').value='';
  };
  r.readAsDataURL(f);
}
function togCusto(){showC=!showC;document.getElementById('btn-custo').classList.toggle('act',showC);renderI();}

// ===== MODAIS SALVAR =====
function updatePgtoFields(){
  var f = gv('pf');
  var parcelas = document.getElementById('pgto-parcelas');
  var meio = document.getElementById('pgto-meio');
  var obs = document.getElementById('pgto-obs');
  parcelas.style.display = (f === 'Cartão Crédito' || f === 'Cartão Débito') ? 'block' : 'none';
  meio.style.display = (f === 'Boleto') ? 'block' : 'none';
  obs.style.display = (f === 'À Vista') ? 'block' : 'none';
}
function savePgto(){
  pgI.f=gv('pf');
  if(pgI.f === 'Boleto') pgI.p = gv('pm') || '28DDL';
  else if(pgI.f === 'À Vista') pgI.p = gv('po') || '';
  else pgI.p=gv('pp');
  document.getElementById('pgto-lbl').textContent=pgI.f+' '+pgI.p;
  document.getElementById('pgto-w').style.display='flex';
  logH('Pagamento','Definido: '+pgI.f+' '+pgI.p);closeM('m-pgto');
}
function setPrazoDias(dias){
  var data = calcDataEntregaPadrao(dias);
  document.getElementById('opr-date').value = data;
  updatePrazoLabel();
}
function previewImagem(){
  var file = document.getElementById('ped-imagem').files[0];
  selectedImageFile = file;
  if(file){
    var reader = new FileReader();
    reader.onload = function(e){
      document.getElementById('img-preview').innerHTML = '<img src="'+e.target.result+'" style="max-width:100px;max-height:100px;"/>';
    };
    reader.readAsDataURL(file);
  }else{
    document.getElementById('img-preview').innerHTML = '';
  }
}
function populateTranspList(){
  var dl = document.getElementById('transp-list');
  if(!dl) return;
  dl.innerHTML = DB.transp.map(function(t){ return '<option value="'+t.nome+'">'; }).join('');
}
function setDefaultPrazo(){
  var opr = document.getElementById('opr-date');
  if(opr) opr.value = _pedEntrega || calcDataEntregaPadrao();
}
function populateObsFields(){
  sv('on', obsI.nota || '');
  sv('of', obsI.fr || 'CIF (remetente paga)');
  sv('ot', obsI.transp || '');
  sv('onfe', obsI.nfe || '');
}
function saveObs(){
  var freteVal=gv('of');
  obsI.fr=freteVal;
  obsI.prazo = gv('opr-date');
  _pedEntrega = obsI.prazo;
  var de=document.getElementById('pdata-entrega');if(de)de.textContent=_pedEntrega;
  var fretelbl=document.getElementById('frete-lbl');
  var fretew=document.getElementById('frete-w');
  if(fretelbl) fretelbl.textContent=freteVal.split(' ')[0];
  if(fretew) fretew.style.display='flex';
  var transp=gv('ot');
  if(transp){
    var trw=document.getElementById('transp-w');
    var trl=document.getElementById('transp-lbl');
    if(trw) trw.style.display='flex';
    if(trl) trl.textContent=transp;
  }
  logH('Observações','Frete: '+freteVal+(transp?' | '+transp:''));
  closeM('m-obs');
}
function saveFat(){
  fatConf=true;document.getElementById('fat-w').style.display='flex';
  logH('Faturamento','Configurado');closeM('m-fat');
}
function alterarSenha(){
  var a=gv('s-atual'),n=gv('s-nova'),c=gv('s-conf');
  if(!usuarioAtual||a!==usuarioAtual.pw){alert('Senha atual incorreta.');return;}
  if(!n||n.length<4){alert('A nova senha deve ter ao menos 4 caracteres.');return;}
  if(n!==c){alert('A confirmação não confere com a nova senha.');return;}
  usuarioAtual.pw=n;
  var idx=USERS.findIndex(function(x){return x.login===usuarioAtual.login;});
  if(idx>-1)USERS[idx].pw=n;
  logH('Senha','Senha de '+usuarioAtual.nome+' alterada');
  showToast('✅ Senha alterada com sucesso!','ok',3500);
  closeM('m-senha');['s-atual','s-nova','s-conf'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});
}

// ===== SALVAR PEDIDO =====
async function salvarPedido(){
  try {
    var cli=document.getElementById('pcl').textContent;
    if(cli === '—' || !cli){
      alert('Selecione um cliente para o pedido.');
      return;
    }
    if(pI.length === 0){
      alert('Adicione pelo menos um item ao pedido.');
      return;
    }
    var tot=pI.reduce(function(s,i){return s+i.tot;},0);
    var num=_pedNum;
    // Data de criação: usar a que foi definida ao abrir (imutável)
    // Se por algum motivo estiver vazia, usar agora
    var criacao = _pedCriadoEm || timestampCompleto();
    var entrega = _pedEntrega  || calcDataEntregaPadrao();
    console.log('Salvando pedido:', {num, cli, tot, pI});
    showToast('Salvando pedido...', 'info', 2000);
    var ped={
      num:num,
      data:hojeStr(),
      hora:agoraStr(),
      criadoEm:criacao,       // timestamp completo dd/mm/aaaa HH:MM:SS
      dataEntrega:entrega,    // data de entrega (editável)
      resp:usuarioAtual?usuarioAtual.nome:'Operador',
      cli:cli==='—'?'':cli.replace(/^\d+ — /,''),
      cliFull:cli,
      itens:pI.length,
      tot:tot,
      status:'Pendente',
      tipo:'ped',
      pgto:pgI.f+' '+pgI.p,
      itensData:pI.map(function(x){
        return{cod:x.prod.cod,desc:x.prod.desc,qtd:x.qtd,vu:x.vu,tot:x.tot,ncm:x.prod.ncm,un:x.prod.un};
      })
    };
    // Get cliente_id
    var codCli = cli.split(' — ')[0];
    var cliente = DB.cli.find(c => c.cod === codCli);
    var cliente_id = cliente ? cliente.id : null;

    // Save to Supabase
    const savedPed = await criarPedido({
      ...ped,
      cliente_id: cliente_id,
      usuario_id: usuarioAtual.id
    });
    // Save items
    for (let item of pI) {
      await adicionarItemPedido({
        pedido_id: savedPed[0].id,
        produto_id: item.prod.id,
        quantidade: item.qtd,
        valor_unitario: item.vu
      });
    }
    // Upload image if any
    if(selectedImageFile){
      await uploadImagemPedido(savedPed[0].id, selectedImageFile);
      selectedImageFile = null;
      document.getElementById('ped-imagem').value = '';
      document.getElementById('img-preview').innerHTML = '';
    }
    DB.ped.push(ped);
    lastPeds.unshift({
      num:num,data:hojeStr(),hora:agoraStr(),
      resp:ped.resp,
      cli:ped.cli.substring(0,12).toUpperCase(),
      total:tot,status:'Pendente',tipo:'ped',
      criadoEm:criacao,dataEntrega:entrega
    });
    logH('Pedido','Nº '+num+' — '+ped.cli+' — R$ '+tot.toFixed(2)+' — Entrega: '+entrega);
    // Atualizar pibar com número salvo
    var pnl=document.getElementById('pnl');if(pnl)pnl.textContent=num;
    var nfePed=document.getElementById('nfe-ped');if(nfePed)nfePed.textContent=num;
    var statusEl=document.getElementById('pedido-status');if(statusEl)statusEl.textContent='Pendente';
    syncPedidoResumo();
    renderPedSide();
    renderKPIs();
    atualizarBotaoAtraso();
    pI=[];renderI();
    showToast('✅ Pedido Nº '+num+' salvo! Entrega: '+entrega,'ok',4000);
    salvarDB();
    showPg('dash');
  } catch (error) {
    console.error('Erro ao salvar pedido:', error);
    showToast('❌ Erro ao salvar pedido', 'err', 4000);
  }
}
function novoPedido(){
  pI=[];
  selectedImageFile = null;
  document.getElementById('ped-imagem').value = '';
  document.getElementById('img-preview').innerHTML = '';
  renderI();
  // Generate order number immediately
  _pedNum = DB.nped++;
  // Datas: criação = agora (imutável); entrega = +7 dias úteis (editável)
  _pedCriadoEm = timestampCompleto();
  _pedEntrega  = calcDataEntregaPadrao();
  // Atualizar pibar
  var pnl=document.getElementById('pnl');if(pnl)pnl.textContent=_pedNum;
  var pcl=document.getElementById('pcl');if(pcl)pcl.textContent='—';
  var ptl=document.getElementById('ptl');if(ptl)ptl.textContent='R$ 0,00';
  var pedtot=document.getElementById('ped-total');if(pedtot)pedtot.textContent='R$ 0,00';
  var presp=document.getElementById('presp');if(presp)presp.textContent=usuarioAtual?usuarioAtual.nome:'—';
  var dc=document.getElementById('pdata-criacao');if(dc)dc.textContent=_pedCriadoEm;
  var de=document.getElementById('pdata-entrega');if(de)de.textContent=_pedEntrega;
  if(document.getElementById('pnl-summary')) document.getElementById('pnl-summary').textContent=_pedNum;
  if(document.getElementById('pcl-summary')) document.getElementById('pcl-summary').textContent='—';
  if(document.getElementById('presp-summary')) document.getElementById('presp-summary').textContent=usuarioAtual?usuarioAtual.nome:'—';
  if(document.getElementById('pdata-criacao-summary')) document.getElementById('pdata-criacao-summary').textContent=_pedCriadoEm;
  if(document.getElementById('pdata-entrega-summary')) document.getElementById('pdata-entrega-summary').textContent=_pedEntrega;
  if(document.getElementById('ped-items-count')) document.getElementById('ped-items-count').textContent=pI.length;
  if(document.getElementById('ped-items-count-summary')) document.getElementById('ped-items-count-summary').textContent=pI.length;
  window.pedidoStatus='INICIADO';
  setOrderStatus('INICIADO');
  updateOrderHeader();
  syncPedidoResumo();
  ['pgto-w','frete-w','fat-w','transp-w'].forEach(function(id){
    var el=document.getElementById(id);if(el)el.style.display='none';
  });
  pgI={f:'À Vista',p:'1x'};obsI={nota:'', fr:'CIF (remetente paga)', transp:'', nfe:'', prazo: _pedEntrega};fatConf=false;
  ['ped-search','ped-prod','ped-vu'].forEach(function(id){sv(id,'');});
  var prv=document.getElementById('prod-selected-preview');
  if(prv)prv.style.display='none';
  logH('Pedido','Novo pedido Nº '+_pedNum+' iniciado — entrega prevista: '+_pedEntrega);
}

// ===== NAVEGAR PEDIDOS =====
function navPed(dir){
  var all=lastPeds.concat(DB.ped);if(!all.length){alert('Nenhum pedido.');return;}
  var cur=parseInt(document.getElementById('pnl').textContent)||0;
  var idx=all.findIndex(function(p){return p.num===cur;});
  var p;
  if(dir==='F')p=all[0];
  else if(dir==='L')p=all[all.length-1];
  else if(dir==='P')p=all[Math.max(0,idx-1)];
  else p=all[Math.min(all.length-1,idx+1)];
  if(p)carregaPed(p.num);
}
function carregaPed(num){
  var all=lastPeds.concat(DB.ped);
  var p=all.find(function(x){return x.num===num;});if(!p)return;
  document.getElementById('pnl').textContent=p.num;
  document.getElementById('order-id') && (document.getElementById('order-id').textContent=p.num);
  document.getElementById('order-id-compact') && (document.getElementById('order-id-compact').textContent=p.num);
  document.getElementById('pcl').textContent=p.cliFull||(p.num+' — '+p.cli);
  document.getElementById('order-client') && (document.getElementById('order-client').textContent=document.getElementById('pcl').textContent);
  document.getElementById('ptl').textContent='R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','));
  document.getElementById('ped-total').textContent='R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','));
  var nfePed=document.getElementById('nfe-ped');if(nfePed)nfePed.textContent=p.num;
  var status = p.status || 'Pendente';
  setOrderStatus(status.toUpperCase());
  window.pedidoStatus = status.toUpperCase();
  document.getElementById('order-operator') && (document.getElementById('order-operator').textContent=p.resp||'—');
  document.getElementById('order-date-time') && (document.getElementById('order-date-time').textContent=(p.criadoEm||p.data+' '+p.hora||'—'));
  document.getElementById('order-delivery-date') && (document.getElementById('order-delivery-date').value=enviarDataEntregaFormato(p.dataEntrega||''));
  document.getElementById('order-total') && (document.getElementById('order-total').textContent='R$ '+((p.total||p.tot||0).toFixed(2).replace('.',',')));
  updateOrderHeader();
  // Restaurar status e datas na pibar
  var statusEl=document.getElementById('pedido-status');
  if(statusEl) statusEl.textContent=(p.status||'Pendente');
  var presp=document.getElementById('presp');
  if(presp)presp.textContent=p.resp||'—';
  var dc=document.getElementById('pdata-criacao');
  if(dc)dc.textContent=p.criadoEm||p.data+' '+p.hora||'—';
  var de=document.getElementById('pdata-entrega');
  if(de)de.textContent=p.dataEntrega||'—';
  // Guardar nas vars globais para edição
  _pedCriadoEm=p.criadoEm||p.data||'';
  _pedEntrega=p.dataEntrega||'';
  obsI = p.obs || {nota:'', fr:'CIF (remetente paga)', transp:'', nfe:'', prazo:''};
  obsI.prazo = _pedEntrega;
  syncPedidoResumo();
}

// ===== AÇÕES DO PEDIDO =====
function copiarPedido(){
  var n=document.getElementById('pnl').textContent;if(n==='—'){alert('Nenhum pedido selecionado.');return;}
  if(!confirm('Copiar pedido '+n+'?'))return;
  var num=DB.nped++;logH('Cópia','Pedido '+n+' → '+num);alert('Pedido '+n+' copiado como Nº '+num+'!');
}
function transformarOrc(){
  var n=document.getElementById('pnl').textContent;if(n==='—'){alert('Nenhum pedido selecionado.');return;}
  if(!confirm('Transformar pedido '+n+' em orçamento?'))return;
  logH('→Orçamento','Pedido '+n);alert('Pedido '+n+' transformado em orçamento!');
}
function atualizarPed(){
  var n=document.getElementById('pnl').textContent;if(n==='—'){alert('Nenhum pedido selecionado.');return;}
  logH('Atualização','Pedido '+n);alert('Pedido '+n+' atualizado!');
}
function excluirPedido(){
  var n=document.getElementById('pnl').textContent;if(n==='—'){alert('Nenhum pedido selecionado.');return;}
  if(!confirm('Excluir pedido '+n+'?\nEsta ação não pode ser desfeita.'))return;
  DB.ped=DB.ped.filter(function(p){return p.num!==parseInt(n);});
  lastPeds=lastPeds.filter(function(p){return p.num!==parseInt(n);});
  logH('Exclusão','Pedido '+n+' excluído');
  novoPedido();renderPedSide();alert('Pedido '+n+' excluído.');

  salvarDB();
}
function enviarWhatsApp(){
  var cli=document.getElementById('pcl').textContent;if(cli==='—'){alert('Selecione um cliente primeiro.');return;}
  var cod=parseInt(cli.split(' ')[0]);
  var c=DB.cli.find(function(x){return x.cod===cod;});
  if(c&&c.wa){
    logH('WhatsApp','Pedido enviado para '+c.wa);
    alert('WhatsApp: '+c.wa+'\n\nEm produção: abrirá link direto com o pedido em PDF.');
  }else{alert('Cliente não possui WhatsApp cadastrado.\nEdite o cadastro do cliente e informe o número.');}
}
function enviarEmail(){
  var cli=document.getElementById('pcl').textContent;if(cli==='—'){alert('Selecione um cliente primeiro.');return;}
  var cod=parseInt(cli.split(' ')[0]);
  var c=DB.cli.find(function(x){return x.cod===cod;});
  if(c&&c.email){logH('E-mail','Enviado para '+c.email);alert('E-mail enviado para: '+c.email);}
  else{alert('Cliente não possui e-mail cadastrado.\nEdite o cadastro do cliente e informe o e-mail.');}
}
function remPedBranco(){
  if(!confirm('Remover todos os pedidos em branco (sem itens)?'))return;
  var a=DB.ped.length;DB.ped=DB.ped.filter(function(p){return p.itens>0;});
  logH('Limpeza','Removidos '+(a-DB.ped.length)+' pedido(s) em branco');
  alert('Operação concluída. Removidos '+(a-DB.ped.length)+' pedido(s) em branco.');
}

// ===== BUSCA PEDIDO =====
function buscarPed(){
  var num=gv('bn').trim(),cli=(gv('bc')||'').toLowerCase();
  var all=lastPeds.concat(DB.ped);
  var res=all.filter(function(p){return(!num||String(p.num)===num)&&(!cli||(p.cli||'').toLowerCase().includes(cli));});
  var div=document.getElementById('br');
  if(!res.length){div.innerHTML='<div class="emsg">Nenhum pedido encontrado.</div>';return;}
  div.innerHTML='<table class="tbl" style="margin-top:8px"><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Total</th></tr></thead><tbody>'
    +res.map(function(p){
      return'<tr style="cursor:pointer" onclick="carregaPed('+p.num+');closeM(\'m-busca\');showPg(\'pedido\')">'
        +'<td style="color:var(--acc);font-weight:700">'+p.num+'</td><td>'+p.data+'</td><td>'+(p.cli||'—')+'</td>'
        +'<td style="color:var(--gn);font-weight:600">R$&nbsp;'+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td></tr>';
    }).join('')+'</tbody></table>';
}

// ===== IMPRESSÃO =====
function mkHdr(tipo){
  var n=document.getElementById('pnl').textContent,c=document.getElementById('pcl').textContent;
  return 'DYNATEC MATERIAIS ELÉTRICOS LTDA\n08.714.980/0001-04 — Dynatec V2.777\n'+'═'.repeat(52)+'\n'+tipo+'\n'+'═'.repeat(52)+'\nNº: '+n+' | Data: 13/03/2026 | Responsável: Claudete\nCliente: '+c+'\nPagamento: '+pgI.f+' '+pgI.p+(obsI.fr?'\nFrete: '+obsI.fr:'')+'\n'+'─'.repeat(52)+'\n\n';
}
function imprP(m){
  if(!pI.length){alert('Adicione ao menos um item ao pedido.');return;}
  var num=parseInt(document.getElementById('pnl').textContent)||0;
  var tipo=m==='F'?'ped':'fab';
  if(num>0){
    gerarImpressao(num,tipo);
  }else{
    // Sem número de pedido salvo — usa modal de texto simples
    var txt=mkHdr(m==='F'?'PEDIDO — COM VALORES':'PEDIDO — SEM VALORES');
    pI.forEach(function(it){
      txt+=String(it.n).padStart(2)+'. '+it.prod.desc.substring(0,38)+'\n';
      txt+='   Qtde: '+it.qtd+' '+it.prod.un+' | NCM: '+it.prod.ncm;
      if(m==='F')txt+=' | R$ '+it.vu.toFixed(2).replace('.',',')+' | Total: R$ '+it.tot.toFixed(2).replace('.',',');
      txt+='\n';
    });
    if(m==='F'){var t=pI.reduce(function(s,it){return s+it.tot;},0);txt+='\n'+'─'.repeat(52)+'\nTOTAL: R$ '+t.toFixed(2).replace('.',',');}
    shPrint(m==='F'?'Pedido (com valores)':'Pedido Fábrica (sem valores)',txt);
  }
}
function imprEtq(){
  var num=parseInt(document.getElementById('pnl').textContent)||0;
  if(num>0){ gerarImpressao(num,'etq'); return; }
  // Fallback modal texto
  var cliTxt=document.getElementById('pcl').textContent;
  var cod=parseInt(cliTxt.split(' ')[0]);
  var c=DB.cli.find(function(x){return x.cod===cod;});
  var destNome=cliTxt.replace(/^\d+ — /,'');
  var destEnd,destEnd2;
  if(c&&c.usaMesmoEnd){
    destEnd=(c.tipoLog?c.tipoLog+' ':'')+c.log+(c.num?', '+c.num:'')+(c.comp?' — '+c.comp:'');
    destEnd2=c.bairro+' — '+c.cidade+'/'+c.estado+(c.cep?' — CEP: '+c.cep:'');
  }else if(c){
    destEnd=(c.log2||c.log)+(c.num2?', '+c.num2:c.num?', '+c.num:'');
    destEnd2=(c.bairro2||c.bairro)+' — '+(c.cidade2||c.cidade)+'/'+(c.estado2||c.estado)+(c.cep2?' — CEP: '+c.cep2:c.cep?' — CEP: '+c.cep:'');
  }else{destEnd='Endereço não cadastrado';destEnd2='';}
  var txt='┌────────────────────────────────────────────┐\n│  ◼ DESTINATÁRIO\n│  '+destNome+'\n│  '+destEnd+'\n│  '+destEnd2+'\n├────────────────────────────────────────────┤\n│  ◻ REMETENTE\n│  DYNATEC MATERIAIS ELÉTRICOS LTDA\n│  Guarulhos/SP — 08.714.980/0001-04\n│  Pedido Nº '+document.getElementById('pnl').textContent+'\n└────────────────────────────────────────────┘';
  shPrint('Etiqueta de Envio — Correios',txt);
}
function imprDecl(){
  var num=parseInt(document.getElementById('pnl').textContent)||0;
  if(num>0){ gerarImpressao(num,'decl'); return; }
  // Fallback modal texto
  var txt=mkHdr('DECLARAÇÃO DE CONTEÚDO');
  pI.forEach(function(i){txt+=String(i.n).padStart(2)+'. '+i.prod.desc.substring(0,40)+'\n    Qtde: '+i.qtd+' '+i.prod.un+' | NCM: '+i.prod.ncm+'\n';});
  txt+='\nDeclaro, sob as penas da lei, que o conteúdo\ndescrito acima é verdadeiro e exato.\n\nData: 13/03/2026\n\n_______________________________\nAssinatura / Carimbo';
  shPrint('Declaração de Conteúdo',txt);
}
function imprComanda(){
  var num=parseInt(document.getElementById('pnl').textContent)||0;
  if(num>0){ gerarImpressao(num,'com'); return; }
  // Fallback modal texto
  var txt='COMANDA — PEDIDO Nº '+document.getElementById('pnl').textContent+'\nCliente: '+document.getElementById('pcl').textContent+'\nData: 13/03/2026\n'+'─'.repeat(44)+'\n';
  pI.forEach(function(i){txt+=String(i.n).padStart(2)+'. '+i.prod.desc.substring(0,36)+'\n    Qtde: '+i.qtd+' '+i.prod.un+'\n';});
  txt+='\n'+'─'.repeat(44)+'\nAssinatura: ________________________\nData entrega: ______________________';
  shPrint('Comanda',txt);
}
function shPrint(t,c){document.getElementById('mpt').textContent=t;document.getElementById('mpp').textContent=c;openM('m-print');}

// ===== RELATÓRIO =====
function renderRel(){
  var all=lastPeds.concat(DB.ped.map(function(p){return{num:p.num,data:p.data,hora:p.hora,resp:p.resp,cli:p.cli,itens:p.itens,total:p.tot,status:p.status,faturado:p.faturado||'Não',doc:p.doc||'Cupom',tipo:p.tipo||'Pedido'};}));
  var d1=document.getElementById('rd1');
  var d2=document.getElementById('rd2');
  var rs=document.getElementById('rs');
  var rt=document.getElementById('rtipo');
  var rf=document.getElementById('rfatu');
  var rd=document.getElementById('rdoc');
  var rr=document.getElementById('rresp');
  var fStatus=rs?rs.value:'';
  var fTipo=rt?rt.value:'';
  var fFatu=rf?rf.value:'';
  var fDoc=rd?rd.value:'';
  var fResp=rr?(rr.value||'').toLowerCase().trim():'';
  if(d1&&d1.value){var p1=d1.value.split('/');var dt1=new Date(p1[2],p1[1]-1,p1[0]);all=all.filter(function(p){var pp=p.data.split('/');return new Date(pp[2],pp[1]-1,pp[0])>=dt1;});}
  if(d2&&d2.value){var p2=d2.value.split('/');var dt2=new Date(p2[2],p2[1]-1,p2[0]);all=all.filter(function(p){var pp=p.data.split('/');return new Date(pp[2],pp[1]-1,pp[0])<=dt2;});}
  if(fStatus)all=all.filter(function(p){return p.status===fStatus;});
  if(fTipo)all=all.filter(function(p){return p.tipo===fTipo;});
  if(fFatu)all=all.filter(function(p){return p.faturado===fFatu;});
  if(fDoc)all=all.filter(function(p){return p.doc===fDoc;});
  if(fResp)all=all.filter(function(p){return (p.resp||'').toLowerCase().includes(fResp);});
  var total=all.reduce(function(s,p){return s+(p.total||0);},0);
  var rc=document.getElementById('rel-count');if(rc)rc.textContent='('+all.length+' pedido'+(all.length!==1?'s':'')+')';
  var relSummary=document.getElementById('rel-summary'); if(relSummary) relSummary.textContent = all.length + ' pedidos encontrados | Total: R$ ' + total.toFixed(2).replace('.',',');
  var tbody=document.getElementById('body-rel');if(!tbody)return;
  if(!all.length){tbody.innerHTML='<tr><td colspan="9" style="text-align:center;color:var(--mt);padding:18px">Nenhum pedido encontrado com os filtros aplicados.</td></tr>';return;}
  tbody.innerHTML=all.map(function(p){
    var sb=p.status==='Confirmado'?'bok':p.status==='Cancelado'?'bcanc2':'bpend';
    return'<tr>'
      +'<td style="color:var(--acc);font-weight:700;cursor:pointer" onclick="carregaPed('+p.num+');showPg(&quot;pedido&quot;)">'+p.num+'</td>'
      +'<td>'+p.data+'</td><td>'+p.hora+'</td><td>'+p.resp+'</td><td>'+p.cli+'</td>'
      +'<td style="text-align:center">'+(p.itens||'—')+'</td>'
      +'<td style="font-weight:600;color:var(--gn)">R$ '+((p.total||0).toFixed(2).replace('.',','))+'</td>'
      +'<td><span class="badge '+sb+'">'+p.status+'</span></td>'
      +'<td><button class="bedit" onclick="carregaPed('+p.num+');showPg(&quot;pedido&quot;)">Abrir</button></td>'
      +'</tr>';
  }).join('');
}
function limparRel(){
  var rd1=document.getElementById('rd1');if(rd1)rd1.value='';
  var rd2=document.getElementById('rd2');if(rd2)rd2.value='';
  var rs=document.getElementById('rs');if(rs)rs.value='';
  renderRel();
}
function renderPend(){
  var pends=lastPeds.concat(DB.ped).filter(function(p){return p.status==='Pendente';});
  var tbody=document.getElementById('body-pend');if(!tbody)return;
  tbody.innerHTML=pends.length?pends.map(function(p){
    return'<tr><td style="color:var(--acc);font-weight:700">'+p.num+'</td><td>'+p.data+'</td><td>'+(p.cli||'—')+'</td><td style="color:var(--gn);font-weight:600">R$&nbsp;'+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td><td><span class="badge bpend">Pendente</span></td><td><button class="bedit" onclick="carregaPed('+p.num+');showPg(\'pedido\')">Abrir</button></td></tr>';
  }).join(''):'<tr><td colspan="6" style="text-align:center;color:var(--mt);padding:18px">🎉 Sem pendências!</td></tr>';
}
function renderFin(){
  var r=document.getElementById('body-rec');if(r)r.innerHTML='<tr><td>20/03/2026</td><td>GLOBO RESIS</td><td style="color:var(--gn);font-weight:600">R$&nbsp;105,00</td><td><span class="badge bpend">Em aberto</span></td></tr><tr><td>22/03/2026</td><td>MOURA MATRI</td><td style="color:var(--gn);font-weight:600">R$&nbsp;4.590,00</td><td><span class="badge bpend">Em aberto</span></td></tr>';
  var p2=document.getElementById('body-pag');if(p2)p2.innerHTML='<tr><td>18/03/2026</td><td>Fornecedor ABC</td><td style="color:var(--rd);font-weight:600">R$&nbsp;1.200,00</td><td><span class="badge bpend">Em aberto</span></td></tr>';
  var e=document.getElementById('body-ent');if(e)e.innerHTML='<tr><td>13/03/2026</td><td>Venda #6954 — FAAL COMERC</td><td style="color:var(--gn);font-weight:600">R$&nbsp;550,00</td></tr><tr><td>13/03/2026</td><td>Venda #6955 — GLOBO RESIS</td><td style="color:var(--gn);font-weight:600">R$&nbsp;105,00</td></tr>';
  var s=document.getElementById('body-sai');if(s)s.innerHTML='<tr><td>13/03/2026</td><td>Pagamento fornecedor</td><td style="color:var(--rd);font-weight:600">R$&nbsp;800,00</td></tr>';
}
function renderCx(){
  var c=document.getElementById('body-cx');if(c)c.innerHTML='<tr><td>09:15</td><td><span class="badge bok">Entrada</span></td><td>Receb. pedido #6947 — MOURA MATRI</td><td style="color:var(--gn);font-weight:600">R$&nbsp;4.590,00</td></tr><tr><td>10:30</td><td><span class="badge bcanc2">Saída</span></td><td>Pagamento fornecedor</td><td style="color:var(--rd);font-weight:600">R$&nbsp;2.300,00</td></tr><tr><td>11:46</td><td><span class="badge bok">Entrada</span></td><td>Receb. pedido #6954 — FAAL COMERC</td><td style="color:var(--gn);font-weight:600">R$&nbsp;550,00</td></tr><tr><td>13:10</td><td><span class="badge bok">Entrada</span></td><td>Receb. pedido #6955 — GLOBO RESIS</td><td style="color:var(--gn);font-weight:600">R$&nbsp;105,00</td></tr>';
}
// ===== USUÁRIOS =====
var editUserLogin=null;
var editTransp=null;
function isAdmin(){return usuarioAtual&&usuarioAtual.perfil==='Administrador';}
var PAGES=['dash','pedido','clientes','acertos','fornecedores','produtos','relatorio','pendencias','financeiro','caixa','nf','historico','usuarios','busca','impressao'];
function showPg(p){
  try{
    window.currentPage = p;
    // validar sessão antes de navegar
    if(typeof window.sessionValid !== 'undefined' && !window.sessionValid){
      localStorage.setItem('pendingPage', p);
      if(typeof showToast==='function') showToast('Sua sessão expirou. Faça login novamente.','err',4000);
      if(typeof doLogout==='function') doLogout();
      return;
    }
    // também rechecagem simplificada
    if(typeof isSessionValid==='function'){
      isSessionValid().then(function(valid){
        window.sessionValid = valid;
        if(!valid){
          localStorage.setItem('pendingPage', p);
          if(typeof showToast==='function') showToast('Sua sessão expirou. Faça login novamente.','err',4000);
          if(typeof doLogout==='function') doLogout();
        }
      });
    }

    PAGES.forEach(function(id){
      var el=document.getElementById('pg-'+id);
      if(!el)return;
      if(id===p){
        el.style.display='';
        el.classList.remove('page-leave-active');
        el.classList.add('page-enter');
        setTimeout(function(){ el.classList.add('page-enter-active'); el.classList.remove('page-enter'); }, 20);
      } else {
        if(el.style.display!=='' && el.style.display!=='block' && el.style.display!=='flex' && el.style.display!=='grid'){
          el.style.display='none';
          el.classList.remove('page-enter-active','page-enter','page-leave-active');
        } else {
          el.classList.remove('page-enter','page-enter-active');
          el.classList.add('page-leave-active');
          setTimeout(function(){ el.style.display='none'; el.classList.remove('page-leave-active'); }, 100);
        }
      }
    });
    if(p==='pedido'&&typeof refSel==='function') refSel();
    if(p==='clientes'){
      if(typeof refLists==='function') refLists();
      var cfp=document.getElementById('cli-form-panel');
      if(cfp) cfp.style.display='none';
    }
    if(p==='fornecedores'){
      var ffp=document.getElementById('fornecedor-form-panel');
      if(ffp) ffp.style.display='none';
    }
    if(p==='produtos'&&typeof refLists==='function') refLists();
    if(p==='relatorio'&&typeof renderRel==='function') renderRel();
    if(p==='dash'){
      if(typeof renderKPIs==='function') renderKPIs();
      if(typeof renderPedSide==='function') renderPedSide();
      if(typeof renderMemos==='function') renderMemos();
      if(typeof atualizarBotaoAtraso==='function') atualizarBotaoAtraso();
    }
    if(p==='clientes'&&typeof renderClientes==='function') renderClientes();
    if(p==='acertos'&&typeof renderAcertos==='function') renderAcertos();
    if(p==='fornecedores'&&typeof renderFornecedores==='function') renderFornecedores();
    if(p==='produtos'&&typeof renderProdutos==='function') renderProdutos();
    if(p==='relatorio'&&typeof renderRel==='function') renderRel();
    if(p==='pendencias'&&typeof renderPend==='function') renderPend();
    if(p==='nf'&&typeof renderNF==='function') renderNF();
    if(p==='historico'&&typeof renderHist==='function') renderHist();
    if(p==='usuarios'){
      if(!isAdmin()){ if(typeof wip==='function') wip('Gerenciar Usuários — Acesso restrito a Administradores'); return; }
      if(typeof renderUsuarios==='function') renderUsuarios();
      if(typeof renderTransp==='function') renderTransp();
    }
    if(p==='busca'){
      if(typeof setBuscaTab==='function') setBuscaTab(_buscaTab||'ped');
      var bf1=document.getElementById('bf-ped-d1');
      if(bf1 && !bf1.getAttribute('data-cal-init') && typeof calInit==='function'){
        calInit('bf-ped-d1','bf-ped-d2');
        calInit('bf-ped-d2','bf-ped-d1');
      }
    }
  }catch(e){ console.warn('showPg',e); }
}
function renderUsuarios(){
  var tbody=document.getElementById('body-usuarios');if(!tbody)return;
  tbody.innerHTML=USERS.map(function(u){
    var isMe=usuarioAtual&&usuarioAtual.login===u.login;
    var statusBadge=u.ativo?'<span class="badge bok">Ativo</span>':'<span class="badge bcanc2">Inativo</span>';
    var perfilColor=u.perfil==='Administrador'?'rgba(13,110,253,.1);color:#0D6EFD':'rgba(25,135,84,.1);color:#198754';
    var perfilBadge='<span style="font-size:9px;padding:2px 8px;border-radius:10px;font-weight:600;background:'+perfilColor+'">'+u.perfil+'</span>';
    var acoes='<button class="bedit" onclick="editarUsuario(\''+u.login+'\')">✏ Editar</button>';
    if(!isMe){acoes+=' <button class="bdel" onclick="toggleUserStatus(\''+u.login+'\')">'+( u.ativo?'🔴 Inativar':'🟢 Ativar')+'</button>';}
    else{acoes+=' <span style="font-size:9px;background:var(--acc-light);color:var(--acc);padding:2px 8px;border-radius:8px;font-weight:600">você</span>';}
    return'<tr>'
      +'<td><strong style="color:var(--acc)">'+u.login+'</strong></td>'
      +'<td>'+u.nome+'</td>'
      +'<td>'+perfilBadge+'</td>'
      +'<td>'+statusBadge+'</td>'
      +'<td style="white-space:nowrap">'+acoes+'</td>'
      +'</tr>';
  }).join('');
  document.getElementById('user-form-panel').style.display='none';
}
function novoUsuario(){
  editUserLogin=null;
  document.getElementById('user-form-title').textContent='Novo Usuário';
  document.getElementById('user-save-btn').textContent='💾 Salvar Usuário';
  ['u-nome','u-login','u-pw','u-pw2'].forEach(function(id){sv(id,'');});
  sv('u-perfil','Operador');sv('u-ativo','true');
  document.getElementById('user-form-panel').style.display='block';
  document.getElementById('u-login').removeAttribute('readonly');
}
function editarUsuario(login){
  var u=USERS.find(function(x){return x.login===login;});if(!u)return;
  editUserLogin=login;
  document.getElementById('user-form-title').textContent='Editando: '+u.nome;
  document.getElementById('user-save-btn').textContent='💾 Atualizar Usuário';
  sv('u-nome',u.nome);sv('u-login',u.login);sv('u-perfil',u.perfil);
  sv('u-ativo',String(u.ativo));sv('u-pw','');sv('u-pw2','');
  document.getElementById('u-login').setAttribute('readonly','true');
  document.getElementById('user-form-panel').style.display='block';
  document.getElementById('user-form-panel').scrollIntoView({behavior:'smooth'});
}
function salvarUsuario(){
  var nome=gv('u-nome').trim(),login=gv('u-login').trim().toLowerCase();
  var pw=gv('u-pw'),pw2=gv('u-pw2');
  if(!nome){alert('Preencha o Nome.');return;}
  if(!editUserLogin&&!login){alert('Preencha o Login.');return;}
  if(!editUserLogin&&USERS.find(function(x){return x.login===login;})){alert('Este login já está em uso.');return;}
  if(pw&&pw.length<4){alert('Senha deve ter ao menos 4 caracteres.');return;}
  if(pw&&pw!==pw2){alert('Confirmação de senha não confere.');return;}
  if(editUserLogin){
    var idx=USERS.findIndex(function(x){return x.login===editUserLogin;});
    if(idx>-1){USERS[idx].nome=nome;USERS[idx].perfil=gv('u-perfil');USERS[idx].ativo=gv('u-ativo')==='true';if(pw)USERS[idx].pw=pw;}
    logH('Usuário','Usuário '+nome+' atualizado');showToast('✅ Usuário atualizado!','ok',3000);
  }else{
    if(!pw){alert('Preencha a senha para o novo usuário.');return;}
    USERS.push({nome:nome,login:login,pw:pw,perfil:gv('u-perfil'),ativo:true});
    logH('Usuário','Novo usuário criado: '+nome+' ('+login+')');showToast('✅ Usuário '+nome+' criado!','ok',3000);
  }
  editUserLogin=null;renderUsuarios();

  salvarDB();
}
function toggleUserStatus(login){
  var u=USERS.find(function(x){return x.login===login;});if(!u)return;
  if(!confirm((u.ativo?'Inativar':'Ativar')+' usuário '+u.nome+'?'))return;
  u.ativo=!u.ativo;logH('Usuário','Usuário '+u.nome+' '+(u.ativo?'ativado':'inativado'));renderUsuarios();

  salvarDB();
}
function renderTransp(){
  var tbody=document.getElementById('body-transp');if(!tbody)return;
  tbody.innerHTML=DB.transp.length?DB.transp.map(function(t){
    return'<tr><td>'+t.nome+'</td><td style="white-space:nowrap"><button class="bedit" onclick="editarTransp(\''+t.nome+'\')">Editar</button> <button class="bdel" onclick="delTransp(\''+t.nome+'\')">x</button></td></tr>';
  }).join(''):'<tr><td colspan="2" style="text-align:center;color:var(--mt);padding:18px">Nenhuma transportadora cadastrada.</td></tr>';
}
function novoTransp(){
  editTransp=null;
  document.getElementById('transp-form-title').textContent='Nova Transportadora';
  document.getElementById('transp-save-btn').textContent='💾 Salvar Transportadora';
  sv('t-nome','');
  document.getElementById('transp-form-panel').style.display='block';
}
function editarTransp(nome){
  editTransp=nome;
  document.getElementById('transp-form-title').textContent='Editando: '+nome;
  document.getElementById('transp-save-btn').textContent='💾 Atualizar Transportadora';
  sv('t-nome',nome);
  document.getElementById('transp-form-panel').style.display='block';
}
function salvarTransp(){
  var nome=gv('t-nome').trim();
  if(!nome){alert('Preencha o Nome da Transportadora.');return;}
  if(editTransp){
    var transpObj = DB.transp.find(t => t.nome === editTransp);
    if(transpObj){
      transpObj.nome = nome;
      atualizarTransp(transpObj.id, { nome }).catch(error => console.error('Erro ao atualizar transp:', error));
    }
    logH('Transportadora','Transportadora '+nome+' atualizada');
    showToast('✅ Transportadora atualizada!','ok',3000);
  }else{
    if(DB.transp.some(t => t.nome === nome)){alert('Esta transportadora já está cadastrada.');return;}
    salvarTransp({ nome }, usuarioAtual.id).then(saved => {
      DB.transp.push({ id: saved[0].id, nome });
    }).catch(error => console.error('Erro ao salvar transp:', error));
    logH('Transportadora','Nova transportadora: '+nome);
    showToast('✅ Transportadora '+nome+' cadastrada!','ok',3000);
  }
  editTransp=null;renderTransp();populateTranspList();
}
function delTransp(nome){
  if(!confirm('Excluir transportadora '+nome+'?'))return;
  const transpObj = DB.transp.find(t => t.nome === nome);
  if(transpObj && transpObj.id){
    deletarDados('transp', transpObj.id).catch(error => console.error('Erro ao deletar transp:', error));
  }
  DB.transp=DB.transp.filter(function(t){return t.nome !== nome;});
  logH('Transportadora','Transportadora '+nome+' excluída');renderTransp();populateTranspList();
}

function renderHist(){
  var tbody=document.getElementById('body-hist');if(!tbody)return;
  tbody.innerHTML=DB.hist.length?DB.hist.map(function(h){
    return'<tr><td>'+h.data+'</td><td>'+h.hora+'</td><td>'+h.user+'</td><td><strong>'+h.acao+'</strong></td><td style="color:var(--mt)">'+h.det+'</td></tr>';
  }).join(''):'<tr><td colspan="5" style="text-align:center;color:var(--mt);padding:18px">Nenhuma atividade registrada.</td></tr>';
}

// ===== ACERTOS NO CRÉDITO =====
if(!DB.acertos) DB.acertos=[];
function renderAcertos(){
  if(!DB.acertos) DB.acertos=[];
  var func = gv('ac-func');
  var q = (gv('ac-q')||'').toLowerCase().trim();
  var d1 = calParseVal('ac-d1');
  var d2 = calParseVal('ac-d2');
  var list = DB.acertos.filter(function(a){
    var ok=true;
    if(func)ok = ok && a.func===func;
    if(q) ok = ok && (a.obs||'').toLowerCase().includes(q);
    var d=new Date(a.data.split('/').reverse().join('-'));
    if(d1) ok = ok && d>=d1;
    if(d2) ok = ok && d<=d2;
    return ok;
  });
  var tbody=document.getElementById('body-acertos'); if(!tbody)return;
  tbody.innerHTML=list.length? list.map(function(a,i){
    return'<tr>'
      +'<td>'+(a.cod||i+1)+'</td>'
      +'<td>'+a.func+'</td>'
      +'<td style="color:var(--gn);font-weight:700">R$ '+a.valor.toFixed(2).replace('.',',')+'</td>'
      +'<td>'+a.data+'</td>'
      +'<td>'+a.obs+'</td>'
      +'<td><button class="bdel" onclick="delAcerto('+i+')">🗑️</button></td>'
      +'</tr>';
  }).join(''):'<tr><td colspan="6" style="text-align:center;color:var(--mt);padding:14px">Nenhum acerto encontrado.</td></tr>';
  var lbl=document.getElementById('ac-count'); if(lbl) lbl.textContent='('+list.length+')';
}
function salvarAcerto(){
  var func=gv('ac-func'); var vl=parseFloat(gv('ac-valor'))||0; var obs=gv('ac-observ').trim();
  if(!func||vl<=0){alert('Preencha funcionário e valor.');return;}
  var h = new Date();
  var data = hojeStr();
  DB.acertos.push({cod:DB.acertos.length+1, func:func, valor:vl, data:data, obs:obs});
  renderAcertos();
  logH('Acertos','Acerto cadastrado: '+func+' R$ '+vl.toFixed(2));
}
function delAcerto(idx){
  if(!confirm('Excluir registro de acerto?'))return;
  DB.acertos.splice(idx,1); renderAcertos();
}

// ===== FORNECEDORES =====
if(!DB.fornecedores) DB.fornecedores=[];
function renderFornecedores(){
  if(!DB.fornecedores) DB.fornecedores = [];
  var q = (gv('for-q') || '').toLowerCase().trim();
  var st = gv('for-status');
  var list = DB.fornecedores.filter(function(f){
    var ok = true;
    if(q) ok = ok && ((f.razao || '').toLowerCase().includes(q) || (f.fantasia || '').toLowerCase().includes(q) || (f.cnpj || '').includes(q) || (f.cpf || '').includes(q));
    if(st){
      var status = (f.ativo === false ? 'Inativo' : 'Ativo');
      ok = ok && status === st;
    }
    return ok;
  });
  var body = document.getElementById('body-fornecedores');
  if(!body) return;
  body.innerHTML = list.length ? list.map(function(f){
    var status = (f.ativo === false ? 'Inativo' : 'Ativo');
    var badge = (f.ativo === false ? 'bcanc2' : 'bok');
    var doc = f.tipo === 'PJ' ? f.cnpj : f.cpf;
    var nome = f.razao || f.fantasia || '—';
    var cidade = f.cidade || '—';
    var estado = f.estado || '—';
    var produtos = f.produtos ? f.produtos.length : 0;
    return '<tr class="fade-in-row"><td>' + f.cod + '</td><td>' + nome + '</td><td>' + (doc || '—') + '</td><td>' + cidade + '</td><td>' + estado + '</td><td>' + produtos + ' produto(s)</td><td><span class="badge ' + badge + '">' + status + '</span></td><td><button class="bedit" onclick="editarFornecedor(' + f.cod + ')">✏️</button> <button class="bdel" onclick="delFornecedor(' + f.cod + ')">🗑️</button></td></tr>';
  }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--mt);padding:14px">Nenhum fornecedor encontrado.</td></tr>';
}
function showFornecedorForm(){
  editFornecedorId = null;
  document.getElementById('fornecedor-form-title').textContent = 'Novo Fornecedor';
  document.getElementById('fornecedor-cod-display').textContent = 'Código automático';
  limparFormFornecedor();
  document.getElementById('fornecedor-form-panel').style.display = 'block';
  document.getElementById('f-cod-edit').focus();
}
function editFornecedor(cod){
  var f=DB.fornecedores.find(function(x){return x.cod===cod;}); if(!f)return;
  var nome=prompt('Nome',f.nome); if(nome) f.nome=nome;
  var valor=prompt('Produtos',f.produtos); if(valor!==null) f.produtos=valor;
  renderFornecedores();
}
function delFornecedor(cod){
  if(!confirm('Excluir fornecedor? Esta ação não pode ser desfeita.')) return;
  DB.fornecedores = DB.fornecedores.filter(function(f){return f.cod !== cod;});
  salvarDB();
  renderFornecedores();
  logH('Fornecedor', 'Fornecedor código ' + cod + ' excluído');
}

var editFornecedorId = null;

function editarFornecedor(cod){
  var f = DB.fornecedores.find(function(x){return x.cod === cod;});
  if(!f) return;
  editFornecedorId = cod;
  document.getElementById('fornecedor-form-title').textContent = 'Editar Fornecedor';
  document.getElementById('fornecedor-cod-display').textContent = 'Código: ' + cod;
  preencherFormFornecedor(f);
  document.getElementById('fornecedor-form-panel').style.display = 'block';
  document.getElementById('f-cod-edit').focus();
}

function limparFormFornecedor(){
  ['f-cod-edit', 'f-cnpj', 'f-cpf', 'f-razao', 'f-fantasia', 'f-ie', 'f-im', 'f-cep', 'f-endereco', 'f-numero', 'f-complemento', 'f-bairro', 'f-cidade', 'f-telefone', 'f-celular', 'f-email', 'f-site', 'f-contato', 'f-prazo', 'f-pagamento', 'f-obs'].forEach(function(id){
    var el = document.getElementById(id);
    if(el) el.value = '';
  });
  sv('f-estado', '');
  sv('f-tipo', 'PJ');
  toggleFornecedorFields();
}

function preencherFormFornecedor(f){
  sv('f-cod-edit', f.cod || '');
  sv('f-tipo', f.tipo || 'PJ');
  toggleFornecedorFields();
  if(f.tipo === 'PJ'){
    sv('f-cnpj', f.cnpj || '');
  } else {
    sv('f-cpf', f.cpf || '');
  }
  sv('f-razao', f.razao || '');
  sv('f-fantasia', f.fantasia || '');
  sv('f-ie', f.ie || '');
  sv('f-im', f.im || '');
  sv('f-cep', f.cep || '');
  sv('f-endereco', f.endereco || '');
  sv('f-numero', f.numero || '');
  sv('f-complemento', f.complemento || '');
  sv('f-bairro', f.bairro || '');
  sv('f-cidade', f.cidade || '');
  sv('f-estado', f.estado || '');
  sv('f-telefone', f.telefone || '');
  sv('f-celular', f.celular || '');
  sv('f-email', f.email || '');
  sv('f-site', f.site || '');
  sv('f-contato', f.contato || '');
  sv('f-prazo', f.prazo || '');
  sv('f-pagamento', f.pagamento || '');
  sv('f-obs', f.obs || '');
}

function toggleFornecedorFields(){
  var tipo = gv('f-tipo');
  var cnpjEl = document.getElementById('f-cnpj');
  var cpfEl = document.getElementById('f-cpf');
  var cnpjLabel = document.getElementById('f-cnpj-label');
  var cpfLabel = document.getElementById('f-cpf-label');
  if(tipo === 'PJ'){
    if(cnpjEl) cnpjEl.style.display = '';
    if(cpfEl) cpfEl.style.display = 'none';
    if(cnpjLabel) cnpjLabel.style.display = '';
    if(cpfLabel) cpfLabel.style.display = 'none';
  } else {
    if(cnpjEl) cnpjEl.style.display = 'none';
    if(cpfEl) cpfEl.style.display = '';
    if(cnpjLabel) cnpjLabel.style.display = 'none';
    if(cpfLabel) cpfLabel.style.display = '';
  }
}

function salvarFornecedor(){
  var tipo = gv('f-tipo');
  var cod = editFornecedorId || (DB.fornecedores.length ? DB.fornecedores[DB.fornecedores.length - 1].cod + 1 : 1);
  var fornecedor = {
    cod: cod,
    tipo: tipo,
    cnpj: tipo === 'PJ' ? gv('f-cnpj') : '',
    cpf: tipo === 'PF' ? gv('f-cpf') : '',
    razao: gv('f-razao'),
    fantasia: gv('f-fantasia'),
    ie: gv('f-ie'),
    im: gv('f-im'),
    cep: gv('f-cep'),
    endereco: gv('f-endereco'),
    numero: gv('f-numero'),
    complemento: gv('f-complemento'),
    bairro: gv('f-bairro'),
    cidade: gv('f-cidade'),
    estado: gv('f-estado'),
    telefone: gv('f-telefone'),
    celular: gv('f-celular'),
    email: gv('f-email'),
    site: gv('f-site'),
    contato: gv('f-contato'),
    prazo: gv('f-prazo'),
    pagamento: gv('f-pagamento'),
    obs: gv('f-obs'),
    ativo: true,
    produtos: [] // será preenchido quando produtos forem vinculados
  };

  if(!fornecedor.razao){
    alert('Razão Social é obrigatória.');
    return;
  }

  if(tipo === 'PJ' && !fornecedor.cnpj){
    alert('CNPJ é obrigatório para Pessoa Jurídica.');
    return;
  }

  if(tipo === 'PF' && !fornecedor.cpf){
    alert('CPF é obrigatório para Pessoa Física.');
    return;
  }

  if(editFornecedorId){
    var idx = DB.fornecedores.findIndex(function(f){return f.cod === editFornecedorId;});
    if(idx > -1){
      DB.fornecedores[idx] = fornecedor;
      logH('Fornecedor', 'Fornecedor ' + fornecedor.razao + ' editado');
    }
  } else {
    DB.fornecedores.push(fornecedor);
    logH('Fornecedor', 'Novo fornecedor: ' + fornecedor.razao);
  }

  salvarDB();
  renderFornecedores();
  cancelarFormFornecedor();
  showToast('✅ Fornecedor salvo com sucesso!', 'ok', 3000);
}

function cancelarFormFornecedor(){
  document.getElementById('fornecedor-form-panel').style.display = 'none';
  editFornecedorId = null;
}

function buscarCepFornecedor(){
  var cep = gv('f-cep').replace(/\D/g, '');
  if(cep.length !== 8) return;
  // Simulação de busca CEP (em produção, integrar com API)
  // Por enquanto, apenas log
  console.log('Buscando CEP:', cep);
}

// ===== NOTAS FISCAIS =====
if(!DB.nfes) DB.nfes=[];
var nfTab='Aprovadas';
function setNfTab(tab){nfTab=tab; document.querySelectorAll('#pg-nf .srch-tab').forEach(function(el){el.classList.remove('on');});
  var btn=document.getElementById('nf-tab-'+tab.toLowerCase().substring(0,4)); if(btn)btn.classList.add('on'); renderNF(); }
function renderNF(){
  if(!DB.nfes) DB.nfes=[];
  var q=(gv('nf-q')||'').toLowerCase().trim();
  var filtered=DB.nfes.filter(function(x){
    var ok=x.status===nfTab || (nfTab==='Aprovadas'&& x.status==='Aprovada');
    if(q) ok = ok && ((x.cliente||'').toLowerCase().includes(q) || (x.num||'').toString().includes(q));
    return ok;
  });
  var body=document.getElementById('body-nf'); if(!body) return;
  body.innerHTML=filtered.length? filtered.map(function(n){
    return '<tr><td>'+n.num+'</td><td>'+n.data+'</td><td>'+n.cliente+'</td><td style="color:var(--gn);font-weight:700">R$ '+(n.valor||0).toFixed(2).replace('.',',')+'</td><td><span class="badge '+(n.status==='Cancelada'?'bcanc2':'bok')+'">'+n.status+'</span></td><td><button class="bedit" onclick="enviarNfEmail(\''+n.num+'\')">✉️</button> <button class="badd" onclick="imprimirNF(\''+n.num+'\')">🖨</button></td></tr>';
  }).join(''):'<tr><td colspan="6" style="text-align:center;color:var(--mt);padding:14px">Nenhuma NF nesta categoria.</td></tr>';
  document.getElementById('nf-total').textContent='Total registros: '+filtered.length;
  document.getElementById('nf-tab-aprov').textContent='Aprovadas ('+(DB.nfes.filter(function(x){return x.status==='Aprovada'}).length)+')';
  document.getElementById('nf-tab-ass').textContent='Assinadas ('+(DB.nfes.filter(function(x){return x.status==='Assinada'}).length)+')';
  document.getElementById('nf-tab-canc').textContent='Canceladas ('+(DB.nfes.filter(function(x){return x.status==='Cancelada'}).length)+')';
}
function enviarNfEmail(num){ var email=prompt('Email destinatário:'); if(!email) return; alert('NFe '+num+' enviada para '+email); }
function imprimirNF(num){ alert('Imprimindo NF '+num+' (DANFE/Cupom)'); }

// ===== EXPORTS =====
function exportRelExcel(){
  var lines=[];
  var rows=document.querySelectorAll('#body-rel tr');
  rows.forEach(function(row){
    var cols=[...row.querySelectorAll('td')].map(function(td){return td.textContent.trim();});
    if(cols.length) lines.push(cols.join('\t'));
  });
  var blob=new Blob([lines.join('\n')],{type:'text/tab-separated-values;charset=utf-8'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='relatorio_pedidos.xls';a.click();
}
function exportNFExcel(){
  var lines=[];
  var rows=document.querySelectorAll('#body-nf tr');
  rows.forEach(function(row){
    var cols=[...row.querySelectorAll('td')].map(function(td){return td.textContent.trim();});
    if(cols.length) lines.push(cols.join('\t'));
  });
  var blob=new Blob([lines.join('\n')],{type:'text/tab-separated-values;charset=utf-8'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='notas_fiscais.xls';a.click();
}

// ===== DATE PICKER CALENDÁRIO =====
var CAL={instances:{},viewMode:'days',viewY:0,viewM:0,activeId:null,pairId:null};
var MONTHS_LONG=['Janeiro','Fevereiro','Marco','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
var MONTHS_SHORT=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
var DOWS=['Dom','Seg','Ter','Qua','Qui','Sex','Sab'];

function calInit(inputId,pairId){
  var inp=document.getElementById(inputId);
  if(!inp||inp.getAttribute('data-cal-init'))return;
  inp.setAttribute('data-cal-init','1');
  inp.readOnly=true;
  inp.style.cursor='pointer';
  var wrap=document.createElement('div');
  wrap.className='cal-wrap';
  inp.parentNode.insertBefore(wrap,inp);
  wrap.appendChild(inp);
  var pop=document.createElement('div');
  pop.className='cal-popup';
  pop.id='cal-pop-'+inputId;
  wrap.appendChild(pop);
  inp.addEventListener('click',function(){calOpen(inputId,pairId);});
  inp.addEventListener('focus',function(){calOpen(inputId,pairId);});
  document.addEventListener('mousedown',function(e){
    if(!wrap.contains(e.target)){
      var p2=document.getElementById('cal-pop-'+inputId);
      if(p2)p2.classList.remove('open');
    }
  },true);
}

function calOpen(id,pairId){
  CAL.activeId=id; CAL.pairId=pairId; CAL.viewMode='days';
  var now=new Date(); CAL.viewY=now.getFullYear(); CAL.viewM=now.getMonth();
  var inp=document.getElementById(id);
  if(inp&&inp.value){
    var p=inp.value.split('/');
    if(p.length===3){CAL.viewM=parseInt(p[1])-1;CAL.viewY=parseInt(p[2]);}
  }
  document.querySelectorAll('.cal-popup.open').forEach(function(p){p.classList.remove('open');});
  var pop=document.getElementById('cal-pop-'+id);
  if(pop){pop.classList.add('open');calRender(id);}
}

function calParseVal(id){
  var inp=document.getElementById(id);
  if(!inp||!inp.value)return null;
  var p=inp.value.split('/');
  if(p.length===3)return new Date(parseInt(p[2]),parseInt(p[1])-1,parseInt(p[0]));
  return null;
}

function calFmt(d,m,y){return String(d).padStart(2,'0')+'/'+String(m+1).padStart(2,'0')+'/'+y;}

function calRender(id){
  var pop=document.getElementById('cal-pop-'+id);
  if(!pop)return;
  if(CAL.viewMode==='days')calRenderDays(pop,id);
  else if(CAL.viewMode==='months')calRenderMonths(pop,id);
  else calRenderYears(pop,id);
}

function calNavBtn(label,fn){
  return '<button class="cal-nav" onclick="'+fn+'">'+label+'</button>';
}

function calRenderDays(pop,id){
  var y=CAL.viewY,m=CAL.viewM;
  var first=new Date(y,m,1).getDay();
  var days=new Date(y,m+1,0).getDate();
  var today=new Date();
  var dt1=calParseVal(id);
  var dt2=calParseVal(CAL.pairId);
  // Garantir ordem
  if(dt1&&dt2&&dt1>dt2){var tmp=dt1;dt1=dt2;dt2=tmp;}
  var html='<div class="cal-header">';
  html+=calNavBtn('&#8249;','calPrev('+JSON.stringify(id)+')');
  html+='<span class="cal-title"><span onclick="CAL.viewMode=\'months\';calRender('+JSON.stringify(id)+')" style="cursor:pointer">'+MONTHS_LONG[m]+'</span> ';
  html+='<span onclick="CAL.viewMode=\'years\';calRender('+JSON.stringify(id)+')" style="cursor:pointer;color:var(--acc)">'+y+'</span></span>';
  html+=calNavBtn('&#8250;','calNext('+JSON.stringify(id)+')');
  html+='</div><div class="cal-grid">';
  DOWS.forEach(function(d){html+='<div class="cal-dow">'+d+'</div>';});
  for(var i=0;i<first;i++)html+='<div class="cal-day empty"></div>';
  for(var d=1;d<=days;d++){
    var dt=new Date(y,m,d);
    var cls='cal-day';
    if(dt.toDateString()===today.toDateString())cls+=' today';
    if(dt1&&dt.getTime()===dt1.getTime())cls+=' sel';
    else if(dt2&&dt.getTime()===dt2.getTime())cls+=' range-end';
    else if(dt1&&dt2&&dt>dt1&&dt<dt2)cls+=' range';
    html+='<div class="'+cls+'" onclick="calPickDay('+JSON.stringify(id)+','+d+')">'+d+'</div>';
  }
  html+='</div><div class="cal-footer">';
  html+='<span class="cal-today-btn" onclick="calPickToday('+JSON.stringify(id)+')">Hoje</span>';
  html+='<span class="cal-clear-btn" onclick="calClear('+JSON.stringify(id)+')">Limpar</span>';
  html+='</div>';
  pop.innerHTML=html;
}

function calRenderMonths(pop,id){
  var html='<div class="cal-header">';
  html+=calNavBtn('&#8249;','CAL.viewY--;calRender('+JSON.stringify(id)+')');
  html+='<span class="cal-title" onclick="CAL.viewMode=\'years\';calRender('+JSON.stringify(id)+')" style="cursor:pointer"><span style="color:var(--acc)">'+CAL.viewY+'</span></span>';
  html+=calNavBtn('&#8250;','CAL.viewY++;calRender('+JSON.stringify(id)+')');
  html+='</div><div class="cal-months">';
  MONTHS_SHORT.forEach(function(mn,idx){
    var sel=CAL.viewM===idx?' sel':'';
    html+='<div class="cal-month-item'+sel+'" onclick="calPickMonth('+JSON.stringify(id)+','+idx+')">'+mn+'</div>';
  });
  html+='</div>';
  pop.innerHTML=html;
}

function calRenderYears(pop,id){
  var base=Math.floor(CAL.viewY/16)*16;
  var html='<div class="cal-header">';
  html+=calNavBtn('&#8249;','CAL.viewY-=16;calRender('+JSON.stringify(id)+')');
  html+='<span class="cal-title">'+base+' &ndash; '+(base+15)+'</span>';
  html+=calNavBtn('&#8250;','CAL.viewY+=16;calRender('+JSON.stringify(id)+')');
  html+='</div><div class="cal-years">';
  for(var yy=base;yy<base+16;yy++){
    var sel=CAL.viewY===yy?' sel':'';
    html+='<div class="cal-year-item'+sel+'" onclick="calPickYear('+JSON.stringify(id)+','+yy+')">'+yy+'</div>';
  }
  html+='</div>';
  pop.innerHTML=html;
}

function calPrev(id){CAL.viewM--;if(CAL.viewM<0){CAL.viewM=11;CAL.viewY--;}calRender(id);}
function calNext(id){CAL.viewM++;if(CAL.viewM>11){CAL.viewM=0;CAL.viewY++;}calRender(id);}
function calPickMonth(id,m){CAL.viewM=m;CAL.viewMode='days';calRender(id);}
function calPickYear(id,y){CAL.viewY=y;CAL.viewMode='months';calRender(id);}

function calPickDay(id,d){
  var val=calFmt(d,CAL.viewM,CAL.viewY);
  var inp=document.getElementById(id);
  if(inp)inp.value=val;
  var pop=document.getElementById('cal-pop-'+id);
  if(CAL.pairId&&id!==CAL.pairId){
    if(pop)pop.classList.remove('open');
    calOpen(CAL.pairId,id);
  }else{
    if(pop)pop.classList.remove('open');
  }
  if(typeof renderRel==='function')renderRel();
}

function calPickToday(id){
  var now=new Date();
  CAL.viewM=now.getMonth();CAL.viewY=now.getFullYear();
  calPickDay(id,now.getDate());
}

function calClear(id){
  var inp=document.getElementById(id);
  if(inp)inp.value='';
  var pop=document.getElementById('cal-pop-'+id);
  if(pop)pop.classList.remove('open');
  if(typeof renderRel==='function')renderRel();
}

function editProd(cod){
  var p=DB.prod.find(function(x){return x.cod===cod;});
  if(!p){alert('Produto nao encontrado.');return;}
  showPg('produtos');
  sv('p-cod-edit',p.cod);sv('p-cod-cli',p.codCli||'');
  sv('p-desc',p.desc);sv('p-ncm',p.ncm);sv('p-cfop',p.cfop||'');
  sv('p-un',p.un||'PC');sv('p-estq',p.estq||'0');
  sv('p-marca',p.marca||'');sv('p-prazo',p.prazo||'R$ 0,00');
  sv('p-vista',p.vista||'R$ 0,00');sv('p-custo',p.custo||'R$ 0,00');
  if(p.grupo){var gr=document.getElementById('p-grupo');if(gr)gr.value=p.grupo;}
  document.getElementById('prod-form-title').textContent='Editando produto '+p.cod;
  document.querySelector('#pg-produtos .panel').scrollIntoView({behavior:'smooth'});
}


function novoProduto(){
  sv('p-cod-edit',String(DB.np).padStart(2,'0'));
  ['p-desc','p-ncm','p-cfop','p-cest','p-ean','p-codf','p-descf','p-obs','p-marca','p-cod-cli'].forEach(function(id){sv(id,'');});
  sv('p-un','PC');sv('p-estq','0,000');sv('p-min','0');sv('p-desc2','0,00');
  sv('p-prazo','R$ 0,00');sv('p-vista','R$ 0,00');sv('p-custo','R$ 0,00');
  document.getElementById('prod-form-title').textContent='Novo Produto';
  document.getElementById('prod-cod-display').textContent='Codigo automatico';
  var descEl=document.getElementById('p-desc');if(descEl)descEl.focus();
}


// ===== NCM AUTOCOMPLETE =====
var NCM_DB={
  '80654245':{grupo:'Cartuchos',marca:'Dynatec'},
  '84433210':{grupo:'Impressoras',marca:''},
  '85168090':{grupo:'Resistencias',marca:''},
  '72202090':{grupo:'Acos Inox',marca:''},
  '85044090':{grupo:'Transformadores',marca:''}
};
function ncmAutoFill(val){
  var ncm=val.replace(/\D/g,'');
  var data=NCM_DB[ncm];
  if(!data)return;
  var grupoEl=document.getElementById('p-grupo');
  if(grupoEl&&data.grupo){
    var found=false;
    for(var i=0;i<grupoEl.options.length;i++){if(grupoEl.options[i].value===data.grupo){found=true;break;}}
    if(!found){var opt=document.createElement('option');opt.value=data.grupo;opt.text=data.grupo;grupoEl.add(opt);}
    grupoEl.value=data.grupo;
  }
  if(data.marca){var marcaEl=document.getElementById('p-marca');if(marcaEl&&!marcaEl.value)marcaEl.value=data.marca;}
}
function ncmTabHandler(e){
  if(e.key==='Tab'||e.keyCode===9){
    var val=e.target.value.replace(/\D/g,'');
    ncmAutoFill(val);
    e.preventDefault();
    var cfop=document.getElementById('p-cfop');
    if(cfop)cfop.focus();
  }
}
function insertDiameter(){
  var el=document.getElementById('p-desc');
  if(!el)return;
  var pos=el.selectionStart!==undefined?el.selectionStart:el.value.length;
  el.value=el.value.substring(0,pos)+'O'+el.value.substring(pos);
  el.setSelectionRange(pos+1,pos+1);
  el.focus();
}


// ===== AUTOCOMPLETE PRODUTO NO PEDIDO =====
var _prodDDFocusIdx = -1;





// Fechar dropdown ao clicar fora
document.addEventListener('click',function(e){
  var dd=document.getElementById('prod-dropdown');
  var search=document.getElementById('ped-search');
  if(dd&&search&&!search.contains(e.target)&&!dd.contains(e.target)){
    dd.style.display='none';
  }
});

// ===== PESQUISA GERAL =====
var _searchTab='ped';




// ===== FRETE CONDICIONAL =====


// ═══════════════════════════════════════════════════════
// PESQUISA GERAL
// ═══════════════════════════════════════════════════════
var _stab = 'ped';

function setSearchTab(tab){
  _stab = tab;
  var tabs = ['ped','cli','prod'];
  tabs.forEach(function(t){
    var btn = document.getElementById('stab-'+t);
    var frm = document.getElementById('sf-'+t);
    if(btn){ btn.classList.toggle('on', t===tab); }
    if(frm){ frm.style.display = t===tab ? '' : 'none'; }
  });
  var sr = document.getElementById('search-results');
  if(sr) sr.innerHTML = '<div style="text-align:center;color:var(--mt);padding:20px;font-size:12px">Digite os criterios e clique em Pesquisar.</div>';
  var sc = document.getElementById('search-count');
  if(sc) sc.textContent = '';
}

function execSearch(){
  var sr = document.getElementById('search-results');
  var sc = document.getElementById('search-count');
  var res = [], html = '';

  if(_stab === 'ped'){
    var fNum  = (document.getElementById('sf-ped-num')    ||{}).value||'';
    var fCli  = (document.getElementById('sf-ped-cli')    ||{}).value||'';
    var fData = (document.getElementById('sf-ped-data')   ||{}).value||'';
    var fSt   = (document.getElementById('sf-ped-status') ||{}).value||'';
    var fResp = (document.getElementById('sf-ped-resp')   ||{}).value||'';
    var all   = lastPeds.concat(DB.ped);
    res = all.filter(function(p){
      return (!fNum  || String(p.num).includes(fNum))
          && (!fCli  || (p.cli||'').toLowerCase().includes(fCli.toLowerCase()))
          && (!fData || p.data === fData)
          && (!fSt   || p.status === fSt)
          && (!fResp || (p.resp||'').toLowerCase().includes(fResp.toLowerCase()));
    });
    html = '<table class="tbl"><thead><tr><th>No.</th><th>Data</th><th>Cliente</th><th>Resp.</th><th>Total</th><th>Status</th><th>Acao</th></tr></thead><tbody>';
    if(!res.length) html += '<tr><td colspan="7" style="text-align:center;color:var(--mt);padding:14px">Nenhum pedido encontrado.</td></tr>';
    else res.forEach(function(p){
      var sb = p.status==='Confirmado'?'bok':p.status==='Cancelado'?'bcanc2':'bpend';
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700">'+p.num+'</td>'
        + '<td>'+p.data+'</td><td>'+p.cli+'</td><td>'+p.resp+'</td>'
        + '<td style="color:var(--gn);font-weight:600">R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td>'
        + '<td><span class="badge '+sb+'">'+p.status+'</span></td>'
        + '<td><button class="bedit" data-num="'+p.num+'" onclick="abrirPedidoDaBusca(this)">Abrir</button></td>'
        + '</tr>';
    });
    html += '</tbody></table>';

  } else if(_stab === 'cli'){
    var fCod    = (document.getElementById('sf-cli-cod')    ||{}).value||'';
    var fNome   = (document.getElementById('sf-cli-nome')   ||{}).value||'';
    var fCnpj   = (document.getElementById('sf-cli-cnpj')   ||{}).value||'';
    var fCidade = (document.getElementById('sf-cli-cidade') ||{}).value||'';
    res = DB.cli.filter(function(x){
      return (!fCod    || String(x.cod).includes(fCod))
          && (!fNome   || (x.nome+' '+(x.razao||'')).toLowerCase().includes(fNome.toLowerCase()))
          && (!fCnpj   || (x.cnpj||'').replace(/\D/g,'').includes(fCnpj.replace(/\D/g,'')))
          && (!fCidade || (x.cidade||'').toLowerCase().includes(fCidade.toLowerCase()));
    });
    html = '<table class="tbl"><thead><tr><th>Cod.</th><th>Nome</th><th>CNPJ</th><th>Cidade/UF</th><th>Regime</th><th>Acao</th></tr></thead><tbody>';
    if(!res.length) html += '<tr><td colspan="6" style="text-align:center;color:var(--mt);padding:14px">Nenhum cliente encontrado.</td></tr>';
    else res.forEach(function(x){
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700">'+x.cod+'</td>'
        + '<td>'+x.nome+'</td><td>'+x.cnpj+'</td>'
        + '<td>'+x.cidade+'/'+x.estado+'</td>'
        + '<td><span style="font-size:9px;background:var(--gnbg);color:var(--gn);padding:1px 6px;border-radius:8px;font-weight:600">'+(x.regime||'—')+'</span></td>'
        + '<td style="white-space:nowrap">'
        + '<button class="bedit" onclick="selCliFromSearch('+x.cod+')">Selecionar</button> '
        + '<button class="bedit" onclick="editarClienteByCod('+x.cod+');closeM(\x27m-search\x27)">Editar</button>'
        + '</td></tr>';
    });
    html += '</tbody></table>';

  } else {
    var fPC  = (document.getElementById('sf-prod-cod')    ||{}).value||'';
    var fPCC = (document.getElementById('sf-prod-codcli') ||{}).value||'';
    var fPD  = (document.getElementById('sf-prod-desc')   ||{}).value||'';
    var fPN  = (document.getElementById('sf-prod-ncm')    ||{}).value||'';
    var fPG  = (document.getElementById('sf-prod-grupo')  ||{}).value||'';
    res = DB.prod.filter(function(p){
      return (!fPC  || String(p.cod).toLowerCase().includes(fPC.toLowerCase()))
          && (!fPCC || (p.codCli||'').toLowerCase().includes(fPCC.toLowerCase()))
          && (!fPD  || p.desc.toLowerCase().includes(fPD.toLowerCase()))
          && (!fPN  || (p.ncm||'').includes(fPN))
          && (!fPG  || (p.grupo||'').toLowerCase().includes(fPG.toLowerCase()));
    });
    html = '<table class="tbl"><thead><tr><th>Cod.</th><th>Cod.Cli</th><th>Descricao</th><th>NCM</th><th>Grupo</th><th>V. Vista</th><th>Acao</th></tr></thead><tbody>';
    if(!res.length) html += '<tr><td colspan="7" style="text-align:center;color:var(--mt);padding:14px">Nenhum produto encontrado.</td></tr>';
    else res.forEach(function(p){
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700">'+p.cod+'</td>'
        + '<td>'+(p.codCli||'—')+'</td>'
        + '<td title="'+p.desc+'">'+p.desc.substring(0,32)+(p.desc.length>32?'...':'')+'</td>'
        + '<td>'+p.ncm+'</td><td>'+(p.grupo||'—')+'</td><td>'+p.vista+'</td>'
        + '<td><button class="bedit" data-cod="'+p.cod+'" onclick="editProdBusca(this)">Editar</button></td>'
        + '</tr>';
    });
    html += '</tbody></table>';
  }
  if(sr) sr.innerHTML = html;
  if(sc) sc.textContent = res.length + ' resultado' + (res.length!==1?'s':'') + ' encontrado' + (res.length!==1?'s':'');
}

function clearSearch(){
  ['sf-ped-num','sf-ped-cli','sf-ped-data','sf-ped-resp',
   'sf-cli-cod','sf-cli-nome','sf-cli-cnpj','sf-cli-cidade',
   'sf-prod-cod','sf-prod-codcli','sf-prod-desc','sf-prod-ncm','sf-prod-grupo'].forEach(function(id){
    var el=document.getElementById(id); if(el) el.value='';
  });
  var ss=document.getElementById('sf-ped-status'); if(ss) ss.value='';
  var sr=document.getElementById('search-results');
  if(sr) sr.innerHTML='<div style="text-align:center;color:var(--mt);padding:20px;font-size:12px">Digite os criterios e clique em Pesquisar.</div>';
  var sc=document.getElementById('search-count'); if(sc) sc.textContent='';
}

function selCliFromSearch(cod){
  var x = DB.cli.find(function(c){ return c.cod===cod; });
  if(!x) return;
  var pcl = document.getElementById('pcl');
  if(pcl) pcl.textContent = x.cod + ' — ' + x.nome;
  closeM('m-search');
  showPg('pedido');
}

// ═══════════════════════════════════════════════════════
// AUTOCOMPLETE DE PRODUTO NO PEDIDO
// ═══════════════════════════════════════════════════════
var _ddHi = -1;

function prodSearch(q){
  var dd = document.getElementById('prod-dropdown');
  if(!dd) return;
  q = (q||'').trim().toLowerCase();
  if(q.length < 1){ dd.style.display='none'; return; }
  var rs = DB.prod.filter(function(p){
    return p.cod.toLowerCase().includes(q)
        || p.desc.toLowerCase().includes(q)
        || (p.codCli && p.codCli.toLowerCase().includes(q));
  }).slice(0, 25);
  if(!rs.length){
    dd.style.display='block';
    dd.innerHTML='<div class="pdd-empty">Nenhum produto para "'+q+'"</div>';
    _ddHi=-1; return;
  }
  dd.style.display='block';
  dd.innerHTML = rs.map(function(p,i){
    return '<div class="prod-dd-row" data-i="'+i+'" data-cod="'+p.cod+'" onclick="selectProdDD('+JSON.stringify(p.cod)+')">'
      + '<span class="pdd-cod">'+p.cod+'</span>'
      + '<span class="pdd-desc">'+p.desc.substring(0,48)+(p.desc.length>48?'...':'')
          +(p.codCli ? ' <span style="font-size:9px;color:var(--mt)">[cli:'+p.codCli+']</span>' : '')+'</span>'
      + '<span class="pdd-extra">'+( p.ncm||'' )+'</span>'
      + '<span class="pdd-val">'+( p.vista||'' )+'</span>'
      + '</div>';
  }).join('');
  _ddHi = -1;
}

function prodSearchKey(e){
  var dd = document.getElementById('prod-dropdown');
  if(!dd || dd.style.display==='none') return;
  var rows = dd.querySelectorAll('.prod-dd-row');
  if(e.key==='ArrowDown'){
    e.preventDefault();
    _ddHi = Math.min(_ddHi+1, rows.length-1);
  } else if(e.key==='ArrowUp'){
    e.preventDefault();
    _ddHi = Math.max(_ddHi-1, 0);
  } else if(e.key==='Enter' && _ddHi >= 0){
    e.preventDefault();
    rows[_ddHi].click(); return;
  } else if(e.key==='Escape'){
    dd.style.display='none'; return;
  } else { return; }
  rows.forEach(function(r,i){ r.classList.toggle('hi', i===_ddHi); });
  if(rows[_ddHi]) rows[_ddHi].scrollIntoView({block:'nearest'});
}

function selectProdDD(cod){
  var p = DB.prod.find(function(x){ return x.cod===cod; });
  if(!p) return;
  var inp = document.getElementById('ped-search');
  var hid = document.getElementById('ped-prod');
  var dd  = document.getElementById('prod-dropdown');
  var prv = document.getElementById('prod-selected-preview');
  var pnm = document.getElementById('prod-selected-name');
  if(inp) inp.value = p.cod + ' — ' + p.desc.substring(0,50);
  if(hid) hid.value = p.cod;
  if(dd)  dd.style.display = 'none';
  if(prv) prv.style.display = 'block';
  if(pnm) pnm.textContent  = p.cod + ' — ' + p.desc + (p.codCli?' [Cli: '+p.codCli+']':'');
  // Auto-preenche valor unitário
  var vu = document.getElementById('ped-vu');
  if(vu && p.vista){
    var n = parseFloat(p.vista.replace(/[R$\s.]/g,'').replace(',','.'));
    if(!isNaN(n)) vu.value = p.vista;
  }
  var qtd = document.getElementById('ped-qtd');
  if(qtd){ qtd.focus(); qtd.select(); }
}

function limparProdSel(){
  ['ped-search','ped-prod','ped-vu'].forEach(function(id){ sv(id,''); });
  var prv = document.getElementById('prod-selected-preview');
  var dd  = document.getElementById('prod-dropdown');
  if(prv) prv.style.display = 'none';
  if(dd)  dd.style.display  = 'none';
  var s = document.getElementById('ped-search'); if(s) s.focus();
}

// Fechar dropdown ao clicar fora
document.addEventListener('click', function(e){
  var dd = document.getElementById('prod-dropdown');
  var s  = document.getElementById('ped-search');
  if(dd && s && !s.parentNode.contains(e.target)) dd.style.display='none';
});

// ═══════════════════════════════════════════════════════
// FRETE CONDICIONAL
// ═══════════════════════════════════════════════════════
function toggleTranspField(val){
  var lbl = document.getElementById('c-transp-lbl');
  var inp = document.getElementById('c-transp-pad');
  var show = (val === 'Transportadora');
  if(lbl) lbl.style.display = show ? '' : 'none';
  if(inp) inp.style.display = show ? '' : 'none';
}


function abrirPedidoDaBusca(btn){
  var num=parseInt(btn.getAttribute('data-num'));
  carregaPed(num);
  closeM('m-search');
  showPg('pedido');
}


// ═══════════════════════════════════════════════════════
// PÁGINA DE BUSCA GERAL
// ═══════════════════════════════════════════════════════
var _buscaTab = 'ped';

function setBuscaTab(tab){
  _buscaTab = tab;
  var tabs = ['ped','cli','prod','all'];
  tabs.forEach(function(t){
    var btn = document.getElementById('btab-'+t);
    if(btn) btn.classList.toggle('on', t===tab);
  });
  // Mostrar/ocultar painéis de filtro
  var hasPed  = (tab==='ped'||tab==='all');
  var hasCli  = (tab==='cli'||tab==='all');
  var hasProd = (tab==='prod'||tab==='all');
  var fp = document.getElementById('bfiltro-ped');
  var fc = document.getElementById('bfiltro-cli');
  var fr = document.getElementById('bfiltro-prod');
  if(fp) fp.style.display = hasPed  ? '' : 'none';
  if(fc) fc.style.display = hasCli  ? '' : 'none';
  if(fr) fr.style.display = hasProd ? '' : 'none';
  execBusca();
}

function buscaRapida(q){
  q = (q||'').trim().toLowerCase();
  if(!q){ limparBusca(); return; }
  // Busca em tudo simultaneamente
  var resPed=[], resCli=[], resProd=[];

  var allPeds = lastPeds.concat(DB.ped);
  resPed = allPeds.filter(function(p){
    return String(p.num).includes(q)
        || (p.cli||'').toLowerCase().includes(q)
        || (p.resp||'').toLowerCase().includes(q)
        || (p.data||'').includes(q);
  });

  resCli = DB.cli.filter(function(x){
    return String(x.cod).includes(q)
        || (x.nome||'').toLowerCase().includes(q)
        || (x.razao||'').toLowerCase().includes(q)
        || (x.cnpj||'').replace(/\D/g,'').includes(q.replace(/\D/g,''));
  });

  resProd = DB.prod.filter(function(p){
    return String(p.cod).toLowerCase().includes(q)
        || p.desc.toLowerCase().includes(q)
        || (p.codCli||'').toLowerCase().includes(q)
        || (p.ncm||'').includes(q);
  });

  renderBuscaResults(resPed, resCli, resProd, 'all');
}

function execBusca(){
  var q = (gv('busca-rapida')||'').trim().toLowerCase();
  var resPed=[], resCli=[], resProd=[];

  if(_buscaTab==='ped'||_buscaTab==='all'){
    var fNum  = gv('bf-ped-num')||'';
    var fCli  = gv('bf-ped-cli')||'';
    var fD1   = gv('bf-ped-d1')||'';
    var fD2   = gv('bf-ped-d2')||'';
    var fSt   = gv('bf-ped-status')||'';
    var fResp = gv('bf-ped-resp')||'';
    var allP  = lastPeds.concat(DB.ped);
    resPed = allP.filter(function(p){
      if(q && !String(p.num).includes(q) && !(p.cli||'').toLowerCase().includes(q)) return false;
      if(fNum  && !String(p.num).includes(fNum)) return false;
      if(fCli  && !(p.cli||'').toLowerCase().includes(fCli.toLowerCase())) return false;
      if(fD1){var pp=fD1.split('/');var dt1=new Date(pp[2],pp[1]-1,pp[0]);var pp2=p.data.split('/');var dtp=new Date(pp2[2],pp2[1]-1,pp2[0]);if(dtp<dt1)return false;}
      if(fD2){var pp=fD2.split('/');var dt2=new Date(pp[2],pp[1]-1,pp[0]);var pp2=p.data.split('/');var dtp=new Date(pp2[2],pp2[1]-1,pp2[0]);if(dtp>dt2)return false;}
      if(fSt   && p.status!==fSt) return false;
      if(fResp && !(p.resp||'').toLowerCase().includes(fResp.toLowerCase())) return false;
      return true;
    });
  }

  if(_buscaTab==='cli'||_buscaTab==='all'){
    var fCod    = gv('bf-cli-cod')||'';
    var fNome   = gv('bf-cli-nome')||'';
    var fCnpj   = gv('bf-cli-cnpj')||'';
    var fCidade = gv('bf-cli-cidade')||'';
    var fReg    = gv('bf-cli-regime')||'';
    resCli = DB.cli.filter(function(x){
      if(q && !(x.nome||'').toLowerCase().includes(q) && !String(x.cod).includes(q)) return false;
      if(fCod    && !String(x.cod).includes(fCod)) return false;
      if(fNome   && !(x.nome+' '+(x.razao||'')).toLowerCase().includes(fNome.toLowerCase())) return false;
      if(fCnpj   && !(x.cnpj||'').replace(/\D/g,'').includes(fCnpj.replace(/\D/g,''))) return false;
      if(fCidade && !(x.cidade||'').toLowerCase().includes(fCidade.toLowerCase())) return false;
      if(fReg    && x.regime!==fReg) return false;
      return true;
    });
  }

  if(_buscaTab==='prod'||_buscaTab==='all'){
    var fPC    = gv('bf-prod-cod')||'';
    var fPCC   = gv('bf-prod-codcli')||'';
    var fPD    = gv('bf-prod-desc')||'';
    var fPN    = gv('bf-prod-ncm')||'';
    var fPG    = gv('bf-prod-grupo')||'';
    var fPM    = gv('bf-prod-marca')||'';
    resProd = DB.prod.filter(function(p){
      if(q && !p.desc.toLowerCase().includes(q) && !String(p.cod).toLowerCase().includes(q)) return false;
      if(fPC  && !String(p.cod).toLowerCase().includes(fPC.toLowerCase())) return false;
      if(fPCC && !(p.codCli||'').toLowerCase().includes(fPCC.toLowerCase())) return false;
      if(fPD  && !p.desc.toLowerCase().includes(fPD.toLowerCase())) return false;
      if(fPN  && !(p.ncm||'').includes(fPN)) return false;
      if(fPG  && !(p.grupo||'').toLowerCase().includes(fPG.toLowerCase())) return false;
      if(fPM  && !(p.marca||'').toLowerCase().includes(fPM.toLowerCase())) return false;
      return true;
    });
  }

  renderBuscaResults(resPed, resCli, resProd, _buscaTab);
}

function renderBuscaResults(resPed, resCli, resProd, tab){
  var total = resPed.length + resCli.length + resProd.length;
  var cnt = document.getElementById('busca-count');
  if(cnt) cnt.textContent = '(' + total + ' resultado' + (total!==1?'s':'') + ')';

  var html = '';

  if((tab==='ped'||tab==='all') && resPed.length){
    html += '<div style="padding:8px 14px;background:var(--sf2);border-bottom:1px solid var(--bd);font-size:10px;font-weight:700;color:var(--mt);text-transform:uppercase;letter-spacing:.5px">Pedidos ('+resPed.length+')</div>';
    html += '<table class="tbl"><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Resp.</th><th>Total</th><th>Status</th><th>Ação</th></tr></thead><tbody>';
    resPed.forEach(function(p){
      var sb = p.status==='Confirmado'?'bok':p.status==='Cancelado'?'bcanc2':'bpend';
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700;cursor:pointer" onclick="carregaPed('+p.num+');showPg(\\x27pedido\\x27)">'+p.num+'</td>'
        + '<td>'+p.data+'</td><td>'+p.cli+'</td><td>'+p.resp+'</td>'
        + '<td style="color:var(--gn);font-weight:600">R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','))+'</td>'
        + '<td><span class="badge '+sb+'">'+p.status+'</span></td>'
        + '<td style="white-space:nowrap">'
        + '<button class="bedit" data-num="'+p.num+'" onclick="abrirPedBusca(this)">Abrir</button> '
        + '<button class="bedit" data-num="'+p.num+'" onclick="imprimirPedBusca(this)">Imprimir</button>'
        + '</td></tr>';
    });
    html += '</tbody></table>';
  }

  if((tab==='cli'||tab==='all') && resCli.length){
    html += '<div style="padding:8px 14px;background:var(--sf2);border-bottom:1px solid var(--bd);font-size:10px;font-weight:700;color:var(--mt);text-transform:uppercase;letter-spacing:.5px">Clientes ('+resCli.length+')</div>';
    html += '<table class="tbl"><thead><tr><th>Cód.</th><th>Nome</th><th>CNPJ</th><th>Cidade/UF</th><th>Regime</th><th>Limite</th><th>Ação</th></tr></thead><tbody>';
    resCli.forEach(function(x){
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700">'+x.cod+'</td>'
        + '<td>'+x.nome+'</td><td>'+x.cnpj+'</td>'
        + '<td>'+x.cidade+'/'+x.estado+'</td>'
        + '<td><span style="font-size:9px;background:var(--gnbg);color:var(--gn);padding:1px 6px;border-radius:8px;font-weight:600">'+(x.regime||'—')+'</span></td>'
        + '<td>'+x.limite+'</td>'
        + '<td style="white-space:nowrap">'
        + '<td style="white-space:nowrap"><button class="bedit" data-cod="'+x.cod+'" onclick="editCliDaBusca(this)">Editar</button> <button class="bedit" data-cod="'+x.cod+'" onclick="selCliPedBusca(this)">Selec. Pedido</button></td>'
        + '<button class="bedit" onclick="selCliDaBusca('+x.cod+')">Selec. no Pedido</button>'
        + '</td></tr>';
    });
    html += '</tbody></table>';
  }

  if((tab==='prod'||tab==='all') && resProd.length){
    html += '<div style="padding:8px 14px;background:var(--sf2);border-bottom:1px solid var(--bd);font-size:10px;font-weight:700;color:var(--mt);text-transform:uppercase;letter-spacing:.5px">Produtos ('+resProd.length+')</div>';
    html += '<table class="tbl"><thead><tr><th>Cód.</th><th>Cód.Cli</th><th>Descrição</th><th>NCM</th><th>Grupo</th><th>V.Vista</th><th>Estoque</th><th>Ação</th></tr></thead><tbody>';
    resProd.forEach(function(p){
      html += '<tr>'
        + '<td style="color:var(--acc);font-weight:700">'+p.cod+'</td>'
        + '<td>'+(p.codCli||'—')+'</td>'
        + '<td title="'+p.desc+'">'+p.desc.substring(0,36)+(p.desc.length>36?'...':'')+'</td>'
        + '<td>'+p.ncm+'</td><td>'+(p.grupo||'—')+'</td>'
        + '<td style="color:var(--gn);font-weight:600">'+p.vista+'</td>'
        + '<td>'+p.estq+'</td>'
        + '<td><button class="bedit" data-cod="'+p.cod+'" onclick="editProdBusca(this)">Editar</button></td>'
        + '</tr>';
    });
    html += '</tbody></table>';
  }

  if(!html){
    html = '<div style="text-align:center;color:var(--mt);padding:30px;font-size:12px">'
      + '<svg viewBox="0 0 24 24" style="width:36px;height:36px;stroke:var(--bd);fill:none;stroke-width:1.5;margin:0 auto 8px;display:block"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>'
      + (total===0 ? 'Nenhum resultado encontrado.' : 'Selecione uma aba para ver os resultados.')
      + '</div>';
  }

  var el = document.getElementById('busca-results');
  if(el) el.innerHTML = html;
}

function limparBusca(){
  sv('busca-rapida','');
  ['bf-ped-num','bf-ped-cli','bf-ped-d1','bf-ped-d2','bf-ped-resp',
   'bf-cli-cod','bf-cli-nome','bf-cli-cnpj','bf-cli-cidade',
   'bf-prod-cod','bf-prod-codcli','bf-prod-desc','bf-prod-ncm','bf-prod-grupo','bf-prod-marca'].forEach(function(id){
    var el=document.getElementById(id); if(el) el.value='';
  });
  ['bf-ped-status','bf-cli-regime'].forEach(function(id){
    var el=document.getElementById(id); if(el) el.value='';
  });
  var el=document.getElementById('busca-results');
  if(el) el.innerHTML='<div style="text-align:center;color:var(--mt);padding:30px;font-size:12px">Digite na barra de busca ou use os filtros acima.</div>';
  var cnt=document.getElementById('busca-count');
  if(cnt) cnt.textContent='';
}

function selCliDaBusca(cod){
  var x = DB.cli.find(function(c){ return c.cod===cod; });
  if(!x) return;
  var pcl = document.getElementById('pcl');
  if(pcl) pcl.textContent = x.cod + ' — ' + x.nome;
  showPg('pedido');
  alert('Cliente '+x.nome+' selecionado no pedido!');
}

// ═══════════════════════════════════════════════════════
// IMPRESSÃO DE PEDIDO — PÁGINA COMPLETA
// ═══════════════════════════════════════════════════════
var _impTipo = 'ped';
var _impPedNum = null;

function setImpTipo(tipo){
  _impTipo = tipo;
  var tipos = ['ped','fab','etq','decl','com'];
  tipos.forEach(function(t){
    var btn = document.getElementById('itp-'+t);
    if(btn) btn.classList.toggle('on', t===tipo);
  });
  renderImpressao(_impPedNum, tipo);
}

function gerarImpressao(num, tipo){
  _impPedNum = num;
  _impTipo   = tipo || 'ped';
  // Atualizar título
  var t = document.getElementById('imp-num-title');
  if(t) t.textContent = num;
  // Resetar tabs
  var tipos = ['ped','fab','etq','decl','com'];
  tipos.forEach(function(t2){
    var btn = document.getElementById('itp-'+t2);
    if(btn) btn.classList.toggle('on', t2===_impTipo);
  });
  renderImpressao(num, _impTipo);
  showPg('impressao');
}

function renderImpressao(num, tipo){
  var area = document.getElementById('imp-area');
  if(!area) return;

  // Buscar dados do pedido
  var all = lastPeds.concat(DB.ped);
  var ped = all.find(function(p){ return p.num===num; });
  var cliNome = ped ? (ped.cliFull||ped.cli||'—') : '—';
  var cliCod  = cliNome.split(' ')[0];
  var cliObj  = DB.cli.find(function(x){ return String(x.cod)===String(cliCod); });
  var resp    = ped ? (ped.resp||'Claudete') : 'Claudete';
  var data    = ped ? (ped.data||'—') : '—';
  var hora    = ped ? (ped.hora||'—') : '—';
  var total   = ped ? (ped.total||ped.tot||0) : 0;
  var itens   = pI; // itens atuais do pedido em tela

  // Endereço cliente
  var endCli  = '';
  if(cliObj){
    endCli = (cliObj.tipoLog?cliObj.tipoLog+' ':'') + (cliObj.log||'')
           + (cliObj.num?', '+cliObj.num:'')
           + (cliObj.comp?' — '+cliObj.comp:'')
           + '\n' + (cliObj.bairro||'') + ' — ' + (cliObj.cidade||'') + '/' + (cliObj.estado||'')
           + (cliObj.cep?' — CEP: '+cliObj.cep:'');
  }

  var HTML = '';

  if(tipo==='ped'||tipo==='fab'){
    var comVal = (tipo==='ped');
    HTML = '<div style="max-width:700px;margin:0 auto;font-family:Arial,sans-serif;font-size:12px;color:#000">'

    // Cabeçalho
    + '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px">'
    +   '<div>'
    +     '<div style="font-size:16px;font-weight:700;letter-spacing:-0.5px">DYNATEC MATERIAIS ELÉTRICOS LTDA</div>'
    +     '<div style="font-size:10px;color:#555">CNPJ: 08.714.980/0001-04 &nbsp;|&nbsp; Guarulhos — SP</div>'
    +   '</div>'
    +   '<div style="text-align:right">'
    +     '<div style="font-size:20px;font-weight:700;color:#0D6EFD">Pedido Nº ' + num + '</div>'
    +     '<div style="font-size:10px;color:#555">' + (tipo==='fab'?'VIA FÁBRICA — SEM VALORES':'VIA FORNECEDOR — COM VALORES') + '</div>'
    +   '</div>'
    + '</div>'

    // Dados do pedido
    + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-bottom:10px;background:#f5f5f5;padding:8px;border-radius:6px">'
    +   '<div><span style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.3px">Criado em</span><br><strong style="font-size:11px">'+(ped&&ped.criadoEm?ped.criadoEm:data+' '+hora)+'</strong><br><span style="font-size:8px;color:#aaa">Data e hora exatos</span></div>'
    +   '<div><span style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.3px">Entrega prevista</span><br><strong style="font-size:13px;color:#059669">'+(ped&&ped.dataEntrega?ped.dataEntrega:'—')+'</strong></div>'
    +   '<div><span style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.3px">Responsável</span><br><strong>'+resp+'</strong></div>'
    +   '<div><span style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.3px">Pagamento</span><br><strong>'+(pgI?pgI.f+' '+pgI.p:'À Vista')+'</strong></div>'
    + '</div>'

    // Cliente
    + '<div style="border:1px solid #ddd;border-radius:6px;padding:8px;margin-bottom:10px">'
    +   '<div style="font-size:9px;color:#888;text-transform:uppercase;letter-spacing:.3px;margin-bottom:4px">Cliente</div>'
    +   '<div style="font-size:13px;font-weight:700">'+cliNome+'</div>'
    +   (cliObj ? '<div style="font-size:10px;color:#555;margin-top:2px">CNPJ: '+cliObj.cnpj+' &nbsp;|&nbsp; Tel: '+cliObj.tel1+'</div>' : '')
    +   (endCli ? '<div style="font-size:10px;color:#555;margin-top:2px">'+endCli.replace(/\n/g,' | ')+'</div>' : '')
    + '</div>'

    // Tabela de itens
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:10px">'
    + '<thead><tr style="background:#0D6EFD;color:#fff">'
    +   '<th style="padding:6px 8px;text-align:left;font-size:10px">Nº</th>'
    +   '<th style="padding:6px 8px;text-align:left;font-size:10px">Cód.</th>'
    +   '<th style="padding:6px 8px;text-align:left;font-size:10px">Descrição</th>'
    +   '<th style="padding:6px 8px;text-align:center;font-size:10px">NCM</th>'
    +   '<th style="padding:6px 8px;text-align:center;font-size:10px">Qtde</th>'
    +   '<th style="padding:6px 8px;text-align:center;font-size:10px">Un.</th>'
    +   (comVal ? '<th style="padding:6px 8px;text-align:right;font-size:10px">V. Unit.</th>' : '')
    +   (comVal ? '<th style="padding:6px 8px;text-align:right;font-size:10px">V. Total</th>' : '')
    + '</tr></thead><tbody>';

    if(!itens.length){
      HTML += '<tr><td colspan="'+(comVal?8:6)+'" style="padding:12px;text-align:center;color:#888">Nenhum item no pedido atual.</td></tr>';
    } else {
      itens.forEach(function(item, i){
        var bg = i%2===0 ? '#fff' : '#f9f9f9';
        HTML += '<tr style="background:'+bg+'">'
          + '<td style="padding:5px 8px;font-size:10px;text-align:center;color:#0D6EFD;font-weight:700">'+(i+1)+'</td>'
          + '<td style="padding:5px 8px;font-size:10px;font-weight:600">'+item.prod.cod+'</td>'
          + '<td style="padding:5px 8px;font-size:10px">'+item.prod.desc+'</td>'
          + '<td style="padding:5px 8px;font-size:10px;text-align:center">'+item.prod.ncm+'</td>'
          + '<td style="padding:5px 8px;font-size:10px;text-align:center;font-weight:700">'+item.qtd+'</td>'
          + '<td style="padding:5px 8px;font-size:10px;text-align:center">'+item.prod.un+'</td>'
          + (comVal ? '<td style="padding:5px 8px;font-size:10px;text-align:right">R$ '+item.vu.toFixed(2).replace('.',',')+'</td>' : '')
          + (comVal ? '<td style="padding:5px 8px;font-size:10px;text-align:right;font-weight:700">R$ '+item.tot.toFixed(2).replace('.',',')+'</td>' : '')
          + '</tr>';
      });
    }

    HTML += '</tbody></table>';

    if(comVal && itens.length){
      var tot = itens.reduce(function(s,i){ return s+i.tot; }, 0);
      HTML += '<div style="text-align:right;padding:8px;border-top:2px solid #0D6EFD">'
        + '<span style="font-size:14px;font-weight:700">TOTAL DO PEDIDO: <span style="color:#0D6EFD">R$ '+tot.toFixed(2).replace('.',',')+'</span></span>'
        + '</div>';
    }

    // Rodapé
    HTML += '<div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:30px;border-top:1px solid #ddd;padding-top:12px">'
      + '<div><div style="font-size:9px;color:#888;margin-bottom:20px">Assinatura do cliente</div><div style="border-top:1px solid #000;padding-top:4px;font-size:9px;color:#888">Data: ___/___/______</div></div>'
      + '<div><div style="font-size:9px;color:#888;margin-bottom:20px">Assinatura do responsável</div><div style="border-top:1px solid #000;padding-top:4px;font-size:9px;color:#888">Dynatec Materiais Elétricos Ltda</div></div>'
      + '</div>'
      + '<div style="margin-top:8px;text-align:center;font-size:9px;color:#aaa">Gerado por Dynatec V2.777 SGE &nbsp;|&nbsp; Impresso em: '+timestampCompleto()+'</div>'
      + '</div>';

  } else if(tipo==='etq'){
    var end1='', end2='';
    if(cliObj){
      if(cliObj.endOpt==='nao'&&cliObj.log2){
        end1=(cliObj.tipoLog2?cliObj.tipoLog2+' ':'')+cliObj.log2+(cliObj.num2?', '+cliObj.num2:'');
        end2=(cliObj.bairro2||'')+' — '+(cliObj.cidade2||'')+'/'+( cliObj.estado2||'')+(cliObj.cep2?' — CEP: '+cliObj.cep2:'');
      } else {
        end1=(cliObj.tipoLog?cliObj.tipoLog+' ':'')+cliObj.log+(cliObj.num?', '+cliObj.num:'');
        end2=(cliObj.bairro||'')+' — '+(cliObj.cidade||'')+'/'+(cliObj.estado||'')+(cliObj.cep?' — CEP: '+cliObj.cep:'');
      }
    }
    HTML = '<div style="max-width:400px;margin:0 auto;border:2px solid #000;padding:16px;font-family:Arial,sans-serif">'
      + '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#888;margin-bottom:6px;border-bottom:1px dashed #ccc;padding-bottom:4px">DESTINATÁRIO</div>'
      + '<div style="font-size:14px;font-weight:700;margin-bottom:4px">'+cliNome+'</div>'
      + '<div style="font-size:11px">'+( end1||'Endereço não cadastrado' )+'</div>'
      + '<div style="font-size:11px">'+( end2||'' )+'</div>'
      + '<div style="margin:10px 0;border-top:1px solid #000;border-bottom:1px solid #000;padding:6px 0;text-align:center;font-size:10px;font-weight:700">PEDIDO Nº '+num+'</div>'
      + '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#888;margin-bottom:6px">REMETENTE</div>'
      + '<div style="font-size:12px;font-weight:700">DYNATEC MATERIAIS ELÉTRICOS LTDA</div>'
      + '<div style="font-size:10px">Guarulhos — SP &nbsp;|&nbsp; CNPJ: 08.714.980/0001-04</div>'
      + '</div>';

  } else if(tipo==='decl'){
    HTML = '<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;font-size:11px">'
      + '<div style="text-align:center;font-size:14px;font-weight:700;margin-bottom:12px;border-bottom:2px solid #000;padding-bottom:8px">DECLARAÇÃO DE CONTEÚDO</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">'
      +   '<div><strong>Remetente:</strong> DYNATEC MATERIAIS ELÉTRICOS LTDA<br>CNPJ: 08.714.980/0001-04 — Guarulhos/SP</div>'
      +   '<div><strong>Destinatário:</strong> '+cliNome+'<br>'+(endCli?endCli.replace(/\n/g,'<br>'):'Endereço não cadastrado')+'</div>'
      + '</div>'
      + '<div style="margin-bottom:8px"><strong>Pedido Nº:</strong> '+num+' &nbsp;|&nbsp; <strong>Data:</strong> '+data+'</div>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px">'
      + '<thead><tr style="background:#f0f0f0"><th style="border:1px solid #ccc;padding:5px;text-align:left">Item</th><th style="border:1px solid #ccc;padding:5px">Descrição</th><th style="border:1px solid #ccc;padding:5px">Qtde</th><th style="border:1px solid #ccc;padding:5px">Un.</th></tr></thead><tbody>';
    if(itens.length){
      itens.forEach(function(item,i){
        HTML += '<tr><td style="border:1px solid #ccc;padding:5px;text-align:center">'+(i+1)+'</td>'
          + '<td style="border:1px solid #ccc;padding:5px">'+item.prod.desc+'</td>'
          + '<td style="border:1px solid #ccc;padding:5px;text-align:center">'+item.qtd+'</td>'
          + '<td style="border:1px solid #ccc;padding:5px;text-align:center">'+item.prod.un+'</td>'
          + '</tr>';
      });
    } else {
      HTML += '<tr><td colspan="4" style="border:1px solid #ccc;padding:8px;text-align:center;color:#888">Nenhum item</td></tr>';
    }
    HTML += '</tbody></table>'
      + '<div style="margin-top:16px">Declaro que as informações acima são verdadeiras.</div>'
      + '<div style="margin-top:24px;display:grid;grid-template-columns:1fr 1fr;gap:20px">'
      +   '<div><div style="border-top:1px solid #000;margin-top:20px;padding-top:4px;font-size:10px">Assinatura / Carimbo</div></div>'
      +   '<div><div style="border-top:1px solid #000;margin-top:20px;padding-top:4px;font-size:10px">Data: ___/___/______</div></div>'
      + '</div></div>';

  } else if(tipo==='com'){
    HTML = '<div style="max-width:400px;margin:0 auto;font-family:Arial,sans-serif;font-size:11px">'
      + '<div style="text-align:center;font-size:15px;font-weight:700;margin-bottom:8px">COMANDA</div>'
      + '<div style="margin-bottom:6px"><strong>Pedido Nº '+num+'</strong> &nbsp;|&nbsp; '+data+' '+hora+'</div>'
      + '<div style="margin-bottom:8px">Cliente: <strong>'+cliNome+'</strong></div>'
      + '<div style="border-top:1px dashed #000;border-bottom:1px dashed #000;padding:6px 0;margin-bottom:8px">';
    if(itens.length){
      itens.forEach(function(item,i){
        HTML += '<div style="display:flex;justify-content:space-between;margin-bottom:3px">'
          + '<span>'+(i+1)+'. '+item.prod.desc.substring(0,40)+'</span>'
          + '<span style="font-weight:700">'+item.qtd+' '+item.prod.un+'</span>'
          + '</div>';
      });
    } else {
      HTML += '<div style="text-align:center;color:#888">Nenhum item</div>';
    }
    HTML += '</div>'
      + '<div style="margin-top:14px">Assinatura: ____________________________</div>'
      + '<div style="margin-top:6px;font-size:9px;color:#888;text-align:center">Dynatec V2.777 SGE</div>'
      + '</div>';
  }

  area.innerHTML = HTML;
}


function abrirPedBusca(btn){
  var num=parseInt(btn.getAttribute('data-num'));
  carregaPed(num); showPg('pedido');
}
function imprimirPedBusca(btn){
  var num=parseInt(btn.getAttribute('data-num'));
  gerarImpressao(num,'ped');
}
function editCliDaBusca(btn){
  var cod=parseInt(btn.getAttribute('data-cod'));
  editarClienteByCod(cod); showPg('clientes');
}
function selCliPedBusca(btn){
  var cod=parseInt(btn.getAttribute('data-cod'));
  selCliDaBusca(cod);
}
function editProdBusca(btn){
  var cod=btn.getAttribute('data-cod');
  editProd(cod); showPg('produtos');
}


function editarClienteByCod(cod){
  // Alias para compatibilidade — chama editarClientePorId
  editarClientePorId(cod);
}


function editItem(btn){
  var i=parseInt(btn.getAttribute('data-i'));
  var item=pI[i];if(!item)return;
  var nq=prompt('Quantidade (atual: '+item.qtd+'):',item.qtd);
  if(nq===null)return;
  var nv=prompt('Valor unitário (atual: '+item.vu.toFixed(2).replace('.',',')+'):',item.vu.toFixed(2).replace('.',','));
  if(nv===null)return;
  item.qtd=Math.max(1,parseInt(nq)||item.qtd);
  item.vu=parseFloat(nv.replace(',','.'))||item.vu;
  item.tot=item.qtd*item.vu;
  renderI();
}
function rmItem(btn){
  var i=parseInt(btn.getAttribute('data-i'));
  if(!confirm('Remover este item?'))return;
  pI.splice(i,1);
  pI.forEach(function(x,n){x.n=n+1;});
  renderI();
}


function pickMemoColor(el){
  var col=el.getAttribute('data-col');
  var idx=parseInt(el.getAttribute('data-idx'));
  memos[idx].cor=col;
  // Atualizar visual das cores
  var parent=el.parentNode;
  if(parent) parent.querySelectorAll('div[data-col]').forEach(function(d){
    d.style.borderColor=d.getAttribute('data-col')===col?'rgba(0,0,0,.5)':'transparent';
  });
}

