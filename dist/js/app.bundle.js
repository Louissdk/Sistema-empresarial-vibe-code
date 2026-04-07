<script>
// ═══════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO
// ═══════════════════════════════════════════════════════════════════
var STORAGE_KEY='dynatec_sge_v1';
var LS_OK=false;
(function(){
  try{
    var k='__dynatec_ls_test__';
    localStorage.setItem(k,'1');
    localStorage.removeItem(k);
    LS_OK=true;
  }catch(e){ LS_OK=false; }
})();

// ═══════════════════════════════════════════════════════════════════
// TRATAMENTO GLOBAL DE ERROS (não interrompe o app)
// ═══════════════════════════════════════════════════════════════════
window.onerror=function(msg,src,line,col,err){
  try{ console.warn('[Dynatec]',msg,src+':'+line,err||''); }catch(_){ }
  return true;
};
window.addEventListener('unhandledrejection',function(ev){
  try{ console.warn('[Dynatec] Promise rejeitada:',ev.reason); }catch(_){ }
});

// ═══════════════════════════════════════════════════════════════════
// ESTADO GLOBAL
// ═══════════════════════════════════════════════════════════════════
var USERS=[
  {nome:'Claudete',login:'claudete',pw:'1234',perfil:'Administrador',ativo:true},
  {nome:'Luis',login:'luis',pw:'777x333',perfil:'Administrador',ativo:true}
];
var usuarioAtual=null;
var DB={cli:[],prod:[],ped:[],hist:[],nc:1001,np:1,nped:6956};
var pI=[],imgT=null,showC=false;
var pgI={f:'À Vista',p:'1x'};

// datas do pedido em aberto
var _pedCriadoEm = '';   // timestamp completo (imutável após salvar)
var _pedEntrega  = '';   // data de entrega (editável)
var obsI={fr:''},fatConf=false;
var editCliId=null,ativExtras=[];
var memoEditIdx=-1;
var lastPeds=[
  {num:6955,data:'13/03/2026',hora:'13:10',resp:'Taina',cli:'GLOBO RESIS',total:105,status:'Confirmado',tipo:'ped'},
  {num:6954,data:'13/03/2026',hora:'11:46',resp:'Gabrielly',cli:'FAAL COMERC',total:550,status:'Confirmado',tipo:'ped'},
  {num:6953,data:'13/03/2026',hora:'11:39',resp:'Matheus',cli:'GUIANOL COM',total:392.99,status:'Pendente',tipo:'orc'},
  {num:6948,data:'13/03/2026',hora:'09:55',resp:'Taina',cli:'ACUMULADORE',total:1497,status:'Confirmado',tipo:'ped'},
  {num:6947,data:'13/03/2026',hora:'09:49',resp:'Taina',cli:'MOURA MATRI',total:4590,status:'Pendente',tipo:'ped'}
];
var MCOLORS=['#fef08a','#bbf7d0','#bfdbfe','#fecaca','#e9d5ff','#fed7aa','#d1fae5','#fde68a'];
var memos=[
  {text:'📞 Ligar para GLOBO RESIS sobre pedido #6955',cor:'#fef08a'},
  {text:'📦 Verificar estoque de resistências antes das 14h',cor:'#bbf7d0'},
  {text:'📄 Enviar NF-e do pedido #6947 para MOURA MATRI',cor:'#fecaca'}
];
var _lastPedsDemo=lastPeds.map(function(p){ return JSON.parse(JSON.stringify(p)); });
var _memosDemo=memos.map(function(m){ return {text:m.text,cor:m.cor}; });

// ===== AUTH =====
// ===== RELÓGIO LOGIN =====
var _clockInterval=null;
function tickClock(){
  var el=document.getElementById('lclock');
  if(!el)return;
  var now=new Date();
  var dd=String(now.getDate()).padStart(2,'0');
  var mm=String(now.getMonth()+1).padStart(2,'0');
  var yyyy=now.getFullYear();
  var hh=String(now.getHours()).padStart(2,'0');
  var mi=String(now.getMinutes()).padStart(2,'0');
  var ss=String(now.getSeconds()).padStart(2,'0');
  var dias=['Dom','Seg','Ter','Qua','Qui','Sex','Sab'];
  el.textContent=dias[now.getDay()]+' '+dd+'/'+mm+'/'+yyyy+'  '+hh+':'+mi+':'+ss;
}
function doLogin(){
  var le=document.getElementById('le');
  try{
    var lu=document.getElementById('lu');
    var lp=document.getElementById('lp');
    if(!lu||!lp){ if(le) le.textContent='Erro interno do formulário.'; return; }
    var u=lu.value.trim().toLowerCase();
    var p=lp.value.trim();
    if(!u||!p){
      if(le) le.textContent='Preencha usuário e senha.';
      return;
    }
    var lista=Array.isArray(USERS)?USERS:[];
    if(!lista.length){
      if(le) le.textContent='Nenhum usuário configurado no sistema.';
      return;
    }
    var usr=lista.find(function(x){return x&&x.login&&x.login.toLowerCase()===u&&x.pw===p&&x.ativo;});
    if(usr){
      usuarioAtual=usr;
      var ls=document.getElementById('ls');
      if(ls) ls.style.display='none';
      var a=document.getElementById('app');
      if(a){ a.style.display='flex'; a.style.flexDirection='column'; }
      var av=document.getElementById('tav');
      if(av&&usr.nome) av.textContent=String(usr.nome).substring(0,2).toUpperCase();
      var tnm=document.getElementById('tnm');
      if(tnm) tnm.textContent=usr.nome||'';
      if(typeof logH==='function') logH('Login',(usr.nome||'')+' ('+(usr.perfil||'')+') entrou no sistema');
      var temDados=false;
      if(typeof carregarDados==='function') temDados=carregarDados();
      if(!temDados){
        if(typeof logH==='function') logH('Sistema','Primeira inicialização — dados demo carregados');
        if(typeof salvarDados==='function') salvarDados();
      }
      if(typeof renderMemos==='function') renderMemos();
      if(typeof renderPedSide==='function') renderPedSide();
      if(typeof renderFin==='function') renderFin();
      if(typeof renderCx==='function') renderCx();
      if(typeof renderHist==='function') renderHist();
      if(typeof renderKPIs==='function') renderKPIs();
      if(typeof atualizarBotaoAtraso==='function') atualizarBotaoAtraso();
      if(typeof atualizarDataTopo==='function') atualizarDataTopo();
      if(le) le.textContent='';
    }else{
      var inativo=lista.find(function(x){return x&&x.login&&x.login.toLowerCase()===u&&!x.ativo;});
      if(le) le.textContent=inativo?'Usuário inativo. Contate o administrador.':'Usuário ou senha incorretos.';
      var lpEl=document.getElementById('lp');
      if(lpEl) lpEl.value='';
    }
  }catch(err){
    try{ console.warn('doLogin',err); }catch(_){ }
    if(le) le.textContent='Erro ao entrar. Tente novamente.';
  }
}
function doLogout(){
  try{
    if(usuarioAtual&&typeof logH==='function') logH('Logout',usuarioAtual.nome+' saiu do sistema');
    usuarioAtual=null;
    var app=document.getElementById('app');
    var ls=document.getElementById('ls');
    if(app) app.style.display='none';
    if(ls) ls.style.display='flex';
    var lu=document.getElementById('lu');
    var lp=document.getElementById('lp');
    var le=document.getElementById('le');
    if(lu) lu.value='';
    if(lp) lp.value='';
    if(le) le.textContent='';
  }catch(e){ console.warn('doLogout',e); }
}
(function bindLoginKeys(){
  try{
    var lp=document.getElementById('lp');
    var lu=document.getElementById('lu');
    if(lp) lp.addEventListener('keydown',function(e){ if(e.key==='Enter'&&typeof doLogin==='function') doLogin(); });
    if(lu) lu.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var p=document.getElementById('lp'); if(p) p.focus(); } });
    if(lu) lu.addEventListener('input',function(){ if(this.value){ var r=document.getElementById('lu-row'); if(r) r.classList.add('focused'); } });
    if(lp) lp.addEventListener('input',function(){ if(this.value){ var r=document.getElementById('lp-row'); if(r) r.classList.add('focused'); } });
  }catch(e){ console.warn('bindLoginKeys',e); }
})();
function togglePw(){
  var inp=document.getElementById('lp');
  var btn=document.getElementById('eye-btn');
  var open=document.getElementById('eye-open');
  var closed=document.getElementById('eye-closed');
  var visible=inp.type==='text';
  if(visible){
    // Ocultar senha
    inp.type='password';
    btn.classList.remove('on');
    open.style.display='block';
    closed.style.display='none';
  }else{
    // Mostrar senha
    inp.type='text';
    btn.classList.add('on');
    open.style.display='none';
    closed.style.display='block';
  }
  inp.focus();
}

// ===== TEMA (claro/escuro + acento) — implementação única =====
function toggleThemeMenu(){
  try{
    var m=document.getElementById('themeMenu');
    if(m) m.classList.toggle('op');
  }catch(e){ console.warn('toggleThemeMenu',e); }
}
function toggleDarkMode(){
  try{
    var body=document.body;
    var isDark=body.classList.contains('mode-dark');
    body.classList.remove('mode-dark','mode-light');
    body.classList.add(isDark?'mode-light':'mode-dark');
    var mode=isDark?'light':'dark';
    if(LS_OK) try{ localStorage.setItem('dynatec_mode',mode); }catch(_){ }
    var btn=document.getElementById('theme-toggle-btn');
    var circle=document.getElementById('theme-toggle-circle');
    if(btn){
      if(mode==='dark') btn.classList.add('dark'); else btn.classList.remove('dark');
    }
    if(circle) circle.style.left=mode==='dark'?'21px':'3px';
  }catch(e){ console.warn('toggleDarkMode',e); }
}
function setAccent(color){
  try{
    if(!color)return;
    document.body.setAttribute('data-accent',color);
    if(LS_OK) try{ localStorage.setItem('dynatec_accent',color); }catch(_){ }
    if(document.body.classList.contains('mode-dark')){
      var b=document.getElementById('theme-toggle-btn');
      if(b) b.classList.add('dark');
    }
    var m=document.getElementById('themeMenu');
    if(m) m.classList.remove('op');
  }catch(e){ console.warn('setAccent',e); }
}
function initTheme(){
  try{
    var savedMode='light';
    var savedAccent='blue';
    if(LS_OK){
      savedMode=localStorage.getItem('dynatec_mode')||'light';
      savedAccent=localStorage.getItem('dynatec_accent')||'blue';
    }
    document.body.classList.remove('mode-light','mode-dark');
    document.body.classList.add('mode-'+savedMode);
    document.body.setAttribute('data-accent',savedAccent);
    var btn=document.getElementById('theme-toggle-btn');
    var circle=document.getElementById('theme-toggle-circle');
    if(savedMode==='dark'){
      if(btn) btn.classList.add('dark');
      if(circle) circle.style.left='21px';
    }else{
      if(btn) btn.classList.remove('dark');
      if(circle) circle.style.left='3px';
    }
  }catch(e){ console.warn('initTheme',e); }
}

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
  memos.splice(i,1);
  if(typeof renderMemos==='function') renderMemos();
  if(typeof salvarDB==='function') salvarDB();
}
function changeMemoColor(i,c){
  if(!memos[i]) return;
  memos[i].cor=c;
  if(typeof renderMemos==='function') renderMemos();
  if(typeof salvarDB==='function') salvarDB();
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
    memos[memoEditIdx].text=document.getElementById('memo-edit-txt').value||'Lembrete vazio';
    renderMemos();
  }
  closeM('m-memo-edit');
  memoEditIdx=-1;

  salvarDB();
}
function escH(t){return(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

// ===== PEDIDOS LATERAL =====
function renderPedSide(){
  var el=document.getElementById('ped-side');if(!el)return;
  var arr=lastPeds.slice(0,4);
  if(!arr.length){el.innerHTML='<div style="font-size:11px;text-align:center;padding:12px;color:#888">Nenhum pedido.</div>';return;}
  var html='';
  for(var j=0;j<arr.length;j++){
    var p=arr[j];
    var cls=p.tipo==='orc'?' orc':'';
    var numCls=p.tipo==='orc'?' or':'';
    html+='<div class="pcard'+cls+'" data-num="'+p.num+'" onclick="carregaPed('+p.num+');showPg(&quot;pedido&quot;)">';
    html+='<div class="pcnum'+numCls+'">#'+p.num+'</div>';
    html+='<div class="pcrow">Data: <strong>'+p.data.substring(0,5)+' '+p.hora+'</strong></div>';
    html+='<div class="pcrow">Resp.: <strong>'+p.resp+'</strong></div>';
    html+='<div class="pcrow">Cliente: <strong>'+p.cli+'</strong></div>';
    html+='<div class="pctot">R$ '+p.total.toFixed(2).replace('.',',')+'</div>';
    html+='</div>';
  }
  el.innerHTML=html;
}

// ===== FORMATAÇÃO =====
function fmtCnpj(el){
  var v=el.value.replace(/\D/g,'').substring(0,14);
  if(v.length>12)v=v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/,'$1.$2.$3/$4-$5');
  else if(v.length>8)v=v.replace(/^(\d{2})(\d{3})(\d{3})(\d*)/,'$1.$2.$3/$4');
  else if(v.length>5)v=v.replace(/^(\d{2})(\d{3})(\d*)/,'$1.$2.$3');
  else if(v.length>2)v=v.replace(/^(\d{2})(\d*)/,'$1.$2');
  el.value=v;
}
function fmtCep(el){
  var v=el.value.replace(/\D/g,'').substring(0,8);
  if(v.length>5)v=v.replace(/^(\d{5})(\d*)/,'$1-$2');
  el.value=v;
}
function fmtMoeda(el){
  var v=el.value.replace(/\D/g,'');
  if(!v||v==='0'){el.value='R$ 0,00';return;}
  var n=parseInt(v)/100;
  el.value='R$ '+n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
}

// ===== BUSCA CEP (ViaCEP real + fallback) =====
function buscarCep(pre){_buscarCep(pre+'-cep',pre);}

// Alias do CodePen — consultaCEP acionado pelo onblur do campo
function consultaCEP(val){
  val=(val||'').replace(/\D/g,'');
  if(val.length!==8) return;
  _buscarCep('c-cep','c');
}



function _preencherEndereco(pre,logradouro,bairro,cidade,uf,ibge,cepVal){
  function sfx(field,val){var e=document.getElementById(pre+'-'+field);if(e&&val!==undefined&&val!==null&&val!=='')e.value=val;}
  if(logradouro){
    var tipos=['Rua','Avenida','Av.','Av','Alameda','Travessa','Estrada','Rod.','Rodovia','Praca','Largo','Beco','Via','Setor'];
    var parts=logradouro.trim().split(' ');
    sfx('tipo-log',tipos.indexOf(parts[0])>=0?parts[0]:'Rua');
    sfx('log',logradouro);
  }
  sfx('bairro',bairro);sfx('cidade',cidade);sfx('estado',uf);sfx('codmun',ibge);
  if(cepVal&&pre==='c')sfx('cep',cepVal.substring(0,5)+'-'+cepVal.substring(5));
}

// ===== BUSCA CNPJ (BrasilAPI real + fallback) =====


function _preencherCnpj(d,fonte){
  var msg=document.getElementById('cnpj-msg');
  function sv2(id,v){var e=document.getElementById(id);if(e&&v!=null&&v!==undefined&&String(v).trim()!=='')e.value=String(v).trim();}
  sv2('c-razao',d.razao_social);
  sv2('c-nome',d.nome_fantasia&&d.nome_fantasia.trim()?d.nome_fantasia:d.razao_social);
  // Regime fiscal
  var regEl=document.getElementById('c-regime');
  if(regEl){
    if(d.opcao_pelo_simples===true||d.opcao_pelo_simples==='Sim')regEl.value='Simples Nacional';
    else if(d.opcao_pelo_mei===true||d.opcao_pelo_mei==='Sim')regEl.value='MEI';
    else regEl.value='Lucro Presumido';
  }
  // Endereço
  var cepRaw=(d.cep||'').replace(/\D/g,'');
  if(cepRaw.length===8){
    sv2('c-cep',cepRaw.substring(0,5)+'-'+cepRaw.substring(5));
  }
  sv2('c-tipo-log',d.descricao_tipo_de_logradouro||'');
  sv2('c-log',d.logradouro);sv2('c-num',d.numero);
  sv2('c-comp',d.complemento);sv2('c-bairro',d.bairro);
  sv2('c-cidade',d.municipio);sv2('c-estado',d.uf);
  sv2('c-codmun',d.codigo_municipio_ibge||d.ibge||'');
  // Atividade principal
  var desc=d.cnae_fiscal_descricao||'';
  if(desc){
    var rm=document.getElementById('c-ramo');
    if(rm){
      var found=false;
      for(var i=0;i<rm.options.length;i++){if(rm.options[i].value===desc){found=true;break;}}
      if(!found){var opt=document.createElement('option');opt.value=desc;opt.text=desc;rm.add(opt);}
      rm.value=desc;
    }
  }
  msg.innerHTML='<div class="imsg">Dados preenchidos via '+fonte+' — '+d.razao_social+'</div>';
}

// ===== TOGGLE ENDEREÇO ENTREGA =====
function toggleEndEntrega(el){
  document.getElementById('end-entrega-wrap').style.display=el.value==='nao'?'block':'none';
}

// ===== ATIVIDADES EXTRAS =====
var ATIVIDADES=['Comércio de Colchões','Industria de Molas','Comércio de Informática','Revenda de Utensilio Doméstico','WebSite de Arte','Comércio de Games','Comércio de Roupas','Confecção de Brindes e Presentes','Agência de Turismo','Comércio de Cadeiras','Desenvolvimento de WebSites','Imobiliária','Industria Textil','Auto Peças','Comércio de Ar-Condicionado','Escola de Idiomas','Transporte de Passageiros','Comércio de Crédito para Games','Comércio de Ingressos','Transportadora','Materiais Elétricos','Outro'];
function addAtiv(){ativExtras.push('');renderAtivExtras();}
function renderAtivExtras(){
  var el=document.getElementById('ativ-extras-wrap');if(!el)return;
  el.innerHTML=ativExtras.map(function(a,i){
    return'<div class="ativ-row">'
      +'<select onchange="ativExtras['+i+']=this.value"><option value="">Selecione...</option>'
      +ATIVIDADES.map(function(x){return'<option value="'+x+'"'+(a===x?' selected':'')+'>'+x+'</option>';}).join('')
      +'</select>'
      +'<button class="ativ-del" onclick="remAtiv('+i+')" title="Remover">×</button>'
      +'</div>';
  }).join('');
}
function remAtiv(i){ativExtras.splice(i,1);renderAtivExtras();}

// ===== CADASTRO CLIENTE =====
function novoCadastro(){
  editCliId=null;ativExtras=[];
  document.getElementById('cli-form-title').textContent='Novo Cliente';
  document.getElementById('cli-cod-lbl').textContent='Código automático';
  document.getElementById('cli-save-btn').textContent='💾 Salvar Cliente';
  document.getElementById('cli-form-panel').style.display='block';
  var campos=['c-nome','c-razao','c-cnpj','c-cpf','c-ie','c-rg','c-grupo-emp','c-transp-pad',
    'c-cep','c-tipo-log','c-log','c-num','c-comp','c-bairro','c-codmun',
    'c-cep2','c-log2','c-num2','c-comp2','c-bairro2','c-cidade2','c-estado2',
    'c-cep3','c-log3','c-num3','c-bairro3','c-cidade3','c-estado3',
    'c-tel1','c-tel2','c-tel3','c-tel4','c-tel5','c-wa','c-email','c-site','c-gama','c-obs'];
  campos.forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('c-cidade').value='GUARULHOS';
  document.getElementById('c-estado').value='SP';
  document.getElementById('c-limite').value='R$ 0,00';
  document.getElementById('c-regime').value='';
  document.getElementById('c-ramo').value='';
  document.getElementById('c-tipo-emp').value='';
  document.getElementById('c-tipo-frete').value='';
  document.getElementById('c-prazo').value='À Vista';
  document.getElementById('addr-sim').checked=true;
  document.getElementById('end-entrega-wrap').style.display='none';
  document.getElementById('cnpj-msg').innerHTML='';
  renderAtivExtras();
}
function cancelarFormCli(){
  editCliId=null;
  document.getElementById('cli-form-panel').style.display='none';
}
function salvarCliente(){
  var nome=gv('c-nome').trim();
  if(!nome){alert('Preencha o Nome Fantasia.');return;}
  var usaMesmoEnd=document.getElementById('addr-sim').checked;
  var cod=editCliId||DB.nc++;
  var obj={
    cod:cod,nome:nome,razao:gv('c-razao'),cnpj:gv('c-cnpj'),cpf:gv('c-cpf'),
    ie:gv('c-ie'),rg:gv('c-rg'),regime:gv('c-regime'),
    tipoEmp:gv('c-tipo-emp'),grupoEmp:gv('c-grupo-emp'),
    ramo:gv('c-ramo'),ativExtras:ativExtras.slice(),
    tipoFrete:gv('c-tipo-frete'),transpPad:gv('c-transp-pad'),
    cep:gv('c-cep'),tipoLog:gv('c-tipo-log'),log:gv('c-log'),num:gv('c-num'),
    comp:gv('c-comp'),bairro:gv('c-bairro'),cidade:gv('c-cidade'),
    estado:gv('c-estado'),codmun:gv('c-codmun'),
    usaMesmoEnd:usaMesmoEnd,
    cep2:gv('c-cep2'),log2:gv('c-log2'),num2:gv('c-num2'),comp2:gv('c-comp2'),
    bairro2:gv('c-bairro2'),cidade2:gv('c-cidade2'),estado2:gv('c-estado2'),
    cep3:gv('c-cep3'),log3:gv('c-log3'),num3:gv('c-num3'),
    bairro3:gv('c-bairro3'),cidade3:gv('c-cidade3'),estado3:gv('c-estado3'),
    tel1:gv('c-tel1'),tel2:gv('c-tel2'),tel3:gv('c-tel3'),tel4:gv('c-tel4'),tel5:gv('c-tel5'),
    wa:gv('c-wa'),email:gv('c-email'),site:gv('c-site'),
    limite:gv('c-limite'),prazo:gv('c-prazo'),gama:gv('c-gama'),obs:gv('c-obs')
  };
  if(editCliId){
    var idx=DB.cli.findIndex(function(c){return c.cod===editCliId;});
    if(idx>-1)DB.cli[idx]=obj;
    logH('Edição','Cliente '+nome+' ('+cod+') atualizado');
    alert('Cliente atualizado com sucesso!');
  }else{
    DB.cli.push(obj);
    logH('Cadastro','Novo cliente: '+nome+' (Cód: '+cod+')');
    showToast('✅ Cliente '+nome+' salvo! Código: '+cod,'ok',3000);
  salvarDB();renderKPIs();
  }
  document.getElementById('kpi-cli').textContent=DB.cli.length;
  editCliId=null;ativExtras=[];refLists();novoCadastro();
}
function editarClientePorId(cod){
  var c=DB.cli.find(function(x){return x.cod===cod;});if(!c)return;
  editCliId=cod;
  ativExtras=c.ativExtras?c.ativExtras.slice():[];
  document.getElementById('cli-form-title').textContent='Editando: '+c.nome;
  document.getElementById('cli-cod-lbl').textContent='Código: '+cod;
  document.getElementById('cli-save-btn').textContent='💾 Atualizar Cliente';
  document.getElementById('cli-form-panel').style.display='block';
  document.getElementById('cnpj-msg').innerHTML='';
  // Preenche campos — campos NÃO somem ao digitar pois usamos value diretamente
  var sv=function(id,v){var el=document.getElementById(id);if(el)el.value=v||'';};
  sv('c-nome',c.nome);sv('c-razao',c.razao);sv('c-cnpj',c.cnpj);sv('c-cpf',c.cpf);
  sv('c-ie',c.ie);sv('c-rg',c.rg);sv('c-grupo-emp',c.grupoEmp);
  sv('c-transp-pad',c.transpPad);sv('c-cep',c.cep);sv('c-tipo-log',c.tipoLog);
  sv('c-log',c.log);sv('c-num',c.num);sv('c-comp',c.comp);sv('c-bairro',c.bairro);
  sv('c-cidade',c.cidade||'GUARULHOS');sv('c-estado',c.estado||'SP');sv('c-codmun',c.codmun);
  sv('c-tel1',c.tel1);sv('c-tel2',c.tel2);sv('c-tel3',c.tel3);sv('c-tel4',c.tel4);sv('c-tel5',c.tel5);
  sv('c-wa',c.wa);sv('c-email',c.email);sv('c-site',c.site);
  sv('c-limite',c.limite||'R$ 0,00');sv('c-gama',c.gama);sv('c-obs',c.obs);
  sv('c-cep2',c.cep2);sv('c-log2',c.log2);sv('c-num2',c.num2);sv('c-comp2',c.comp2);
  sv('c-bairro2',c.bairro2);sv('c-cidade2',c.cidade2);sv('c-estado2',c.estado2);
  sv('c-cep3',c.cep3);sv('c-log3',c.log3);sv('c-num3',c.num3);
  sv('c-bairro3',c.bairro3);sv('c-cidade3',c.cidade3);sv('c-estado3',c.estado3);
  // Selects
  document.getElementById('c-regime').value=c.regime||'';
  document.getElementById('c-tipo-emp').value=c.tipoEmp||'';
  document.getElementById('c-ramo').value=c.ramo||'';
  document.getElementById('c-tipo-frete').value=c.tipoFrete||'';
  toggleTranspField(c.tipoFrete||'');
  document.getElementById('c-prazo').value=c.prazo||'À Vista';
  // Endereço entrega
  if(c.usaMesmoEnd){document.getElementById('addr-sim').checked=true;document.getElementById('end-entrega-wrap').style.display='none';}
  else{document.getElementById('addr-nao').checked=true;document.getElementById('end-entrega-wrap').style.display='block';}
  renderAtivExtras();
  // Scroll suave ao formulário
  setTimeout(function(){document.getElementById('cli-form-panel').scrollIntoView({behavior:'smooth',block:'start'});},100);
}

// ===== PRODUTO =====
function salvarProduto(){
  var desc=gv('p-desc').trim();if(!desc){alert('Preencha a Descricao.');return;}
  var rawCod=DB.np++;
  var codEdit=gv('p-cod-edit').trim();
  var cod=codEdit?codEdit:String(rawCod).padStart(2,'0');
  DB.prod.push({
    cod:cod,desc:desc,ncm:gv('p-ncm'),cfop:gv('p-cfop'),un:gv('p-un')||'PC',
    estq:gv('p-estq')||'0',vista:gv('p-vista')||'R$ 0,00',
    prazo:gv('p-prazo')||'R$ 0,00',custo:gv('p-custo')||'R$ 0,00',
    marca:gv('p-marca'),codCli:gv('p-cod-cli'),grupo:gv('p-grupo')
  });
  logH('Cadastro','Produto: '+desc+' ('+cod+')');
  refLists();
  // Feedback visual: preencher campos com o código criado
  document.getElementById('prod-form-title').textContent='Produto '+cod+' — '+desc.substring(0,30);
  document.getElementById('p-cod-edit').value=cod;
  showToast('✅ Produto salvo! Código: '+cod,'ok',3000);
  salvarDB();
  // Limpar campos (mantendo o cod para referencia)
  ['p-desc','p-ncm','p-cfop','p-cest','p-ean','p-codf','p-descf','p-obs','p-marca','p-cod-cli'].forEach(function(id){sv(id,'');});
  sv('p-un','PC');sv('p-estq','0,000');sv('p-min','0');sv('p-desc2','0,00');
  sv('p-prazo','R$ 0,00');sv('p-vista','R$ 0,00');sv('p-custo','R$ 0,00');
  sv('p-cod-edit',String(DB.np).padStart(2,'0'));
  document.getElementById('prod-form-title').textContent='Novo Produto';
}
function delProd(cod){
  if(!confirm('Excluir produto '+cod+'?'))return;
  DB.prod=DB.prod.filter(function(p){return p.cod!==cod;});
  logH('Exclusão','Produto '+cod);refLists();

  salvarDB();
}

// ===== LISTAS =====
function refLists(){
  var cc=document.getElementById('cli-count');if(cc)cc.textContent='('+DB.cli.length+')';
  var bc=document.getElementById('body-clientes');
  if(bc)bc.innerHTML=DB.cli.length?DB.cli.map(function(c_){
    var hierBadge=c_.tipoHier?'<span class="badge" style="background:var(--acc-light);color:var(--acc);margin-left:4px;font-size:9px">'+c_.tipoHier+'</span>':'';
    return'<tr>'
      +'<td><strong style="color:var(--acc)">'+c_.cod+'</strong></td>'
      +'<td>'+c_.nome+hierBadge+'</td>'
      +'<td>'+c_.cnpj+'</td>'
      +'<td>'+c_.cidade+'/'+c_.estado+'</td>'
      +'<td><span class="badge" style="background:var(--gnbg);color:var(--gn);font-size:9px">'+(c_.regime||'—')+'</span></td>'
      +'<td>'+c_.tel1+'</td>'
      +'<td>'+c_.limite+'</td>'
      +'<td style="white-space:nowrap">'
      +'<button class="bedit" onclick="editarClienteByCod('+c_.cod+')">Editar</button> '
      +'<button class="bdel" onclick="delCli('+c_.cod+')">x</button>'
      +'</td></tr>';
  }).join(''):'<tr><td colspan="8" style="text-align:center;color:var(--mt);padding:14px">Nenhum cliente cadastrado.</td></tr>';

  var pc=document.getElementById('prod-count');if(pc)pc.textContent='('+DB.prod.length+')';
  var bp=document.getElementById('body-produtos');
  if(bp)bp.innerHTML=DB.prod.length?DB.prod.map(function(p){
    return'<tr>'
      +'<td><strong style="color:var(--acc)">'+p.cod+'</strong></td>'
      +'<td><span title="'+p.desc+'">'+p.desc.substring(0,35)+(p.desc.length>35?'...':'')+'</span></td>'
      +'<td>'+p.ncm+'</td>'
      +'<td>'+p.un+'</td>'
      +'<td>'+p.estq+'</td>'
      +'<td>'+p.vista+'</td>'
      +'<td>'+p.prazo+'</td>'
      +'<td>'+p.custo+'</td>'
      +'<td style="white-space:nowrap">'
      +'<button class="bedit" onclick="editProd('+JSON.stringify(p.cod)+')">Editar</button> '
      +'<button class="bdel" onclick="delProd('+JSON.stringify(p.cod)+')">x</button>'
      +'</td></tr>';
  }).join(''):'<tr><td colspan="9" style="text-align:center;color:var(--mt);padding:14px">Nenhum produto cadastrado.</td></tr>';
}
function delCli(cod){
  if(!confirm('Excluir cliente '+cod+'?'))return;
  DB.cli=DB.cli.filter(function(c){return c.cod!==cod;});
  document.getElementById('kpi-cli').textContent=DB.cli.length;
  logH('Exclusão','Cliente '+cod);refLists();

  salvarDB();
}
function refSel(){
  var s=document.getElementById('ped-prod');
  if(!s)return;
  s.innerHTML='<option value="">— Selecione —</option>'+DB.prod.map(function(p){
    var label=p.cod+' — '+p.desc+(p.codCli?' [Cli:'+p.codCli+']':'');
    return'<option value="'+p.cod+'">'+label+'</option>';
  }).join('');
}

// ===== FILTRO CLIENTE MODAL =====
function filtCli(){
  var q=(gv('cs')||'').toLowerCase().trim();
  var el=document.getElementById('cl');if(!el)return;
  if(!DB.cli.length){
    el.innerHTML='<div style="padding:12px;color:var(--mt);text-align:center;font-size:11px">Nenhum cliente cadastrado.</div>';
    return;
  }
  var res=DB.cli.filter(function(x){
    return !q || x.nome.toLowerCase().includes(q)
               || String(x.cod).includes(q)
               || (x.cnpj||'').replace(/\D/g,'').includes(q.replace(/\D/g,''))
               || (x.razao||'').toLowerCase().includes(q);
  });
  if(!res.length){
    el.innerHTML='<div style="padding:12px;color:var(--mt);text-align:center;font-size:11px">Nenhum resultado para este filtro.</div>';
    return;
  }
  var html='';
  res.forEach(function(x){
    html+='<div class="cli-dd-row" onclick="selCli('+x.cod+')">'
      +'<div class="cli-dd-nome">'+x.cod+' — '+x.nome+'</div>'
      +'<div class="cli-dd-info">'+(x.cnpj||'Sem CNPJ')+' | '+(x.cidade||'')+'/'+(x.estado||'')+(x.regime?' | '+x.regime:'')+'</div>'
      +'</div>';
  });
  el.innerHTML=html;
}
function selCli(cod){
  var c=DB.cli.find(function(x){return x.cod===cod;});
  if(c){document.getElementById('pcl').textContent=c.cod+' — '+c.nome;closeM('m-cli');}
}
function novoCli(){closeM('m-cli');showPg('clientes');}
function editarCliAtual(){
  var t=document.getElementById('pcl').textContent;
  if(t==='—'){alert('Selecione um cliente primeiro.');return;}
  var cod=parseInt(t.split(' ')[0]);
  if(isNaN(cod)){wip('Editar Cliente');return;}
  showPg('clientes');
  setTimeout(function(){editarClientePorId(cod);},150);
}

// ===== ITENS PEDIDO =====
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
  pI.push({n:pI.length+1,prod:prod,qtd:qtd,vu:vu,tot:qtd*vu,imgs:[null,null],cfop:prod.cfop||''});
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
        +'<button class="bedit" data-i="'+i+'" onclick="editItem(this)">Edit.</button>'
        +'<button class="bdel" data-i="'+i+'" onclick="rmItem(this)">Del.</button>'
        +'</div></td>'
      +'</tr>';
  });
  tbody.innerHTML=html;
  var fmt='R$ '+tot.toFixed(2).replace('.',',');
  document.getElementById('ped-total').textContent=fmt;
  document.getElementById('ptl').textContent=fmt;
}
function rmI(i){pI.splice(i,1);pI.forEach(function(x,n){x.n=n+1;});renderI();}
function editI(i){
  var item=pI[i];
  var nq=prompt('Quantidade (atual: '+item.qtd+'):',item.qtd);if(nq===null)return;
  var nv=prompt('Valor unitário (atual: '+item.vu.toFixed(2)+'):',item.vu.toFixed(2));if(nv===null)return;
  item.qtd=parseInt(nq)||item.qtd;
  item.vu=parseFloat(nv.replace(',','.'))||item.vu;
  item.tot=item.qtd*item.vu;renderI();
}
function pickImg(ii,si){imgT={ii:ii,si:si};document.getElementById('fi').click();}
function handleImg(e){
  var f=e.target.files[0];if(!f||!imgT)return;
  var r=new FileReader();
  r.onload=function(ev){pI[imgT.ii].imgs[imgT.si]=ev.target.result;renderI();imgT=null;e.target.value='';};
  r.readAsDataURL(f);
}
function togCusto(){showC=!showC;document.getElementById('btn-custo').classList.toggle('act',showC);renderI();}

// ===== MODAIS SALVAR =====
function savePgto(){
  pgI.f=gv('pf');pgI.p=gv('pp');
  document.getElementById('pgto-lbl').textContent=pgI.f+' '+pgI.p;
  document.getElementById('pgto-w').style.display='flex';
  logH('Pagamento','Definido: '+pgI.f+' '+pgI.p);closeM('m-pgto');
}
function saveObs(){
  var freteVal=gv('of');
  obsI.fr=freteVal;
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
function salvarPedido(){
  if(!pI.length){showToast('⚠ Adicione ao menos um item ao pedido.','err',3000);return;}
  var cli=document.getElementById('pcl').textContent;
  if(cli==='—'){showToast('⚠ Selecione um cliente para o pedido.','err',3000);return;}
  var tot=pI.reduce(function(s,i){return s+i.tot;},0);
  var num=DB.nped++;
  // Data de criação: usar a que foi definida ao abrir (imutável)
  // Se por algum motivo estiver vazia, usar agora
  var criacao = _pedCriadoEm || timestampCompleto();
  var entrega = _pedEntrega  || calcDataEntregaPadrao();
  var ped={
    num:num,
    data:hojeStr(),
    hora:agoraStr(),
    criadoEm:criacao,       // timestamp completo dd/mm/aaaa HH:MM:SS
    dataEntrega:entrega,    // data de entrega (editável)
    resp:usuarioAtual?usuarioAtual.nome:'Operador',
    cli:cli.replace(/^\d+ — /,''),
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
  renderPedSide();
  renderKPIs();
  atualizarBotaoAtraso();
  pI=[];renderI();
  showToast('✅ Pedido Nº '+num+' salvo! Entrega: '+entrega,'ok',4000);
  salvarDB();
  showPg('dash');
}
function novoPedido(){
  pI=[];
  renderI();
  // Datas: criação = agora (imutável); entrega = +7 dias úteis (editável)
  _pedCriadoEm = timestampCompleto();
  _pedEntrega  = calcDataEntregaPadrao();
  // Atualizar pibar
  var pnl=document.getElementById('pnl');if(pnl)pnl.textContent='—';
  var pcl=document.getElementById('pcl');if(pcl)pcl.textContent='—';
  var ptl=document.getElementById('ptl');if(ptl)ptl.textContent='R$ 0,00';
  var pedtot=document.getElementById('ped-total');if(pedtot)pedtot.textContent='R$ 0,00';
  var presp=document.getElementById('presp');if(presp)presp.textContent=usuarioAtual?usuarioAtual.nome:'—';
  var dc=document.getElementById('pdata-criacao');if(dc)dc.textContent=_pedCriadoEm;
  var de=document.getElementById('pdata-entrega');if(de)de.textContent=_pedEntrega;
  ['pgto-w','frete-w','fat-w','transp-w'].forEach(function(id){
    var el=document.getElementById(id);if(el)el.style.display='none';
  });
  pgI={f:'À Vista',p:'1x'};obsI={fr:''};fatConf=false;
  ['ped-search','ped-prod','ped-vu'].forEach(function(id){sv(id,'');});
  var prv=document.getElementById('prod-selected-preview');
  if(prv)prv.style.display='none';
  logH('Pedido','Novo pedido iniciado — entrega prevista: '+_pedEntrega);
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
  document.getElementById('pcl').textContent=p.cliFull||(p.num+' — '+p.cli);
  document.getElementById('ptl').textContent='R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','));
  document.getElementById('ped-total').textContent='R$ '+((p.total||p.tot||0).toFixed(2).replace('.',','));
  var nfePed=document.getElementById('nfe-ped');if(nfePed)nfePed.textContent=p.num;
  // Restaurar datas na pibar
  var presp=document.getElementById('presp');
  if(presp)presp.textContent=p.resp||'—';
  var dc=document.getElementById('pdata-criacao');
  if(dc)dc.textContent=p.criadoEm||p.data+' '+p.hora||'—';
  var de=document.getElementById('pdata-entrega');
  if(de)de.textContent=p.dataEntrega||'—';
  // Guardar nas vars globais para edição
  _pedCriadoEm=p.criadoEm||p.data||'';
  _pedEntrega=p.dataEntrega||'';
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
  var all=lastPeds.concat(DB.ped.map(function(p){return{num:p.num,data:p.data,hora:p.hora,resp:p.resp,cli:p.cli,itens:p.itens,total:p.tot,status:p.status};}));
  // Filtros
  var d1=document.getElementById('rd1');
  var d2=document.getElementById('rd2');
  var rs=document.getElementById('rs');
  var fStatus=rs?rs.value:'';
  if(d1&&d1.value){var p1=d1.value.split('/');var dt1=new Date(p1[2],p1[1]-1,p1[0]);all=all.filter(function(p){var pp=p.data.split('/');return new Date(pp[2],pp[1]-1,pp[0])>=dt1;});}
  if(d2&&d2.value){var p2=d2.value.split('/');var dt2=new Date(p2[2],p2[1]-1,p2[0]);all=all.filter(function(p){var pp=p.data.split('/');return new Date(pp[2],pp[1]-1,pp[0])<=dt2;});}
  if(fStatus)all=all.filter(function(p){return p.status===fStatus;});
  var rc=document.getElementById('rel-count');if(rc)rc.textContent='('+all.length+' pedido'+(all.length!==1?'s':'')+')';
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
function isAdmin(){return usuarioAtual&&usuarioAtual.perfil==='Administrador';}
var PAGES=['dash','pedido','clientes','produtos','relatorio','pendencias','financeiro','caixa','nf','historico','usuarios','busca','impressao'];
function showPg(p){
  try{
    PAGES.forEach(function(id){var el=document.getElementById('pg-'+id);if(el)el.style.display=id===p?'':'none';});
    if(p==='pedido'&&typeof refSel==='function') refSel();
    if(p==='clientes'){
      if(typeof refLists==='function') refLists();
      var cfp=document.getElementById('cli-form-panel');
      if(cfp) cfp.style.display='none';
    }
    if(p==='produtos'&&typeof refLists==='function') refLists();
    if(p==='relatorio'&&typeof renderRel==='function') renderRel();
    if(p==='dash'){
      if(typeof renderKPIs==='function') renderKPIs();
      if(typeof renderPedSide==='function') renderPedSide();
      if(typeof renderMemos==='function') renderMemos();
      if(typeof atualizarBotaoAtraso==='function') atualizarBotaoAtraso();
    }
    if(p==='pendencias'&&typeof renderPend==='function') renderPend();
    if(p==='historico'&&typeof renderHist==='function') renderHist();
    if(p==='usuarios'){
      if(!isAdmin()){ if(typeof wip==='function') wip('Gerenciar Usuários — Acesso restrito a Administradores'); return; }
      if(typeof renderUsuarios==='function') renderUsuarios();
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

function renderHist(){
  var tbody=document.getElementById('body-hist');if(!tbody)return;
  tbody.innerHTML=DB.hist.length?DB.hist.map(function(h){
    return'<tr><td>'+h.data+'</td><td>'+h.hora+'</td><td>'+h.user+'</td><td><strong>'+h.acao+'</strong></td><td style="color:var(--mt)">'+h.det+'</td></tr>';
  }).join(''):'<tr><td colspan="5" style="text-align:center;color:var(--mt);padding:18px">Nenhuma atividade registrada.</td></tr>';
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


// ═══════════════════════════════════════════════════════════════
// UTILITÁRIOS DE DATA EM TEMPO REAL
// ═══════════════════════════════════════════════════════════════
function hojeStr(){
  var n=new Date();
  return String(n.getDate()).padStart(2,'0')+'/'
        +String(n.getMonth()+1).padStart(2,'0')+'/'
        +n.getFullYear();
}
function agoraStr(){
  var n=new Date();
  return String(n.getHours()).padStart(2,'0')+':'
        +String(n.getMinutes()).padStart(2,'0');
}
function timestampStr(){
  return hojeStr()+' '+agoraStr();
}

// ═══════════════════════════════════════════════════════════════
// PERSISTÊNCIA — localStorage seguro
// ═══════════════════════════════════════════════════════════════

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
    DB.nc   = payload.DB.nc   || 1001;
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
    DB={cli:[],prod:[],ped:[],hist:[],nc:1001,np:1,nped:6956};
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


// ─────────────────────────────────────────────────────────────
// DATA/HORA COMPLETA (com segundos) para impressão
// ─────────────────────────────────────────────────────────────
function timestampCompleto(){
  var n=new Date();
  return String(n.getDate()).padStart(2,'0')+'/'
        +String(n.getMonth()+1).padStart(2,'0')+'/'
        +n.getFullYear()+' '
        +String(n.getHours()).padStart(2,'0')+':'
        +String(n.getMinutes()).padStart(2,'0')+':'
        +String(n.getSeconds()).padStart(2,'0');
}

// ─────────────────────────────────────────────────────────────
// CALCULAR N DIAS ÚTEIS À FRENTE (pula sáb/dom e feriados BR)
// ─────────────────────────────────────────────────────────────
var FERIADOS_BR=[
  '01/01','21/04','01/05','07/09','12/10','02/11','15/11','25/12',
  '20/11' // Consciência Negra
];

function ehFeriado(d){
  var key=String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');
  return FERIADOS_BR.indexOf(key)>=0;
}

function adicionarDiasUteis(dataBase, diasUteis){
  var d = new Date(dataBase.getTime());
  var adicionados = 0;
  while(adicionados < diasUteis){
    d.setDate(d.getDate()+1);
    var dow = d.getDay(); // 0=dom, 6=sab
    if(dow !== 0 && dow !== 6 && !ehFeriado(d)){
      adicionados++;
    }
  }
  return d;
}

function dateToStr(d){
  return String(d.getDate()).padStart(2,'0')+'/'
        +String(d.getMonth()+1).padStart(2,'0')+'/'
        +d.getFullYear();
}

function strToDate(s){
  if(!s||s==='—') return null;
  var p=s.split('/');
  if(p.length!==3) return null;
  return new Date(parseInt(p[2]),parseInt(p[1])-1,parseInt(p[0]));
}

function calcDataEntregaPadrao(){
  var hoje=new Date();
  hoje.setHours(0,0,0,0);
  var entrega=adicionarDiasUteis(hoje,7);
  return dateToStr(entrega);
}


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


// ═══════════════════════════════════════════════════════════════
// CNPJ — cadeia de APIs com fallback automático
// BrasilAPI → ReceitaWS → CNPJá → demo
// ═══════════════════════════════════════════════════════════════
function buscarCnpj(){
  var cnpj = gv('c-cnpj').replace(/\D/g,'');
  var msg  = document.getElementById('cnpj-msg');
  if(cnpj.length!==14){
    if(msg) msg.innerHTML='<div class="emsg">CNPJ inválido — informe 14 dígitos.</div>';
    return;
  }
  if(msg) msg.innerHTML='<div class="imsg">🔍 Consultando CNPJ <strong>'
    +cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5')
    +'</strong>... Aguarde.</div>';

  // Cadeia de tentativas — cada uma retorna uma Promise
  var tentativas = [

    // ── 1. BrasilAPI (CORS liberado, mais confiável) ──
    function(){
      return fetch('https://brasilapi.com.br/api/cnpj/v1/'+cnpj)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){ _preencherCnpj(d,'BrasilAPI'); });
    },

    // ── 2. CNPJ.ws (CORS liberado, boa cobertura) ──
    function(){
      return fetch('https://publica.cnpj.ws/cnpj/'+cnpj)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){
          var est = d.estabelecimento || {};
          _preencherCnpj({
            razao_social:           d.razao_social || '',
            nome_fantasia:          est.nome_fantasia || d.razao_social || '',
            opcao_pelo_simples:     d.simples && d.simples.simples === 'Sim',
            opcao_pelo_mei:         d.simples && d.simples.mei === 'Sim',
            cep:                    (est.cep||'').replace(/\D/g,''),
            descricao_tipo_de_logradouro: est.tipo_logradouro || '',
            logradouro:             est.logradouro || '',
            numero:                 est.numero || '',
            complemento:            est.complemento || '',
            bairro:                 est.bairro || '',
            municipio:              (est.cidade && est.cidade.nome) || '',
            uf:                     (est.estado && est.estado.sigla) || '',
            codigo_municipio_ibge:  (est.cidade && est.cidade.ibge_id) || '',
            cnae_fiscal_descricao:  (est.atividade_principal && est.atividade_principal.descricao) || ''
          }, 'CNPJ.ws');
        });
    },

    // ── 3. BrasilAPI via proxy CORS alternativo ──
    function(){
      return fetch('https://cors.sh/https://brasilapi.com.br/api/cnpj/v1/'+cnpj, {
          headers:{'x-cors-api-key':'temp_'+(Math.random().toString(36).slice(2))}
        })
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){ _preencherCnpj(d,'BrasilAPI (proxy)'); });
    },

    // ── 4. allorigins proxy (envolve qualquer URL) ──
    function(){
      var url = encodeURIComponent('https://brasilapi.com.br/api/cnpj/v1/'+cnpj);
      return fetch('https://api.allorigins.win/get?url='+url)
        .then(function(r){ return r.json(); })
        .then(function(o){
          var d = JSON.parse(o.contents);
          if(d && d.razao_social) _preencherCnpj(d,'BrasilAPI (allorigins)');
          else throw new Error('vazio');
        });
    },

    // ── 5. thingproxy ──
    function(){
      return fetch('https://thingproxy.freeboard.io/fetch/https://brasilapi.com.br/api/cnpj/v1/'+cnpj)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){ _preencherCnpj(d,'BrasilAPI (thingproxy)'); });
    }

  ];

  // Executar em sequência, parando na primeira que funcionar
  function tentar(idx){
    if(idx >= tentativas.length){
      _cnpjFallbackDemo(cnpj, msg);
      return;
    }
    tentativas[idx]()
      .catch(function(e){
        console.warn('CNPJ API #'+(idx+1)+' falhou:', e.message||e);
        tentar(idx+1);
      });
  }
  tentar(0);
}

function _cnpjFallbackDemo(cnpj, msg){
  var demo = {
    '08714980000104':{razao_social:'DYNATEC MATERIAIS ELETRICOS LTDA',nome_fantasia:'DYNATEC',
      cep:'07010020',descricao_tipo_de_logradouro:'Avenida',logradouro:'Av. Tiradentes',
      numero:'100',bairro:'Centro',municipio:'GUARULHOS',uf:'SP',
      codigo_municipio_ibge:'3518800',opcao_pelo_simples:true,
      cnae_fiscal_descricao:'Comércio varejista de materiais elétricos'},
    '33000167000101':{razao_social:'GLOBO COMUNICACOES E PARTICIPACOES S.A.',nome_fantasia:'GLOBO',
      cep:'22460010',descricao_tipo_de_logradouro:'Rua',logradouro:'Rua Lopes Quintas',
      numero:'187',bairro:'Jardim Botânico',municipio:'RIO DE JANEIRO',uf:'RJ',
      codigo_municipio_ibge:'3304557',opcao_pelo_simples:false,
      cnae_fiscal_descricao:'Atividades de televisão aberta'},
    '60701190000104':{razao_social:'BANCO BRADESCO S.A.',nome_fantasia:'BRADESCO',
      cep:'06029900',descricao_tipo_de_logradouro:'Núcleo',logradouro:'Núcleo Cidade de Deus',
      numero:'',bairro:'Vila Yara',municipio:'OSASCO',uf:'SP',
      codigo_municipio_ibge:'3534401',opcao_pelo_simples:false,
      cnae_fiscal_descricao:'Bancos múltiplos, com carteira comercial'}
  };
  var d = demo[cnpj];
  if(d){
    _preencherCnpj(d, 'demo offline');
  } else {
    if(msg) msg.innerHTML = '<div class="emsg">'
      + '⚠ Não foi possível consultar o CNPJ automaticamente.<br>'
      + '<strong>Possíveis causas:</strong> sem conexão com a internet, ou CNPJ não cadastrado.<br>'
      + 'Preencha os dados manualmente ou tente novamente.'
      + '</div>';
  }
}

// ═══════════════════════════════════════════════════════════════
// CEP — cadeia de APIs: ViaCEP → AwesomeAPI → OpenCEP → brasilapi → demo
// ═══════════════════════════════════════════════════════════════
function _buscarCep(cepId, pre){
  var cepEl = document.getElementById(cepId); if(!cepEl) return;
  var cep = cepEl.value.replace(/\D/g,'');
  if(cep.length!==8){ alert('CEP inválido. Informe 8 dígitos.'); return; }
  var msg = document.getElementById('cnpj-msg');
  var cepFmt = cep.substring(0,5)+'-'+cep.substring(5);
  if(msg) msg.innerHTML='<div class="imsg">🔍 Consultando CEP <strong>'+cepFmt+'</strong>... Aguarde.</div>';

  var tentativas = [

    // ── 1. ViaCEP (CORS aberto, mais confiável) ──
    function(){
      return fetch('https://viacep.com.br/ws/'+cep+'/json/')
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){
          if(d.erro) throw new Error('not_found');
          _preencherEndereco(pre, d.logradouro, d.bairro, d.localidade, d.uf, d.ibge||'', cep);
          if(msg) msg.innerHTML='<div class="imsg">✅ Endereço encontrado via ViaCEP!</div>';
        });
    },

    // ── 2. BrasilAPI CEP v2 (CORS aberto) ──
    function(){
      return fetch('https://brasilapi.com.br/api/cep/v2/'+cep)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){
          if(!d || d.type==='service_error') throw new Error('not_found');
          _preencherEndereco(pre, d.street||'', d.neighborhood||'', d.city||'', d.state||'', '', cep);
          if(msg) msg.innerHTML='<div class="imsg">✅ Endereço encontrado via BrasilAPI!</div>';
        });
    },

    // ── 3. OpenCEP ──
    function(){
      return fetch('https://opencep.com/v1/'+cep)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){
          if(!d || d.erro) throw new Error('not_found');
          _preencherEndereco(pre, d.logradouro||'', d.bairro||'', d.localidade||'', d.uf||'', '', cep);
          if(msg) msg.innerHTML='<div class="imsg">✅ Endereço encontrado via OpenCEP!</div>';
        });
    },

    // ── 4. AwesomeAPI ──
    function(){
      return fetch('https://cep.awesomeapi.com.br/json/'+cep)
        .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
        .then(function(d){
          if(!d || d.status===0) throw new Error('not_found');
          _preencherEndereco(pre, (d.address||''), d.district||'', d.city||'', d.state||'', '', cep);
          if(msg) msg.innerHTML='<div class="imsg">✅ Endereço encontrado via AwesomeAPI!</div>';
        });
    },

    // ── 5. ViaCEP via allorigins (proxy CORS) ──
    function(){
      var url = encodeURIComponent('https://viacep.com.br/ws/'+cep+'/json/');
      return fetch('https://api.allorigins.win/get?url='+url)
        .then(function(r){ return r.json(); })
        .then(function(o){
          var d = JSON.parse(o.contents);
          if(!d || d.erro) throw new Error('not_found');
          _preencherEndereco(pre, d.logradouro||'', d.bairro||'', d.localidade||'', d.uf||'', d.ibge||'', cep);
          if(msg) msg.innerHTML='<div class="imsg">✅ Endereço encontrado!</div>';
        });
    }

  ];

  function tentar(idx){
    if(idx >= tentativas.length){
      _cepFallbackDemo(cep, pre, msg);
      return;
    }
    tentativas[idx]()
      .catch(function(e){
        console.warn('CEP API #'+(idx+1)+' falhou:', e.message||e);
        tentar(idx+1);
      });
  }
  tentar(0);
}

function _cepFallbackDemo(cep, pre, msg){
  var demo = {
    '07010020':{logr:'Av. Tiradentes',       bairro:'Centro',        cidade:'GUARULHOS',        uf:'SP',ibge:'3518800'},
    '01310100':{logr:'Av. Paulista',          bairro:'Bela Vista',    cidade:'SÃO PAULO',        uf:'SP',ibge:'3550308'},
    '01001000':{logr:'Praça da Sé',           bairro:'Sé',            cidade:'SÃO PAULO',        uf:'SP',ibge:'3550308'},
    '20040020':{logr:'Av. Rio Branco',        bairro:'Centro',        cidade:'RIO DE JANEIRO',   uf:'RJ',ibge:'3304557'},
    '22460010':{logr:'Rua Lopes Quintas',     bairro:'Jardim Botânico',cidade:'RIO DE JANEIRO',  uf:'RJ',ibge:'3304557'},
    '30112010':{logr:'Av. Afonso Pena',       bairro:'Centro',        cidade:'BELO HORIZONTE',   uf:'MG',ibge:'3106200'},
    '80010010':{logr:'Rua XV de Novembro',    bairro:'Centro',        cidade:'CURITIBA',         uf:'PR',ibge:'4106902'},
    '90010080':{logr:'Rua dos Andradas',      bairro:'Centro Histórico',cidade:'PORTO ALEGRE',   uf:'RS',ibge:'4314902'},
    '06029900':{logr:'Núcleo Cidade de Deus', bairro:'Vila Yara',     cidade:'OSASCO',           uf:'SP',ibge:'3534401'},
    '09190615':{logr:'Rua Marechal Deodoro',  bairro:'Centro',        cidade:'SANTO ANDRÉ',      uf:'SP',ibge:'3547809'},
    '13015020':{logr:'Rua Gen. Osório',       bairro:'Cambuí',        cidade:'CAMPINAS',         uf:'SP',ibge:'3509502'}
  };
  var r = demo[cep];
  if(r){
    _preencherEndereco(pre, r.logr, r.bairro, r.cidade, r.uf, r.ibge||'', cep);
    if(msg) msg.innerHTML='<div class="imsg">✅ Endereço preenchido (modo offline).</div>';
  } else {
    if(msg) msg.innerHTML = '<div class="emsg">'
      + '⚠ CEP não encontrado automaticamente.<br>'
      + '<strong>Possíveis causas:</strong> sem conexão com a internet, ou CEP inexistente.<br>'
      + 'Preencha o endereço manualmente ou verifique o CEP digitado.'
      + '</div>';
  }
}

// ─── buscarCepX para endereços alternativos (entrega 2 e 3) ───
function buscarCepX(pre){
  var suffix=pre.replace('c','');
  var cepId='c-cep'+suffix;
  _buscarCep(cepId,pre.replace(suffix,''));
}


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
