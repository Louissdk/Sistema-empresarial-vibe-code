// using global salvarProduto

async function salvarProduto(){
  try {
    const nome = (document.getElementById('p-desc')?.value || '').trim();
    const preco = parseFloat((document.getElementById('p-custo')?.value || '').replace(',', '.')) || 0;

    if (!nome) {
      alert('Nome obrigatório');
      return;
    }

    const { data: existente, error: checkError } = await window.supabase
      .from('produtos')
      .select('id')
      .eq('nome', nome.toLowerCase())
      .eq('usuario_id', window.usuarioAtual.id)
      .maybeSingle();

    if (checkError) throw checkError;
    if (existente) {
      alert('Produto já cadastrado');
      return;
    }

    const payload = {
      nome: nome.toLowerCase(),
      preco: preco,
      estoque: Number((document.getElementById('p-estq')?.value || '0').replace(',', '.')) || 0,
      usuario_id: window.usuarioAtual.id
    };

    const { data, error } = await window.supabase
      .from('produtos')
      .insert([payload])
      .select();

    if (error) throw error;
    alert('Produto salvo com sucesso');

    await window.loadDataFromSupabase();
    refLists();
    renderKPIs();
    document.getElementById('prod-count').textContent = '(' + DB.prod.length + ')';

  } catch (err) {
    console.error(err);
    alert(err.message || 'Erro ao salvar produto');
  }
}
function delProd(cod){
  if(!confirm('Excluir produto '+cod+'?'))return;
  const prod = DB.prod.find(p => p.cod === cod);
  if(prod && prod.id){
    deletarProduto(prod.id).catch(error => console.error('Erro ao deletar produto:', error));
  }
  DB.prod=DB.prod.filter(function(p){return p.cod!==cod;});
  logH('Exclusão','Produto '+cod);refLists();
}

// ===== LISTAS =====
var cliSortBy='cod', cliSortDir=1, cliPage=1, cliPageSize=10;
var prodSortBy='cod', prodSortDir=1, prodPage=1, prodPageSize=10;

function refLists(){
  renderClientes();
  renderProdutos();
  renderTransp();
}

function _sortItems(collection, key, dir){
  return collection.slice().sort(function(a,b){
    var va=a[key]||''; var vb=b[key]||'';
    if(typeof va==='string') va=va.toLowerCase();
    if(typeof vb==='string') vb=vb.toLowerCase();
    if(va<vb)return -1*dir;
    if(va>vb)return 1*dir;
    return 0;
  });
}

function renderClientes(){
  var q=(gv('cli-search')||'').toLowerCase().trim();
  var st=gv('cli-status-filter');
  var cl=DB.cli.filter(function(c){
    var ok=true;
    if(q){
      ok = c.nome.toLowerCase().includes(q)|| (c.razao||'').toLowerCase().includes(q) || (c.cnpj||'').includes(q) || (c.cidade||'').toLowerCase().includes(q);
    }
    if(st){
      var ativo = c.ativo===false? 'Inativo':'Ativo';
      ok = ok && ativo===st;
    }
    return ok;
  });
  cl=_sortItems(cl, cliSortBy, cliSortDir);
  var pages=Math.max(1,Math.ceil(cl.length/cliPageSize));
  if(cliPage>pages) cliPage=pages;
  var slice=cl.slice((cliPage-1)*cliPageSize, cliPage*cliPageSize);
  var bc=document.getElementById('body-clientes');
  if(!bc)return;
  bc.innerHTML=slice.length?slice.map(function(c){
    var ativo = c.ativo===false ? 'Inativo' : 'Ativo';
    var badgeClass = c.ativo===false ? 'bcanc2' : 'bok';
    return '<tr class="fade-in-row">'
      +'<td><strong style="color:var(--acc)">'+c.cod+'</strong></td>'
      +'<td>'+c.nome+'</td>'
      +'<td>'+(c.cnpj||c.cpf||'—')+'</td>'
      +'<td>'+(c.cidade||'')+'/'+(c.estado||'')+'</td>'
      +'<td><span class="badge '+badgeClass+'">'+ativo+'</span></td>'
      +'<td>'+(c.tel1||'—')+'</td>'
      +'<td>'+(c.email||'—')+'</td>'
      +'<td>'+(c.limite||'R$ 0,00')+'</td>'
      +'<td style="white-space:nowrap">'
      +'<button class="bedit" onclick="editarClientePorId('+c.cod+')">✏️</button> '
      +'<button class="bdel" onclick="delCli('+c.cod+')">🗑️</button>'
      +'</td></tr>';
  }).join(''):'<tr><td colspan="9" style="text-align:center;color:var(--mt);padding:14px">Nenhum cliente cadastrado.</td></tr>';
  var cc=document.getElementById('cli-count'); if(cc) cc.textContent='('+cl.length+')';
  var pinfo=document.getElementById('cli-pagination');
  if(pinfo){
    pinfo.innerHTML='Página '+cliPage+' de '+pages+' | <button class="badd" onclick="cliPage=Math.max(1,cliPage-1);renderClientes()">←</button> <button class="badd" onclick="cliPage=Math.min('+pages+',cliPage+1);renderClientes()">→</button>';
  }
}

function sortClientes(col){
  if(cliSortBy===col) cliSortDir*=-1; else {cliSortBy=col; cliSortDir=1;}
  renderClientes();
}

function renderProdutos(){
  var q=(gv('prod-search')||'').toLowerCase().trim();
  var grp=gv('prod-grupo-filter');
  var st=gv('prod-status-filter');
  var list=DB.prod.filter(function(p){
    var ok=true;
    if(q){
      ok = (p.cod||'').toString().includes(q) || (p.desc||'').toLowerCase().includes(q) || (p.ncm||'').includes(q);
    }
    if(grp) ok = ok && (p.grupo===grp || (p.grupo||'').toLowerCase()===grp.toLowerCase());
    if(st){
      var status = p.ativo===false ? 'Inativo' : 'Ativo';
      ok = ok && status===st;
    }
    return ok;
  });
  list=_sortItems(list, prodSortBy, prodSortDir);
  var pages=Math.max(1,Math.ceil(list.length/prodPageSize));
  if(prodPage>pages) prodPage=pages;
  var slice=list.slice((prodPage-1)*prodPageSize, prodPage*prodPageSize);
  var bp=document.getElementById('body-produtos');
  if(!bp)return;
  bp.innerHTML=slice.length?slice.map(function(p){
    var est=parseFloat(p.estq)||0; var min=parseFloat(p.min)||0; var stcolor='var(--gn)';
    if(est<=0) stcolor='var(--rd)'; else if(est<=min*1.2) stcolor='var(--am)';
    var status = p.ativo===false ? 'Inativo' : 'Ativo';
    var statusClass = p.ativo===false ? 'bcanc2' : 'bok';
    return '<tr class="fade-in-row">'
      +'<td><strong style="color:var(--acc)">'+p.cod+'</strong></td>'
      +'<td>'+p.desc+'</td>'
      +'<td>'+p.ncm+'</td>'
      +'<td>'+(p.un||'')+'</td>'
      +'<td><span style="color:'+stcolor+';font-weight:700">'+(p.estq||'0')+'</span></td>'
      +'<td>'+(p.vista||'R$ 0,00')+'</td>'
      +'<td>'+(p.prazo||'R$ 0,00')+'</td>'
      +'<td>'+(p.custo||'R$ 0,00')+'</td>'
      +'<td><span class="badge '+statusClass+'">'+status+'</span><br/>'
      +'<button class="bedit" onclick="editProd('+JSON.stringify(p.cod)+')" style="margin-top:4px">✏️</button> '
      +'<button class="bdel" onclick="delProd('+JSON.stringify(p.cod)+')" style="margin-top:4px">🗑️</button> '
      +'<button class="bcanc" onclick="editProductExtraInfo('+JSON.stringify(p.cod)+')" style="margin-top:4px">⚙️</button> '
      +'<button class="badd" onclick="uploadProductImage('+JSON.stringify(p.cod)+')" style="margin-top:4px">📷</button>'
      +'</td>'
      +'</tr>';
  }).join(''):'<tr><td colspan="9" style="text-align:center;color:var(--mt);padding:14px">Nenhum produto cadastrado.</td></tr>';
  var pc=document.getElementById('prod-count');if(pc)pc.textContent='('+list.length+')';
  var pinfo=document.getElementById('prod-pagination');
  if(pinfo){
    pinfo.innerHTML='Página '+prodPage+' de '+pages+' | <button class="badd" onclick="prodPage=Math.max(1,prodPage-1);renderProdutos()">←</button> <button class="badd" onclick="prodPage=Math.min('+pages+',prodPage+1);renderProdutos()">→</button>';
  }
}

function sortProdutos(col){
  if(prodSortBy===col) prodSortDir*=-1; else {prodSortBy=col; prodSortDir=1;}
  renderProdutos();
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
  if(c){
    document.getElementById('pcl').textContent=c.cod+' — '+c.nome;
    // Auto-fill billing
    sv('fat-cont', c.tel1 || '');
    sv('fat-email', c.email || '');
    closeM('m-cli');
  }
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

