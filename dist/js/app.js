// DominaEdu — Núcleo Etapa 2.2 (Tela de Login Responsável/Aluno, Tema Star Wars Padawan, Foto no Perfil e Limpeza de Cache)
(function () {
  'use strict';

  const STORAGE_KEY = 'domina_edu_family_v2';
  const LEGACY_KEY = 'domina_edu_state_v1';
  const ROLE_KEY = 'domina_edu_active_role_v2';
  const THEME_KEY = 'domina_edu_theme_v2';

  const Data = window.DominaData;
  const MathGen = window.DominaMath;
  const Config = window.DOMINA_CONFIG;
  const Cloud = window.DominaCloud;

  function makeStudent(name = 'Padawan', grade = 4, avatar = '⚔️') {
    const today = new Date().toISOString().slice(0, 10);
    return {
      localId: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cloudId: null,
      studentName: name,
      avatar,
      photoDataUrl: '',
      currentGrade: grade,
      unlockedMaxGrade: Math.min(9, grade + 1),
      targetTrack: 'cpm_pe_6',
      xp: 0,
      streakDays: 1,
      lastStudyDay: today,
      studyDaysMap: { [today]: 0 },
      studySecondsToday: 0,
      routine: JSON.parse(JSON.stringify(Data.DEFAULT_ROUTINE)),
      skillScores: {},
      errorNotebook: [],
      tabuadaMedals: {},
      catechismDone: {},
      simuladoHistory: [],
      booksRead: {},
      videos: JSON.parse(JSON.stringify(Data.DEFAULT_VIDEOS)),
      customBooks: [],
      tutorMessages: [
        { role: 'ai', text: 'Saudações, Padawan! Eu sou o Mestre Tutor do DominaEdu. Pode mandar sua dúvida de Matemática, Português, Tabuada, CPM-PE ou Catecismo que eu explico passo a passo!' }
      ]
    };
  }

  // Sanitiza automaticamente qualquer texto antigo salvo no navegador (ex.: rotina antiga da v1)
  function sanitizeStudent(stu) {
    if (!stu) return stu;
    if (Array.isArray(stu.routine)) {
      stu.routine.forEach((r) => {
        if (typeof r.subject === 'string' && /kumon/i.test(r.subject)) {
          r.subject = 'Arena da Tabuada';
        }
        if (typeof r.focus === 'string' && /kumon/i.test(r.focus)) {
          r.focus = '1 folha de cálculo rápido + revisão dos erros';
        }
      });
    }
    if (typeof stu.photoDataUrl !== 'string') stu.photoDataUrl = '';
    if (!stu.studyDaysMap) stu.studyDaysMap = {};
    return stu;
  }

  function loadFamily() {
    let fam = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && parsed.students.length) fam = parsed;
      }
      if (!fam) {
        const legacyRaw = localStorage.getItem(LEGACY_KEY);
        if (legacyRaw) {
          const old = JSON.parse(legacyRaw);
          const migrated = Object.assign(makeStudent(old.studentName || 'Padawan', old.currentGrade || 4), old);
          fam = {
            guardianPin: '', // sem PIN padrão chumbado
            guardianName: 'Responsável',
            activeStudentId: migrated.localId,
            students: [migrated]
          };
        }
      }
    } catch (_) {}

    if (!fam) {
      const first = makeStudent('Padawan', 4, '⚔️');
      fam = {
        guardianPin: '',
        guardianName: 'Responsável',
        activeStudentId: first.localId,
        students: [first]
      };
    }

    // Remove qualquer PIN padrão '1234' antigo automaticamente
    if (fam.guardianPin === '1234') fam.guardianPin = '';
    fam.students = fam.students.map(sanitizeStudent);
    return fam;
  }

  let family = loadFamily();
  let activeRole = sessionStorage.getItem(ROLE_KEY) || ''; // '' (login gate) | 'guardian' | 'student'
  let loginTab = 'student'; // 'student' | 'guardian'
  let activeView = 'rotina';
  let selectedGrade = getStudent().currentGrade;
  let timerRunning = false;
  let timerInterval = null;
  let guardianPinPassed = false;
  let syncTimer = null;

  let activeSkillSession = null;
  let activeTabuada = null;
  let activeSimulado = null;
  let activeReader = null;

  function applySavedTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    document.body.classList.toggle('galaxyTheme', saved === 'galaxy');
    const btn = document.getElementById('btnThemeToggle');
    if (btn) btn.textContent = saved === 'galaxy' ? '☀️ Claro' : '🌌 Galáxia';
  }

  function toggleTheme() {
    const isGalaxy = document.body.classList.toggle('galaxyTheme');
    localStorage.setItem(THEME_KEY, isGalaxy ? 'galaxy' : 'light');
    applySavedTheme();
  }

  function getStudent() {
    return family.students.find((s) => s.localId === family.activeStudentId) || family.students[0];
  }

  function saveFamily(syncCloud = true) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(family)); } catch (_) {}
    renderHeader();
    if (syncCloud && Cloud.getSession()) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => syncActiveStudentToCloud(), 800);
    }
  }

  async function syncActiveStudentToCloud() {
    const stu = getStudent();
    if (!stu || !Cloud.getSession()) return;
    const res = await Cloud.upsertStudent(stu);
    if (res && res.data && res.data.id && !stu.cloudId) {
      stu.cloudId = res.data.id;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(family)); } catch (_) {}
    }
  }

  async function pullStudentsFromCloud() {
    const res = await Cloud.fetchStudents();
    if (!res || res.error || !Array.isArray(res.data)) return res;
    if (res.data.length > 0) {
      family.students = res.data.map((row) => {
        const snap = row.state_snapshot && typeof row.state_snapshot === 'object' ? row.state_snapshot : {};
        return sanitizeStudent(Object.assign(makeStudent(row.student_name, row.current_grade, row.avatar), snap, {
          cloudId: row.id,
          localId: snap.localId || row.id,
          studentName: row.student_name,
          avatar: row.avatar || '⚔️',
          currentGrade: row.current_grade,
          unlockedMaxGrade: row.unlocked_max_grade,
          xp: row.xp,
          streakDays: row.streak_days
        }));
      });
      family.activeStudentId = family.students[0].localId;
      selectedGrade = getStudent().currentGrade;
      saveFamily(false);
    } else {
      await syncActiveStudentToCloud();
    }
    return { ok: true };
  }

  function addXp(points) {
    const stu = getStudent();
    stu.xp += points;
    const today = new Date().toISOString().slice(0, 10);
    if (!stu.studyDaysMap) stu.studyDaysMap = {};
    stu.studyDaysMap[today] = (stu.studyDaysMap[today] || 0) + points;
    if (stu.lastStudyDay !== today) {
      stu.streakDays += 1;
      stu.lastStudyDay = today;
      stu.studySecondsToday = 0;
    }
    saveFamily(true);
  }

  function getRank(xp) {
    let current = Data.RANKS[0];
    for (const r of Data.RANKS) {
      if (xp >= r.minXp) current = r;
    }
    return current;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderAvatarHtml(stu, sizeClass = '') {
    if (stu && stu.photoDataUrl) {
      return `<img src="${stu.photoDataUrl}" alt="${escapeHtml(stu.studentName)}" class="avatar-circle ${sizeClass}" />`;
    }
    return `<span class="avatar-circle ${sizeClass}">${escapeHtml((stu && stu.avatar) || '⚔️')}</span>`;
  }

  function compressPhotoFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        callback(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function isGradeUnlocked(grade, stu) {
    return grade <= stu.currentGrade || grade <= stu.unlockedMaxGrade;
  }

  function isSkillUnlocked(skill, stu) {
    if (skill.grade < stu.currentGrade) return true;
    if (!skill.unlockAfter) return true;
    return (stu.skillScores[skill.unlockAfter] || 0) >= Config.MASTERY_UNLOCK_SCORE;
  }

  function toggleTimer() {
    timerRunning = !timerRunning;
    if (timerRunning) {
      timerInterval = setInterval(() => {
        const stu = getStudent();
        stu.studySecondsToday += 1;
        if (stu.studySecondsToday % 300 === 0) addXp(10);
        renderHeader();
      }, 1000);
    } else if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      saveFamily(true);
    }
    renderHeader();
  }

  function closeDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('drawerBackdrop').classList.remove('open');
  }
  function openDrawer() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('drawerBackdrop').classList.add('open');
  }

  function enterApp(role, initialView) {
    activeRole = role;
    sessionStorage.setItem(ROLE_KEY, role);
    if (role === 'guardian') guardianPinPassed = true;
    activeView = initialView || (role === 'guardian' ? 'responsavel' : 'rotina');
    renderShellVisibility();
    setView(activeView);
  }

  function logoutToLoginGate() {
    activeRole = '';
    guardianPinPassed = false;
    sessionStorage.removeItem(ROLE_KEY);
    closeDrawer();
    renderShellVisibility();
    renderLoginGate();
  }

  function renderShellVisibility() {
    const loggedIn = Boolean(activeRole);
    document.getElementById('loginGate').hidden = loggedIn;
    document.getElementById('appShell').hidden = !loggedIn;
    document.getElementById('bottomNav').hidden = !loggedIn;
  }

  // ==================== LOGIN GATE ====================
  function renderLoginGate() {
    const root = document.getElementById('loginFormRoot');
    const session = Cloud.getSession();
    const configured = Cloud.isConfigured();

    root.innerHTML = `
      <div class="loginTabs">
        <button class="loginTabBtn ${loginTab === 'student' ? 'active' : ''}" id="tabLoginStudent">✨ Sou Aluno (Padawan)</button>
        <button class="loginTabBtn ${loginTab === 'guardian' ? 'active' : ''}" id="tabLoginGuardian">🛡️ Sou Responsável</button>
      </div>

      ${loginTab === 'student' ? `
        <h2 style="margin:0 0 6px;">Escolha seu Perfil Padawan</h2>
        <p style="margin:0 0 14px;color:#94a3b8;font-size:0.9rem;">Toque no seu cartão para começar o treinamento de hoje.</p>
        <div>
          ${family.students.map((s) => {
            const rank = getRank(s.xp);
            return `
              <button class="padawanPickCard" data-login-student="${s.localId}">
                ${renderAvatarHtml(s, 'md')}
                <div>
                  <strong style="font-size:1.02rem;display:block;">${escapeHtml(s.studentName)}</strong>
                  <small style="color:#cbd5e1;">${s.currentGrade}º Ano • ${rank.badge} ${rank.name} • ⭐ ${s.xp} XP</small>
                </div>
              </button>
            `;
          }).join('')}
        </div>
        <p style="margin:12px 0 0;color:#94a3b8;font-size:0.84rem;">
          Quer criar um novo perfil ou configurar horários? Clique na aba <strong>Sou Responsável</strong> acima.
        </p>
      ` : `
        <h2 style="margin:0 0 6px;">Acesso do Responsável</h2>
        <p style="margin:0 0 12px;color:#94a3b8;font-size:0.88rem;">
          ${session && session.user
            ? `Conectado na nuvem como <strong>${escapeHtml(session.user.email)}</strong>.`
            : 'Entre com sua conta Supabase para sincronizar perfis na nuvem e ativar o Tutor Gemini.'}
        </p>
        ${session && session.user ? `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <button class="btn success" id="btnEnterGuardianDirect">🛡️ Entrar no Painel do Responsável</button>
            <button class="btn secondary" id="btnGateSignOut" style="color:#fff;background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.2);">Trocar Conta / Sair</button>
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <input type="text" id="gateGuardianName" placeholder="Nome do Responsável (para cadastro)" />
            <input type="email" id="gateEmail" placeholder="E-mail do Responsável" />
            <input type="password" id="gatePassword" placeholder="Senha (mínimo 6 caracteres)" />
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn" id="btnGateSignIn" style="flex:1;">Entrar</button>
              <button class="btn success" id="btnGateSignUp" style="flex:1;">Criar Conta</button>
            </div>
            ${!configured ? '<small style="color:#fca5a5;">Configure SUPABASE_ANON_KEY em dist/js/config.js para ativar login na nuvem.</small>' : ''}
            <button class="btn secondary" id="btnEnterGuardianLocal" style="color:#cbd5e1;background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);margin-top:4px;">
              Entrar no Modo Local (sem nuvem)
            </button>
          </div>
        `}
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
      `}
    `;

    document.getElementById('tabLoginStudent').onclick = () => { loginTab = 'student'; renderLoginGate(); };
    document.getElementById('tabLoginGuardian').onclick = () => { loginTab = 'guardian'; renderLoginGate(); };

    document.querySelectorAll('[data-login-student]').forEach((btn) => {
      btn.onclick = () => {
        family.activeStudentId = btn.getAttribute('data-login-student');
        selectedGrade = getStudent().currentGrade;
        saveFamily(false);
        enterApp('student', 'rotina');
      };
    });

    const setGateMsg = (m) => { const el = document.getElementById('gateMsg'); if (el) el.textContent = m; };
    const btnDirect = document.getElementById('btnEnterGuardianDirect');
    if (btnDirect) btnDirect.onclick = async () => {
      await pullStudentsFromCloud();
      enterApp('guardian', 'responsavel');
    };
    const btnGateSignOut = document.getElementById('btnGateSignOut');
    if (btnGateSignOut) btnGateSignOut.onclick = () => { Cloud.signOut(); renderLoginGate(); };
    const btnLocal = document.getElementById('btnEnterGuardianLocal');
    if (btnLocal) btnLocal.onclick = () => enterApp('guardian', 'responsavel');

    const btnIn = document.getElementById('btnGateSignIn');
    if (btnIn) btnIn.onclick = async () => {
      const email = document.getElementById('gateEmail').value.trim();
      const pass = document.getElementById('gatePassword').value;
      if (!email || !pass) return setGateMsg('Informe e-mail e senha.');
      setGateMsg('Conectando...');
      const res = await Cloud.signIn(email, pass);
      if (res.error) return setGateMsg(res.error);
      await pullStudentsFromCloud();
      enterApp('guardian', 'responsavel');
    };
    const btnUp = document.getElementById('btnGateSignUp');
    if (btnUp) btnUp.onclick = async () => {
      const email = document.getElementById('gateEmail').value.trim();
      const pass = document.getElementById('gatePassword').value;
      const name = document.getElementById('gateGuardianName').value.trim();
      if (!email || pass.length < 6) return setGateMsg('Informe um e-mail válido e senha com 6+ caracteres.');
      setGateMsg('Criando conta do responsável...');
      const res = await Cloud.signUp(email, pass, name);
      if (res.error) return setGateMsg(res.error);
      if (res.needsEmailConfirm) return setGateMsg('Conta criada! Confirme o e-mail enviado pelo Supabase e clique em Entrar.');
      await pullStudentsFromCloud();
      enterApp('guardian', 'responsavel');
    };
  }

  // ==================== HEADER & NAV ====================
  function renderHeader() {
    const stu = getStudent();
    const rank = getRank(stu.xp);
    const wrap = document.getElementById('headerAvatarWrap');
    if (wrap) wrap.innerHTML = renderAvatarHtml(stu);
    document.getElementById('headerStudentName').textContent = `${stu.studentName} • ${stu.currentGrade}º Ano`;
    document.getElementById('headerRank').textContent = `${rank.badge} ${rank.name}`;
    document.getElementById('headerXp').textContent = `⭐ ${stu.xp} XP`;
    document.getElementById('headerStreak').textContent = `🔥 ${stu.streakDays}d`;
    document.getElementById('headerTimerBtn').textContent = `${timerRunning ? '⏸️' : '⏱️'} ${formatTime(stu.studySecondsToday)}`;
  }

  function setView(view) {
    activeView = view;
    closeDrawer();
    document.querySelectorAll('[data-view]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-view') === view);
    });
    render();
  }

  // ==================== VIEWS ====================
  function renderRotina() {
    const stu = getStudent();
    const doneCount = stu.routine.filter((r) => r.done).length;
    const pct = stu.routine.length ? Math.round((doneCount / stu.routine.length) * 100) : 0;
    const rank = getRank(stu.xp);
    const nextRank = Data.RANKS.find((r) => r.minXp > stu.xp);

    return `
      <div class="grid-2">
        <div class="card">
          <h2>📅 Missões &amp; Rotina de Hoje — ${escapeHtml(stu.studentName)}</h2>
          <p class="muted">Conclua cada bloco no horário combinado para manter sua ofensiva e evoluir na Ordem Jedi.</p>
          <div style="margin:12px 0 16px;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:700;margin-bottom:6px;">
              <span>Progresso do dia</span><span>${doneCount}/${stu.routine.length} (${pct}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
          ${stu.routine.map((item) => `
            <div class="routine-item ${item.done ? 'done' : ''}">
              <div style="display:flex;gap:12px;align-items:center;">
                <span class="routine-time">${escapeHtml(item.time)}</span>
                <div>
                  <strong>${escapeHtml(item.subject)}</strong> <small class="muted">(${item.duration} min)</small>
                  <div class="muted">${escapeHtml(item.focus)}</div>
                </div>
              </div>
              <button class="btn sm ${item.done ? 'success' : 'secondary'}" data-toggle-routine="${item.id}">
                ${item.done ? '✓ Feito' : 'Concluir'}
              </button>
            </div>
          `).join('')}
        </div>

        <div>
          <div class="card">
            <h3>⏱️ Cronômetro de Foco</h3>
            <p class="muted">A cada 5 minutos focado você ganha +10 XP automaticamente.</p>
            <div style="font-size:2.2rem;font-weight:800;color:var(--primary);margin:8px 0;">
              ${formatTime(stu.studySecondsToday)}
            </div>
            <button class="btn ${timerRunning ? 'warning' : 'success'}" id="btnMainTimer">
              ${timerRunning ? '⏸️ Pausar Cronômetro' : '▶️ Iniciar Treino de Foco'}
            </button>
          </div>

          <div class="card">
            <h3>⚔️ Jornada Padawan &amp; Meta CPM-PE</h3>
            <p><strong>${rank.badge} ${rank.name}</strong> — ${stu.xp} XP acumulado</p>
            <p class="muted">${nextRank ? `Faltam <strong>${nextRank.minXp - stu.xp} XP</strong> para alcançar <strong>${nextRank.badge} ${nextRank.name}</strong>.` : 'Você alcançou o posto máximo de Mestre Jedi CPM!'}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <button class="btn sm" data-jump="tabuada">⚔️ Arena da Tabuada</button>
              <button class="btn sm secondary" data-jump="cpm">🎖️ Conselho CPM-PE</button>
              <button class="btn sm secondary" data-jump="perfil">🌟 Perfil Padawan</button>
            </div>
          </div>

          <div class="card">
            <h3>📝 Caderno de Erros (${stu.errorNotebook.length})</h3>
            ${stu.errorNotebook.length === 0
              ? '<p class="muted">Nenhum erro pendente! Que a Força esteja com seus estudos.</p>'
              : stu.errorNotebook.slice(-3).reverse().map((e) => `
                  <div style="padding:8px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
                    <strong>${escapeHtml(e.subject)}:</strong> ${escapeHtml(e.stem.slice(0, 90))}...
                    <div class="muted">💡 ${escapeHtml(e.explanation)}</div>
                  </div>
                `).join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderPerfil() {
    const stu = getStudent();
    const rank = getRank(stu.xp);
    const nextRank = Data.RANKS.find((r) => r.minXp > stu.xp);
    const rankPct = nextRank ? Math.min(100, Math.round(((stu.xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)) : 100;
    const masteredCount = Object.values(stu.skillScores).filter((v) => v >= Config.MASTERY_UNLOCK_SCORE).length;
    const medalsCount = Object.keys(stu.tabuadaMedals || {}).length;
    const lastSim = stu.simuladoHistory[stu.simuladoHistory.length - 1];

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      const xpDay = (stu.studyDaysMap && stu.studyDaysMap[key]) || 0;
      days.push({ label, xpDay });
    }

    const subjects = ['Matemática', 'Português', 'Ciências', 'História', 'Geografia'];
    const subjStats = subjects.map((subj) => {
      const list = Data.SKILLS.filter((s) => s.subject === subj);
      const avg = list.length ? Math.round(list.reduce((sum, s) => sum + (stu.skillScores[s.id] || 0), 0) / list.length) : 0;
      return { subj, avg };
    });

    return `
      <div class="profile-hero">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          ${renderAvatarHtml(stu, 'lg')}
          <div>
            <h2 style="margin:0;">${escapeHtml(stu.studentName)}</h2>
            <div style="opacity:0.95;font-size:0.95rem;">${stu.currentGrade}º Ano EF • ${rank.badge} <strong>${rank.name}</strong></div>
            <div style="margin-top:8px;width:260px;max-width:100%;">
              <div class="progress-bar" style="background:rgba(255,255,255,0.24);"><div class="progress-fill" style="width:${rankPct}%;background:${rank.saber};"></div></div>
              <small style="opacity:0.92;">${nextRank ? `${stu.xp} / ${nextRank.minXp} XP para ${nextRank.name}` : 'Nível Máximo Atingido!'}</small>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <label class="btn warning sm" style="cursor:pointer;">
            📷 Trocar Foto
            <input type="file" id="profilePhotoInput" accept="image/*" hidden />
          </label>
          ${stu.photoDataUrl ? '<button class="btn secondary sm" id="btnRemovePhoto">Remover Foto</button>' : ''}
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:16px;">
        <div class="kpi-tile"><strong>${stu.xp}</strong><small>XP Total</small></div>
        <div class="kpi-tile"><strong>${stu.streakDays}d</strong><small>Ofensiva</small></div>
        <div class="kpi-tile"><strong>${masteredCount}</strong><small>Habilidades 80+</small></div>
        <div class="kpi-tile"><strong>${medalsCount}</strong><small>Medalhas Tabuada</small></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>🔥 Constância dos Últimos 7 Dias</h3>
          <p class="muted">Cada dia estudado acende sua barra de disciplina Jedi.</p>
          <div class="heatmap-row">
            ${days.map((d) => `
              <div class="heatmap-cell ${d.xpDay > 0 ? 'hit' : ''}">
                <div>${escapeHtml(d.label)}</div>
                <small>${d.xpDay > 0 ? `+${d.xpDay}` : '—'}</small>
              </div>
            `).join('')}
          </div>
          ${lastSim ? `
            <div class="feedback-box ${lastSim.eliminated ? 'err' : 'ok'}" style="margin-top:14px;">
              <strong>Último Simulado CPM-PE:</strong> PT ${lastSim.pt.toFixed(1)} | MAT ${lastSim.mat.toFixed(1)} | <strong>MEI ${lastSim.mei.toFixed(2)}</strong>
            </div>
          ` : ''}
        </div>

        <div class="card">
          <h3>📊 Desempenho por Disciplina</h3>
          ${subjStats.map((st) => `
            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;margin-bottom:4px;">
                <span>${escapeHtml(st.subj)}</span><span>${st.avg}%</span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${st.avg}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTrilhas() {
    if (activeSkillSession) return renderSkillPractice();
    const stu = getStudent();

    const pills = Data.GRADES_CATALOG.map((g) => {
      const unlocked = isGradeUnlocked(g.grade, stu);
      const isReview = g.grade < stu.currentGrade;
      const isCurrent = g.grade === stu.currentGrade;
      return `<button class="grade-pill ${selectedGrade === g.grade ? 'active' : ''} ${isReview ? 'review' : ''} ${unlocked ? '' : 'locked'}" data-select-grade="${g.grade}">
        ${unlocked ? (isReview ? '↺ ' : (isCurrent ? '★ ' : '')) : '🔒 '}${g.label}
      </button>`;
    }).join('');

    const gradeInfo = Data.GRADES_CATALOG.find((g) => g.grade === selectedGrade) || Data.GRADES_CATALOG[3];
    const skills = Data.SKILLS.filter((s) => s.grade === selectedGrade);
    const gradeUnlocked = isGradeUnlocked(selectedGrade, stu);
    const isReviewGrade = selectedGrade < stu.currentGrade;

    return `
      <div class="card">
        <h2>📚 Holocron de Estudos (1º ao 9º Ano)</h2>
        <p class="muted"><strong>Anos anteriores (1º ao ${stu.currentGrade}º)</strong> ficam sempre livres para revisão (↺). Os anos seguintes desbloqueiam conforme o domínio (80+).</p>
        <div class="grade-pills">${pills}</div>
        <p><strong>${gradeInfo.stage} — ${gradeInfo.label}</strong> ${isReviewGrade ? '<span class="badge-rank">↺ Revisão livre</span>' : ''}<br /><span class="muted">${gradeInfo.subjects.join(' • ')}</span></p>
      </div>

      ${!gradeUnlocked ? `
        <div class="card"><h3>🔒 Nível bloqueado</h3><p class="muted">Domine as habilidades do ${stu.unlockedMaxGrade}º ano ou libere no Painel do Responsável.</p></div>
      ` : `
        <div class="grid-3">
          ${skills.length === 0 ? `<div class="card" style="grid-column:1/-1;"><h3>Trilha do ${selectedGrade}º Ano pronta para a Etapa 2.3</h3><p class="muted">Na próxima etapa vamos expandir a Biblioteca Extensa de Assuntos e questões do 1º ao 9º ano.</p></div>` : skills.map((s) => {
            const score = stu.skillScores[s.id] || 0;
            const unlocked = isSkillUnlocked(s, stu);
            return `
              <div class="skill-card ${unlocked ? '' : 'locked'}">
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;color:var(--primary);">
                    <span>${escapeHtml(s.subject)} • ${escapeHtml(s.code)}</span><span>${score}/100</span>
                  </div>
                  <h3 style="margin:6px 0;">${unlocked ? '' : '🔒 '}${escapeHtml(s.title)}</h3>
                  <p class="muted" style="margin:0 0 10px;">${escapeHtml(s.summary)}</p>
                  <div class="progress-bar"><div class="progress-fill" style="width:${score}%"></div></div>
                </div>
                <button class="btn sm ${unlocked ? '' : 'secondary'}" data-start-skill="${s.id}" ${unlocked ? '' : 'disabled'}>
                  ${unlocked ? (isReviewGrade ? '↺ Revisar' : (score >= 80 ? '⭐ Revisar' : '▶️ Praticar')) : 'Domine a anterior (80+)'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderSkillPractice() {
    const stu = getStudent();
    const s = activeSkillSession.skill;
    const q = activeSkillSession.currentQ;
    const score = stu.skillScores[s.id] || 0;
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <button class="btn sm secondary" id="btnExitSkill">← Voltar às Trilhas</button>
          <strong>${escapeHtml(s.subject)} • ${escapeHtml(s.title)}</strong>
          <span class="metric-chip">Domínio: ${score}/100</span>
        </div>
        <details style="background:var(--surface-soft);padding:10px 14px;border-radius:12px;margin-bottom:14px;">
          <summary style="cursor:pointer;font-weight:700;color:var(--primary);">💡 Aprenda com um exemplo</summary>
          <p style="margin:8px 0 0;">${escapeHtml(s.example)}</p>
        </details>
        <h3>${escapeHtml(q.stem)}</h3>
        ${q.options.map((opt, idx) => {
          let cls = 'option-btn';
          if (activeSkillSession.answered) {
            if (idx === q.correctIndex) cls += ' correct';
            else if (idx === activeSkillSession.chosen) cls += ' wrong';
          }
          return `<button class="${cls}" data-answer-skill="${idx}" ${activeSkillSession.answered ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`;
        }).join('')}
        ${activeSkillSession.answered ? `
          <div class="feedback-box ${activeSkillSession.chosen === q.correctIndex ? 'ok' : 'err'}">
            <strong>${activeSkillSession.chosen === q.correctIndex ? '✅ Excelente, Padawan! +20 XP' : '❌ Quase lá! Veja o passo a passo:'}</strong>
            <p style="margin:6px 0 0;">${escapeHtml(q.explanation)}</p>
          </div>
          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn" id="btnNextSkillQ">Próxima Questão →</button>
            <button class="btn secondary" data-ask-tutor="${escapeHtml(q.stem)}">🤖 Pedir ajuda ao Mestre Tutor IA</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderTabuada() {
    const stu = getStudent();
    if (!activeTabuada) {
      const medalsCount = Object.keys(stu.tabuadaMedals || {}).length;
      return `
        <div class="card">
          <h2>⚔️ Arena da Tabuada (Treino de Cálculo Rápido)</h2>
          <p class="muted">Complete 10 contas rápidas. Acerte <strong>9 ou 10</strong> em até <strong>90 segundos</strong> para conquistar a medalha Jedi desta folha!</p>
          <p><strong>Medalhas conquistadas:</strong> 🏅 ${medalsCount}</p>
          <div class="grid-2" style="margin-top:14px;">
            <div>
              <label><strong>Operação</strong></label>
              <select id="tabOp">
                <option value="mul">Multiplicação (×)</option>
                <option value="div">Divisão (÷)</option>
                <option value="add">Adição (+)</option>
                <option value="sub">Subtração (−)</option>
                <option value="mix">Misto (× e ÷)</option>
              </select>
            </div>
            <div>
              <label><strong>Tabuada</strong></label>
              <select id="tabNum">
                <option value="0">Aleatória (2 a 9)</option>
                ${[2,3,4,5,6,7,8,9,10].map((n) => `<option value="${n}" ${n === 7 ? 'selected' : ''}>Tabuada do ${n} ${stu.tabuadaMedals['mul-' + n] ? '🏅' : ''}</option>`).join('')}
              </select>
            </div>
          </div>
          <button class="btn success" id="btnStartTabuada" style="margin-top:14px;">▶️ Iniciar Treino Rápido (10 contas)</button>
        </div>
      `;
    }
    if (activeTabuada.finished) {
      const passed = activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90;
      return `
        <div class="card">
          <h2>${passed ? '🏅 Folha Dominada, Padawan!' : '💪 Bom treino! Vamos tentar mais rápido'}</h2>
          <p><strong>Acertos:</strong> ${activeTabuada.correct} / ${activeTabuada.items.length} &nbsp;|&nbsp; <strong>Tempo:</strong> ${activeTabuada.elapsed}s</p>
          <p class="muted">${passed ? 'Meta batida (≥ 9/10 em ≤ 90s) — +40 XP!' : 'Meta: acertar 9 ou 10 em até 90 segundos.'}</p>
          <button class="btn" id="btnResetTabuada">Escolher outra folha</button>
        </div>
      `;
    }
    const item = activeTabuada.items[activeTabuada.index];
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong>Cálculo Rápido • Conta ${activeTabuada.index + 1} de ${activeTabuada.items.length}</strong>
          <span class="metric-chip">Acertos: ${activeTabuada.correct}</span>
        </div>
        <div style="font-size:2.4rem;font-weight:800;text-align:center;margin:20px 0;color:var(--primary);">${escapeHtml(item.prompt)}</div>
        <div style="max-width:260px;margin:0 auto;display:flex;gap:8px;">
          <input type="number" id="tabAnswerInput" placeholder="Resposta" autofocus />
          <button class="btn success" id="btnSubmitTabuada">OK</button>
        </div>
        ${activeTabuada.lastFeedback ? `<div class="feedback-box ${activeTabuada.lastOk ? 'ok' : 'err'}" style="max-width:420px;margin:14px auto 0;">${escapeHtml(activeTabuada.lastFeedback)}</div>` : ''}
      </div>
    `;
  }

  function renderCpm() {
    if (activeSimulado) return renderSimuladoView();
    const stu = getStudent();
    const last = stu.simuladoHistory[stu.simuladoHistory.length - 1];
    return `
      <div class="card">
        <h2>🎖️ Conselho CPM-PE — Preparatório 6º Ano</h2>
        <p class="muted">Padrão oficial IAUPE: <strong>20 questões</strong> (10 Português + 10 Matemática, A–E), 3 horas, nota eliminatória abaixo de <strong>4,0</strong> e <strong>Português como 1º critério de desempate</strong>.</p>
        <button class="btn success" id="btnStartSimulado" style="margin-top:8px;">📝 Iniciar Simulado Oficial CPM-PE (20 questões)</button>
        ${last ? `<div class="feedback-box ${last.eliminated ? 'err' : 'ok'}" style="margin-top:14px;"><strong>Último Simulado:</strong> PT ${last.pt.toFixed(1)} | MAT ${last.mat.toFixed(1)} | <strong>MEI ${last.mei.toFixed(2)}</strong></div>` : ''}
      </div>
      <div class="grid-2">
        <div class="card"><h3>📘 Anexo A — Língua Portuguesa</h3><ul style="padding-left:18px;margin:0;font-size:0.9rem;">${Data.CPM_ANEXO_A_6ANO.portugues.map((t) => `<li style="margin-bottom:6px;">${escapeHtml(t)}</li>`).join('')}</ul></div>
        <div class="card"><h3>📐 Anexo A — Matemática</h3><ul style="padding-left:18px;margin:0;font-size:0.9rem;">${Data.CPM_ANEXO_A_6ANO.matematica.map((t) => `<li style="margin-bottom:6px;">${escapeHtml(t)}</li>`).join('')}</ul></div>
      </div>
    `;
  }

  function renderSimuladoView() {
    if (activeSimulado.finished) {
      const r = activeSimulado.result;
      return `
        <div class="card">
          <h2>📊 Resultado do Simulado CPM-PE</h2>
          <div class="grid-3" style="margin:14px 0;">
            <div class="card" style="margin:0;"><strong>Português (NPP)</strong><div style="font-size:1.8rem;font-weight:800;">${r.pt.toFixed(1)}</div></div>
            <div class="card" style="margin:0;"><strong>Matemática (NPM)</strong><div style="font-size:1.8rem;font-weight:800;">${r.mat.toFixed(1)}</div></div>
            <div class="card" style="margin:0;"><strong>Média (MEI)</strong><div style="font-size:1.8rem;font-weight:800;color:var(--primary);">${r.mei.toFixed(2)}</div></div>
          </div>
          <div class="feedback-box ${r.eliminated ? 'err' : 'ok'}">${r.eliminated ? '⚠️ Nota abaixo de 4,0 em uma das matérias elimina no edital. Vamos reforçar!' : '🎉 Aprovado no corte mínimo! +100 XP!'}</div>
          <button class="btn" id="btnCloseSimulado" style="margin-top:14px;">Voltar</button>
        </div>
      `;
    }
    const q = activeSimulado.questions[activeSimulado.index];
    const chosen = activeSimulado.answers[activeSimulado.index];
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <strong>Simulado CPM-PE • Questão ${activeSimulado.index + 1}/20 (${q.subject})</strong>
          <span class="metric-chip">${activeSimulado.answers.filter((a) => a !== null).length}/20 marcadas</span>
        </div>
        <h3>${escapeHtml(q.stem)}</h3>
        ${q.options.map((opt, idx) => `<button class="option-btn ${chosen === idx ? 'selected' : ''}" data-sim-answer="${idx}">${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`).join('')}
        <div style="display:flex;justify-content:space-between;margin-top:14px;">
          <button class="btn secondary" id="btnSimPrev" ${activeSimulado.index === 0 ? 'disabled' : ''}>← Anterior</button>
          ${activeSimulado.index < 19 ? '<button class="btn" id="btnSimNext">Próxima →</button>' : '<button class="btn success" id="btnSimFinish">✅ Entregar Prova</button>'}
        </div>
      </div>
    `;
  }

  function renderCatecismo() {
    const stu = getStudent();
    return `
      <div class="card"><h2>✝️ Ensino Religioso — Catecismo da Igreja Católica</h2><p class="muted">Baseado no Compêndio oficial do Catecismo (Vatican.va).</p></div>
      ${Data.CATECHISM_LESSONS.map((l) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;"><small style="font-weight:700;color:var(--purple);">${escapeHtml(l.part)} • nº ${l.num}</small>${stu.catechismDone[l.id] ? '<span class="badge-rank">✓ Concluída</span>' : ''}</div>
          <h3 style="margin:6px 0;">${escapeHtml(l.question)}</h3>
          <p><strong>Em linguagem simples:</strong> ${escapeHtml(l.kidText)}</p>
          <p class="muted">🙏 ${escapeHtml(l.prayer)}</p>
          <strong>Quiz:</strong> ${escapeHtml(l.quiz.stem)}
          <div style="margin-top:8px;">${l.quiz.options.map((opt, idx) => `<button class="option-btn" data-cat-quiz="${l.id}:${idx}">${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`).join('')}</div>
        </div>
      `).join('')}
    `;
  }

  function renderBiblioteca() {
    const stu = getStudent();
    if (activeReader) {
      const book = activeReader.book;
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <button class="btn sm secondary" id="btnCloseReader">← Voltar</button>
            <strong>${escapeHtml(book.title)}</strong>
            <span class="metric-chip">Pág. ${activeReader.page + 1}/${book.pages.length}</span>
          </div>
          <div class="reader-page">${escapeHtml(book.pages[activeReader.page] || '')}</div>
          <div style="display:flex;justify-content:space-between;">
            <button class="btn secondary" id="btnReaderPrev" ${activeReader.page === 0 ? 'disabled' : ''}>← Anterior</button>
            ${activeReader.page < book.pages.length - 1 ? '<button class="btn" id="btnReaderNext">Próxima →</button>' : '<button class="btn success" id="btnReaderFinish">⭐ Concluir (+30 XP)</button>'}
          </div>
        </div>
      `;
    }
    const allBooks = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])];
    return `
      <div class="card">
        <h2>📖 Arquivos de Leitura (Livros &amp; HQs)</h2>
        <div class="grid-3" style="margin-top:12px;">
          ${allBooks.map((b) => `
            <div class="skill-card">
              <div><small style="font-weight:700;color:var(--primary);">${escapeHtml(b.type)} • ${escapeHtml(b.grade)}</small><h3 style="margin:6px 0;">${escapeHtml(b.title)}</h3><p class="muted" style="margin:0;">${escapeHtml(b.author)}</p></div>
              <button class="btn sm" data-open-book="${b.id}">📖 Ler Agora</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <h2>🎬 Sala de Vídeo Curada (YouTube Interno)</h2>
        <div class="grid-2" style="margin-top:12px;">
          ${stu.videos.map((v) => `
            <div class="card" style="margin:0;">
              <strong>${escapeHtml(v.title)}</strong><div class="muted" style="margin-bottom:8px;">${escapeHtml(v.subject)} • ${v.grade}º Ano</div>
              ${v.youtubeId ? `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?rel=0" allowfullscreen loading="lazy" title="${escapeHtml(v.title)}"></iframe></div>` : `<p class="muted">${escapeHtml(v.note || '')}</p>`}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTutor() {
    const stu = getStudent();
    const ready = Cloud.isConfigured() && Boolean(Cloud.getSession());
    return `
      <div class="card">
        <h2>🤖 Mestre Tutor IA (Gemini)</h2>
        <p class="muted">Status: <strong>${ready ? '🟢 Conectado ao Gemini' : '🟡 Entre como Responsável na tela inicial (com SUPABASE_ANON_KEY preenchida) para ativar o Gemini ao vivo'}</strong></p>
        <div style="max-height:360px;overflow-y:auto;padding:12px;background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;margin:12px 0;">
          ${stu.tutorMessages.map((m) => `<div style="margin-bottom:10px;text-align:${m.role === 'user' ? 'right' : 'left'};"><div style="display:inline-block;max-width:85%;padding:10px 14px;border-radius:14px;background:${m.role === 'user' ? 'var(--primary)' : 'var(--surface)'};color:${m.role === 'user' ? '#fff' : 'var(--text)'};border:1px solid var(--border);text-align:left;white-space:pre-wrap;">${escapeHtml(m.text)}</div></div>`).join('')}
        </div>
        <div style="display:flex;gap:8px;">
          <input type="text" id="tutorInput" placeholder="Ex.: Como faço para calcular 3/4 de 20?" />
          <button class="btn" id="btnSendTutor">Enviar</button>
        </div>
      </div>
    `;
  }

  function renderResponsavel() {
    // Se o usuário entrou como Aluno e o Responsável definiu um PIN próprio, exige o PIN. Sem PIN padrão 1234!
    if (activeRole !== 'guardian' && family.guardianPin && !guardianPinPassed) {
      return `
        <div class="card" style="max-width:440px;margin:0 auto;">
          <h2>🛡️ Área Protegida do Responsável</h2>
          <p class="muted">Digite o PIN definido pelo responsável (ou clique em "Trocar Usuário" para entrar com e-mail e senha do responsável).</p>
          <input type="password" id="pinInput" placeholder="Seu PIN do responsável" style="margin:10px 0;" />
          <div style="display:flex;gap:8px;">
            <button class="btn" id="btnUnlockGuardian">Desbloquear</button>
            <button class="btn secondary" id="btnGoLoginFromPin">Ir para Tela de Login</button>
          </div>
        </div>
      `;
    }

    const stu = getStudent();
    const session = Cloud.getSession();
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h2>🛡️ Painel do Responsável</h2>
          <span class="metric-chip">${session && session.user ? `🟢 Nuvem: ${escapeHtml(session.user.email)}` : '🟡 Modo Local'}</span>
        </div>
        <p class="muted">Gerenciando aluno ativo: <strong>${escapeHtml(stu.studentName)} (${stu.currentGrade}º Ano)</strong></p>

        <div class="grid-2" style="margin-top:12px;">
          <div><label><strong>Nome do Aluno</strong></label><input type="text" id="cfgName" value="${escapeHtml(stu.studentName)}" /></div>
          <div><label><strong>Avatar Padrão (se sem foto)</strong></label><select id="cfgAvatar">${Data.AVATARS.map((av) => `<option value="${av}" ${av === stu.avatar ? 'selected' : ''}>${av}</option>`).join('')}</select></div>
          <div><label><strong>Ano Atual (anos anteriores livres p/ revisão)</strong></label><input type="number" id="cfgCurGrade" min="1" max="9" value="${stu.currentGrade}" /></div>
          <div><label><strong>Ano Máximo Liberado (1 a 9)</strong></label><input type="number" id="cfgMaxGrade" min="1" max="9" value="${stu.unlockedMaxGrade}" /></div>
        </div>
        <button class="btn success sm" id="btnSaveProfile" style="margin-top:12px;">Salvar Perfil do Aluno</button>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>➕ Criar / Gerenciar Perfis de Alunos</h3>
          <input type="text" id="newStuName" placeholder="Nome do novo aluno" style="margin-bottom:8px;" />
          <div class="grid-2" style="margin-bottom:8px;">
            <input type="number" id="newStuGrade" min="1" max="9" value="4" />
            <select id="newStuAvatar">${Data.AVATARS.map((av) => `<option value="${av}">${av}</option>`).join('')}</select>
          </div>
          <button class="btn sm" id="btnCreateStudent">+ Criar Perfil Padawan</button>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px;">
            ${family.students.map((s) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--border);border-radius:10px;">
                <span style="display:flex;align-items:center;gap:8px;">${renderAvatarHtml(s)} <strong>${escapeHtml(s.studentName)}</strong> (${s.currentGrade}º)</span>
                <div style="display:flex;gap:6px;">
                  <button class="btn sm secondary" data-pick-student="${s.localId}">Usar</button>
                  ${family.students.length > 1 ? `<button class="btn sm danger" data-del-student="${s.localId}">Excluir</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <h3>🔑 PIN Opcional do Responsável</h3>
          <p class="muted">Atualmente: <strong>${family.guardianPin ? 'PIN ativo (protege quando o aluno está logado)' : 'Sem PIN (acesso livre sem senha padrão)'}</strong>.</p>
          <div style="display:flex;gap:8px;margin-bottom:8px;">
            <input type="password" id="newPinInput" placeholder="Defina seu PIN (ou deixe vazio para remover)" />
            <button class="btn sm" id="btnChangePin">Salvar PIN</button>
          </div>
          <hr style="border:0;border-top:1px solid var(--border);margin:14px 0;" />
          <h3>🎬 Cadastrar Vídeo do YouTube</h3>
          <input type="text" id="vidTitle" placeholder="Título da aula" style="margin-bottom:8px;" />
          <input type="text" id="vidSubject" placeholder="Matéria (ex.: Matemática)" style="margin-bottom:8px;" />
          <input type="text" id="vidUrl" placeholder="Link do YouTube ou ID" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddVideo">+ Adicionar Vídeo</button>
        </div>
      </div>

      <div class="card">
        <h3>📅 Rotina por Disciplina — ${escapeHtml(stu.studentName)}</h3>
        <div class="grid-3" style="margin-bottom:8px;">
          <input type="time" id="rtTime" value="16:00" />
          <input type="number" id="rtDur" min="5" max="120" value="20" placeholder="Minutos" />
          <input type="text" id="rtSubject" placeholder="Disciplina (ex.: Ciências)" />
        </div>
        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <input type="text" id="rtFocus" placeholder="Objetivo do bloco (ex.: revisão + exercícios)" />
          <button class="btn sm" id="btnAddRoutine">+ Adicionar</button>
        </div>
        ${stu.routine.map((r) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
            <span><strong>${escapeHtml(r.time)}</strong> — ${escapeHtml(r.subject)} (${r.duration}m) • <span class="muted">${escapeHtml(r.focus)}</span></span>
            <button class="btn sm danger" data-del-routine="${r.id}">✕</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function extractYoutubeId(input) {
    const clean = String(input || '').trim();
    const match = clean.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
    return match ? match[1] : (clean.length === 11 ? clean : '');
  }

  async function handleTutorSend(prefill) {
    const stu = getStudent();
    const input = document.getElementById('tutorInput');
    const text = (prefill ?? (input ? input.value : '')).trim();
    if (!text) return;
    stu.tutorMessages.push({ role: 'user', text });
    if (input) input.value = '';
    saveFamily(true);
    render();

    const res = await Cloud.askTutor(text, stu.currentGrade, 'Geral');
    if (res.offline) {
      stu.tutorMessages.push({ role: 'ai', text: 'Modo local ativo: quebre o problema em partes pequenas e tente passo a passo. Quando preencher SUPABASE_ANON_KEY em dist/js/config.js e entrar como Responsável, o Mestre Tutor Gemini responde ao vivo!' });
    } else if (res.error) {
      stu.tutorMessages.push({ role: 'ai', text: res.error });
    } else {
      stu.tutorMessages.push({ role: 'ai', text: res.reply || 'Sem resposta no momento.' });
    }
    saveFamily(true);
    render();
  }

  function render() {
    renderHeader();
    const root = document.getElementById('appContent');
    if (activeView === 'rotina') root.innerHTML = renderRotina();
    else if (activeView === 'perfil') root.innerHTML = renderPerfil();
    else if (activeView === 'trilhas') root.innerHTML = renderTrilhas();
    else if (activeView === 'tabuada') root.innerHTML = renderTabuada();
    else if (activeView === 'cpm') root.innerHTML = renderCpm();
    else if (activeView === 'catecismo') root.innerHTML = renderCatecismo();
    else if (activeView === 'biblioteca') root.innerHTML = renderBiblioteca();
    else if (activeView === 'tutor') root.innerHTML = renderTutor();
    else if (activeView === 'responsavel') root.innerHTML = renderResponsavel();
    bindViewEvents();
  }

  function nextQuestionForSkill(skill) {
    if (skill.parametric) return MathGen.generateSkillQuestion(skill.id);
    const pool = Data.STATIC_QUESTIONS[skill.id] || [];
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : MathGen.generateSkillQuestion(skill.id);
  }

  function bindViewEvents() {
    const stu = getStudent();

    // Foto de Perfil
    const photoInput = document.getElementById('profilePhotoInput');
    if (photoInput) photoInput.onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      compressPhotoFile(file, (dataUrl) => {
        stu.photoDataUrl = dataUrl;
        saveFamily(true);
        render();
      });
    };
    const btnRemovePhoto = document.getElementById('btnRemovePhoto');
    if (btnRemovePhoto) btnRemovePhoto.onclick = () => { stu.photoDataUrl = ''; saveFamily(true); render(); };

    document.querySelectorAll('[data-toggle-routine]').forEach((btn) => {
      btn.onclick = () => {
        const item = stu.routine.find((r) => r.id === btn.getAttribute('data-toggle-routine'));
        if (item) { item.done = !item.done; if (item.done) addXp(25); saveFamily(true); render(); }
      };
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => { btn.onclick = () => setView(btn.getAttribute('data-jump')); });
    const btnMainTimer = document.getElementById('btnMainTimer');
    if (btnMainTimer) btnMainTimer.onclick = () => { toggleTimer(); render(); };

    document.querySelectorAll('[data-select-grade]').forEach((btn) => { btn.onclick = () => { selectedGrade = Number(btn.getAttribute('data-select-grade')); render(); }; });
    document.querySelectorAll('[data-start-skill]').forEach((btn) => {
      btn.onclick = () => {
        const skill = Data.SKILLS.find((s) => s.id === btn.getAttribute('data-start-skill'));
        if (!skill) return;
        activeSkillSession = { skill, currentQ: nextQuestionForSkill(skill), answered: false, chosen: null };
        render();
      };
    });
    const btnExitSkill = document.getElementById('btnExitSkill');
    if (btnExitSkill) btnExitSkill.onclick = () => { activeSkillSession = null; render(); };

    document.querySelectorAll('[data-answer-skill]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-answer-skill'));
        activeSkillSession.answered = true;
        activeSkillSession.chosen = idx;
        const skillId = activeSkillSession.skill.id;
        const prev = stu.skillScores[skillId] || 0;
        if (idx === activeSkillSession.currentQ.correctIndex) {
          stu.skillScores[skillId] = Math.min(100, prev + 20);
          addXp(20);
        } else {
          stu.skillScores[skillId] = Math.max(0, prev - 5);
          stu.errorNotebook.push({ subject: activeSkillSession.skill.subject, stem: activeSkillSession.currentQ.stem, explanation: activeSkillSession.currentQ.explanation, at: new Date().toISOString() });
        }
        saveFamily(true);
        render();
      };
    });
    const btnNextSkillQ = document.getElementById('btnNextSkillQ');
    if (btnNextSkillQ) btnNextSkillQ.onclick = () => { activeSkillSession.currentQ = nextQuestionForSkill(activeSkillSession.skill); activeSkillSession.answered = false; activeSkillSession.chosen = null; render(); };

    document.querySelectorAll('[data-ask-tutor]').forEach((btn) => {
      btn.onclick = () => { setView('tutor'); handleTutorSend(`Pode me explicar passo a passo esta questão? "${btn.getAttribute('data-ask-tutor')}"`); };
    });

    // Tabuada
    const btnStartTabuada = document.getElementById('btnStartTabuada');
    if (btnStartTabuada) btnStartTabuada.onclick = () => {
      const op = document.getElementById('tabOp').value;
      const num = Number(document.getElementById('tabNum').value);
      activeTabuada = { op, num, items: MathGen.generateTabuadaSheet(op, num, 10), index: 0, correct: 0, startedAt: Date.now(), finished: false, elapsed: 0, lastFeedback: '', lastOk: true };
      render();
    };
    const submitTab = () => {
      const inp = document.getElementById('tabAnswerInput');
      if (!inp || !inp.value.trim()) return;
      const item = activeTabuada.items[activeTabuada.index];
      if (Number(inp.value) === item.answer) { activeTabuada.correct++; activeTabuada.lastOk = true; activeTabuada.lastFeedback = '✅ Certinho!'; }
      else { activeTabuada.lastOk = false; activeTabuada.lastFeedback = `❌ Resposta certa: ${item.answer}. ${item.hint}`; }
      activeTabuada.index++;
      if (activeTabuada.index >= activeTabuada.items.length) {
        activeTabuada.finished = true;
        activeTabuada.elapsed = Math.max(1, Math.round((Date.now() - activeTabuada.startedAt) / 1000));
        if (activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90) { stu.tabuadaMedals[`${activeTabuada.op}-${activeTabuada.num}`] = true; addXp(40); }
        else addXp(15);
        saveFamily(true);
      }
      render();
    };
    const btnSubmitTabuada = document.getElementById('btnSubmitTabuada');
    if (btnSubmitTabuada) btnSubmitTabuada.onclick = submitTab;
    const tabAnswerInput = document.getElementById('tabAnswerInput');
    if (tabAnswerInput) tabAnswerInput.onkeydown = (e) => { if (e.key === 'Enter') submitTab(); };
    const btnResetTabuada = document.getElementById('btnResetTabuada');
    if (btnResetTabuada) btnResetTabuada.onclick = () => { activeTabuada = null; render(); };

    // Simulado CPM-PE
    const btnStartSimulado = document.getElementById('btnStartSimulado');
    if (btnStartSimulado) btnStartSimulado.onclick = () => {
      activeSimulado = {
        questions: [...Data.CPM_SIMULADO_PT.map((q) => ({ ...q, subject: 'Português' })), ...Data.CPM_SIMULADO_MAT.map((q) => ({ ...q, subject: 'Matemática' }))],
        answers: Array(20).fill(null), index: 0, finished: false, result: null
      };
      render();
    };
    document.querySelectorAll('[data-sim-answer]').forEach((btn) => { btn.onclick = () => { activeSimulado.answers[activeSimulado.index] = Number(btn.getAttribute('data-sim-answer')); render(); }; });
    const btnSimPrev = document.getElementById('btnSimPrev'); if (btnSimPrev) btnSimPrev.onclick = () => { activeSimulado.index--; render(); };
    const btnSimNext = document.getElementById('btnSimNext'); if (btnSimNext) btnSimNext.onclick = () => { activeSimulado.index++; render(); };
    const btnSimFinish = document.getElementById('btnSimFinish');
    if (btnSimFinish) btnSimFinish.onclick = () => {
      let pt = 0, mat = 0;
      activeSimulado.questions.forEach((q, i) => { if (activeSimulado.answers[i] === q.correctIndex) { if (q.subject === 'Português') pt++; else mat++; } });
      const result = { pt, mat, mei: (pt + mat) / 2, eliminated: pt < 4 || mat < 4, date: new Date().toISOString() };
      activeSimulado.finished = true; activeSimulado.result = result;
      stu.simuladoHistory.push(result); addXp(result.eliminated ? 40 : 100); saveFamily(true); render();
    };
    const btnCloseSimulado = document.getElementById('btnCloseSimulado'); if (btnCloseSimulado) btnCloseSimulado.onclick = () => { activeSimulado = null; render(); };

    // Catecismo & Biblioteca & Tutor
    document.querySelectorAll('[data-cat-quiz]').forEach((btn) => {
      btn.onclick = () => {
        const [id, idx] = btn.getAttribute('data-cat-quiz').split(':');
        const l = Data.CATECHISM_LESSONS.find((x) => x.id === id);
        if (l && Number(idx) === l.quiz.correctIndex) { stu.catechismDone[id] = true; addXp(25); alert('Muito bem! +25 XP.'); saveFamily(true); render(); }
        else alert('Releia a explicação e tente de novo.');
      };
    });
    document.querySelectorAll('[data-open-book]').forEach((btn) => {
      btn.onclick = () => { const b = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])].find((x) => x.id === btn.getAttribute('data-open-book')); if (b) { activeReader = { book: b, page: 0 }; render(); } };
    });
    const btnCloseReader = document.getElementById('btnCloseReader'); if (btnCloseReader) btnCloseReader.onclick = () => { activeReader = null; render(); };
    const btnReaderPrev = document.getElementById('btnReaderPrev'); if (btnReaderPrev) btnReaderPrev.onclick = () => { activeReader.page--; render(); };
    const btnReaderNext = document.getElementById('btnReaderNext'); if (btnReaderNext) btnReaderNext.onclick = () => { activeReader.page++; render(); };
    const btnReaderFinish = document.getElementById('btnReaderFinish'); if (btnReaderFinish) btnReaderFinish.onclick = () => { stu.booksRead[activeReader.book.id] = true; addXp(30); activeReader = null; saveFamily(true); render(); };
    const btnSendTutor = document.getElementById('btnSendTutor'); if (btnSendTutor) btnSendTutor.onclick = () => handleTutorSend();
    const tutorInput = document.getElementById('tutorInput'); if (tutorInput) tutorInput.onkeydown = (e) => { if (e.key === 'Enter') handleTutorSend(); };

    // Responsável
    const btnUnlockGuardian = document.getElementById('btnUnlockGuardian');
    if (btnUnlockGuardian) btnUnlockGuardian.onclick = () => {
      if (document.getElementById('pinInput').value.trim() === family.guardianPin) { guardianPinPassed = true; render(); }
      else alert('PIN incorreto.');
    };
    const btnGoLoginFromPin = document.getElementById('btnGoLoginFromPin');
    if (btnGoLoginFromPin) btnGoLoginFromPin.onclick = () => { loginTab = 'guardian'; logoutToLoginGate(); };

    const btnSaveProfile = document.getElementById('btnSaveProfile');
    if (btnSaveProfile) btnSaveProfile.onclick = () => {
      stu.studentName = document.getElementById('cfgName').value.trim() || 'Padawan';
      stu.avatar = document.getElementById('cfgAvatar').value || '⚔️';
      stu.currentGrade = Math.max(1, Math.min(9, Number(document.getElementById('cfgCurGrade').value) || 4));
      stu.unlockedMaxGrade = Math.max(stu.currentGrade, Math.min(9, Number(document.getElementById('cfgMaxGrade').value) || stu.currentGrade));
      selectedGrade = stu.currentGrade;
      saveFamily(true); alert('Perfil atualizado!'); render();
    };
    const btnCreateStudent = document.getElementById('btnCreateStudent');
    if (btnCreateStudent) btnCreateStudent.onclick = () => {
      const name = document.getElementById('newStuName').value.trim();
      const grade = Math.max(1, Math.min(9, Number(document.getElementById('newStuGrade').value) || 4));
      const avatar = document.getElementById('newStuAvatar').value || '⚔️';
      if (!name) return alert('Informe o nome do aluno.');
      const novo = makeStudent(name, grade, avatar);
      family.students.push(novo); family.activeStudentId = novo.localId; selectedGrade = novo.currentGrade;
      saveFamily(true); alert(`Perfil "${name}" criado!`); render();
    };
    document.querySelectorAll('[data-pick-student]').forEach((btn) => {
      btn.onclick = () => { family.activeStudentId = btn.getAttribute('data-pick-student'); selectedGrade = getStudent().currentGrade; saveFamily(false); render(); };
    });
    document.querySelectorAll('[data-del-student]').forEach((btn) => {
      btn.onclick = async () => {
        if (family.students.length <= 1) return;
        const id = btn.getAttribute('data-del-student');
        const target = family.students.find((s) => s.localId === id);
        if (!target || !confirm(`Excluir ${target.studentName}?`)) return;
        if (target.cloudId) await Cloud.deleteStudent(target.cloudId);
        family.students = family.students.filter((s) => s.localId !== id);
        if (family.activeStudentId === id) family.activeStudentId = family.students[0].localId;
        saveFamily(false); render();
      };
    });
    const btnChangePin = document.getElementById('btnChangePin');
    if (btnChangePin) btnChangePin.onclick = () => {
      family.guardianPin = document.getElementById('newPinInput').value.trim();
      saveFamily(false);
      alert(family.guardianPin ? 'PIN salvo!' : 'PIN removido (acesso livre).');
      render();
    };
    const btnAddVideo = document.getElementById('btnAddVideo');
    if (btnAddVideo) btnAddVideo.onclick = () => {
      const title = document.getElementById('vidTitle').value.trim();
      const subject = document.getElementById('vidSubject').value.trim() || 'Reforço';
      const ytId = extractYoutubeId(document.getElementById('vidUrl').value);
      if (!title || !ytId) return alert('Informe título e link/ID do YouTube.');
      stu.videos.unshift({ id: `vid-${Date.now()}`, title, subject, grade: stu.currentGrade, youtubeId: ytId });
      saveFamily(true); alert('Vídeo adicionado!'); render();
    };
    const btnAddRoutine = document.getElementById('btnAddRoutine');
    if (btnAddRoutine) btnAddRoutine.onclick = () => {
      const time = document.getElementById('rtTime').value || '16:00';
      const duration = Math.max(5, Math.min(120, Number(document.getElementById('rtDur').value) || 20));
      const subject = document.getElementById('rtSubject').value.trim();
      const focus = document.getElementById('rtFocus').value.trim() || 'Bloco de estudo';
      if (!subject) return alert('Informe a disciplina.');
      stu.routine.push({ id: `r-${Date.now()}`, time, duration, subject, focus, done: false });
      stu.routine.sort((a, b) => a.time.localeCompare(b.time));
      saveFamily(true); render();
    };
    document.querySelectorAll('[data-del-routine]').forEach((btn) => {
      btn.onclick = () => { stu.routine = stu.routine.filter((r) => r.id !== btn.getAttribute('data-del-routine')); saveFamily(true); render(); };
    });
  }

  // Global bindings
  document.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => setView(btn.getAttribute('data-view'))));
  document.getElementById('headerTimerBtn').addEventListener('click', () => { toggleTimer(); render(); });
  document.getElementById('headerProfileBtn').addEventListener('click', () => setView('perfil'));
  document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);
  document.getElementById('btnSwitchAccount').addEventListener('click', logoutToLoginGate);
  document.getElementById('btnOpenDrawer').addEventListener('click', openDrawer);
  document.getElementById('btnCloseDrawer').addEventListener('click', closeDrawer);
  document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Salva versão sanitizada imediatamente para limpar qualquer rótulo antigo do localStorage
  saveFamily(false);
  applySavedTheme();
  renderShellVisibility();
  if (activeRole) render();
  else renderLoginGate();
})();
