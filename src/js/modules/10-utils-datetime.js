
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

