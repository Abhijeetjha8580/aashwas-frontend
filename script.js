

function getUTMParams() {
  const p = new URLSearchParams(window.location.search);
  return {
    utm_source:   p.get('utm_source')   || '',
    utm_medium:   p.get('utm_medium')   || '',
    utm_campaign: p.get('utm_campaign') || '',
    utm_content:  p.get('utm_content')  || '',
  };
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + pageId);
  if (target) target.classList.add('active');
  window.scrollTo(0, 0);
  document.getElementById('navLinks').classList.remove('open');
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.remove('open');
  if (pageId === 'dashboard') {
  if (!requireAuth()) return;
  loadDashboard();
  renderChildCharts();
}
  if (pageId === 'admin') renderAdminCharts();
  if (pageId === 'home') setTimeout(initParticleCanvas, 100);
}

window.addEventListener('scroll', () => {
  const nav = document.getElementById('mainNav');
  if (nav) nav.classList.toggle('scrolled', window.scrollY > 40);
});

function toggleNav() {
  document.getElementById('navLinks').classList.toggle('open');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('open');
}

function switchTab(tabId, clickedEl) {
  document.querySelectorAll('#page-dashboard .dash-tab').forEach(t => t.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  document.querySelectorAll('#page-dashboard .nav-item').forEach(n => n.classList.remove('active'));
  if (clickedEl) clickedEl.classList.add('active');
  const titles = {
    'dash-home':    'Dashboard',
    'dash-trends':  'Health Trends',
    'dash-chat':    'Conversations',
    'dash-report':  'Doctor Report',
    'dash-alerts':  'Alerts',
    'dash-family':  'Family Settings',
    'dash-profile': 'Parent Profile',
    'dash-memory':  'Memory Moments',
  };
  const titleEl = document.getElementById('topbarTitle');
  if (titleEl && titles[tabId]) titleEl.textContent = titles[tabId];
  const sbEl = document.getElementById('sidebar');
  if (sbEl && window.innerWidth < 768) sbEl.classList.remove('open');
  if (tabId === 'dash-trends') renderChildCharts();
}

function switchAdminTab(tabId, clickedEl) {
  document.querySelectorAll('#page-admin .dash-tab').forEach(t => t.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  document.querySelectorAll('#page-admin .nav-item').forEach(n => n.classList.remove('active'));
  if (clickedEl) clickedEl.classList.add('active');
  if (tabId === 'admin-analytics') setTimeout(renderAdminCharts, 50);
}

function submitWaitlist() {
  const emailInput = document.getElementById('heroEmail');
  const note = document.getElementById('waitlistNote');
  const email = emailInput ? emailInput.value.trim() : '';
  if (!email || !email.includes('@')) {
    showToast('Please enter a valid email address.');
    emailInput && emailInput.focus();
    return;
  }
  emailInput.value = '';
  emailInput.disabled = true;
  if (note) {
    note.textContent = '✅ You\'re on the list! We\'ll be in touch soon.';
    note.classList.add('success-note');
  }
  showToast('You\'re on the waitlist 🎉');
}

document.addEventListener('DOMContentLoaded', () => {
  const heroEmail = document.getElementById('heroEmail');
  if (heroEmail) {
    heroEmail.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitWaitlist();
    });
  }
});

async function nextStep(step) {

  // Step 1 → 2: validate child details
  if (step === 2) {
    const name  = document.getElementById('childName').value.trim();
    const phone = document.getElementById('childPhone').value.trim();
    const email = document.getElementById('childEmail').value.trim();
    if (!name || !phone || !email) { showToast('Please fill in all fields before continuing.'); return; }
    if (!email.includes('@')) { showToast('Please enter a valid email address.'); return; }
  }

  // Step 2 → 3: validate parent details + save to database
  if (step === 3) {
    const pName  = document.getElementById('parentName').value.trim();
    const pPhone = document.getElementById('parentPhone').value.trim();
    const pLang  = document.getElementById('parentLang').value;
    const pMeds  = document.getElementById('parentMeds') ? document.getElementById('parentMeds').value.trim() : '';

    if (!pName || !pPhone || !pLang) { showToast('Please fill in all parent details before continuing.'); return; }

    const consent = document.getElementById('consentCheck');
    if (consent && !consent.checked) {
      const box = consent.closest('.consent-box');
      if (box) box.classList.add('consent-error');
      showToast('Please confirm you understand Aashwas is not a medical service.');
      setTimeout(() => { if (box) box.classList.remove('consent-error'); }, 3000);
      return;
    }

    const name  = document.getElementById('childName').value.trim();
    const phone = document.getElementById('childPhone').value.trim();
    const email = document.getElementById('childEmail').value.trim();

 // Show loading state
  const submitBtn = document.querySelector('#form-step-2 .btn-primary');
  if (submitBtn) { submitBtn.textContent = 'Setting up...'; submitBtn.disabled = true; }

  try {
    // Step 1: Create account
    const password = document.getElementById('childPassword').value;
    await authAPI.signup(name, email, password, phone);

    // Step 2: Add parent
    const medicines = pMeds ? pMeds.split(',').map(m => m.trim()).filter(Boolean) : [];
    await parentsAPI.add({
      name: pName,
      whatsapp_number: pPhone,
      language: pLang.toLowerCase(),
      medicines: medicines,
      check_in_time: '08:00:00',
      message_tone: 'warm'
    });

  } catch (error) {
    // Show error, reset button
    const errEl = document.getElementById('signupError');
    if (errEl) { errEl.textContent = error.message; errEl.style.display = 'block'; }
    if (submitBtn) { submitBtn.textContent = 'Submit →'; submitBtn.disabled = false; }
    return; // Stop — don't advance to step 3
  }

  if (submitBtn) { submitBtn.textContent = 'Submit →'; submitBtn.disabled = false; }

    // Populate confirmation box
    const box = document.getElementById('confirmDetailsBox');
    if (box) {
      box.innerHTML = `
        <strong>Your name:</strong> ${name}<br>
        <strong>Your number:</strong> +91 ${phone}<br>
        <strong>Parent:</strong> ${pName} · +91 ${pPhone}<br>
        <strong>Language:</strong> ${pLang}
        ${pMeds ? `<br><strong>Medicines:</strong> ${pMeds}` : ''}
      `;
    }
  }

  // Advance UI to next step
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.step-dot').forEach((d, i) => {
    d.classList.remove('active', 'done');
    if (i + 1 < step)  d.classList.add('done');
    if (i + 1 === step) d.classList.add('active');
  });
  const current = document.getElementById('form-step-' + step);
  if (current) current.classList.add('active');
}

function shareWhatsApp() {
  const text = encodeURIComponent("I just signed up for Aashwas — it sends a morning WhatsApp check-in to parents and gives you a daily summary. Check it out: https://aashwas.online");
  window.open('https://wa.me/?text=' + text, '_blank');
}

function copyLink() {
  navigator.clipboard.writeText('https://aashwas.online').then(() => {
    showToast('Link copied! 🙏');
  }).catch(() => {
    showToast('Copy: https://aashwas.online');
  });
}

function resolveAlert(btn) {
  const alertItem = btn.closest('.alert-item');
  alertItem.classList.remove('alert-warn');
  alertItem.classList.add('alert-resolved');
  const actions = alertItem.querySelector('.alert-actions');
  if (actions) actions.innerHTML = '<span class="resolved-tag">Resolved</span>';
  const badge = document.querySelector('.sidebar-nav .badge');
  if (badge) {
    const current = parseInt(badge.textContent) || 0;
    if (current > 1) badge.textContent = current - 1;
    else badge.remove();
  }
  const chip = document.querySelector('.topbar-right .alert-chip');
  if (chip) {
    const n = parseInt(chip.textContent) - 1;
    if (n > 0) chip.textContent = `🔔 ${n} alerts`;
    else chip.style.display = 'none';
  }
  showToast('Alert resolved ✓');
}

function setTrendPeriod(btn, period) {
  document.querySelectorAll('.trend-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderChildCharts(parseInt(period));
}

function renderBarChart(containerId, data, colorOverride) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  const max = Math.max(...data) || 1;
  data.forEach(val => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = Math.round((val / max) * 100) + '%';
    if (colorOverride) bar.style.background = colorOverride;
    bar.title = val;
    container.appendChild(bar);
  });
}

function genData(n, min, max) {
  return Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min);
}

function renderChildCharts(days) {
  const n = days || 7;
  renderBarChart('sleepChart', genData(n, 3, 5));
  renderBarChart('medChart', genData(n, 0, 1).map(v => v === 0 ? 0.2 : 1), 'linear-gradient(to top, #00D1B2, #14F1D9)');
}

function renderAdminCharts() {
  renderBarChart('signupChart', genData(30, 3, 18));
  renderBarChart('revenueChart', genData(6, 80000, 180000), 'linear-gradient(to top, #F0C060, #FFD980)');
  renderBarChart('churnChart', genData(6, 2, 8), 'linear-gradient(to top, #FF5A7E, #FF8C42)');
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

let particleAnimFrame = null;
let resizeHandler = null;

function initParticleCanvas() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  if (particleAnimFrame) { cancelAnimationFrame(particleAnimFrame); particleAnimFrame = null; }
  if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  resizeHandler = function() { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
  resizeHandler();
  window.addEventListener('resize', resizeHandler);
  const ctx = canvas.getContext('2d');
  const PARTICLE_COUNT = 55, CONNECTION_DIST = 140, CONNECTION_EVERY = 3;
  const particles = [];
  class Particle {
    constructor() { this.reset(true); }
    reset(initial) {
      this.x = Math.random() * canvas.width;
      this.y = initial ? Math.random() * canvas.height : (Math.random() > 0.5 ? -5 : canvas.height + 5);
      this.vx = (Math.random() - 0.5) * 0.35; this.vy = (Math.random() - 0.5) * 0.35;
      this.r = Math.random() * 1.8 + 0.5; this.alpha = Math.random() * 0.5 + 0.15;
      this.pulseSpeed = Math.random() * 0.02 + 0.008; this.pulsePhase = Math.random() * Math.PI * 2;
    }
    update(t) {
      this.x += this.vx; this.y += this.vy;
      if (this.x < -10 || this.x > canvas.width + 10 || this.y < -10 || this.y > canvas.height + 10) this.reset(false);
      this.currentAlpha = this.alpha * (0.7 + 0.3 * Math.sin(t * this.pulseSpeed + this.pulsePhase));
    }
    draw() {
      ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 209, 178, ${this.currentAlpha})`;
      ctx.shadowColor = 'rgba(0, 209, 178, 0.6)'; ctx.shadowBlur = 6;
      ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());
  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); t++;
    if (t % CONNECTION_EVERY === 0) {
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < CONNECTION_DIST) {
            ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0, 209, 178, ${(1 - dist / CONNECTION_DIST) * 0.18})`; ctx.lineWidth = 0.7; ctx.stroke();
          }
        }
      }
    }
    particles.forEach(p => { p.update(t); p.draw(); });
    particleAnimFrame = requestAnimationFrame(draw);
  }
  draw();
}

function initCursorGlow() {
  const glow = document.getElementById('cursorGlow');
  if (!glow) return;
  let mouseX = -999, mouseY = -999, glowX = -999, glowY = -999;
  const EASE = 0.08;
  document.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });
  document.addEventListener('mouseleave', () => { mouseX = -999; mouseY = -999; });
  function animateCursor() {
    glowX += (mouseX - glowX) * EASE; glowY += (mouseY - glowY) * EASE;
    glow.style.left = glowX + 'px'; glow.style.top = glowY + 'px';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();
}

function initParallaxBlobs() {
  const blob1 = document.querySelector('.blob-1'), blob2 = document.querySelector('.blob-2'), blob3 = document.querySelector('.blob-3');
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
  document.addEventListener('mousemove', (e) => {
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    targetX = (e.clientX - cx) / cx; targetY = (e.clientY - cy) / cy;
  });
  function animateBlobs() {
    currentX += (targetX - currentX) * 0.04; currentY += (targetY - currentY) * 0.04;
    if (blob1) blob1.style.transform = `translate(${currentX * 20}px, ${currentY * 15}px)`;
    if (blob2) blob2.style.transform = `translate(${currentX * -15}px, ${currentY * 20}px)`;
    if (blob3) blob3.style.transform = `translate(${currentX * 12}px, ${currentY * -12}px)`;
    requestAnimationFrame(animateBlobs);
  }
  animateBlobs();
}

function initReveal() {
  const candidates = document.querySelectorAll('.step-card, .feature-card, .trust-card, .value-card, .parent-card, .metric-card, .hero-glass-card');
  candidates.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i % 4) * 80 + 'ms'; });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
  }, { threshold: 0.08 });
  candidates.forEach(el => observer.observe(el));
}

// ─── LOGIN HANDLER ─────────────────────────────────────────────────
async function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  if (!email || !password) {
    errEl.textContent = 'Please enter your email and password.';
    errEl.style.display = 'block';
    return;
  }

  btn.textContent = 'Signing in...';
  btn.disabled = true;
  errEl.style.display = 'none';

  try {
    await authAPI.login(email, password);
    loadDashboard();
    showPage('dashboard');
  } catch (error) {
    errEl.textContent = error.message || 'Login failed. Please try again.';
    errEl.style.display = 'block';
    btn.textContent = 'Sign In →';
    btn.disabled = false;
  }
}

// ─── PASSWORD VISIBILITY TOGGLE ────────────────────────────────────
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

// ─── PASSWORD STRENGTH INDICATOR ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const passwordInput = document.getElementById('childPassword');
  const strengthEl = document.getElementById('passwordStrength');
  if (passwordInput && strengthEl) {
    passwordInput.addEventListener('input', () => {
      const val = passwordInput.value;
      if (!val) { strengthEl.textContent = ''; return; }
      if (val.length < 6) {
        strengthEl.textContent = '⚠️ Too short';
        strengthEl.style.color = '#FF5A7E';
      } else if (val.length < 8) {
        strengthEl.textContent = '⚡ Weak — use 8+ characters';
        strengthEl.style.color = '#FF8C42';
      } else if (val.match(/[A-Z]/) && val.match(/[0-9]/)) {
        strengthEl.textContent = '✅ Strong password';
        strengthEl.style.color = '#00D1B2';
      } else {
        strengthEl.textContent = '👍 Good password';
        strengthEl.style.color = '#00D1B2';
      }
    });
  }
});

// ─── LOAD DASHBOARD WITH REAL DATA ─────────────────────────────────
async function loadDashboard() {
  const user = authAPI.getCurrentUser();
  if (!user) return;

  // Update user name in dashboard
  const greetingEl = document.querySelector('#dash-home .dash-heading');
  if (greetingEl) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greetingEl.textContent = `${greeting}, ${user.full_name.split(' ')[0]} 👋`;
  }

  // Update sidebar user info
  const userNameEl = document.querySelector('.user-name');
  const avatarEl = document.querySelector('.user-avatar');
if (avatarEl) avatarEl.textContent = user.full_name.charAt(0).toUpperCase();
  const userPlanEl = document.querySelector('.user-plan');
  if (userNameEl) userNameEl.textContent = user.full_name;
  if (userPlanEl) {
    const trialEnd = new Date(user.trial_ends_at);
    const daysLeft = Math.ceil((trialEnd - new Date()) / (1000 * 60 * 60 * 24));
    userPlanEl.textContent = daysLeft > 0 ? `Trial — ${daysLeft} days left` : 'Trial expired';
  }

  // Load real alerts count
  try {
    const alerts = await alertsAPI.getAll(false);
    const count = alerts.length;
    const badge = document.querySelector('.sidebar-nav .badge');
    const chip = document.querySelector('.topbar-right .alert-chip');
    if (badge) badge.textContent = count > 0 ? count : '';
    if (chip) chip.textContent = count > 0 ? `🔔 ${count} alerts` : '🔔 No alerts';
  } catch (e) {
    console.log('Could not load alerts:', e.message);
  }

  // Load real parents
  try {
    const parents = await parentsAPI.getAll();
    if (parents && parents.length > 0) {
      renderParentCards(parents);
    }
  } catch (e) {
    console.log('Could not load parents:', e.message);
  }
}

// ─── RENDER PARENT CARDS ───────────────────────────────────────────
function renderParentCards(parents) {
  const grid = document.querySelector('.parent-status-grid');
  if (!grid) return;

  grid.innerHTML = parents.map(parent => `
    <div class="parent-card">
      <div class="parent-card-header">
        <div class="parent-info">
          <div class="parent-avatar">🧓</div>
          <div>
            <div class="parent-name">${parent.name}</div>
            <div class="parent-location">📱 +91 ${parent.whatsapp_number}</div>
          </div>
        </div>
        <div class="status-chip status-warn">⏳ Awaiting check-in</div>
      </div>
      <div class="parent-summary-row">
        <div class="ps-item"><span>😴</span><div><small>Sleep</small><strong>—</strong></div></div>
        <div class="ps-item"><span>💊</span><div><small>Medicine</small><strong>—</strong></div></div>
        <div class="ps-item"><span>😊</span><div><small>Mood</small><strong>—</strong></div></div>
        <div class="ps-item"><span>✅</span><div><small>Flag</small><strong>None</strong></div></div>
      </div>
      <div class="parent-card-footer">
        <span class="response-time">
          Language: ${parent.language} · Check-in: ${parent.check_in_time}
        </span>
      </div>
    </div>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  initReveal();
  initParticleCanvas();
  initCursorGlow();
  initParallaxBlobs();
});

// ─── TEST BOT ──────────────────────────────────────────────────────

window.botConversationHistory = [];

async function startTestBot() {
  const name = document.getElementById('botParentName').value || 'Papa';
  const language = document.getElementById('botLanguage').value || 'hindi';
  const medicines = document.getElementById('botMedicines').value
    .split(',').map(m => m.trim()).filter(Boolean);

  const messagesEl = document.getElementById('botMessages');
  messagesEl.innerHTML = '<div style="text-align:center;color:var(--text3);font-size:13px;">Generating morning message...</div>';

  // Reset conversation
  window.botConversationHistory = [];
  document.getElementById('botSummaryBox').style.display = 'none';

  try {
    const response = await fetch(`${API_URL}/api/test/morning-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, language, medicines })
    });

    const data = await response.json();

    if (data.success) {
      messagesEl.innerHTML = '';
      addBotMessage(data.message, messagesEl);
      window.botConversationHistory.push({ sender: 'bot', text: data.message });

      document.getElementById('botReplyInput').disabled = false;
      document.getElementById('botSendBtn').disabled = false;
      document.getElementById('botReplyInput').focus();
      window.botContext = { name, language, medicines };

      // Show end conversation button
      showEndButton();
    }
  } catch (error) {
    messagesEl.innerHTML = `<div style="color:var(--red)">Error: ${error.message}</div>`;
  }
}

function showEndButton() {
  const existing = document.getElementById('endConvoBtn');
  if (existing) return;
  const btn = document.createElement('button');
  btn.id = 'endConvoBtn';
  btn.className = 'btn btn-outline';
  btn.style = 'margin-top:12px;width:100%;justify-content:center;border-color:var(--orange);color:var(--orange);';
  btn.textContent = '🔚 End Conversation & Get Summary';
  btn.onclick = endBotConversation;
  document.getElementById('botSummaryBox').parentElement.insertBefore(btn, document.getElementById('botSummaryBox'));
}

function addBotMessage(text, container) {
  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  container.innerHTML += `
    <div style="display:flex;flex-direction:column;gap:4px;">
      <div style="background:var(--surface2);border-radius:0 12px 12px 12px;padding:12px 16px;font-size:14px;max-width:85%;line-height:1.6;">
        ${text}
      </div>
      <div style="font-size:11px;color:var(--text3);padding:0 4px;">Aashwas · ${time}</div>
    </div>`;
  container.scrollTop = container.scrollHeight;
}

function addUserMessage(text, name, container) {
  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  container.innerHTML += `
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
      <div style="background:rgba(0,209,178,0.12);border:1px solid rgba(0,209,178,0.2);border-radius:12px 0 12px 12px;padding:12px 16px;font-size:14px;max-width:85%;line-height:1.6;">
        ${text}
      </div>
      <div style="font-size:11px;color:var(--text3);padding:0 4px;">${name} · ${time}</div>
    </div>`;
  container.scrollTop = container.scrollHeight;
}

async function sendBotReply() {
  const input = document.getElementById('botReplyInput');
  const reply = input.value.trim();
  if (!reply) return;

  const messagesEl = document.getElementById('botMessages');
  const ctx = window.botContext || { name: 'Papa', medicines: [] };

  addUserMessage(reply, ctx.name, messagesEl);
  window.botConversationHistory.push({ sender: 'user', text: reply });

  input.value = '';
  input.disabled = true;
  document.getElementById('botSendBtn').disabled = true;

  messagesEl.innerHTML += `<div id="typingIndicator" style="color:var(--text3);font-size:13px;padding:4px;">🤖 Typing...</div>`;
  messagesEl.scrollTop = messagesEl.scrollHeight;

  try {
    const response = await fetch(`${API_URL}/api/test/parse-reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reply,
        name: ctx.name,
        medicines: ctx.medicines,
        conversationHistory: window.botConversationHistory
      })
    });

    const data = await response.json();
    document.getElementById('typingIndicator')?.remove();

    if (data.conversationEnded) {
      // Show final summary
      showSummary(data.result);
      input.disabled = true;
      document.getElementById('botSendBtn').disabled = true;
      const endBtn = document.getElementById('endConvoBtn');
      if (endBtn) endBtn.remove();
      addBotMessage('Thank you for chatting! Take care 🙏', messagesEl);
    } else if (data.nextMessage) {
      addBotMessage(data.nextMessage, messagesEl);
      window.botConversationHistory.push({ sender: 'bot', text: data.nextMessage });
      input.disabled = false;
      document.getElementById('botSendBtn').disabled = false;
      input.focus();
    }

  } catch (error) {
    document.getElementById('typingIndicator')?.remove();
    messagesEl.innerHTML += `<div style="color:var(--red);font-size:13px;">Error: ${error.message}</div>`;
    input.disabled = false;
    document.getElementById('botSendBtn').disabled = false;
  }
}

async function endBotConversation() {
  const ctx = window.botContext || { name: 'Papa', medicines: [] };
  const messagesEl = document.getElementById('botMessages');

  if (window.botConversationHistory.length < 2) {
    showToast('Have a conversation first before ending!');
    return;
  }

  const endBtn = document.getElementById('endConvoBtn');
  if (endBtn) { endBtn.textContent = '⏳ Analyzing...'; endBtn.disabled = true; }

  try {
    const response = await fetch(`${API_URL}/api/test/end-conversation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: ctx.name,
        medicines: ctx.medicines,
        conversationHistory: window.botConversationHistory
      })
    });

    const data = await response.json();
    if (data.success) {
      showSummary(data.result);
      addBotMessage('Conversation ended. Summary generated! 🙏', messagesEl);
      document.getElementById('botReplyInput').disabled = true;
      document.getElementById('botSendBtn').disabled = true;
      if (endBtn) endBtn.remove();
    }
  } catch (error) {
    showToast('Error generating summary: ' + error.message);
    if (endBtn) { endBtn.textContent = '🔚 End Conversation & Get Summary'; endBtn.disabled = false; }
  }
}

function showSummary(r) {
  const summaryBox = document.getElementById('botSummaryBox');
  const summaryContent = document.getElementById('botSummaryContent');
  summaryBox.style.display = 'block';

  summaryContent.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
      <div style="background:var(--bg2);border-radius:10px;padding:12px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">😊 MOOD</div>
        <div style="font-weight:700;color:var(--text);text-transform:capitalize;">${r.mood} (${r.mood_score}/10)</div>
      </div>
      <div style="background:var(--bg2);border-radius:10px;padding:12px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">😴 SLEEP</div>
        <div style="font-weight:700;color:var(--text);text-transform:capitalize;">${r.sleep_quality} (${r.sleep_score}/10)</div>
      </div>
      <div style="background:var(--bg2);border-radius:10px;padding:12px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">💊 MEDICINE</div>
        <div style="font-weight:700;color:${r.medicine_taken ? 'var(--accent)' : r.medicine_taken === false ? 'var(--red)' : 'var(--text2)'};">
          ${r.medicine_taken === true ? '✅ Taken' : r.medicine_taken === false ? '❌ Not taken' : '— Not mentioned'}
        </div>
      </div>
      <div style="background:var(--bg2);border-radius:10px;padding:12px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">⚠️ FLAGS</div>
        <div style="font-weight:700;color:${r.pain_flags?.length ? 'var(--orange)' : 'var(--accent)'};">
          ${r.pain_flags?.length ? r.pain_flags.join(', ') : '✅ None'}
        </div>
      </div>
    </div>
    <div style="background:rgba(0,209,178,0.07);border:1px solid rgba(0,209,178,0.16);border-radius:10px;padding:14px;">
      <div style="font-size:11px;color:var(--accent);font-weight:700;margin-bottom:8px;">📋 AI SUMMARY (sent to child)</div>
      <div style="font-size:14px;color:var(--text);line-height:1.7;">${r.ai_summary}</div>
    </div>
    ${r.is_memory_moment ? `
    <div style="background:rgba(240,192,96,0.07);border:1px solid rgba(240,192,96,0.2);border-radius:10px;padding:14px;margin-top:10px;">
      <div style="font-size:11px;color:var(--gold);font-weight:700;margin-bottom:8px;">💝 MEMORY MOMENT DETECTED</div>
      <div style="font-size:14px;color:var(--text);line-height:1.7;">${r.memory_content}</div>
    </div>` : ''}
  `;
  summaryBox.scrollIntoView({ behavior: 'smooth' });
}