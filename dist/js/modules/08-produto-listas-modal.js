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

