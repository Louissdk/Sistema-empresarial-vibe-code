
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


