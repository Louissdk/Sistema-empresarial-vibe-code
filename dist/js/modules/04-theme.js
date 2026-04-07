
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
