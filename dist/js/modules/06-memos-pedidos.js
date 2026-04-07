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
