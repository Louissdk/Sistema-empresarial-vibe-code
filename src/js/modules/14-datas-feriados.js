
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

function calcDataEntregaPadrao(dias = 7){
  var hoje=new Date();
  hoje.setHours(0,0,0,0);
  var entrega=adicionarDiasUteis(hoje, dias);
  return dateToStr(entrega);
}


