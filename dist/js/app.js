// DominaEdu — Núcleo Etapa 2.3 (Mestre Yoda IA, Preparatório CPM-PE Completo: Aulas/Questões/Flashcards/Simulado, Dashboard estilo Jornada)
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
      nickname: name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'padawan',
      studentEmail: '',
      studentPassword: '',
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
      totalAnswered: 0,
      totalCorrect: 0,
      routine: JSON.parse(JSON.stringify(Data.DEFAULT_ROUTINE)),
      skillScores: {},
      cpmLessonsDone: {},
      flashcardsMastered: {},
      errorNotebook: [],
      tabuadaMedals: {},
      catechismDone: {},
      simuladoHistory: [],
      booksRead: {},
      videos: JSON.parse(JSON.stringify(Data.DEFAULT_VIDEOS)),
      customBooks: [],
      tutorMessages: [
        { role: 'ai', text: 'Saudações, jovem Padawan! Mestre Yoda eu sou. Sua dúvida de Matemática, Português, Tabuada, CPM-PE ou Catecismo mandar você pode — passo a passo juntos resolveremos!' }
      ]
    };
  }

  function sanitizeStudent(stu) {
    if (!stu) return stu;
    if (Array.isArray(stu.routine)) {
      stu.routine.forEach((r) => {
        if (typeof r.subject === 'string' && /kumon/i.test(r.subject)) r.subject = 'Arena da Tabuada';
        if (typeof r.focus === 'string' && /kumon/i.test(r.focus)) r.focus = '1 folha de cálculo rápido + revisão dos erros';
      });
    }
    if (typeof stu.photoDataUrl !== 'string') stu.photoDataUrl = '';
    if (!stu.nickname) stu.nickname = (stu.studentName || 'padawan').toLowerCase().replace(/[^a-z0-9]/g, '') || 'padawan';
    if (typeof stu.studentEmail !== 'string') stu.studentEmail = '';
    if (typeof stu.studentPassword !== 'string') stu.studentPassword = '';
    if (!stu.studyDaysMap) stu.studyDaysMap = {};
    if (!stu.cpmLessonsDone) stu.cpmLessonsDone = {};
    if (!stu.flashcardsMastered) stu.flashcardsMastered = {};
    if (!Number.isFinite(stu.totalAnswered)) stu.totalAnswered = 0;
    if (!Number.isFinite(stu.totalCorrect)) stu.totalCorrect = 0;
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
          fam = { guardianPin: '', guardianName: 'Responsável', activeStudentId: migrated.localId, students: [migrated] };
        }
      }
    } catch (_) {}

    if (!fam) {
      const first = makeStudent('Padawan', 4, '⚔️');
      fam = { guardianPin: '', guardianName: 'Responsável', activeStudentId: first.localId, students: [first] };
    }
    if (fam.guardianPin === '1234') fam.guardianPin = '';
    fam.students = fam.students.map(sanitizeStudent);
    return fam;
  }

  let family = loadFamily();
  let activeRole = sessionStorage.getItem(ROLE_KEY) || '';
  let loginTab = 'student';
  let recoverySession = Cloud.consumeRecoveryFromHash();
  if (recoverySession) { activeRole = ''; loginTab = 'guardian'; }
  let activeView = 'rotina';
  let selectedGrade = getStudent().currentGrade;
  let timerRunning = false;
  let timerInterval = null;
  let guardianPinPassed = false;
  let syncTimer = null;

  // Sub-estados do Preparatório CPM-PE
  let guardianAuthMode = 'signin'; // 'signin' | 'signup'
  let librarySubTab = 'assuntos'; // 'assuntos' | 'livros' | 'videos'
  let libGradeFilter = 'Todos';
  let libSubjFilter = 'Todas';
  let libSearchQuery = '';
  let catPartFilter = 'Todas';
  let catShowPrayers = false;
  let cpmSubTab = 'aulas'; // 'aulas' | 'questoes' | 'flashcards' | 'simulado'
  let cpmFilterSubj = 'Todas';
  let cpmQuestionIdx = 0;
  let cpmQuestionAnswered = false;
  let cpmQuestionChosen = null;
  let flashcardIdx = 0;
  let flashcardFlipped = false;

  let activeSkillSession = null;
  let activeTabuada = null;
  let activeSimulado = null;
  let activeReader = null;

  function applySavedTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'galaxy';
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
          cloudId: row.id, localId: snap.localId || row.id, studentName: row.student_name,
          avatar: row.avatar || '⚔️', currentGrade: row.current_grade, unlockedMaxGrade: row.unlocked_max_grade,
          xp: row.xp, streakDays: row.streak_days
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
    for (const r of Data.RANKS) { if (xp >= r.minXp) current = r; }
    return current;
  }
  function formatTime(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function escapeHtml(str) {
    return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function renderAvatarHtml(stu, sizeClass = '') {
    if (stu && stu.photoDataUrl) return `<img src="${stu.photoDataUrl}" alt="${escapeHtml(stu.studentName)}" class="avatar-circle ${sizeClass}" />`;
    return `<span class="avatar-circle ${sizeClass}">${escapeHtml((stu && stu.avatar) || '⚔️')}</span>`;
  }
  function compressPhotoFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240, canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d'), minSide = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
        callback(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function isGradeUnlocked(grade, stu) { return grade <= stu.currentGrade || grade <= stu.unlockedMaxGrade; }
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
      clearInterval(timerInterval); timerInterval = null; saveFamily(true);
    }
    renderHeader();
  }

  function closeDrawer() { document.getElementById('sidebar').classList.remove('open'); document.getElementById('drawerBackdrop').classList.remove('open'); }
  function openDrawer() { document.getElementById('sidebar').classList.add('open'); document.getElementById('drawerBackdrop').classList.add('open'); }

  function enterApp(role, initialView) {
    activeRole = role;
    sessionStorage.setItem(ROLE_KEY, role);
    if (role === 'guardian') guardianPinPassed = true;
    activeView = initialView || (role === 'guardian' ? 'responsavel' : 'rotina');
    renderShellVisibility();
    setView(activeView);
  }
  function logoutToLoginGate() {
    activeRole = ''; guardianPinPassed = false;
    sessionStorage.removeItem(ROLE_KEY);
    closeDrawer(); renderShellVisibility(); renderLoginGate();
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

    let body = '';
    if (loginTab === 'student') {
      body = `
        <h2 style="margin:0 0 6px;">Acesso do Aluno (Padawan)</h2>
        <p style="margin:0 0 12px;color:#94a3b8;font-size:0.88rem;">Digite seu <strong>nickname</strong> (ou e-mail cadastrado pelo responsável) e sua senha para entrar.</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input type="text" id="stuLoginUser" placeholder="Nickname ou e-mail do aluno (ex.: ${escapeHtml(family.students[0].nickname)})" />
          <input type="password" id="stuLoginPass" placeholder="Senha do aluno (deixe vazio se ainda não definiu)" />
          <button class="btn success" id="btnStuLoginSubmit">⚔️ Entrar como Padawan</button>
        </div>
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
        <p style="margin:12px 0 0;color:#94a3b8;font-size:0.82rem;">
          Esqueceu a senha? Peça ao responsável para gerar uma nova no <strong>Painel do Responsável</strong>.
        </p>
      `;
    } else if (recoverySession) {
      body = `
        <h2 style="margin:0 0 8px;">🔑 Definir Nova Senha</h2>
        <p style="margin:0 0 10px;color:#94a3b8;font-size:0.86rem;">Digite sua nova senha de responsável (mínimo 6 caracteres).</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input type="password" id="gateNewPass" placeholder="Nova senha" />
          <input type="password" id="gateNewPassConfirm" placeholder="Confirme a nova senha" />
          <button class="btn success" id="btnSaveNewPass">Salvar Nova Senha</button>
        </div>
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
      `;
    } else if (session && session.user) {
      body = `
        <h2 style="margin:0 0 6px;">Acesso do Responsável</h2>
        <p style="margin:0 0 14px;color:#94a3b8;font-size:0.88rem;">Conectado na nuvem como <strong>${escapeHtml(session.user.email)}</strong>.</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button class="btn success" id="btnEnterGuardianDirect">🛡️ Entrar no Painel do Responsável</button>
          <button class="btn secondary" id="btnGateSignOut" style="color:#fff;background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.2);">Trocar Conta / Sair</button>
        </div>
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
      `;
    } else if (guardianAuthMode === 'signup') {
      body = `
        <h2 style="margin:0 0 6px;">Criar Conta do Responsável</h2>
        <p style="margin:0 0 12px;color:#94a3b8;font-size:0.88rem;">A confirmação vai para o e-mail do responsável. Depois você cria e gerencia o perfil do aluno.</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input type="text" id="gateGuardianName" placeholder="Nome completo do Responsável" />
          <input type="email" id="gateEmail" placeholder="E-mail do Responsável" />
          <input type="password" id="gatePassword" placeholder="Crie uma senha (mínimo 6 caracteres)" />
          <button class="btn success" id="btnGateSignUp">Criar Conta</button>
          <button class="btn secondary" id="btnSwitchToSignIn" style="color:#7dd3fc;background:transparent;border-color:rgba(56,189,248,0.3);">Já tenho conta → Entrar</button>
        </div>
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
      `;
    } else {
      body = `
        <h2 style="margin:0 0 6px;">Entrar como Responsável</h2>
        <p style="margin:0 0 12px;color:#94a3b8;font-size:0.88rem;">Use seu e-mail e senha para gerenciar a rotina, alunos e ativar o Mestre Yoda IA.</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input type="email" id="gateEmail" placeholder="E-mail do Responsável" />
          <input type="password" id="gatePassword" placeholder="Senha" />
          <button class="btn" id="btnGateSignIn">Entrar</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn secondary" id="btnSwitchToSignUp" style="flex:1;color:#34d399;background:transparent;border-color:rgba(52,211,153,0.35);">Criar Conta</button>
            <button class="btn secondary" id="btnForgotPass" style="flex:1;color:#7dd3fc;background:transparent;border-color:rgba(56,189,248,0.3);">🔑 Esqueci minha senha</button>
          </div>
          ${!configured ? '<small style="color:#fca5a5;">Configure SUPABASE_ANON_KEY em dist/js/config.js para ativar a nuvem.</small>' : ''}
          <button class="btn secondary" id="btnEnterGuardianLocal" style="color:#cbd5e1;background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);margin-top:2px;">Entrar no Modo Local (sem nuvem)</button>
        </div>
        <div id="gateMsg" style="margin-top:10px;font-size:0.86rem;color:#fde047;"></div>
      `;
    }

    root.innerHTML = `
      <div class="loginTabs">
        <button class="loginTabBtn ${loginTab === 'student' ? 'active' : ''}" id="tabLoginStudent">✨ Sou Aluno (Padawan)</button>
        <button class="loginTabBtn ${loginTab === 'guardian' ? 'active' : ''}" id="tabLoginGuardian">🛡️ Sou Responsável</button>
      </div>
      ${body}
    `;

    const setGateMsg = (m) => { const el = document.getElementById('gateMsg'); if (el) el.textContent = m; };
    document.getElementById('tabLoginStudent').onclick = () => { loginTab = 'student'; renderLoginGate(); };
    document.getElementById('tabLoginGuardian').onclick = () => { loginTab = 'guardian'; renderLoginGate(); };

    // Login do Aluno por Nickname ou E-mail + Senha
    const btnStuLogin = document.getElementById('btnStuLoginSubmit');
    if (btnStuLogin) {
      const doStuLogin = () => {
        const rawUser = (document.getElementById('stuLoginUser').value || '').trim().toLowerCase();
        const rawPass = (document.getElementById('stuLoginPass').value || '').trim();
        if (!rawUser) return setGateMsg('Digite seu nickname ou e-mail cadastrado pelo responsável.');
        const match = family.students.find((s) =>
          (s.nickname && s.nickname.toLowerCase() === rawUser) ||
          (s.studentEmail && s.studentEmail.toLowerCase() === rawUser) ||
          (s.studentName && s.studentName.toLowerCase() === rawUser)
        );
        if (!match) return setGateMsg('Aluno não encontrado neste dispositivo. Verifique o nickname ou peça ao responsável para cadastrar.');
        if (match.studentPassword && match.studentPassword !== rawPass) {
          return setGateMsg('Senha incorreta. Se esqueceu, peça ao responsável para gerar uma nova no Painel do Responsável.');
        }
        family.activeStudentId = match.localId;
        selectedGrade = match.currentGrade;
        saveFamily(false);
        enterApp('student', 'rotina');
      };
      btnStuLogin.onclick = doStuLogin;
      document.getElementById('stuLoginPass').onkeydown = (e) => { if (e.key === 'Enter') doStuLogin(); };
    }

    const btnToUp = document.getElementById('btnSwitchToSignUp');
    if (btnToUp) btnToUp.onclick = () => { guardianAuthMode = 'signup'; renderLoginGate(); };
    const btnToIn = document.getElementById('btnSwitchToSignIn');
    if (btnToIn) btnToIn.onclick = () => { guardianAuthMode = 'signin'; renderLoginGate(); };

    const btnDirect = document.getElementById('btnEnterGuardianDirect');
    if (btnDirect) btnDirect.onclick = async () => { await pullStudentsFromCloud(); enterApp('guardian', 'responsavel'); };
    const btnGateSignOut = document.getElementById('btnGateSignOut');
    if (btnGateSignOut) btnGateSignOut.onclick = () => { Cloud.signOut(); renderLoginGate(); };
    const btnLocal = document.getElementById('btnEnterGuardianLocal');
    if (btnLocal) btnLocal.onclick = () => enterApp('guardian', 'responsavel');

    const btnIn = document.getElementById('btnGateSignIn');
    if (btnIn) btnIn.onclick = async () => {
      const email = document.getElementById('gateEmail').value.trim(), pass = document.getElementById('gatePassword').value;
      if (!email || !pass) return setGateMsg('Informe e-mail e senha.');
      setGateMsg('Conectando...');
      const res = await Cloud.signIn(email, pass);
      if (res.error) return setGateMsg(res.error);
      await pullStudentsFromCloud(); enterApp('guardian', 'responsavel');
    };
    const btnUp = document.getElementById('btnGateSignUp');
    if (btnUp) btnUp.onclick = async () => {
      const name = document.getElementById('gateGuardianName').value.trim();
      const email = document.getElementById('gateEmail').value.trim();
      const pass = document.getElementById('gatePassword').value;
      if (!name) return setGateMsg('Informe o nome do responsável.');
      if (!email || pass.length < 6) return setGateMsg('Informe um e-mail válido e senha com 6+ caracteres.');
      setGateMsg('Criando conta do responsável...');
      const res = await Cloud.signUp(email, pass, name);
      if (res.error) return setGateMsg(res.error);
      if (res.needsEmailConfirm) {
        guardianAuthMode = 'signin';
        renderLoginGate();
        const el = document.getElementById('gateMsg');
        if (el) el.textContent = '✅ Conta criada! Confirme o e-mail enviado para o responsável e clique em Entrar.';
        return;
      }
      await pullStudentsFromCloud(); enterApp('guardian', 'responsavel');
    };
    const btnForgot = document.getElementById('btnForgotPass');
    if (btnForgot) btnForgot.onclick = async () => {
      const email = document.getElementById('gateEmail').value.trim();
      if (!email) return setGateMsg('Digite seu e-mail acima e clique novamente em "Esqueci minha senha".');
      setGateMsg('Enviando link de recuperação...');
      const res = await Cloud.requestPasswordReset(email);
      if (res.error) return setGateMsg(res.error);
      setGateMsg('✅ E-mail de recuperação enviado! Abra o link no seu e-mail para definir uma nova senha.');
    };
    const btnSaveNewPass = document.getElementById('btnSaveNewPass');
    if (btnSaveNewPass) btnSaveNewPass.onclick = async () => {
      const p1 = document.getElementById('gateNewPass').value, p2 = document.getElementById('gateNewPassConfirm').value;
      if (p1.length < 6) return setGateMsg('A nova senha deve ter pelo menos 6 caracteres.');
      if (p1 !== p2) return setGateMsg('As duas senhas não conferem.');
      setGateMsg('Atualizando senha...');
      const res = await Cloud.updatePassword(recoverySession.access_token, p1);
      if (res.error) return setGateMsg(res.error);
      recoverySession = null;
      alert('✅ Senha alterada com sucesso! Faça login com sua nova senha.');
      renderLoginGate();
    };
  }

  // ==================== HEADER & NAV ====================
  function renderHeader() {
    const stu = getStudent(), rank = getRank(stu.xp);
    const wrap = document.getElementById('headerAvatarWrap');
    if (wrap) wrap.innerHTML = renderAvatarHtml(stu);
    document.getElementById('headerStudentName').textContent = `${stu.studentName} • ${stu.currentGrade}º Ano`;
    document.getElementById('headerRank').textContent = `${rank.badge} ${rank.name}`;
    document.getElementById('headerXp').textContent = `⭐ ${stu.xp} XP`;
    document.getElementById('headerStreak').textContent = `🔥 ${stu.streakDays}d`;
    document.getElementById('headerTimerBtn').textContent = `${timerRunning ? '⏸️' : '⏱️'} ${formatTime(stu.studySecondsToday)}`;
  }

  function setView(view) {
    activeView = view; closeDrawer();
    document.querySelectorAll('[data-view]').forEach((el) => el.classList.toggle('active', el.getAttribute('data-view') === view));
    render();
  }

  // ==================== TELA HOJE (Estilo Jornada do Caçador) ====================
  function renderRotina() {
    const stu = getStudent();
    const rank = getRank(stu.xp);
    const nextRank = Data.RANKS.find((r) => r.minXp > stu.xp);
    const rankPct = nextRank ? Math.min(100, Math.round(((stu.xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)) : 100;
    const doneCount = stu.routine.filter((r) => r.done).length;
    const nextMission = stu.routine.find((r) => !r.done);
    const accPct = stu.totalAnswered > 0 ? Math.round((stu.totalCorrect / stu.totalAnswered) * 100) : 0;
    const medalsCount = Object.keys(stu.tabuadaMedals || {}).length;
    const cpmLessonsDone = Object.keys(stu.cpmLessonsDone || {}).length;
    const cpmPct = Math.round((cpmLessonsDone / (Data.CPM_LESSONS ? Data.CPM_LESSONS.length : 10)) * 100);

    const weekDays = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const letter = d.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase();
      weekDays.push({ letter, dayNum: d.getDate(), hit: Boolean(stu.studyDaysMap && stu.studyDaysMap[key] > 0), isToday: i === 0 });
    }

    return `
      <!-- Banner de Status estilo Jornada do Caçador -->
      <div class="status-banner">
        <div class="status-banner-top">
          <span class="status-pill">● ACADEMIA PADAWAN ATIVA</span>
          <span class="target-pill">🎖️ CPM-PE • 6º Ano</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <small style="color:#94a3b8;font-weight:700;letter-spacing:0.05em;">PATENTE ATUAL</small>
            <h2 style="margin:2px 0 0;font-size:1.55rem;">${rank.badge} ${rank.name}</h2>
          </div>
          <div style="text-align:right;">
            <small style="color:#94a3b8;font-weight:700;letter-spacing:0.05em;">EXPERIÊNCIA</small>
            <div style="font-size:1.45rem;font-weight:800;color:#38bdf8;">${stu.xp} XP</div>
          </div>
        </div>
        <div style="margin-top:12px;">
          <div class="progress-bar" style="background:rgba(255,255,255,0.16);height:9px;">
            <div class="progress-fill" style="width:${rankPct}%;background:linear-gradient(90deg,#38bdf8,#a855f7);"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#cbd5e1;margin-top:5px;">
            <span>${nextRank ? `${nextRank.minXp - stu.xp} XP para ${nextRank.name}` : 'Patente máxima conquistada!'}</span>
            <span>${cpmPct}% do edital CPM-PE estudado</span>
          </div>
        </div>
        <div class="status-stats-row">
          <div class="status-stat-box"><strong>${doneCount}/${stu.routine.length}</strong><small>Missões hoje</small></div>
          <div class="status-stat-box"><strong>${stu.streakDays}</strong><small>Dias seguidos</small></div>
          <div class="status-stat-box"><strong>${accPct}%</strong><small>Acertos</small></div>
          <div class="status-stat-box"><strong>${medalsCount}</strong><small>Medalhas</small></div>
        </div>
      </div>

      <!-- 3 Cards de Ação Rápida estilo Jornada -->
      <div class="grid-3" style="margin-bottom:16px;">
        <button class="action-card" data-jump="cpm">
          <span class="action-tag">⚡ PRÓXIMA AÇÃO DO DIA</span>
          <h3 style="margin:0 0 4px;font-size:1rem;">${nextMission ? escapeHtml(nextMission.subject) : 'Rotina de hoje concluída!'}</h3>
          <div class="muted">${nextMission ? `${escapeHtml(nextMission.time)} • ${escapeHtml(nextMission.focus)}` : 'Hora de revisar flashcards ou simulado CPM-PE →'}</div>
        </button>

        <button class="action-card" data-open-cpm="flashcards">
          <span class="action-tag">↻ REVISÃO RÁPIDA</span>
          <h3 style="margin:0 0 4px;font-size:1rem;">Flashcards &amp; Erros</h3>
          <div class="muted">${stu.errorNotebook.length} erro(s) no caderno • ${Data.CPM_FLASHCARDS.length} flashcards do edital</div>
        </button>

        <button class="action-card" data-open-cpm="questoes">
          <span class="action-tag">🎯 TREINO ATIVO</span>
          <h3 style="margin:0 0 4px;font-size:1rem;">Resolver Questões CPM-PE</h3>
          <div class="muted">Português e Matemática com explicação passo a passo</div>
        </button>
      </div>

      <!-- Card de Ofensiva Padawan -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <small style="font-weight:800;color:var(--warning);letter-spacing:0.04em;">🔥 OFENSIVA PADAWAN</small>
            <h3 style="margin:2px 0 0;">${stu.streakDays} dia(s) seguido(s)</h3>
          </div>
          <button class="btn sm secondary" data-jump="tutor">🟢 Falar com Mestre Yoda</button>
        </div>
        <div class="streak-circles">
          ${weekDays.map((d) => `
            <div class="streak-day">
              <span>${d.letter}</span>
              <div class="streak-dot ${d.hit ? 'hit' : ''} ${d.isToday ? 'today' : ''}">${d.hit ? '✓' : d.dayNum}</div>
            </div>
          `).join('')}
        </div>
        <div style="padding:10px 12px;border-left:3px solid var(--warning);background:var(--surface-soft);border-radius:8px;font-size:0.88rem;">
          <strong>"Não é sobre estudar sem falhar; é sobre sempre retornar à missão."</strong>
        </div>
      </div>

      <!-- Rotina por horário + Cronômetro -->
      <div class="grid-2">
        <div class="card">
          <h3>📅 Horário de Hoje — ${escapeHtml(stu.studentName)}</h3>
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

        <div class="card">
          <h3>⏱️ Cronômetro de Foco</h3>
          <p class="muted">A cada 5 minutos focado você ganha +10 XP automaticamente.</p>
          <div style="font-size:2.3rem;font-weight:800;color:var(--primary);margin:10px 0;">${formatTime(stu.studySecondsToday)}</div>
          <button class="btn ${timerRunning ? 'warning' : 'success'}" id="btnMainTimer">
            ${timerRunning ? '⏸️ Pausar Cronômetro' : '▶️ Iniciar Sessão de Foco'}
          </button>
          <hr style="border:0;border-top:1px solid var(--border);margin:16px 0;" />
          <h4>📝 Últimos erros para revisar (${stu.errorNotebook.length})</h4>
          ${stu.errorNotebook.length === 0
            ? '<p class="muted">Nenhum erro pendente!</p>'
            : stu.errorNotebook.slice(-2).reverse().map((e) => `<div style="font-size:0.86rem;margin-bottom:8px;"><strong>${escapeHtml(e.subject)}:</strong> ${escapeHtml(e.stem.slice(0, 80))}...<div class="muted">💡 ${escapeHtml(e.explanation)}</div></div>`).join('')}
        </div>
      </div>
    `;
  }

  // ==================== PREPARATÓRIO CPM-PE COMPLETO (Aulas + Questões + Flashcards + Simulado) ====================
  function renderCpm() {
    if (activeSimulado) return renderSimuladoView();
    const stu = getStudent();
    const lessonsDone = Object.keys(stu.cpmLessonsDone || {}).length;
    const totalLessons = Data.CPM_LESSONS.length;
    const fcDone = Object.keys(stu.flashcardsMastered || {}).length;

    let bodyHtml = '';
    if (cpmSubTab === 'aulas') {
      const list = Data.CPM_LESSONS.filter((l) => cpmFilterSubj === 'Todas' || l.subject === cpmFilterSubj);
      bodyHtml = `
        <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          ${['Todas', 'Português', 'Matemática'].map((s) => `<button class="grade-pill ${cpmFilterSubj === s ? 'active' : ''}" data-cpm-filter="${s}">${s}</button>`).join('')}
        </div>
        ${list.map((a) => {
          const done = Boolean(stu.cpmLessonsDone[a.id]);
          return `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="action-tag">${escapeHtml(a.subject)} • Edital CPM-PE</span>
                ${done ? '<span class="badge-rank">✓ Aula Estudada</span>' : ''}
              </div>
              <h3 style="margin:4px 0 6px;">${escapeHtml(a.topic)}</h3>
              <p class="muted" style="margin-top:0;">${escapeHtml(a.summary)}</p>
              <p>${escapeHtml(a.content)}</p>
              <div style="background:var(--surface-soft);padding:10px 12px;border-radius:10px;margin:10px 0;font-size:0.9rem;">
                <strong>💡 Exemplo fácil:</strong> ${escapeHtml(a.example)}
              </div>
              <div class="pegadinha-box"><strong>⚠️ Atenção na prova:</strong> ${escapeHtml(a.trap)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                <button class="btn sm ${done ? 'secondary' : 'success'}" data-done-cpm-lesson="${a.id}">${done ? '✓ Já concluída' : '✓ Marcar aula estudada (+20 XP)'}</button>
                <button class="btn sm secondary" data-ask-yoda="Mestre Yoda, me explique melhor o assunto '${a.topic}' para a prova do CPM-PE.">🟢 Tirar dúvida com Mestre Yoda</button>
              </div>
            </div>
          `;
        }).join('')}
      `;
    } else if (cpmSubTab === 'questoes') {
      const pool = [
        ...Data.CPM_SIMULADO_PT.map((q) => ({ ...q, subject: 'Português' })),
        ...Data.CPM_SIMULADO_MAT.map((q) => ({ ...q, subject: 'Matemática' }))
      ].filter((q) => cpmFilterSubj === 'Todas' || q.subject === cpmFilterSubj);
      const q = pool[cpmQuestionIdx % pool.length];
      bodyHtml = `
        <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          ${['Todas', 'Português', 'Matemática'].map((s) => `<button class="grade-pill ${cpmFilterSubj === s ? 'active' : ''}" data-cpm-filter="${s}">${s}</button>`).join('')}
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span class="action-tag">${escapeHtml(q.subject)} • Padrão IAUPE</span>
            <span class="muted">Questão ${(cpmQuestionIdx % pool.length) + 1} de ${pool.length}</span>
          </div>
          <h3>${escapeHtml(q.stem)}</h3>
          ${q.options.map((opt, idx) => {
            let cls = 'option-btn';
            if (cpmQuestionAnswered) {
              if (idx === q.correctIndex) cls += ' correct';
              else if (idx === cpmQuestionChosen) cls += ' wrong';
            }
            return `<button class="${cls}" data-cpm-q-ans="${idx}" ${cpmQuestionAnswered ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`;
          }).join('')}
          ${cpmQuestionAnswered ? `
            <div class="feedback-box ${cpmQuestionChosen === q.correctIndex ? 'ok' : 'err'}">
              <strong>${cpmQuestionChosen === q.correctIndex ? '✅ Certinho, Padawan! +20 XP' : '❌ Quase lá! Veja a explicação:'}</strong>
              <p style="margin:6px 0 0;">${escapeHtml(q.explanation)}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
              <button class="btn" id="btnNextCpmQ">Próxima Questão →</button>
              <button class="btn secondary" data-ask-yoda="Mestre Yoda, pode me explicar esta questão do CPM-PE? ${q.stem}">🟢 Perguntar ao Mestre Yoda</button>
            </div>
          ` : ''}
        </div>
      `;
    } else if (cpmSubTab === 'flashcards') {
      const pool = Data.CPM_FLASHCARDS.filter((f) => cpmFilterSubj === 'Todas' || f.subject === cpmFilterSubj);
      const card = pool[flashcardIdx % pool.length];
      const mastered = Boolean(stu.flashcardsMastered[card.id]);
      bodyHtml = `
        <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
          <div style="display:flex;gap:8px;">
            ${['Todas', 'Português', 'Matemática'].map((s) => `<button class="grade-pill ${cpmFilterSubj === s ? 'active' : ''}" data-cpm-filter="${s}">${s}</button>`).join('')}
          </div>
          <span class="muted">Dominados: <strong>${fcDone}/${Data.CPM_FLASHCARDS.length}</strong></span>
        </div>
        <div class="flashcard-box" id="btnFlipFlashcard">
          <span class="action-tag">${escapeHtml(card.subject)} • Cartão ${(flashcardIdx % pool.length) + 1}/${pool.length} ${mastered ? '✓' : ''}</span>
          <h3 style="margin:0;max-width:620px;">${escapeHtml(flashcardFlipped ? card.back : card.front)}</h3>
          <small class="muted">${flashcardFlipped ? 'Resposta revelada (toque para voltar à pergunta)' : '👆 Toque no cartão para virar e ver a resposta'}</small>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button class="btn secondary" id="btnPrevFc">← Anterior</button>
          <button class="btn success" id="btnMasterFc">✓ Já sei este (+10 XP)</button>
          <button class="btn" id="btnNextFc">Próximo →</button>
        </div>
      `;
    } else {
      const last = stu.simuladoHistory[stu.simuladoHistory.length - 1];
      bodyHtml = `
        <div class="card">
          <h3>📝 Simulado Oficial CPM-PE (6º Ano — Banca IAUPE)</h3>
          <p class="muted">20 questões objetivas (10 Português + 10 Matemática, alternativas A–E), 3 horas de prova, nota eliminatória abaixo de <strong>4,0</strong> em qualquer prova e <strong>Português como 1º critério de desempate</strong>.</p>
          <button class="btn success" id="btnStartSimulado" style="margin-top:8px;">🚀 Iniciar Simulado Completo (20 questões)</button>
          ${last ? `<div class="feedback-box ${last.eliminated ? 'err' : 'ok'}" style="margin-top:14px;"><strong>Último Simulado:</strong> Português ${last.pt.toFixed(1)} | Matemática ${last.mat.toFixed(1)} | <strong>MEI ${last.mei.toFixed(2)}</strong></div>` : ''}
        </div>
        <div class="grid-2">
          <div class="card"><h4>📘 Checklist Anexo A — Português</h4><ul style="padding-left:18px;margin:0;font-size:0.88rem;">${Data.CPM_ANEXO_A_6ANO.portugues.map((t) => `<li style="margin-bottom:5px;">${escapeHtml(t)}</li>`).join('')}</ul></div>
          <div class="card"><h4>📐 Checklist Anexo A — Matemática</h4><ul style="padding-left:18px;margin:0;font-size:0.88rem;">${Data.CPM_ANEXO_A_6ANO.matematica.map((t) => `<li style="margin-bottom:5px;">${escapeHtml(t)}</li>`).join('')}</ul></div>
        </div>
      `;
    }

    return `
      <div class="card" style="margin-bottom:14px;">
        <h2>🎖️ Preparatório CPM-PE (6º Ano — Linguagem Fácil)</h2>
        <p class="muted">Curso preparatório completo baseado no Edital oficial da PMPE: estude a teoria, fixe com flashcards, treine questões e teste no simulado!</p>
        <div style="margin-top:10px;">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700;margin-bottom:4px;">
            <span>Aulas do Edital concluídas</span><span>${lessonsDone}/${totalLessons}</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((lessonsDone / totalLessons) * 100)}%"></div></div>
        </div>
      </div>

      <div class="subtabs">
        <button class="subtab-btn ${cpmSubTab === 'aulas' ? 'active' : ''}" data-cpm-tab="aulas">📖 Aulas do Edital</button>
        <button class="subtab-btn ${cpmSubTab === 'questoes' ? 'active' : ''}" data-cpm-tab="questoes">🎯 Questões</button>
        <button class="subtab-btn ${cpmSubTab === 'flashcards' ? 'active' : ''}" data-cpm-tab="flashcards">🃏 Flashcards</button>
        <button class="subtab-btn ${cpmSubTab === 'simulado' ? 'active' : ''}" data-cpm-tab="simulado">📝 Simulado Oficial</button>
      </div>

      ${bodyHtml}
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
          <div class="feedback-box ${r.eliminated ? 'err' : 'ok'}">${r.eliminated ? '⚠️ Nota abaixo de 4,0 em uma das matérias elimina no edital. Vamos revisar nas Aulas e Flashcards!' : '🎉 Aprovado no corte mínimo! +100 XP!'}</div>
          <button class="btn" id="btnCloseSimulado" style="margin-top:14px;">Voltar ao Preparatório CPM-PE</button>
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

  // ==================== PERFIL, TRILHAS, TABUADA, CATECISMO, BIBLIOTECA, YODA, RESPONSÁVEL ====================
  function renderPerfil() {
    const stu = getStudent(), rank = getRank(stu.xp);
    const nextRank = Data.RANKS.find((r) => r.minXp > stu.xp);
    const rankPct = nextRank ? Math.min(100, Math.round(((stu.xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)) : 100;
    const masteredCount = Object.values(stu.skillScores).filter((v) => v >= Config.MASTERY_UNLOCK_SCORE).length;
    const medalsCount = Object.keys(stu.tabuadaMedals || {}).length;
    const accPct = stu.totalAnswered > 0 ? Math.round((stu.totalCorrect / stu.totalAnswered) * 100) : 0;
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
              <small style="opacity:0.92;">${nextRank ? `${stu.xp} / ${nextRank.minXp} XP para ${nextRank.name}` : 'Nível Máximo!'}</small>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <label class="btn warning sm" style="cursor:pointer;">📷 Trocar Foto<input type="file" id="profilePhotoInput" accept="image/*" hidden /></label>
          ${stu.photoDataUrl ? '<button class="btn secondary sm" id="btnRemovePhoto">Remover Foto</button>' : ''}
        </div>
      </div>
      <div class="grid-4" style="margin-bottom:16px;">
        <div class="kpi-tile"><strong>${stu.xp}</strong><small>XP Total</small></div>
        <div class="kpi-tile"><strong>${accPct}%</strong><small>Acertos</small></div>
        <div class="kpi-tile"><strong>${masteredCount}</strong><small>Habilidades 80+</small></div>
        <div class="kpi-tile"><strong>${medalsCount}</strong><small>Medalhas Tabuada</small></div>
      </div>
      <div class="card">
        <h3>🎮 Meu Nickname &amp; Minha Senha de Acesso</h3>
        <p class="muted">Escolha seu nickname estilo jogo e sua senha para entrar na tela de Aluno.</p>
        <div class="grid-2" style="margin-bottom:10px;">
          <div><label><strong>Nickname (usuário)</strong></label><input type="text" id="selfNickname" value="${escapeHtml(stu.nickname || '')}" placeholder="ex.: padawan_star" /></div>
          <div><label><strong>Minha Senha</strong></label><input type="password" id="selfPassword" value="${escapeHtml(stu.studentPassword || '')}" placeholder="Digite uma senha fácil de lembrar" /></div>
        </div>
        <button class="btn sm success" id="btnSaveSelfCreds">Salvar Nickname e Senha</button>
      </div>
      <div class="card">
        <h3>📊 Desempenho por Disciplina</h3>
        ${subjStats.map((st) => `<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;margin-bottom:4px;"><span>${escapeHtml(st.subj)}</span><span>${st.avg}%</span></div><div class="progress-bar"><div class="progress-fill" style="width:${st.avg}%"></div></div></div>`).join('')}
      </div>
    `;
  }

  function renderTrilhas() {
    if (activeSkillSession) return renderSkillPractice();
    const stu = getStudent();
    const pills = Data.GRADES_CATALOG.map((g) => {
      const unlocked = isGradeUnlocked(g.grade, stu), isReview = g.grade < stu.currentGrade, isCurrent = g.grade === stu.currentGrade;
      return `<button class="grade-pill ${selectedGrade === g.grade ? 'active' : ''} ${isReview ? 'review' : ''} ${unlocked ? '' : 'locked'}" data-select-grade="${g.grade}">${unlocked ? (isReview ? '↺ ' : (isCurrent ? '★ ' : '')) : '🔒 '}${g.label}</button>`;
    }).join('');
    const gradeInfo = Data.GRADES_CATALOG.find((g) => g.grade === selectedGrade) || Data.GRADES_CATALOG[3];
    const skills = Data.SKILLS.filter((s) => s.grade === selectedGrade);
    const gradeUnlocked = isGradeUnlocked(selectedGrade, stu), isReviewGrade = selectedGrade < stu.currentGrade;

    return `
      <div class="card">
        <h2>📚 Trilhas Escolares (1º ao 9º Ano)</h2>
        <p class="muted"><strong>Anos anteriores (1º ao ${stu.currentGrade}º)</strong> ficam sempre livres para revisão (↺).</p>
        <div class="grade-pills">${pills}</div>
        <p><strong>${gradeInfo.stage} — ${gradeInfo.label}</strong> ${isReviewGrade ? '<span class="badge-rank">↺ Revisão livre</span>' : ''}<br /><span class="muted">${gradeInfo.subjects.join(' • ')}</span></p>
      </div>
      ${!gradeUnlocked ? `<div class="card"><h3>🔒 Nível bloqueado</h3><p class="muted">Domine as habilidades do ${stu.unlockedMaxGrade}º ano ou libere no Painel do Responsável.</p></div>` : `
        <div class="grid-3">
          ${skills.length === 0 ? `<div class="card" style="grid-column:1/-1;"><h3>Trilha do ${selectedGrade}º Ano pronta para expansão</h3><p class="muted">Na próxima etapa vamos ampliar as aulas e exercícios de todos os anos.</p></div>` : skills.map((s) => {
            const score = stu.skillScores[s.id] || 0, unlocked = isSkillUnlocked(s, stu);
            return `<div class="skill-card ${unlocked ? '' : 'locked'}"><div><div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;color:var(--primary);"><span>${escapeHtml(s.subject)} • ${escapeHtml(s.code)}</span><span>${score}/100</span></div><h3 style="margin:6px 0;">${unlocked ? '' : '🔒 '}${escapeHtml(s.title)}</h3><p class="muted" style="margin:0 0 10px;">${escapeHtml(s.summary)}</p><div class="progress-bar"><div class="progress-fill" style="width:${score}%"></div></div></div><button class="btn sm ${unlocked ? '' : 'secondary'}" data-start-skill="${s.id}" ${unlocked ? '' : 'disabled'}>${unlocked ? (isReviewGrade ? '↺ Revisar' : '▶️ Praticar') : 'Domine a anterior (80+)'}</button></div>`;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderSkillPractice() {
    const stu = getStudent(), s = activeSkillSession.skill, q = activeSkillSession.currentQ, score = stu.skillScores[s.id] || 0;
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
          if (activeSkillSession.answered) { if (idx === q.correctIndex) cls += ' correct'; else if (idx === activeSkillSession.chosen) cls += ' wrong'; }
          return `<button class="${cls}" data-answer-skill="${idx}" ${activeSkillSession.answered ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`;
        }).join('')}
        ${activeSkillSession.answered ? `
          <div class="feedback-box ${activeSkillSession.chosen === q.correctIndex ? 'ok' : 'err'}">
            <strong>${activeSkillSession.chosen === q.correctIndex ? '✅ Excelente, Padawan! +20 XP' : '❌ Quase lá! Veja o passo a passo:'}</strong>
            <p style="margin:6px 0 0;">${escapeHtml(q.explanation)}</p>
          </div>
          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn" id="btnNextSkillQ">Próxima Questão →</button>
            <button class="btn secondary" data-ask-yoda="Mestre Yoda, pode me explicar passo a passo esta questão? ${q.stem}">🟢 Perguntar ao Mestre Yoda</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderTabuada() {
    const stu = getStudent();
    if (!activeTabuada) {
      return `
        <div class="card">
          <h2>⚔️ Arena da Tabuada (Cálculo Rápido)</h2>
          <p class="muted">Complete 10 contas rápidas. Acerte <strong>9 ou 10</strong> em até <strong>90 segundos</strong> para ganhar a medalha!</p>
          <p><strong>Medalhas conquistadas:</strong> 🏅 ${Object.keys(stu.tabuadaMedals || {}).length}</p>
          <div class="grid-2" style="margin-top:14px;">
            <div><label><strong>Operação</strong></label><select id="tabOp"><option value="mul">Multiplicação (×)</option><option value="div">Divisão (÷)</option><option value="add">Adição (+)</option><option value="sub">Subtração (−)</option><option value="mix">Misto (× e ÷)</option></select></div>
            <div><label><strong>Tabuada</strong></label><select id="tabNum"><option value="0">Aleatória (2 a 9)</option>${[2,3,4,5,6,7,8,9,10].map((n) => `<option value="${n}" ${n === 7 ? 'selected' : ''}>Tabuada do ${n} ${stu.tabuadaMedals['mul-' + n] ? '🏅' : ''}</option>`).join('')}</select></div>
          </div>
          <button class="btn success" id="btnStartTabuada" style="margin-top:14px;">▶️ Iniciar Treino Rápido</button>
        </div>
      `;
    }
    if (activeTabuada.finished) {
      const passed = activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90;
      return `<div class="card"><h2>${passed ? '🏅 Folha Dominada, Padawan!' : '💪 Bom treino!'}</h2><p><strong>Acertos:</strong> ${activeTabuada.correct}/${activeTabuada.items.length} | <strong>Tempo:</strong> ${activeTabuada.elapsed}s</p><button class="btn" id="btnResetTabuada">Escolher outra folha</button></div>`;
    }
    const item = activeTabuada.items[activeTabuada.index];
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;"><strong>Conta ${activeTabuada.index + 1}/${activeTabuada.items.length}</strong><span class="metric-chip">Acertos: ${activeTabuada.correct}</span></div>
        <div style="font-size:2.4rem;font-weight:800;text-align:center;margin:20px 0;color:var(--primary);">${escapeHtml(item.prompt)}</div>
        <div style="max-width:260px;margin:0 auto;display:flex;gap:8px;"><input type="number" id="tabAnswerInput" placeholder="Resposta" autofocus /><button class="btn success" id="btnSubmitTabuada">OK</button></div>
        ${activeTabuada.lastFeedback ? `<div class="feedback-box ${activeTabuada.lastOk ? 'ok' : 'err'}" style="max-width:420px;margin:14px auto 0;">${escapeHtml(activeTabuada.lastFeedback)}</div>` : ''}
      </div>
    `;
  }

  function renderCatecismo() {
    const stu = getStudent();
    const Cat = window.DominaCatechism || { PARTS: ['Todas'], LESSONS: Data.CATECHISM_LESSONS, PRAYERS: [] };
    const doneCount = Object.keys(stu.catechismDone || {}).length;
    const lessons = Cat.LESSONS.filter((l) => catPartFilter === 'Todas' || l.part === catPartFilter);
    return `
      <div class="card">
        <h2>✝️ Ensino Religioso — Compêndio do Catecismo da Igreja Católica</h2>
        <p class="muted">Trilha completa nas 4 Partes oficiais do Compêndio (Vatican.va) em linguagem acessível para o Ensino Fundamental.</p>
        <div style="margin:10px 0;">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700;margin-bottom:4px;">
            <span>Lições concluídas</span><span>${doneCount}/${Cat.LESSONS.length}</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((doneCount / Cat.LESSONS.length) * 100)}%"></div></div>
        </div>
        <div class="subtabs" style="margin:12px 0 0;">
          <button class="subtab-btn ${!catShowPrayers ? 'active' : ''}" id="btnCatLessonsTab">📖 Lições do Catecismo</button>
          <button class="subtab-btn ${catShowPrayers ? 'active' : ''}" id="btnCatPrayersTab">🙏 Caderno de Orações Comuns</button>
        </div>
      </div>

      ${catShowPrayers ? `
        <div class="grid-2">
          ${Cat.PRAYERS.map((p) => `
            <div class="card" style="margin:0;">
              <h3>🙏 ${escapeHtml(p.title)}</h3>
              <p style="line-height:1.7;">${escapeHtml(p.text)}</p>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="grade-pills">
          ${Cat.PARTS.map((pt) => `<button class="grade-pill ${catPartFilter === pt ? 'active' : ''}" data-cat-part="${escapeHtml(pt)}">${escapeHtml(pt)}</button>`).join('')}
        </div>
        ${lessons.map((l) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <small style="font-weight:700;color:var(--purple);">${escapeHtml(l.part)} • Compêndio nº ${l.num}</small>
              ${stu.catechismDone[l.id] ? '<span class="badge-rank">✓ Concluída</span>' : ''}
            </div>
            <h3 style="margin:6px 0;">${escapeHtml(l.question)}</h3>
            <p><strong>Em linguagem simples:</strong> ${escapeHtml(l.kidText)}</p>
            <details style="margin:6px 0;"><summary style="cursor:pointer;font-size:0.86rem;color:var(--muted);">Ver resumo oficial do Compêndio</summary><p class="muted" style="margin-top:6px;">${escapeHtml(l.official)}</p></details>
            <p style="background:var(--surface-soft);padding:9px 12px;border-radius:10px;font-size:0.9rem;">🙏 ${escapeHtml(l.prayer)}</p>
            <strong>Quiz:</strong> ${escapeHtml(l.quiz.stem)}
            <div style="margin-top:8px;">${l.quiz.options.map((opt, idx) => `<button class="option-btn" data-cat-quiz="${l.id}:${idx}">${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}</button>`).join('')}</div>
          </div>
        `).join('')}
      `}
    `;
  }

  function renderBiblioteca() {
    const stu = getStudent();
    if (activeReader) {
      const book = activeReader.book;
      return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;"><button class="btn sm secondary" id="btnCloseReader">← Voltar</button><strong>${escapeHtml(book.title)}</strong><span class="metric-chip">Pág. ${activeReader.page + 1}/${book.pages.length}</span></div><div class="reader-page">${escapeHtml(book.pages[activeReader.page] || '')}</div><div style="display:flex;justify-content:space-between;"><button class="btn secondary" id="btnReaderPrev" ${activeReader.page === 0 ? 'disabled' : ''}>← Anterior</button>${activeReader.page < book.pages.length - 1 ? '<button class="btn" id="btnReaderNext">Próxima →</button>' : '<button class="btn success" id="btnReaderFinish">⭐ Concluir (+30 XP)</button>'}</div></div>`;
    }

    const Lib = window.DominaSubjectsLibrary || { TOPICS: [] };
    const allBooks = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])];
    let body = '';

    if (librarySubTab === 'assuntos') {
      const qLower = libSearchQuery.trim().toLowerCase();
      const filtered = Lib.TOPICS.filter((t) => {
        if (libGradeFilter !== 'Todos' && t.grade !== Number(libGradeFilter)) return false;
        if (libSubjFilter !== 'Todas' && t.subject !== libSubjFilter) return false;
        if (qLower && !(t.title.toLowerCase().includes(qLower) || t.body.toLowerCase().includes(qLower) || t.subject.toLowerCase().includes(qLower))) return false;
        return true;
      });
      body = `
        <div class="card">
          <div class="grid-3" style="margin-bottom:10px;">
            <input type="text" id="libSearchInput" value="${escapeHtml(libSearchQuery)}" placeholder="🔍 Buscar assunto (ex.: fração, crase, Caatinga)..." />
            <select id="libGradeSel">
              <option value="Todos" ${libGradeFilter === 'Todos' ? 'selected' : ''}>Todos os anos (1º ao 9º)</option>
              ${[1,2,3,4,5,6,7,8,9].map((g) => `<option value="${g}" ${String(libGradeFilter) === String(g) ? 'selected' : ''}>${g}º Ano</option>`).join('')}
            </select>
            <select id="libSubjSel">
              ${['Todas', 'Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês'].map((s) => `<option value="${s}" ${libSubjFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <small class="muted">Mostrando ${filtered.length} de ${Lib.TOPICS.length} fichas escolares disponíveis.</small>
        </div>
        ${filtered.map((t) => `
          <div class="card">
            <span class="action-tag">${t.grade}º Ano • ${escapeHtml(t.subject)}</span>
            <h3 style="margin:4px 0 8px;">${escapeHtml(t.title)}</h3>
            <p>${escapeHtml(t.body)}</p>
            <div class="pegadinha-box"><strong>💡 Dica para guardar na memória:</strong> ${escapeHtml(t.tip)}</div>
            <button class="btn sm secondary" data-ask-yoda="Mestre Yoda, me dê um exemplo extra sobre '${t.title}' (${t.grade}º ano).">🟢 Pedir exemplo ao Mestre Yoda</button>
          </div>
        `).join('')}
      `;
    } else if (librarySubTab === 'livros') {
      body = `
        <div class="card">
          <h3>📖 Livros, Fábulas &amp; HQs Educativas</h3>
          <div class="grid-3" style="margin-top:12px;">
            ${allBooks.map((b) => `<div class="skill-card"><div><small style="font-weight:700;color:var(--primary);">${escapeHtml(b.type)} • ${escapeHtml(b.grade)}</small><h3 style="margin:6px 0;">${escapeHtml(b.title)}</h3><p class="muted" style="margin:0;">${escapeHtml(b.author)}</p></div><button class="btn sm" data-open-book="${b.id}">📖 Ler Agora</button></div>`).join('')}
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="card">
          <h3>🎬 Sala de Vídeo &amp; Playlists do YouTube (Sem Distrações)</h3>
          <p class="muted">O responsável pode colar tanto links de <strong>vídeos individuais</strong> quanto de <strong>playlists inteiras</strong> no Painel do Responsável!</p>
          <div class="grid-2" style="margin-top:12px;">
            ${stu.videos.map((v) => {
              const embedSrc = v.playlistId
                ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(v.playlistId)}&rel=0`
                : (v.youtubeId ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?rel=0` : '');
              return `
                <div class="card" style="margin:0;">
                  <span class="action-tag">${v.playlistId ? '📑 Playlist YouTube' : '▶️ Vídeo'} • ${escapeHtml(v.subject)}</span>
                  <strong style="display:block;margin-bottom:6px;">${escapeHtml(v.title)}</strong>
                  ${embedSrc ? `<div class="video-frame"><iframe src="${embedSrc}" allowfullscreen loading="lazy" title="${escapeHtml(v.title)}"></iframe></div>` : `<p class="muted">${escapeHtml(v.note || '')}</p>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="card" style="margin-bottom:14px;">
        <h2>📖 Biblioteca Escolar, Leitura &amp; Vídeos</h2>
        <p class="muted">Todo o conteúdo escolar do 1º ao 9º ano, livros/HQs e playlists de aulas dentro do próprio DominaEdu.</p>
      </div>
      <div class="subtabs">
        <button class="subtab-btn ${librarySubTab === 'assuntos' ? 'active' : ''}" data-lib-tab="assuntos">📚 Assuntos Escolares (1º–9º)</button>
        <button class="subtab-btn ${librarySubTab === 'livros' ? 'active' : ''}" data-lib-tab="livros">📖 Livros &amp; HQs</button>
        <button class="subtab-btn ${librarySubTab === 'videos' ? 'active' : ''}" data-lib-tab="videos">🎬 Vídeos &amp; Playlists</button>
      </div>
      ${body}
    `;
  }

  function renderTutor() {
    const stu = getStudent(), ready = Cloud.isConfigured() && Boolean(Cloud.getSession());
    return `
      <div class="card">
        <h2>🟢 Mestre Yoda IA (Tutor Gemini)</h2>
        <p class="muted">Status: <strong>${ready ? '🟢 Mestre Yoda conectado ao Gemini' : '🟡 Entre como Responsável (e-mail e senha) para falar ao vivo com o Mestre Yoda'}</strong></p>
        <div style="max-height:360px;overflow-y:auto;padding:12px;background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;margin:12px 0;">
          ${stu.tutorMessages.map((m) => `<div style="margin-bottom:10px;text-align:${m.role === 'user' ? 'right' : 'left'};"><div style="display:inline-block;max-width:85%;padding:10px 14px;border-radius:14px;background:${m.role === 'user' ? 'var(--primary)' : 'var(--surface)'};color:${m.role === 'user' ? '#fff' : 'var(--text)'};border:1px solid var(--border);text-align:left;white-space:pre-wrap;">${escapeHtml(m.text)}</div></div>`).join('')}
        </div>
        <div style="display:flex;gap:8px;"><input type="text" id="tutorInput" placeholder="Pergunte ao Mestre Yoda (ex.: Como calcular MMC de 12 e 18?)" /><button class="btn" id="btnSendTutor">Enviar</button></div>
      </div>
    `;
  }

  function renderResponsavel() {
    if (activeRole !== 'guardian' && family.guardianPin && !guardianPinPassed) {
      return `<div class="card" style="max-width:440px;margin:0 auto;"><h2>🛡️ Área do Responsável</h2><p class="muted">Digite o PIN definido pelo responsável.</p><input type="password" id="pinInput" placeholder="Seu PIN" style="margin:10px 0;" /><div style="display:flex;gap:8px;"><button class="btn" id="btnUnlockGuardian">Desbloquear</button><button class="btn secondary" id="btnGoLoginFromPin">Ir para Login</button></div></div>`;
    }
    const stu = getStudent(), session = Cloud.getSession();
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><h2>🛡️ Painel do Responsável</h2><span class="metric-chip">${session && session.user ? `🟢 ${escapeHtml(session.user.email)}` : '🟡 Modo Local'}</span></div>
        <div class="grid-2" style="margin-top:12px;">
          <div><label><strong>Nome do Aluno</strong></label><input type="text" id="cfgName" value="${escapeHtml(stu.studentName)}" /></div>
          <div><label><strong>Avatar Padrão</strong></label><select id="cfgAvatar">${Data.AVATARS.map((av) => `<option value="${av}" ${av === stu.avatar ? 'selected' : ''}>${av}</option>`).join('')}</select></div>
          <div><label><strong>Ano Atual</strong></label><input type="number" id="cfgCurGrade" min="1" max="9" value="${stu.currentGrade}" /></div>
          <div><label><strong>Ano Máximo Liberado</strong></label><input type="number" id="cfgMaxGrade" min="1" max="9" value="${stu.unlockedMaxGrade}" /></div>
        </div>
        <button class="btn success sm" id="btnSaveProfile" style="margin-top:12px;">Salvar Perfil</button>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>➕ Criar / Gerenciar Perfis de Alunos</h3>
          <input type="text" id="newStuName" placeholder="Nome do aluno" style="margin-bottom:8px;" />
          <div class="grid-2" style="margin-bottom:8px;">
            <input type="text" id="newStuNick" placeholder="Nickname de jogo (ex.: padawan_ana)" />
            <input type="text" id="newStuPass" placeholder="Senha inicial do aluno" />
          </div>
          <div class="grid-2" style="margin-bottom:8px;">
            <input type="number" id="newStuGrade" min="1" max="9" value="4" placeholder="Ano atual" />
            <select id="newStuAvatar">${Data.AVATARS.map((av) => `<option value="${av}">${av}</option>`).join('')}</select>
          </div>
          <button class="btn sm" id="btnCreateStudent">+ Criar Perfil Padawan</button>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
            ${family.students.map((s) => `
              <div style="padding:10px;border:1px solid var(--border);border-radius:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                  <span style="display:flex;align-items:center;gap:8px;">${renderAvatarHtml(s)} <strong>${escapeHtml(s.studentName)}</strong> (${s.currentGrade}º)</span>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn sm secondary" data-pick-student="${s.localId}">Usar</button>
                    <button class="btn sm warning" data-reset-stu-pass="${s.localId}">🎲 Nova Senha</button>
                    ${family.students.length > 1 ? `<button class="btn sm danger" data-del-student="${s.localId}">Excluir</button>` : ''}
                  </div>
                </div>
                <small class="muted" style="display:block;margin-top:4px;">Nickname: <strong>${escapeHtml(s.nickname)}</strong> • Senha atual: <code>${escapeHtml(s.studentPassword || 'sem senha')}</code></small>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <h3>🔑 PIN Opcional do Responsável</h3>
          <p class="muted">Status: <strong>${family.guardianPin ? 'PIN ativo' : 'Sem PIN'}</strong></p>
          <div style="display:flex;gap:8px;margin-bottom:12px;"><input type="password" id="newPinInput" placeholder="Novo PIN (ou vazio para remover)" /><button class="btn sm" id="btnChangePin">Salvar</button></div>
          <h3>🎬 Cadastrar Vídeo ou Playlist do YouTube</h3>
          <p class="muted" style="margin-top:0;">Aceita link de <strong>vídeo único</strong> ou de <strong>playlist inteira</strong> (<code>?list=PL...</code>).</p>
          <input type="text" id="vidTitle" placeholder="Título da aula ou playlist" style="margin-bottom:8px;" />
          <input type="text" id="vidSubject" placeholder="Matéria (ex.: Matemática)" style="margin-bottom:8px;" />
          <input type="text" id="vidUrl" placeholder="Cole o link do vídeo ou da playlist do YouTube" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddVideo">+ Adicionar Vídeo / Playlist</button>
        </div>
      </div>
      <div class="card">
        <h3>📅 Rotina por Disciplina — ${escapeHtml(stu.studentName)}</h3>
        <div class="grid-3" style="margin-bottom:8px;"><input type="time" id="rtTime" value="16:00" /><input type="number" id="rtDur" min="5" max="120" value="20" /><input type="text" id="rtSubject" placeholder="Disciplina" /></div>
        <div style="display:flex;gap:8px;margin-bottom:12px;"><input type="text" id="rtFocus" placeholder="Objetivo do bloco" /><button class="btn sm" id="btnAddRoutine">+ Adicionar</button></div>
        ${stu.routine.map((r) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.88rem;"><span><strong>${escapeHtml(r.time)}</strong> — ${escapeHtml(r.subject)} (${r.duration}m)</span><button class="btn sm danger" data-del-routine="${r.id}">✕</button></div>`).join('')}
      </div>
    `;
  }

  function extractYoutubeSource(input) {
    const clean = String(input || '').trim();
    const listMatch = clean.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
    if (listMatch) return { playlistId: listMatch[1], youtubeId: '' };
    const vidMatch = clean.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    if (vidMatch) return { playlistId: '', youtubeId: vidMatch[1] };
    if (/^[A-Za-z0-9_-]{11}$/.test(clean)) return { playlistId: '', youtubeId: clean };
    return null;
  }

  async function handleTutorSend(prefill) {
    const stu = getStudent(), input = document.getElementById('tutorInput');
    const text = (prefill ?? (input ? input.value : '')).trim();
    if (!text) return;
    stu.tutorMessages.push({ role: 'user', text });
    if (input) input.value = '';
    saveFamily(true); render();

    const res = await Cloud.askTutor(text, stu.currentGrade, 'Geral');
    if (res.offline) stu.tutorMessages.push({ role: 'ai', text: 'Hmm... no modo local estamos! Quebre o problema em partes pequenas e tente passo a passo. Quando logar como Responsável na nuvem, ao vivo o Mestre Yoda responderá!' });
    else if (res.error) stu.tutorMessages.push({ role: 'ai', text: res.error });
    else stu.tutorMessages.push({ role: 'ai', text: res.reply || 'Sem resposta no momento.' });
    saveFamily(true); render();
  }

  function render() {
    renderHeader();
    const root = document.getElementById('appContent');
    if (activeView === 'rotina') root.innerHTML = renderRotina();
    else if (activeView === 'cpm') root.innerHTML = renderCpm();
    else if (activeView === 'perfil') root.innerHTML = renderPerfil();
    else if (activeView === 'trilhas') root.innerHTML = renderTrilhas();
    else if (activeView === 'tabuada') root.innerHTML = renderTabuada();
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

    // Atalhos dos 3 Action Cards
    document.querySelectorAll('[data-open-cpm]').forEach((btn) => {
      btn.onclick = () => { cpmSubTab = btn.getAttribute('data-open-cpm'); setView('cpm'); };
    });

    // Sub-abas e eventos do Preparatório CPM-PE
    document.querySelectorAll('[data-cpm-tab]').forEach((btn) => {
      btn.onclick = () => { cpmSubTab = btn.getAttribute('data-cpm-tab'); render(); };
    });
    document.querySelectorAll('[data-cpm-filter]').forEach((btn) => {
      btn.onclick = () => { cpmFilterSubj = btn.getAttribute('data-cpm-filter'); cpmQuestionIdx = 0; cpmQuestionAnswered = false; flashcardIdx = 0; flashcardFlipped = false; render(); };
    });
    document.querySelectorAll('[data-done-cpm-lesson]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-done-cpm-lesson');
        if (!stu.cpmLessonsDone[id]) { stu.cpmLessonsDone[id] = true; addXp(20); saveFamily(true); render(); }
      };
    });
    document.querySelectorAll('[data-cpm-q-ans]').forEach((btn) => {
      btn.onclick = () => {
        const pool = [...Data.CPM_SIMULADO_PT.map((q) => ({ ...q, subject: 'Português' })), ...Data.CPM_SIMULADO_MAT.map((q) => ({ ...q, subject: 'Matemática' }))].filter((q) => cpmFilterSubj === 'Todas' || q.subject === cpmFilterSubj);
        const q = pool[cpmQuestionIdx % pool.length];
        const idx = Number(btn.getAttribute('data-cpm-q-ans'));
        cpmQuestionAnswered = true; cpmQuestionChosen = idx;
        stu.totalAnswered += 1;
        if (idx === q.correctIndex) { stu.totalCorrect += 1; addXp(20); }
        else stu.errorNotebook.push({ subject: q.subject, stem: q.stem, explanation: q.explanation, at: new Date().toISOString() });
        saveFamily(true); render();
      };
    });
    const btnNextCpmQ = document.getElementById('btnNextCpmQ');
    if (btnNextCpmQ) btnNextCpmQ.onclick = () => { cpmQuestionIdx++; cpmQuestionAnswered = false; cpmQuestionChosen = null; render(); };

    // Flashcards
    const btnFlipFc = document.getElementById('btnFlipFlashcard');
    if (btnFlipFc) btnFlipFc.onclick = () => { flashcardFlipped = !flashcardFlipped; render(); };
    const btnPrevFc = document.getElementById('btnPrevFc');
    if (btnPrevFc) btnPrevFc.onclick = () => { flashcardIdx = Math.max(0, flashcardIdx - 1); flashcardFlipped = false; render(); };
    const btnNextFc = document.getElementById('btnNextFc');
    if (btnNextFc) btnNextFc.onclick = () => { flashcardIdx++; flashcardFlipped = false; render(); };
    const btnMasterFc = document.getElementById('btnMasterFc');
    if (btnMasterFc) btnMasterFc.onclick = () => {
      const pool = Data.CPM_FLASHCARDS.filter((f) => cpmFilterSubj === 'Todas' || f.subject === cpmFilterSubj);
      const card = pool[flashcardIdx % pool.length];
      if (!stu.flashcardsMastered[card.id]) { stu.flashcardsMastered[card.id] = true; addXp(10); }
      flashcardIdx++; flashcardFlipped = false; saveFamily(true); render();
    };

    // Perguntar ao Mestre Yoda
    document.querySelectorAll('[data-ask-yoda]').forEach((btn) => {
      btn.onclick = () => { setView('tutor'); handleTutorSend(btn.getAttribute('data-ask-yoda')); };
    });

    // Foto de Perfil
    const photoInput = document.getElementById('profilePhotoInput');
    if (photoInput) photoInput.onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      compressPhotoFile(file, (dataUrl) => { stu.photoDataUrl = dataUrl; saveFamily(true); render(); });
    };
    const btnRemovePhoto = document.getElementById('btnRemovePhoto');
    if (btnRemovePhoto) btnRemovePhoto.onclick = () => { stu.photoDataUrl = ''; saveFamily(true); render(); };

    document.querySelectorAll('[data-toggle-routine]').forEach((btn) => {
      btn.onclick = () => { const item = stu.routine.find((r) => r.id === btn.getAttribute('data-toggle-routine')); if (item) { item.done = !item.done; if (item.done) addXp(25); saveFamily(true); render(); } };
    });
    document.querySelectorAll('[data-jump]').forEach((btn) => { btn.onclick = () => setView(btn.getAttribute('data-jump')); });
    const btnMainTimer = document.getElementById('btnMainTimer');
    if (btnMainTimer) btnMainTimer.onclick = () => { toggleTimer(); render(); };

    document.querySelectorAll('[data-select-grade]').forEach((btn) => { btn.onclick = () => { selectedGrade = Number(btn.getAttribute('data-select-grade')); render(); }; });
    document.querySelectorAll('[data-start-skill]').forEach((btn) => {
      btn.onclick = () => { const skill = Data.SKILLS.find((s) => s.id === btn.getAttribute('data-start-skill')); if (skill) { activeSkillSession = { skill, currentQ: nextQuestionForSkill(skill), answered: false, chosen: null }; render(); } };
    });
    const btnExitSkill = document.getElementById('btnExitSkill');
    if (btnExitSkill) btnExitSkill.onclick = () => { activeSkillSession = null; render(); };

    document.querySelectorAll('[data-answer-skill]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-answer-skill'));
        activeSkillSession.answered = true; activeSkillSession.chosen = idx;
        stu.totalAnswered += 1;
        const skillId = activeSkillSession.skill.id, prev = stu.skillScores[skillId] || 0;
        if (idx === activeSkillSession.currentQ.correctIndex) { stu.totalCorrect += 1; stu.skillScores[skillId] = Math.min(100, prev + 20); addXp(20); }
        else { stu.skillScores[skillId] = Math.max(0, prev - 5); stu.errorNotebook.push({ subject: activeSkillSession.skill.subject, stem: activeSkillSession.currentQ.stem, explanation: activeSkillSession.currentQ.explanation, at: new Date().toISOString() }); }
        saveFamily(true); render();
      };
    });
    const btnNextSkillQ = document.getElementById('btnNextSkillQ');
    if (btnNextSkillQ) btnNextSkillQ.onclick = () => { activeSkillSession.currentQ = nextQuestionForSkill(activeSkillSession.skill); activeSkillSession.answered = false; activeSkillSession.chosen = null; render(); };

    // Tabuada
    const btnStartTabuada = document.getElementById('btnStartTabuada');
    if (btnStartTabuada) btnStartTabuada.onclick = () => {
      const op = document.getElementById('tabOp').value, num = Number(document.getElementById('tabNum').value);
      activeTabuada = { op, num, items: MathGen.generateTabuadaSheet(op, num, 10), index: 0, correct: 0, startedAt: Date.now(), finished: false, elapsed: 0, lastFeedback: '', lastOk: true };
      render();
    };
    const submitTab = () => {
      const inp = document.getElementById('tabAnswerInput');
      if (!inp || !inp.value.trim()) return;
      const item = activeTabuada.items[activeTabuada.index];
      stu.totalAnswered += 1;
      if (Number(inp.value) === item.answer) { stu.totalCorrect += 1; activeTabuada.correct++; activeTabuada.lastOk = true; activeTabuada.lastFeedback = '✅ Certinho!'; }
      else { activeTabuada.lastOk = false; activeTabuada.lastFeedback = `❌ Resposta certa: ${item.answer}. ${item.hint}`; }
      activeTabuada.index++;
      if (activeTabuada.index >= activeTabuada.items.length) {
        activeTabuada.finished = true; activeTabuada.elapsed = Math.max(1, Math.round((Date.now() - activeTabuada.startedAt) / 1000));
        if (activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90) { stu.tabuadaMedals[`${activeTabuada.op}-${activeTabuada.num}`] = true; addXp(40); }
        else addXp(15);
        saveFamily(true);
      }
      render();
    };
    const btnSubmitTabuada = document.getElementById('btnSubmitTabuada'); if (btnSubmitTabuada) btnSubmitTabuada.onclick = submitTab;
    const tabAnswerInput = document.getElementById('tabAnswerInput'); if (tabAnswerInput) tabAnswerInput.onkeydown = (e) => { if (e.key === 'Enter') submitTab(); };
    const btnResetTabuada = document.getElementById('btnResetTabuada'); if (btnResetTabuada) btnResetTabuada.onclick = () => { activeTabuada = null; render(); };

    // Simulado CPM-PE
    const btnStartSimulado = document.getElementById('btnStartSimulado');
    if (btnStartSimulado) btnStartSimulado.onclick = () => {
      activeSimulado = { questions: [...Data.CPM_SIMULADO_PT.map((q) => ({ ...q, subject: 'Português' })), ...Data.CPM_SIMULADO_MAT.map((q) => ({ ...q, subject: 'Matemática' }))], answers: Array(20).fill(null), index: 0, finished: false, result: null };
      render();
    };
    document.querySelectorAll('[data-sim-answer]').forEach((btn) => { btn.onclick = () => { activeSimulado.answers[activeSimulado.index] = Number(btn.getAttribute('data-sim-answer')); render(); }; });
    const btnSimPrev = document.getElementById('btnSimPrev'); if (btnSimPrev) btnSimPrev.onclick = () => { activeSimulado.index--; render(); };
    const btnSimNext = document.getElementById('btnSimNext'); if (btnSimNext) btnSimNext.onclick = () => { activeSimulado.index++; render(); };
    const btnSimFinish = document.getElementById('btnSimFinish');
    if (btnSimFinish) btnSimFinish.onclick = () => {
      let pt = 0, mat = 0;
      activeSimulado.questions.forEach((q, i) => { stu.totalAnswered += 1; if (activeSimulado.answers[i] === q.correctIndex) { stu.totalCorrect += 1; if (q.subject === 'Português') pt++; else mat++; } });
      const result = { pt, mat, mei: (pt + mat) / 2, eliminated: pt < 4 || mat < 4, date: new Date().toISOString() };
      activeSimulado.finished = true; activeSimulado.result = result;
      stu.simuladoHistory.push(result); addXp(result.eliminated ? 40 : 100); saveFamily(true); render();
    };
    const btnCloseSimulado = document.getElementById('btnCloseSimulado'); if (btnCloseSimulado) btnCloseSimulado.onclick = () => { activeSimulado = null; render(); };

    // Catecismo completo (4 partes + Orações)
    const btnCatL = document.getElementById('btnCatLessonsTab');
    if (btnCatL) btnCatL.onclick = () => { catShowPrayers = false; render(); };
    const btnCatP = document.getElementById('btnCatPrayersTab');
    if (btnCatP) btnCatP.onclick = () => { catShowPrayers = true; render(); };
    document.querySelectorAll('[data-cat-part]').forEach((btn) => {
      btn.onclick = () => { catPartFilter = btn.getAttribute('data-cat-part'); render(); };
    });
    document.querySelectorAll('[data-cat-quiz]').forEach((btn) => {
      btn.onclick = () => {
        const [id, idx] = btn.getAttribute('data-cat-quiz').split(':');
        const allCat = (window.DominaCatechism && window.DominaCatechism.LESSONS) || Data.CATECHISM_LESSONS;
        const l = allCat.find((x) => x.id === id);
        if (l && Number(idx) === l.quiz.correctIndex) { stu.catechismDone[id] = true; addXp(25); alert('Muito bem! +25 XP.'); saveFamily(true); render(); }
        else alert('Releia a explicação e tente de novo.');
      };
    });

    // Biblioteca tabs e filtros
    document.querySelectorAll('[data-lib-tab]').forEach((btn) => {
      btn.onclick = () => { librarySubTab = btn.getAttribute('data-lib-tab'); render(); };
    });
    const libSearch = document.getElementById('libSearchInput');
    if (libSearch) libSearch.oninput = (e) => { libSearchQuery = e.target.value; render(); document.getElementById('libSearchInput')?.focus(); };
    const libGradeSel = document.getElementById('libGradeSel');
    if (libGradeSel) libGradeSel.onchange = (e) => { libGradeFilter = e.target.value; render(); };
    const libSubjSel = document.getElementById('libSubjSel');
    if (libSubjSel) libSubjSel.onchange = (e) => { libSubjFilter = e.target.value; render(); };

    // Salvar Nickname e Senha pelo próprio aluno no Perfil Padawan
    const btnSelfCreds = document.getElementById('btnSaveSelfCreds');
    if (btnSelfCreds) btnSelfCreds.onclick = () => {
      const nk = document.getElementById('selfNickname').value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
      const pw = document.getElementById('selfPassword').value.trim();
      if (!nk) return alert('Escolha um nickname válido (letras ou números).');
      stu.nickname = nk;
      stu.studentPassword = pw;
      saveFamily(true);
      alert('✅ Nickname e senha atualizados!');
      render();
    };
    document.querySelectorAll('[data-open-book]').forEach((btn) => {
      btn.onclick = () => { const b = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])].find((x) => x.id === btn.getAttribute('data-open-book')); if (b) { activeReader = { book: b, page: 0 }; render(); } };
    });
    const btnCloseReader = document.getElementById('btnCloseReader'); if (btnCloseReader) btnCloseReader.onclick = () => { activeReader = null; render(); };
    const btnReaderPrev = document.getElementById('btnReaderPrev'); if (btnReaderPrev) btnReaderPrev.onclick = () => { activeReader.page--; render(); };
    const btnReaderNext = document.getElementById('btnReaderNext'); if (btnReaderNext) btnReaderNext.onclick = () => { activeReader.page++; render(); };
    const btnReaderFinish = document.getElementById('btnReaderFinish'); if (btnReaderFinish) btnReaderFinish.onclick = () => { stu.booksRead[activeReader.book.id] = true; addXp(30); activeReader = null; saveFamily(true); render(); };
    const btnSendTutor = document.getElementById('btnSendTutor'); if (btnSendTutor) btnSendTutor.onclick = () => handleTutorSend();
    const tutorInput = document.getElementById('tutorInput'); if (tutorInput) tutorInput.onkeydown = (e) => { if (e.key === 'Enter') handleTutorSend(); };

    const btnUnlockGuardian = document.getElementById('btnUnlockGuardian');
    if (btnUnlockGuardian) btnUnlockGuardian.onclick = () => { if (document.getElementById('pinInput').value.trim() === family.guardianPin) { guardianPinPassed = true; render(); } else alert('PIN incorreto.'); };
    const btnGoLoginFromPin = document.getElementById('btnGoLoginFromPin');
    if (btnGoLoginFromPin) btnGoLoginFromPin.onclick = () => { loginTab = 'guardian'; logoutToLoginGate(); };
    const btnSaveProfile = document.getElementById('btnSaveProfile');
    if (btnSaveProfile) btnSaveProfile.onclick = () => {
      stu.studentName = document.getElementById('cfgName').value.trim() || 'Padawan';
      stu.avatar = document.getElementById('cfgAvatar').value || '⚔️';
      stu.currentGrade = Math.max(1, Math.min(9, Number(document.getElementById('cfgCurGrade').value) || 4));
      stu.unlockedMaxGrade = Math.max(stu.currentGrade, Math.min(9, Number(document.getElementById('cfgMaxGrade').value) || stu.currentGrade));
      selectedGrade = stu.currentGrade; saveFamily(true); alert('Perfil atualizado!'); render();
    };
    const btnCreateStudent = document.getElementById('btnCreateStudent');
    if (btnCreateStudent) btnCreateStudent.onclick = () => {
      const name = document.getElementById('newStuName').value.trim();
      const nick = (document.getElementById('newStuNick').value.trim() || name).toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'padawan';
      const pass = document.getElementById('newStuPass').value.trim();
      const grade = Math.max(1, Math.min(9, Number(document.getElementById('newStuGrade').value) || 4));
      const avatar = document.getElementById('newStuAvatar').value || '⚔️';
      if (!name) return alert('Informe o nome do aluno.');
      const novo = makeStudent(name, grade, avatar);
      novo.nickname = nick;
      novo.studentPassword = pass;
      family.students.push(novo); family.activeStudentId = novo.localId; selectedGrade = novo.currentGrade; saveFamily(true);
      alert(`Perfil "${name}" criado! Nickname: ${nick}`); render();
    };
    document.querySelectorAll('[data-reset-stu-pass]').forEach((btn) => {
      btn.onclick = () => {
        const target = family.students.find((s) => s.localId === btn.getAttribute('data-reset-stu-pass'));
        if (!target) return;
        const generated = 'jedi' + Math.floor(1000 + Math.random() * 9000);
        target.studentPassword = generated;
        saveFamily(true);
        alert(`Nova senha gerada para ${target.studentName} (${target.nickname}): ${generated}`);
        render();
      };
    });
    document.querySelectorAll('[data-pick-student]').forEach((btn) => { btn.onclick = () => { family.activeStudentId = btn.getAttribute('data-pick-student'); selectedGrade = getStudent().currentGrade; saveFamily(false); render(); }; });
    document.querySelectorAll('[data-del-student]').forEach((btn) => {
      btn.onclick = async () => {
        if (family.students.length <= 1) return;
        const id = btn.getAttribute('data-del-student'), target = family.students.find((s) => s.localId === id);
        if (!target || !confirm(`Excluir ${target.studentName}?`)) return;
        if (target.cloudId) await Cloud.deleteStudent(target.cloudId);
        family.students = family.students.filter((s) => s.localId !== id);
        if (family.activeStudentId === id) family.activeStudentId = family.students[0].localId;
        saveFamily(false); render();
      };
    });
    const btnChangePin = document.getElementById('btnChangePin');
    if (btnChangePin) btnChangePin.onclick = () => { family.guardianPin = document.getElementById('newPinInput').value.trim(); saveFamily(false); alert(family.guardianPin ? 'PIN salvo!' : 'PIN removido.'); render(); };
    const btnAddVideo = document.getElementById('btnAddVideo');
    if (btnAddVideo) btnAddVideo.onclick = () => {
      const title = document.getElementById('vidTitle').value.trim();
      const subject = document.getElementById('vidSubject').value.trim() || 'Reforço';
      const parsed = extractYoutubeSource(document.getElementById('vidUrl').value);
      if (!title || !parsed) return alert('Informe um título e um link válido de vídeo ou playlist do YouTube.');
      stu.videos.unshift({ id: `vid-${Date.now()}`, title, subject, grade: stu.currentGrade, youtubeId: parsed.youtubeId, playlistId: parsed.playlistId });
      saveFamily(true);
      alert(parsed.playlistId ? '📑 Playlist do YouTube adicionada!' : '▶️ Vídeo adicionado!');
      render();
    };
    const btnAddRoutine = document.getElementById('btnAddRoutine');
    if (btnAddRoutine) btnAddRoutine.onclick = () => {
      const time = document.getElementById('rtTime').value || '16:00', duration = Math.max(5, Math.min(120, Number(document.getElementById('rtDur').value) || 20)), subject = document.getElementById('rtSubject').value.trim(), focus = document.getElementById('rtFocus').value.trim() || 'Bloco de estudo';
      if (!subject) return alert('Informe a disciplina.');
      stu.routine.push({ id: `r-${Date.now()}`, time, duration, subject, focus, done: false }); stu.routine.sort((a, b) => a.time.localeCompare(b.time)); saveFamily(true); render();
    };
    document.querySelectorAll('[data-del-routine]').forEach((btn) => { btn.onclick = () => { stu.routine = stu.routine.filter((r) => r.id !== btn.getAttribute('data-del-routine')); saveFamily(true); render(); }; });
  }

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

  saveFamily(false);
  applySavedTheme();
  renderShellVisibility();
  if (activeRole) render();
  else renderLoginGate();
})();
