
// ===== AUTH =====
// using global signInComUsuario, signOut, loadDataFromSupabase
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
// Cria função login seguindo instruções do seu fluxo
async function login(username, senha) {
  try {
    const email = username + "@app.com" // 🔥 padrão SaaS

    const { data, error } = await window.supabase.auth.signInWithPassword({
      email: email,
      password: senha
    })

    if (error) throw error

    console.log("✅ Logado:", data)

    // salva usuário atual (importante pro sistema)
    window.usuarioAtual = data.user

    // Buscar perfil adicional para nome
    const { data: profile, error: profileError } = await window.supabase.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
    if (profileError) {
      console.warn('Erro ao buscar perfil:', profileError);
    }
    window.usuarioAtual.nome = profile?.username || "Usuário";

    // Inicializar UI após login
    document.getElementById('ls').style.display = 'none';
    var a = document.getElementById('app');
    if(a){ a.style.display='flex'; a.style.flexDirection='column'; }
    var av = document.getElementById('tav');
    if(av && window.usuarioAtual.nome) av.textContent = String(window.usuarioAtual.nome).substring(0,2).toUpperCase();
    var tnm = document.getElementById('tnm');
    if(tnm) tnm.textContent = window.usuarioAtual.nome||'';
    if(typeof logH==='function') logH('Login',(window.usuarioAtual.nome||'')+' ('+(window.usuarioAtual.perfil||'')+') entrou no sistema');

    await loadDataFromSupabase();
    window.sessionValid=true;
    var pending = localStorage.getItem('pendingPage');
    if(pending){
      localStorage.removeItem('pendingPage');
      if(typeof showPg === 'function') showPg(pending);
    } else {
      showPg('dash');
    }

  } catch (err) {
    console.error("❌ Erro login:", err.message)
    alert(err.message)
    var le=document.getElementById('le');
    if(le) le.textContent = err.message;
  }
}

function fazerLogin(){
  const username = document.getElementById("usuario").value
  const senha = document.getElementById("senha").value

  login(username, senha)
}

async function doLogout(){
  try{
    if(usuarioAtual&&typeof logH==='function') logH('Logout',usuarioAtual.nome+' saiu do sistema');
    await logout();
    usuarioAtual=null;
    window.sessionValid = false;
    localStorage.removeItem('pendingPage');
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

async function isSessionValid(){
  try{
    if(!window.supabase||!window.supabase.auth) return false;
    var res = await window.supabase.auth.getSession();
    if(!res || !res.data || !res.data.session || !res.data.session.user){
      return false;
    }
    var sess = res.data.session;
    if(sess.expires_at){
      var expDate = new Date(sess.expires_at * 1000);
      if(expDate <= new Date()) return false;
    }
    return true;
  }catch(e){
    console.warn('isSessionValid',e);
    return false;
  }
}

async function refreshTokenSilently(){
  try{
    if(!window.supabase||!window.supabase.auth) return;
    var { data, error } = await window.supabase.auth.refreshSession();
    if(error){
      console.warn('Refresh token erro:', error.message);
      window.sessionValid = false;
      return;
    }
    window.sessionValid = !!(data && data.session && data.session.user);
  }catch(e){
    console.warn('refreshTokenSilently', e);
    window.sessionValid = false;
  }
}

async function enforceSession(){
  var valid = await isSessionValid();
  window.sessionValid = valid;
  if(!valid){
    var current = localStorage.getItem('pendingPage') || '';
    if(current) {
      localStorage.setItem('pendingPage', current);
    }
    showToast && showToast('Sua sessão expirou. Faça login novamente.', 'err', 4500);
    doLogout();
  }
  return valid;
}

// Refresh automático de token a cada 20 minutos, evitar expiração silenciosa
setInterval(async function(){
  if(await isSessionValid()){
    await refreshTokenSilently();
  } else {
    window.sessionValid = false;
  }
}, 20 * 60 * 1000);

(function bindLoginKeys(){
  try{
    var lp=document.getElementById('senha') || document.getElementById('lp');
    var lu=document.getElementById('usuario') || document.getElementById('lu');
    if(lp) lp.addEventListener('keydown',function(e){ if(e.key==='Enter'&&typeof fazerLogin==='function') fazerLogin(); });
    if(lu) lu.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var p=document.getElementById('senha') || document.getElementById('lp'); if(p) p.focus(); } });
    if(lu) lu.addEventListener('input',function(){ if(this.value){ var r=document.getElementById('usuario-row')||document.getElementById('lu-row'); if(r) r.classList.add('focused'); } });
    if(lp) lp.addEventListener('input',function(){ if(this.value){ var r=document.getElementById('senha-row')||document.getElementById('lp-row'); if(r) r.classList.add('focused'); } });
  }catch(e){ console.warn('bindLoginKeys',e); }
})();
function togglePw(){
  var inp=document.getElementById('senha') || document.getElementById('lp');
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

// Função adicional para toggle simples
function toggleSenha() {
  const input = document.getElementById("senha")

  if (input.type === "password") {
    input.type = "text"
  } else {
    input.type = "password"
  }
}

// Iniciar relógio
_clockInterval = setInterval(tickClock, 1000);
