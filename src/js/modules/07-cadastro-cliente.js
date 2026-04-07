
// using global salvarCliente and helpers

function showCliForm(){
  document.getElementById('cli-list-panel').style.display='none';
  document.getElementById('cli-form-panel').style.display='block';
  novoCadastro();
}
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
  var historyEl=document.getElementById('cli-historico');
  if(historyEl) historyEl.style.display='none';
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
  document.getElementById('cli-list-panel').style.display='block';
}
async function salvarCliente(){
  try {
    const nome = (document.getElementById('c-nome')?.value || '').trim();
    const cnpjRaw = (document.getElementById('c-cnpj')?.value || '').trim();
    const cnpj = cnpjRaw.replace(/\D/g, '');
    const telefone = (document.getElementById('c-tel1')?.value || '').trim();
    const email = (document.getElementById('c-email')?.value || '').trim();

    if (!nome || !cnpj) {
      alert('Nome e CNPJ são obrigatórios');
      return;
    }

    const { data: existente, error: filtroErro } = await window.supabase
      .from('clientes')
      .select('id')
      .eq('cnpj', cnpj)
      .eq('usuario_id', window.usuarioAtual.id)
      .maybeSingle();

    if (filtroErro) throw filtroErro;
    if (existente) {
      alert('Cliente já cadastrado');
      return;
    }

    const payload = {
      nome,
      cnpj,
      telefone: telefone || null,
      email: email || null,
      usuario_id: window.usuarioAtual.id
    };

    const { data, error } = await window.supabase
      .from('clientes')
      .insert([payload])
      .select();

    if (error) throw error;
    alert('Cliente salvo com sucesso');

    await window.loadDataFromSupabase();
    refLists();
    renderKPIs();
    document.getElementById('kpi-cli').textContent = DB.cli.length;
    cancelarFormCli();
  } catch (err) {
    console.error(err);
    alert(err.message || 'Erro ao salvar cliente');
  }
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
  // Histórico básico de pedidos e situação financeira
  var historyEl=document.getElementById('cli-historico');
  if(historyEl){
    var pedidos=lastPeds.concat(DB.ped).filter(function(p){return String(p.cliCod)===String(cod)||String(p.cli)===c.nome;});
    var total=pedidos.reduce(function(s,p){return s+((p.total||p.tot||0));},0);
    var pend=pedidos.filter(function(p){return p.status==='Pendente'||p.status==='Em Atraso';}).length;
    historyEl.style.display='block';
    historyEl.innerHTML='<strong>Histórico de pedidos:</strong> '+pedidos.length+' registros; Total R$ '+total.toFixed(2).replace('.',',')+'; Atrasos: '+pend;
  }
  // Scroll suave ao formulário
  setTimeout(function(){document.getElementById('cli-form-panel').scrollIntoView({behavior:'smooth',block:'start'});},100);
}

// ===== PRODUTO =====
