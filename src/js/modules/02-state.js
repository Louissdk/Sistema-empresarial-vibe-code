// ═══════════════════════════════════════════════════════════════════
// ESTADO GLOBAL
// ═══════════════════════════════════════════════════════════════════
var USERS=[
  {nome:'Claudete',login:'claudete',pw:'1234',perfil:'Administrador',ativo:true},
  {nome:'Luis',login:'luis',pw:'777x333',perfil:'Administrador',ativo:true}
];
var usuarioAtual=null;
var DB={cli:[],prod:[],ped:[],hist:[],transp:[],nc:1,np:1,nped:6956};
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
