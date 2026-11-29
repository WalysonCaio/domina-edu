// DominaEdu — Núcleo Etapa 2.1 (Perfis Responsável ↔ Alunos, Sync Supabase, Revisão Anos Anteriores e Responsividade)
(function () {
  'use strict';

  const STORAGE_KEY = 'domina_edu_family_v2';
  const LEGACY_KEY = 'domina_edu_state_v1';
  const Data = window.DominaData;
  const MathGen = window.DominaMath;
  const Config = window.DOMINA_CONFIG;
  const Cloud = window.DominaCloud;

  function makeStudent(name = 'Aluna', grade = 4, avatar = '🎒') {
    const today = new Date().toISOString().slice(0, 10);
    return {
      localId: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cloudId: null,
      studentName: name,
      avatar,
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
        { role: 'ai', text: 'Oi! Eu sou o Tutor DominaEdu. Pode mandar sua dúvida de Matemática, Português, Tabuada, CPM-PE ou Catecismo que eu explico passo a passo!' }
      ]
    };
  }

  function loadFamily() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && parsed.students.length) return parsed;
      }
      // Migra dados locais da v1 se existirem
      const legacyRaw = localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        const old = JSON.parse(legacyRaw);
        const migrated = Object.assign(makeStudent(old.studentName || 'Aluna', old.currentGrade || 4), old);
        return {
          guardianPin: old.guardianPin || Config.DEFAULT_GUARDIAN_PIN,
          guardianName: 'Responsável',
          activeStudentId: migrated.localId,
          students: [migrated]
        };
      }
    } catch (_) {}

    const first = makeStudent('Aluna', 4, '🎒');
    return {
      guardianPin: Config.DEFAULT_GUARDIAN_PIN,
      guardianName: 'Responsável',
      activeStudentId: first.localId,
      students: [first]
    };
  }

  let family = loadFamily();
  let activeView = 'rotina';
  let selectedGrade = getStudent().currentGrade;
  let timerRunning = false;
  let timerInterval = null;
  let guardianUnlocked = false;
  let syncTimer = null;

  let activeSkillSession = null;
  let activeTabuada = null;
  let activeSimulado = null;
  let activeReader = null;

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
        return Object.assign(makeStudent(row.student_name, row.current_grade, row.avatar), snap, {
          cloudId: row.id,
          localId: snap.localId || row.id,
          studentName: row.student_name,
          avatar: row.avatar || '🎒',
          currentGrade: row.current_grade,
          unlockedMaxGrade: row.unlocked_max_grade,
          xp: row.xp,
          streakDays: row.streak_days
        });
      });
      family.activeStudentId = family.students[0].localId;
      selectedGrade = getStudent().currentGrade;
      saveFamily(false);
    } else {
      // Primeiro login na nuvem: envia o perfil local atual para o Supabase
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

  // Regra de ouro: anos anteriores até o ano atual do aluno ficam 100% liberados para revisão!
  function isGradeUnlocked(grade, stu) {
    return grade <= stu.currentGrade || grade <= stu.unlockedMaxGrade;
  }

  function isSkillUnlocked(skill, stu) {
    if (skill.grade < stu.currentGrade) return true; // revisão livre de anos anteriores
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

  function renderHeader() {
    const stu = getStudent();
    const rank = getRank(stu.xp);
    const session = Cloud.getSession();
    document.getElementById('headerAvatar').textContent = stu.avatar || '🎒';
    document.getElementById('headerStudentName').textContent = `${stu.studentName} • ${stu.currentGrade}º Ano`;
    document.getElementById('headerRank').textContent = `${rank.badge} ${rank.name}`;
    document.getElementById('headerXp').textContent = `⭐ ${stu.xp} XP`;
    document.getElementById('headerStreak').textContent = `🔥 ${stu.streakDays} dia(s)`;
    document.getElementById('headerTimerBtn').textContent = `${timerRunning ? '⏸️' : '⏱️'} ${formatTime(stu.studySecondsToday)}`;

    const cloudBtn = document.getElementById('headerCloudBtn');
    if (session && session.user) {
      cloudBtn.textContent = '🟢 Nuvem';
      cloudBtn.classList.add('online');
    } else {
      cloudBtn.textContent = '🟡 Local';
      cloudBtn.classList.remove('online');
    }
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
          <h2>📅 Rotina de Hoje — ${escapeHtml(stu.studentName)}</h2>
          <p class="muted">Conclua cada bloco no horário combinado para manter sua ofensiva e subir de classe.</p>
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
            <div style="font-size:2.2rem;font-weight:800;color:var(--primary-dark);margin:8px 0;">
              ${formatTime(stu.studySecondsToday)}
            </div>
            <button class="btn ${timerRunning ? 'warning' : 'success'}" id="btnMainTimer">
              ${timerRunning ? '⏸️ Pausar Cronômetro' : '▶️ Iniciar Sessão de Estudo'}
            </button>
          </div>

          <div class="card">
            <h3>🏅 Classe &amp; Meta CPM-PE 2028</h3>
            <p><strong>${rank.badge} ${rank.name}</strong> — ${stu.xp} XP acumulado</p>
            <p class="muted">${nextRank ? `Faltam <strong>${nextRank.minXp - stu.xp} XP</strong> para alcançar <strong>${nextRank.badge} ${nextRank.name}</strong>.` : 'Você atingiu a patente máxima!'}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <button class="btn sm" data-jump="tabuada">✖️ Arena da Tabuada</button>
              <button class="btn sm secondary" data-jump="cpm">🎖️ Treinar CPM-PE</button>
              <button class="btn sm secondary" data-jump="perfil">🎓 Ver Meu Perfil</button>
            </div>
          </div>

          <div class="card">
            <h3>📝 Caderno de Erros (${stu.errorNotebook.length})</h3>
            ${stu.errorNotebook.length === 0
              ? '<p class="muted">Nenhum erro pendente! Continue praticando nas trilhas.</p>'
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
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="profile-avatar-lg">${stu.avatar || '🎒'}</div>
          <div>
            <h2 style="margin:0;">${escapeHtml(stu.studentName)}</h2>
            <div style="opacity:0.92;font-size:0.92rem;">${stu.currentGrade}º Ano do Ensino Fundamental • ${rank.badge} ${rank.name}</div>
            <div style="margin-top:8px;width:240px;max-width:100%;">
              <div class="progress-bar" style="background:rgba(255,255,255,0.25);"><div class="progress-fill" style="width:${rankPct}%;background:#facc15;"></div></div>
              <small style="opacity:0.9;">${nextRank ? `${stu.xp} / ${nextRank.minXp} XP para ${nextRank.name}` : 'Nível Máximo!'}</small>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn secondary sm" data-jump="perfis">👨‍👩‍👧 Trocar Perfil</button>
          <button class="btn warning sm" data-jump="responsavel">🔐 Painel dos Pais</button>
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
          <p class="muted">Cada dia com XP registrado acende o bloco verde na sua semana.</p>
          <div class="heatmap-row">
            ${days.map((d) => `
              <div class="heatmap-cell ${d.xpDay > 0 ? 'hit' : ''}">
                <div>${escapeHtml(d.label)}</div>
                <small>${d.xpDay > 0 ? `+${d.xpDay}` : '—'}</small>
              </div>
            `).join('')}
          </div>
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

  function renderPerfis() {
    const active = getStudent();
    return `
      <div class="card">
        <h2>👨‍👩‍👧 Quem vai estudar agora?</h2>
        <p class="muted">Toque no perfil do aluno para entrar direto. Para criar, editar ou remover perfis e horários, acesse o <strong>Painel do Responsável</strong>.</p>
        <div class="grid-3" style="margin-top:14px;">
          ${family.students.map((s) => {
            const rank = getRank(s.xp);
            const isCurrent = s.localId === active.localId;
            return `
              <div class="profile-card-pick ${isCurrent ? 'active' : ''}" data-pick-student="${s.localId}">
                <div style="font-size:2rem;margin-bottom:6px;">${s.avatar || '🎒'}</div>
                <h3 style="margin:0;">${escapeHtml(s.studentName)}</h3>
                <div class="muted">${s.currentGrade}º Ano • ${rank.badge} ${rank.name}</div>
                <div style="margin-top:8px;font-weight:700;color:var(--primary-dark);">⭐ ${s.xp} XP • 🔥 ${s.streakDays}d</div>
                ${isCurrent ? '<div style="margin-top:6px;"><span class="badge-rank">Perfil ativo</span></div>' : ''}
              </div>
            `;
          }).join('')}
        </div>
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn" data-jump="responsavel">🔐 Criar / Gerenciar Perfis (Responsável)</button>
          <button class="btn secondary" data-jump="conta">☁️ Entrar na Conta da Família (Supabase)</button>
        </div>
      </div>
    `;
  }

  function renderConta() {
    const session = Cloud.getSession();
    const configured = Cloud.isConfigured();

    if (session && session.user) {
      return `
        <div class="card" style="max-width:560px;margin:0 auto;">
          <h2>☁️ Conta da Família Conectada</h2>
          <p class="muted">Logado como <strong>${escapeHtml(session.user.email)}</strong>. O progresso dos alunos e o Tutor IA (Gemini) estão ativos na nuvem.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <button class="btn success" id="btnSyncNow">🔄 Sincronizar Perfis Agora</button>
            <button class="btn danger secondary" id="btnSignOut">Sair da Conta</button>
          </div>
          <div id="authMsg" class="muted" style="margin-top:10px;"></div>
        </div>
      `;
    }

    return `
      <div class="card" style="max-width:560px;margin:0 auto;">
        <h2>☁️ Conta do Responsável (Supabase)</h2>
        <p class="muted">Crie a conta do responsável para salvar os perfis dos alunos na nuvem (celular + notebook) e liberar o <strong>Tutor IA (Gemini)</strong>.</p>
        ${!configured ? `
          <div class="feedback-box err" style="margin-bottom:12px;">
            <strong>Falta só 1 passo técnico:</strong> cole sua <code>SUPABASE_ANON_KEY</code> em <code>dist/js/config.js</code>, suba no GitHub e rode <code>npx wrangler deploy</code>. Enquanto isso, o app continua funcionando 100% no modo local!
          </div>
        ` : ''}
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;">
          <input type="text" id="authGuardianName" placeholder="Nome do Responsável (para criar conta)" />
          <input type="email" id="authEmail" placeholder="E-mail do Responsável" />
          <input type="password" id="authPassword" placeholder="Senha (mínimo 6 caracteres)" />
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn" id="btnSignIn">Entrar</button>
            <button class="btn success" id="btnSignUp">Criar Conta do Responsável</button>
          </div>
        </div>
        <div id="authMsg" class="muted" style="margin-top:10px;"></div>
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
        <h2>📚 Trilhas do 1º ao 9º Ano</h2>
        <p class="muted">
          <strong>Anos anteriores (1º ao ${stu.currentGrade}º)</strong> ficam sempre abertos para revisão livre (↺). Os anos seguintes desbloqueiam conforme o domínio (80+) ou liberação no Painel do Responsável.
        </p>
        <div class="grade-pills">${pills}</div>
        <p>
          <strong>${gradeInfo.stage} — ${gradeInfo.label}</strong>
          ${isReviewGrade ? ' <span class="badge-rank">↺ Revisão livre</span>' : ''}
          <br /><span class="muted">${gradeInfo.subjects.join(' • ')}</span>
        </p>
      </div>

      ${!gradeUnlocked ? `
        <div class="card">
          <h3>🔒 Nível bloqueado por progressão</h3>
          <p class="muted">Domine as habilidades do ${stu.unlockedMaxGrade}º ano (ou libere este ano no Painel do Responsável) para avançar para o ${selectedGrade}º ano.</p>
        </div>
      ` : `
        <div class="grid-3">
          ${skills.length === 0 ? `
            <div class="card" style="grid-column:1/-1;">
              <h3>Trilha do ${selectedGrade}º Ano pronta para a Etapa 2.2</h3>
              <p class="muted">Na próxima etapa vamos preencher a Biblioteca Extensa de Assuntos e questões completas do 1º ao 9º ano.</p>
            </div>
          ` : skills.map((s) => {
            const score = stu.skillScores[s.id] || 0;
            const unlocked = isSkillUnlocked(s, stu);
            return `
              <div class="skill-card ${unlocked ? '' : 'locked'}">
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;color:var(--primary-dark);">
                    <span>${escapeHtml(s.subject)} • ${escapeHtml(s.code)}</span>
                    <span>${score}/100</span>
                  </div>
                  <h3 style="margin:6px 0;">${unlocked ? '' : '🔒 '}${escapeHtml(s.title)}</h3>
                  <p class="muted" style="margin:0 0 10px;">${escapeHtml(s.summary)}</p>
                  <div class="progress-bar"><div class="progress-fill" style="width:${score}%"></div></div>
                </div>
                <button class="btn sm ${unlocked ? '' : 'secondary'}" data-start-skill="${s.id}" ${unlocked ? '' : 'disabled'}>
                  ${unlocked ? (isReviewGrade ? '↺ Revisar Habilidade' : (score >= 80 ? '⭐ Revisar Habilidade' : '▶️ Praticar Agora')) : 'Domine a anterior (80+)'}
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
          <span class="metric-chip xp">Domínio: ${score}/100</span>
        </div>

        <details style="background:var(--surface-soft);padding:10px 14px;border-radius:12px;margin-bottom:14px;">
          <summary style="cursor:pointer;font-weight:700;color:var(--primary-dark);">💡 Aprenda com um exemplo</summary>
          <p style="margin:8px 0 0;">${escapeHtml(s.example)}</p>
        </details>

        <h3>${escapeHtml(q.stem)}</h3>
        <div>
          ${q.options.map((opt, idx) => {
            let cls = 'option-btn';
            if (activeSkillSession.answered) {
              if (idx === q.correctIndex) cls += ' correct';
              else if (idx === activeSkillSession.chosen) cls += ' wrong';
            }
            return `<button class="${cls}" data-answer-skill="${idx}" ${activeSkillSession.answered ? 'disabled' : ''}>
              ${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}
            </button>`;
          }).join('')}
        </div>

        ${activeSkillSession.answered ? `
          <div class="feedback-box ${activeSkillSession.chosen === q.correctIndex ? 'ok' : 'err'}">
            <strong>${activeSkillSession.chosen === q.correctIndex ? '✅ Excelente! +20 XP' : '❌ Quase lá! Veja o passo a passo:'}</strong>
            <p style="margin:6px 0 0;">${escapeHtml(q.explanation)}</p>
          </div>
          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn" id="btnNextSkillQ">Próxima Questão →</button>
            <button class="btn secondary" data-ask-tutor="${escapeHtml(q.stem)}">🤖 Pedir ajuda ao Tutor IA</button>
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
          <h2>✖️ Arena da Tabuada (Cálculo Rápido)</h2>
          <p class="muted">Faça 1 folha rápida de 10 contas. Para conquistar a medalha da folha, acerte pelo menos <strong>9 de 10</strong> em até <strong>90 segundos</strong>!</p>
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
              <label><strong>Tabuada (1 a 10 ou Aleatória)</strong></label>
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
          <h2>${passed ? '🏅 Folha Dominada!' : '💪 Bom treino! Vamos tentar mais rápido'}</h2>
          <p><strong>Acertos:</strong> ${activeTabuada.correct} / ${activeTabuada.items.length} &nbsp;|&nbsp; <strong>Tempo:</strong> ${activeTabuada.elapsed}s</p>
          <p class="muted">${passed ? 'Você bateu a meta de precisão (≥ 9/10) e velocidade (≤ 90s) e ganhou +40 XP!' : 'Meta: acertar 9 ou 10 em até 90 segundos. Pratique de novo para fixar!'}</p>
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
        <div style="font-size:2.4rem;font-weight:800;text-align:center;margin:20px 0;color:var(--primary-dark);">
          ${escapeHtml(item.prompt)}
        </div>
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
        <h2>🎖️ Modo Foco Colégio Militar (CPM-PE — 6º Ano)</h2>
        <p class="muted">Baseado nos Editais 2026/2027 da PMPE (banca IAUPE): <strong>20 questões objetivas</strong> (10 Português + 10 Matemática, A–E), <strong>3 horas</strong> de prova, nota eliminatória abaixo de <strong>4,0</strong> em qualquer matéria e <strong>Português como 1º critério de desempate</strong>.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn success" id="btnStartSimulado">📝 Iniciar Simulado Oficial CPM-PE (20 questões)</button>
        </div>
        ${last ? `
          <div class="feedback-box ${last.eliminated ? 'err' : 'ok'}" style="margin-top:14px;">
            <strong>Último Simulado:</strong> Português ${last.pt.toFixed(1)} | Matemática ${last.mat.toFixed(1)} | <strong>MEI: ${last.mei.toFixed(2)}</strong>
            ${last.eliminated ? ' — ⚠️ Atenção: nota abaixo de 4,0 em uma das provas elimina no edital.' : ' — ✅ Acima da nota de corte mínima!'}
          </div>
        ` : ''}
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>📘 Anexo A — Língua Portuguesa (6º Ano)</h3>
          <ul style="padding-left:18px;margin:0;font-size:0.9rem;">
            ${Data.CPM_ANEXO_A_6ANO.portugues.map((t) => `<li style="margin-bottom:6px;">${escapeHtml(t)}</li>`).join('')}
          </ul>
        </div>
        <div class="card">
          <h3>📐 Anexo A — Matemática (6º Ano)</h3>
          <ul style="padding-left:18px;margin:0;font-size:0.9rem;">
            ${Data.CPM_ANEXO_A_6ANO.matematica.map((t) => `<li style="margin-bottom:6px;">${escapeHtml(t)}</li>`).join('')}
          </ul>
        </div>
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
            <div class="card" style="margin:0;"><strong>Português (NPP)</strong><div style="font-size:1.8rem;font-weight:800;">${r.pt.toFixed(1)}</div><small class="muted">1º critério de desempate</small></div>
            <div class="card" style="margin:0;"><strong>Matemática (NPM)</strong><div style="font-size:1.8rem;font-weight:800;">${r.mat.toFixed(1)}</div><small class="muted">Corte mínimo: 4,0</small></div>
            <div class="card" style="margin:0;"><strong>Média (MEI)</strong><div style="font-size:1.8rem;font-weight:800;color:var(--primary-dark);">${r.mei.toFixed(2)}</div><small class="muted">(NPP + NPM) ÷ 2</small></div>
          </div>
          <div class="feedback-box ${r.eliminated ? 'err' : 'ok'}">
            ${r.eliminated
              ? '⚠️ Alerta do Edital (Art. 58, IX): nota inferior a 4,0 em Português ou Matemática gera eliminação automática. Vamos reforçar os pontos fracos!'
              : '🎉 Parabéns! Você passou do corte mínimo nas duas provas e ganhou +100 XP!'}
          </div>
          <button class="btn" id="btnCloseSimulado" style="margin-top:14px;">Voltar ao Painel CPM-PE</button>
        </div>
      `;
    }

    const q = activeSimulado.questions[activeSimulado.index];
    const chosen = activeSimulado.answers[activeSimulado.index];
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <strong>Simulado CPM-PE • Questão ${activeSimulado.index + 1}/20 (${q.subject})</strong>
          <span class="metric-chip">Cartão-Resposta: ${activeSimulado.answers.filter((a) => a !== null).length}/20 marcadas</span>
        </div>
        <h3>${escapeHtml(q.stem)}</h3>
        ${q.options.map((opt, idx) => `
          <button class="option-btn ${chosen === idx ? 'selected' : ''}" data-sim-answer="${idx}">
            ${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}
          </button>
        `).join('')}
        <div style="display:flex;justify-content:space-between;margin-top:14px;gap:8px;flex-wrap:wrap;">
          <button class="btn secondary" id="btnSimPrev" ${activeSimulado.index === 0 ? 'disabled' : ''}>← Anterior</button>
          <div style="display:flex;gap:8px;">
            ${activeSimulado.index < 19
              ? '<button class="btn" id="btnSimNext">Próxima →</button>'
              : '<button class="btn success" id="btnSimFinish">✅ Entregar Cartão-Resposta</button>'}
          </div>
        </div>
      </div>
    `;
  }

  function renderCatecismo() {
    const stu = getStudent();
    return `
      <div class="card">
        <h2>✝️ Ensino Religioso — Catecismo da Igreja Católica</h2>
        <p class="muted">Trilha de perguntas e respostas baseada no Compêndio oficial do Catecismo da Igreja Católica (Vatican.va). Na Etapa 2.2 vamos expandir para todas as 4 Partes completas e Orações Comuns.</p>
      </div>
      ${Data.CATECHISM_LESSONS.map((l) => {
        const done = Boolean(stu.catechismDone[l.id]);
        return `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <small style="font-weight:700;color:var(--purple);">${escapeHtml(l.part)} • Compêndio nº ${l.num}</small>
              ${done ? '<span class="badge-rank">✓ Concluída</span>' : ''}
            </div>
            <h3 style="margin:6px 0;">${escapeHtml(l.question)}</h3>
            <p><strong>Em linguagem simples:</strong> ${escapeHtml(l.kidText)}</p>
            <details style="margin:8px 0;">
              <summary style="cursor:pointer;font-size:0.88rem;color:var(--muted);">Ver resumo oficial do Compêndio</summary>
              <p class="muted" style="margin-top:6px;">${escapeHtml(l.official)}</p>
            </details>
            <p style="background:#fefce8;padding:10px 12px;border-radius:10px;font-size:0.9rem;">🙏 ${escapeHtml(l.prayer)}</p>
            <div style="margin-top:10px;">
              <strong>Quiz rápido:</strong> ${escapeHtml(l.quiz.stem)}
              <div style="margin-top:8px;">
                ${l.quiz.options.map((opt, idx) => `
                  <button class="option-btn" data-cat-quiz="${l.id}:${idx}">
                    ${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderBiblioteca() {
    const stu = getStudent();
    if (activeReader) {
      const book = activeReader.book;
      const pageText = book.pages[activeReader.page] || '';
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <button class="btn sm secondary" id="btnCloseReader">← Voltar ao Acervo</button>
            <strong>${escapeHtml(book.title)}</strong>
            <span class="metric-chip">Página ${activeReader.page + 1} de ${book.pages.length}</span>
          </div>
          <div class="reader-page">${escapeHtml(pageText)}</div>
          <div style="display:flex;justify-content:space-between;">
            <button class="btn secondary" id="btnReaderPrev" ${activeReader.page === 0 ? 'disabled' : ''}>← Página anterior</button>
            ${activeReader.page < book.pages.length - 1
              ? '<button class="btn" id="btnReaderNext">Próxima página →</button>'
              : '<button class="btn success" id="btnReaderFinish">⭐ Concluir Leitura (+30 XP)</button>'}
          </div>
        </div>
      `;
    }

    const allBooks = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])];
    return `
      <div class="card">
        <h2>📖 Espaço de Leitura (Livros &amp; HQs no App)</h2>
        <p class="muted">Leia histórias completas dentro do DominaEdu sem sair do aplicativo.</p>
        <div class="grid-3" style="margin-top:12px;">
          ${allBooks.map((b) => `
            <div class="skill-card">
              <div>
                <small style="font-weight:700;color:var(--primary-dark);">${escapeHtml(b.type)} • ${escapeHtml(b.grade)}</small>
                <h3 style="margin:6px 0;">${escapeHtml(b.title)}</h3>
                <p class="muted" style="margin:0;">${escapeHtml(b.author)} • ${stu.booksRead[b.id] ? '✅ Lido' : `${b.pages.length} pág.`}</p>
              </div>
              <button class="btn sm" data-open-book="${b.id}">📖 Ler Agora</button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h2>🎬 Sala de Vídeo Curada (YouTube Interno)</h2>
        <p class="muted">Vídeos aprovados pelo responsável rodando em modo privado (<code>youtube-nocookie.com</code>), sem distrações.</p>
        <div class="grid-2" style="margin-top:12px;">
          ${stu.videos.map((v) => `
            <div class="card" style="margin:0;">
              <strong>${escapeHtml(v.title)}</strong>
              <div class="muted" style="margin-bottom:8px;">${escapeHtml(v.subject)} • ${v.grade}º Ano</div>
              ${v.youtubeId ? `
                <div class="video-frame">
                  <iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?rel=0" allowfullscreen loading="lazy" title="${escapeHtml(v.title)}"></iframe>
                </div>
              ` : `<p class="muted">${escapeHtml(v.note || 'Adicione um vídeo do YouTube no Painel do Responsável.')}</p>`}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTutor() {
    const stu = getStudent();
    const session = Cloud.getSession();
    const ready = Cloud.isConfigured() && Boolean(session);
    return `
      <div class="card">
        <h2>🤖 Tutor IA (Gemini)</h2>
        <p class="muted">
          Status: <strong>${ready ? '🟢 Conectado ao Tutor Gemini (autenticado)' : '🟡 Faça login na aba Conta / Nuvem (com SUPABASE_ANON_KEY preenchida) para conversar ao vivo com o Gemini'}</strong>
        </p>
        <div style="max-height:360px;overflow-y:auto;padding:12px;background:#f8fafc;border:1px solid var(--border);border-radius:12px;margin:12px 0;">
          ${stu.tutorMessages.map((m) => `
            <div style="margin-bottom:10px;text-align:${m.role === 'user' ? 'right' : 'left'};">
              <div style="display:inline-block;max-width:85%;padding:10px 14px;border-radius:14px;background:${m.role === 'user' ? 'var(--primary)' : '#fff'};color:${m.role === 'user' ? '#fff' : 'var(--text)'};border:1px solid var(--border);text-align:left;white-space:pre-wrap;">
                ${escapeHtml(m.text)}
              </div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;">
          <input type="text" id="tutorInput" placeholder="Ex.: Como faço para calcular 3/4 de 20?" />
          <button class="btn" id="btnSendTutor">Enviar</button>
        </div>
      </div>
    `;
  }

  function renderResponsavel() {
    if (!guardianUnlocked) {
      return `
        <div class="card" style="max-width:440px;margin:0 auto;">
          <h2>🔐 Painel do Responsável</h2>
          <p class="muted">Digite o PIN do responsável para criar/editar perfis de alunos, gerenciar horários da rotina, cadastrar vídeos e acompanhar o boletim. (PIN padrão: <strong>1234</strong>)</p>
          <input type="password" id="pinInput" placeholder="Digite o PIN" style="margin:10px 0;" />
          <button class="btn" id="btnUnlockGuardian">Entrar no Painel</button>
        </div>
      `;
    }

    const stu = getStudent();
    const lastSim = stu.simuladoHistory[stu.simuladoHistory.length - 1];

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h2>🔐 Painel do Responsável</h2>
          <div style="display:flex;gap:8px;">
            <button class="btn sm secondary" data-jump="conta">☁️ Conta / Nuvem</button>
            <button class="btn sm secondary" id="btnLockGuardian">Bloquear</button>
          </div>
        </div>
        <p class="muted">Gerenciando agora: <strong>${stu.avatar} ${escapeHtml(stu.studentName)} (${stu.currentGrade}º Ano)</strong></p>

        <div class="grid-2" style="margin-top:12px;">
          <div>
            <label><strong>Nome do Aluno Ativo</strong></label>
            <input type="text" id="cfgName" value="${escapeHtml(stu.studentName)}" />
          </div>
          <div>
            <label><strong>Avatar</strong></label>
            <select id="cfgAvatar">
              ${Data.AVATARS.map((av) => `<option value="${av}" ${av === stu.avatar ? 'selected' : ''}>${av}</option>`).join('')}
            </select>
          </div>
          <div>
            <label><strong>Ano Atual (anos anteriores ficam livres p/ revisão)</strong></label>
            <input type="number" id="cfgCurGrade" min="1" max="9" value="${stu.currentGrade}" />
          </div>
          <div>
            <label><strong>Ano Máximo Liberado (1 a 9)</strong></label>
            <input type="number" id="cfgMaxGrade" min="1" max="9" value="${stu.unlockedMaxGrade}" />
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn success sm" id="btnSaveProfile">Salvar Alterações do Aluno</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>➕ Criar Novo Perfil de Aluno</h3>
          <p class="muted">Você pode ter quantos perfis de alunos quiser na mesma conta da família.</p>
          <input type="text" id="newStuName" placeholder="Nome do aluno (ex.: Maria)" style="margin-bottom:8px;" />
          <div class="grid-2" style="margin-bottom:8px;">
            <input type="number" id="newStuGrade" min="1" max="9" value="4" placeholder="Ano atual" />
            <select id="newStuAvatar">
              ${Data.AVATARS.map((av) => `<option value="${av}">${av}</option>`).join('')}
            </select>
          </div>
          <button class="btn sm" id="btnCreateStudent">+ Criar Perfil de Aluno</button>
          <hr style="border:0;border-top:1px solid var(--border);margin:14px 0;" />
          <strong>Perfis cadastrados (${family.students.length}):</strong>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
            ${family.students.map((s) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--border);border-radius:10px;">
                <span>${s.avatar} <strong>${escapeHtml(s.studentName)}</strong> (${s.currentGrade}º ano)</span>
                <div style="display:flex;gap:6px;">
                  <button class="btn sm secondary" data-pick-student="${s.localId}">Selecionar</button>
                  ${family.students.length > 1 ? `<button class="btn sm danger" data-del-student="${s.localId}">Excluir</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <h3>📊 Boletim Rápido — ${escapeHtml(stu.studentName)}</h3>
          <p><strong>XP:</strong> ${stu.xp} | <strong>Ofensiva:</strong> ${stu.streakDays} dia(s) | <strong>Tempo hoje:</strong> ${formatTime(stu.studySecondsToday)}</p>
          <p><strong>Último Simulado CPM-PE:</strong> ${lastSim ? `PT ${lastSim.pt.toFixed(1)} • MAT ${lastSim.mat.toFixed(1)} • MEI ${lastSim.mei.toFixed(2)}` : 'Ainda não realizou simulado'}</p>
          <hr style="border:0;border-top:1px solid var(--border);margin:12px 0;" />
          <h4>🔑 Alterar PIN do Responsável</h4>
          <div style="display:flex;gap:8px;">
            <input type="password" id="newPinInput" placeholder="Novo PIN (4+ dígitos)" />
            <button class="btn sm secondary" id="btnChangePin">Atualizar PIN</button>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>📅 Gerenciar Rotina de ${escapeHtml(stu.studentName)}</h3>
          <div class="grid-2" style="margin-bottom:8px;">
            <input type="time" id="rtTime" value="16:00" />
            <input type="number" id="rtDur" min="5" max="120" value="20" placeholder="Minutos" />
          </div>
          <input type="text" id="rtSubject" placeholder="Disciplina (ex.: Ciências)" style="margin-bottom:8px;" />
          <input type="text" id="rtFocus" placeholder="Objetivo (ex.: 20 min de revisão)" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddRoutine">+ Adicionar Horário</button>
          <div style="margin-top:12px;">
            ${stu.routine.map((r) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:0.86rem;">
                <span><strong>${escapeHtml(r.time)}</strong> — ${escapeHtml(r.subject)} (${r.duration}m)</span>
                <button class="btn sm danger" data-del-routine="${r.id}">✕</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <h3>🎬 Cadastrar Vídeo do YouTube</h3>
          <p class="muted">Cole o link normal do YouTube ou apenas o ID de 11 caracteres.</p>
          <input type="text" id="vidTitle" placeholder="Título da aula (ex.: Frações passo a passo)" style="margin-bottom:8px;" />
          <input type="text" id="vidSubject" placeholder="Matéria (ex.: Matemática)" style="margin-bottom:8px;" />
          <input type="text" id="vidUrl" placeholder="Link do YouTube ou ID do vídeo" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddVideo">+ Adicionar Vídeo</button>
        </div>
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
      stu.tutorMessages.push({
        role: 'ai',
        text: 'Modo local ativo: quebre o problema em partes pequenas, sublinhe os dados importantes e resolva passo a passo. Quando preencher SUPABASE_ANON_KEY em dist/js/config.js e entrar na Conta do Responsável, o Tutor Gemini responde ao vivo aqui!'
      });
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
    else if (activeView === 'perfis') root.innerHTML = renderPerfis();
    else if (activeView === 'conta') root.innerHTML = renderConta();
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
    if (!pool.length) return MathGen.generateSkillQuestion(skill.id);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function bindViewEvents() {
    const stu = getStudent();

    document.querySelectorAll('[data-toggle-routine]').forEach((btn) => {
      btn.onclick = () => {
        const item = stu.routine.find((r) => r.id === btn.getAttribute('data-toggle-routine'));
        if (item) {
          item.done = !item.done;
          if (item.done) addXp(25);
          saveFamily(true);
          render();
        }
      };
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.onclick = () => setView(btn.getAttribute('data-jump'));
    });

    document.querySelectorAll('[data-pick-student]').forEach((el) => {
      el.onclick = () => {
        family.activeStudentId = el.getAttribute('data-pick-student');
        selectedGrade = getStudent().currentGrade;
        activeSkillSession = null;
        activeTabuada = null;
        activeSimulado = null;
        activeReader = null;
        saveFamily(false);
        setView('rotina');
      };
    });

    document.querySelectorAll('[data-del-student]').forEach((btn) => {
      btn.onclick = async () => {
        if (family.students.length <= 1) return;
        const id = btn.getAttribute('data-del-student');
        const target = family.students.find((s) => s.localId === id);
        if (!target || !confirm(`Excluir o perfil de ${target.studentName}?`)) return;
        if (target.cloudId) await Cloud.deleteStudent(target.cloudId);
        family.students = family.students.filter((s) => s.localId !== id);
        if (family.activeStudentId === id) family.activeStudentId = family.students[0].localId;
        saveFamily(false);
        render();
      };
    });

    const btnMainTimer = document.getElementById('btnMainTimer');
    if (btnMainTimer) btnMainTimer.onclick = () => { toggleTimer(); render(); };

    document.querySelectorAll('[data-select-grade]').forEach((btn) => {
      btn.onclick = () => { selectedGrade = Number(btn.getAttribute('data-select-grade')); render(); };
    });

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
          stu.errorNotebook.push({
            subject: activeSkillSession.skill.subject,
            stem: activeSkillSession.currentQ.stem,
            explanation: activeSkillSession.currentQ.explanation,
            at: new Date().toISOString()
          });
        }
        saveFamily(true);
        render();
      };
    });

    const btnNextSkillQ = document.getElementById('btnNextSkillQ');
    if (btnNextSkillQ) btnNextSkillQ.onclick = () => {
      activeSkillSession.currentQ = nextQuestionForSkill(activeSkillSession.skill);
      activeSkillSession.answered = false;
      activeSkillSession.chosen = null;
      render();
    };

    document.querySelectorAll('[data-ask-tutor]').forEach((btn) => {
      btn.onclick = () => {
        const qText = btn.getAttribute('data-ask-tutor');
        setView('tutor');
        handleTutorSend(`Pode me explicar passo a passo esta questão? "${qText}"`);
      };
    });

    // Arena da Tabuada
    const btnStartTabuada = document.getElementById('btnStartTabuada');
    if (btnStartTabuada) btnStartTabuada.onclick = () => {
      const op = document.getElementById('tabOp').value;
      const num = Number(document.getElementById('tabNum').value);
      activeTabuada = {
        op, num,
        items: MathGen.generateTabuadaSheet(op, num, 10),
        index: 0, correct: 0, startedAt: Date.now(),
        finished: false, elapsed: 0, lastFeedback: '', lastOk: true
      };
      render();
    };
    const submitTab = () => {
      const inp = document.getElementById('tabAnswerInput');
      if (!inp || !inp.value.trim()) return;
      const val = Number(inp.value);
      const item = activeTabuada.items[activeTabuada.index];
      if (val === item.answer) {
        activeTabuada.correct += 1;
        activeTabuada.lastOk = true;
        activeTabuada.lastFeedback = '✅ Certinho!';
      } else {
        activeTabuada.lastOk = false;
        activeTabuada.lastFeedback = `❌ Resposta certa: ${item.answer}. Dica: ${item.hint}`;
      }
      activeTabuada.index += 1;
      if (activeTabuada.index >= activeTabuada.items.length) {
        activeTabuada.finished = true;
        activeTabuada.elapsed = Math.max(1, Math.round((Date.now() - activeTabuada.startedAt) / 1000));
        if (activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90) {
          stu.tabuadaMedals[`${activeTabuada.op}-${activeTabuada.num}`] = true;
          addXp(40);
        } else {
          addXp(15);
        }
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
      const qs = [
        ...Data.CPM_SIMULADO_PT.map((q) => ({ ...q, subject: 'Português' })),
        ...Data.CPM_SIMULADO_MAT.map((q) => ({ ...q, subject: 'Matemática' }))
      ];
      activeSimulado = { questions: qs, answers: Array(20).fill(null), index: 0, finished: false, result: null };
      render();
    };
    document.querySelectorAll('[data-sim-answer]').forEach((btn) => {
      btn.onclick = () => { activeSimulado.answers[activeSimulado.index] = Number(btn.getAttribute('data-sim-answer')); render(); };
    });
    const btnSimPrev = document.getElementById('btnSimPrev');
    if (btnSimPrev) btnSimPrev.onclick = () => { activeSimulado.index--; render(); };
    const btnSimNext = document.getElementById('btnSimNext');
    if (btnSimNext) btnSimNext.onclick = () => { activeSimulado.index++; render(); };
    const btnSimFinish = document.getElementById('btnSimFinish');
    if (btnSimFinish) btnSimFinish.onclick = () => {
      let pt = 0, mat = 0;
      activeSimulado.questions.forEach((q, i) => {
        if (activeSimulado.answers[i] === q.correctIndex) {
          if (q.subject === 'Português') pt += 1;
          else mat += 1;
        }
      });
      const mei = (pt + mat) / 2;
      const eliminated = pt < 4 || mat < 4;
      const result = { pt, mat, mei, eliminated, date: new Date().toISOString() };
      activeSimulado.finished = true;
      activeSimulado.result = result;
      stu.simuladoHistory.push(result);
      addXp(eliminated ? 40 : 100);
      saveFamily(true);
      render();
    };
    const btnCloseSimulado = document.getElementById('btnCloseSimulado');
    if (btnCloseSimulado) btnCloseSimulado.onclick = () => { activeSimulado = null; render(); };

    // Catecismo
    document.querySelectorAll('[data-cat-quiz]').forEach((btn) => {
      btn.onclick = () => {
        const [id, idxStr] = btn.getAttribute('data-cat-quiz').split(':');
        const lesson = Data.CATECHISM_LESSONS.find((l) => l.id === id);
        if (!lesson) return;
        if (Number(idxStr) === lesson.quiz.correctIndex) {
          stu.catechismDone[id] = true;
          addXp(25);
          alert('Muito bem! Resposta correta (+25 XP).');
          saveFamily(true);
          render();
        } else {
          alert('Quase lá! Releia a explicação acima e tente novamente.');
        }
      };
    });

    // Biblioteca
    document.querySelectorAll('[data-open-book]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-open-book');
        const book = [...Data.LIBRARY_ITEMS, ...(stu.customBooks || [])].find((b) => b.id === id);
        if (book) { activeReader = { book, page: 0 }; render(); }
      };
    });
    const btnCloseReader = document.getElementById('btnCloseReader');
    if (btnCloseReader) btnCloseReader.onclick = () => { activeReader = null; render(); };
    const btnReaderPrev = document.getElementById('btnReaderPrev');
    if (btnReaderPrev) btnReaderPrev.onclick = () => { activeReader.page--; render(); };
    const btnReaderNext = document.getElementById('btnReaderNext');
    if (btnReaderNext) btnReaderNext.onclick = () => { activeReader.page++; render(); };
    const btnReaderFinish = document.getElementById('btnReaderFinish');
    if (btnReaderFinish) btnReaderFinish.onclick = () => {
      stu.booksRead[activeReader.book.id] = true;
      addXp(30);
      activeReader = null;
      saveFamily(true);
      render();
    };

    // Tutor IA
    const btnSendTutor = document.getElementById('btnSendTutor');
    if (btnSendTutor) btnSendTutor.onclick = () => handleTutorSend();
    const tutorInput = document.getElementById('tutorInput');
    if (tutorInput) tutorInput.onkeydown = (e) => { if (e.key === 'Enter') handleTutorSend(); };

    // Conta / Auth Supabase
    const setAuthMsg = (msg) => { const el = document.getElementById('authMsg'); if (el) el.textContent = msg; };
    const btnSignUp = document.getElementById('btnSignUp');
    if (btnSignUp) btnSignUp.onclick = async () => {
      const email = document.getElementById('authEmail').value.trim();
      const pass = document.getElementById('authPassword').value;
      const name = document.getElementById('authGuardianName').value.trim();
      if (!email || pass.length < 6) return setAuthMsg('Informe um e-mail válido e senha com pelo menos 6 caracteres.');
      setAuthMsg('Criando conta...');
      const res = await Cloud.signUp(email, pass, name);
      if (res.error) return setAuthMsg(res.error);
      if (res.needsEmailConfirm) return setAuthMsg('Conta criada! Verifique seu e-mail para confirmar e depois clique em Entrar.');
      await pullStudentsFromCloud();
      render();
    };
    const btnSignIn = document.getElementById('btnSignIn');
    if (btnSignIn) btnSignIn.onclick = async () => {
      const email = document.getElementById('authEmail').value.trim();
      const pass = document.getElementById('authPassword').value;
      if (!email || !pass) return setAuthMsg('Informe e-mail e senha.');
      setAuthMsg('Entrando...');
      const res = await Cloud.signIn(email, pass);
      if (res.error) return setAuthMsg(res.error);
      await pullStudentsFromCloud();
      render();
    };
    const btnSyncNow = document.getElementById('btnSyncNow');
    if (btnSyncNow) btnSyncNow.onclick = async () => {
      setAuthMsg('Sincronizando...');
      await syncActiveStudentToCloud();
      setAuthMsg('✅ Sincronizado com sucesso!');
    };
    const btnSignOut = document.getElementById('btnSignOut');
    if (btnSignOut) btnSignOut.onclick = () => { Cloud.signOut(); render(); };

    // Responsável
    const btnUnlockGuardian = document.getElementById('btnUnlockGuardian');
    if (btnUnlockGuardian) btnUnlockGuardian.onclick = () => {
      const pin = document.getElementById('pinInput').value.trim();
      if (pin === family.guardianPin) { guardianUnlocked = true; render(); }
      else alert('PIN incorreto. (Padrão: 1234)');
    };
    const btnLockGuardian = document.getElementById('btnLockGuardian');
    if (btnLockGuardian) btnLockGuardian.onclick = () => { guardianUnlocked = false; render(); };

    const btnSaveProfile = document.getElementById('btnSaveProfile');
    if (btnSaveProfile) btnSaveProfile.onclick = () => {
      stu.studentName = document.getElementById('cfgName').value.trim() || 'Aluna';
      stu.avatar = document.getElementById('cfgAvatar').value || '🎒';
      stu.currentGrade = Math.max(1, Math.min(9, Number(document.getElementById('cfgCurGrade').value) || 4));
      stu.unlockedMaxGrade = Math.max(stu.currentGrade, Math.min(9, Number(document.getElementById('cfgMaxGrade').value) || stu.currentGrade));
      selectedGrade = stu.currentGrade;
      saveFamily(true);
      alert('Perfil do aluno atualizado!');
      render();
    };

    const btnCreateStudent = document.getElementById('btnCreateStudent');
    if (btnCreateStudent) btnCreateStudent.onclick = async () => {
      const name = document.getElementById('newStuName').value.trim();
      const grade = Math.max(1, Math.min(9, Number(document.getElementById('newStuGrade').value) || 4));
      const avatar = document.getElementById('newStuAvatar').value || '🎒';
      if (!name) return alert('Informe o nome do aluno.');
      const novo = makeStudent(name, grade, avatar);
      family.students.push(novo);
      family.activeStudentId = novo.localId;
      selectedGrade = novo.currentGrade;
      saveFamily(true);
      alert(`Perfil "${name}" criado com sucesso!`);
      render();
    };

    const btnChangePin = document.getElementById('btnChangePin');
    if (btnChangePin) btnChangePin.onclick = () => {
      const np = document.getElementById('newPinInput').value.trim();
      if (np.length < 4) return alert('Escolha um PIN com pelo menos 4 caracteres.');
      family.guardianPin = np;
      saveFamily(false);
      alert('PIN do responsável atualizado!');
      render();
    };

    const btnAddVideo = document.getElementById('btnAddVideo');
    if (btnAddVideo) btnAddVideo.onclick = () => {
      const title = document.getElementById('vidTitle').value.trim();
      const subject = document.getElementById('vidSubject').value.trim() || 'Reforço';
      const ytId = extractYoutubeId(document.getElementById('vidUrl').value);
      if (!title || !ytId) return alert('Informe um título e um link/ID válido do YouTube.');
      stu.videos.unshift({ id: `vid-${Date.now()}`, title, subject, grade: stu.currentGrade, youtubeId: ytId });
      saveFamily(true);
      alert('Vídeo adicionado na Sala de Vídeo!');
      render();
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
      saveFamily(true);
      alert('Horário adicionado à rotina!');
      render();
    };

    document.querySelectorAll('[data-del-routine]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-del-routine');
        stu.routine = stu.routine.filter((r) => r.id !== id);
        saveFamily(true);
        render();
      };
    });
  }

  // Navegação global + Drawer mobile + PWA
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.getAttribute('data-view')));
  });
  document.getElementById('headerTimerBtn').addEventListener('click', () => { toggleTimer(); render(); });
  document.getElementById('headerSwitchBtn').addEventListener('click', () => setView('perfis'));
  document.getElementById('headerCloudBtn').addEventListener('click', () => setView('conta'));
  document.getElementById('btnOpenDrawer').addEventListener('click', openDrawer);
  document.getElementById('btnCloseDrawer').addEventListener('click', closeDrawer);
  document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  render();
})();
