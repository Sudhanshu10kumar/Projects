const choices = document.querySelectorAll('.choice');
const message = document.getElementById('message');
const resultEl = document.getElementById('result');
const winsVal = document.getElementById('winsVal');
const lossesVal = document.getElementById('lossesVal');
const tiesVal = document.getElementById('tiesVal');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const registerBtn = document.getElementById('registerBtn');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loggedInAs = document.getElementById('loggedInAs');
const resetBtn = document.getElementById('resetBtn');

function token(){ return localStorage.getItem('token'); }
function setToken(t){ if(t) localStorage.setItem('token', t); else localStorage.removeItem('token'); }

async function api(path, opts={}){
  opts.headers = opts.headers || {};
  if(token()) opts.headers['Authorization'] = 'Bearer ' + token();
  if(opts.body && typeof opts.body === 'object'){
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, opts);
  return res;
}

async function register(){
  const u = usernameInput.value.trim();
  const p = passwordInput.value;
  if(!u||!p){ alert('enter username and password'); return; }
  const res = await api('/api/auth/register', {method:'POST', body:{username:u,password:p}});
  const j = await res.json();
  if(res.ok) alert('registered, now login');
  else alert(j.error || 'error');
}

async function login(){
  const u = usernameInput.value.trim();
  const p = passwordInput.value;
  if(!u||!p){ alert('enter username and password'); return; }
  const res = await api('/api/auth/login', {method:'POST', body:{username:u,password:p}});
  const j = await res.json();
  if(res.ok){ setToken(j.token); updateAuthUI(); fetchStats(u); alert('logged in'); }
  else alert(j.error || 'login failed');
}

function logout(){ setToken(null); updateAuthUI(); clearStats(); }

function updateAuthUI(){
  const t = token();
  if(t){ logoutBtn.style.display='inline-block'; registerBtn.style.display='none'; loginBtn.style.display='none'; loggedInAs.textContent = 'Logged in as: ' + (usernameInput.value || ''); }
  else { logoutBtn.style.display='none'; registerBtn.style.display='inline-block'; loginBtn.style.display='inline-block'; loggedInAs.textContent = 'Not logged in'; }
}

async function play(move){
  const username = usernameInput.value.trim();
  const body = { move };
  // send username only if not logged in
  if(!token() && username) body.username = username;
  const res = await api('/api/play', { method:'POST', body });
  const j = await res.json();
  if(!res.ok) { alert(j.error||'error'); return; }
  message.textContent = `You: ${j.user} — CPU: ${j.cpu}`;
  resultEl.textContent = j.result === 'win' ? 'You won! 🎉' : (j.result === 'lose' ? 'You lost 😢' : "It's a tie 🤝");
  winsVal.textContent = j.stats.wins;
  lossesVal.textContent = j.stats.losses;
  tiesVal.textContent = j.stats.ties;
}

async function fetchStatsFor(u){
  if(!u) return;
  const res = await api('/api/stats/' + encodeURIComponent(u));
  if(!res.ok) return;
  const j = await res.json();
  winsVal.textContent = j.wins;
  lossesVal.textContent = j.losses;
  tiesVal.textContent = j.ties;
}

function clearStats(){ winsVal.textContent='0'; lossesVal.textContent='0'; tiesVal.textContent='0'; }

choices.forEach(btn => btn.addEventListener('click', ()=> play(btn.dataset.move)));
registerBtn.addEventListener('click', register);
loginBtn.addEventListener('click', login);
logoutBtn.addEventListener('click', logout);
resetBtn.addEventListener('click', async ()=>{
  const res = await api('/api/reset', { method:'POST', body:{} });
  if(res.ok){ const j=await res.json(); winsVal.textContent=j.stats.wins; lossesVal.textContent=j.stats.losses; tiesVal.textContent=j.stats.ties; alert('reset'); }
  else { const j=await res.json(); alert(j.error||'error'); }
});

usernameInput.addEventListener('change', ()=> {
  const u = usernameInput.value.trim();
  if(!token()) fetchStatsFor(u);
});

window.addEventListener('load', ()=> {
  updateAuthUI();
  if(token()){
    // try to decode username from token (simple)
    try{
      const payload = JSON.parse(atob(token().split('.')[1]));
      usernameInput.value = payload.username || usernameInput.value;
      fetchStatsFor(payload.username);
      loggedInAs.textContent = 'Logged in as: ' + payload.username;
    }catch(e){}
  }
});
