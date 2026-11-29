// DominaEdu — Núcleo da Aplicação (Offline-first + pronto para Supabase & Tutor Gemini)
(function () {
  'use strict';

  const STORAGE_KEY = 'domina_edu_state_v1';
  const Data = window.DominaData;
  const MathGen = window.DominaMath;
  const Config = window.DOMINA_CONFIG;

  const defaultState = {
    studentName: 'Estudante',
    currentGrade: 4,
    unlockedMaxGrade: 5,
    xp: 0,
    streakDays: 1,
    lastStudyDay: new Date().toISOString().slice(0, 10),
    studySecondsToday: 0,
    guardianPin: Config.DEFAULT_GUARDIAN_PIN,
    routine: JSON.parse(JSON.stringify(Data.DEFAULT_ROUTINE)),
    skillScores: {}, // { skillId: 0..100 }
    errorNotebook: [], // [{ stem, explanation, subject, at }]
    tabuadaMedals: {}, // { 'mul-7': true }
    catechismDone: {}, // { 'cat-01': true }
    simuladoHistory: [],
    booksRead: {},
    videos: JSON.parse(JSON.stringify(Data.DEFAULT_VIDEOS)),
    customBooks: [],
    tutorMessages: [
      { role: 'ai', text: 'Oi! Eu sou o Tutor DominaEdu. Pode mandar sua dúvida de Matemática, Português, Tabuada, CPM-PE ou Catecismo que eu explico passo a passo!' }
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      return Object.assign(JSON.parse(JSON.stringify(defaultState)), JSON.parse(raw));
    } catch (_) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  let state = loadState();
  let activeView = 'rotina';
  let selectedGrade = state.currentGrade;
  let timerRunning = false;
  let timerInterval = null;
  let guardianUnlocked = false;

  // Sessões ativas em memória
  let activeSkillSession = null;
  let activeTabuada = null;
  let activeSimulado = null;
  let activeReader = null;

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    renderHeader();
  }

  function addXp(points) {
    state.xp += points;
    const today = new Date().toISOString().slice(0, 10);
    if (state.lastStudyDay !== today) {
      state.streakDays += 1;
      state.lastStudyDay = today;
      state.studySecondsToday = 0;
    }
    saveState();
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

  function isSkillUnlocked(skill) {
    if (!skill.unlockAfter) return true;
    return (state.skillScores[skill.unlockAfter] || 0) >= Config.MASTERY_UNLOCK_SCORE;
  }

  function toggleTimer() {
    timerRunning = !timerRunning;
    if (timerRunning) {
      timerInterval = setInterval(() => {
        state.studySecondsToday += 1;
        if (state.studySecondsToday % 300 === 0) addXp(10); // +10 XP a cada 5 min focado
        renderHeader();
      }, 1000);
    } else if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      saveState();
    }
    renderHeader();
  }

  function renderHeader() {
    const rank = getRank(state.xp);
    document.getElementById('headerStudentName').textContent = `${state.studentName} • ${state.currentGrade}º Ano`;
    document.getElementById('headerRank').textContent = `${rank.badge} ${rank.name}`;
    document.getElementById('headerXp').textContent = `⭐ ${state.xp} XP`;
    document.getElementById('headerStreak').textContent = `🔥 ${state.streakDays} dia(s)`;
    const btn = document.getElementById('headerTimerBtn');
    btn.textContent = `${timerRunning ? '⏸️' : '⏱️'} ${formatTime(state.studySecondsToday)}`;
  }

  function setView(view) {
    activeView = view;
    document.querySelectorAll('[data-view]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-view') === view);
    });
    render();
  }

  // ==================== VIEWS ====================
  function renderRotina() {
    const doneCount = state.routine.filter((r) => r.done).length;
    const pct = state.routine.length ? Math.round((doneCount / state.routine.length) * 100) : 0;
    const rank = getRank(state.xp);
    const nextRank = Data.RANKS.find((r) => r.minXp > state.xp);

    return `
      <div class="grid-2">
        <div class="card">
          <h2>📅 Rotina de Hoje</h2>
          <p class="muted">Conclua cada bloco no horário combinado para manter sua ofensiva e subir de classe.</p>
          <div style="margin:12px 0 16px;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:700;margin-bottom:6px;">
              <span>Progresso do dia</span><span>${doneCount}/${state.routine.length} (${pct}%)</span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
          ${state.routine.map((item) => `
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
              ${formatTime(state.studySecondsToday)}
            </div>
            <button class="btn ${timerRunning ? 'warning' : 'success'}" id="btnMainTimer">
              ${timerRunning ? '⏸️ Pausar Cronômetro' : '▶️ Iniciar Sessão de Estudo'}
            </button>
          </div>

          <div class="card">
            <h3>🏅 Sua Classe &amp; Meta CPM-PE 2028</h3>
            <p><strong>${rank.badge} ${rank.name}</strong> — ${state.xp} XP acumulado</p>
            <p class="muted">${nextRank ? `Faltam <strong>${nextRank.minXp - state.xp} XP</strong> para alcançar <strong>${nextRank.badge} ${nextRank.name}</strong>.` : 'Você atingiu a patente máxima!'}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <button class="btn sm" data-jump="tabuada">✖️ Ir para Tabuada</button>
              <button class="btn sm secondary" data-jump="cpm">🎖️ Treinar CPM-PE</button>
            </div>
          </div>

          <div class="card">
            <h3>📝 Caderno de Erros (${state.errorNotebook.length})</h3>
            ${state.errorNotebook.length === 0
              ? '<p class="muted">Nenhum erro pendente! Continue praticando nas trilhas.</p>'
              : state.errorNotebook.slice(-3).reverse().map((e) => `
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

  function renderTrilhas() {
    if (activeSkillSession) return renderSkillPractice();

    const pills = Data.GRADES_CATALOG.map((g) => {
      const locked = g.grade > state.unlockedMaxGrade;
      return `<button class="grade-pill ${selectedGrade === g.grade ? 'active' : ''} ${locked ? 'locked' : ''}" data-select-grade="${g.grade}">
        ${locked ? '🔒 ' : ''}${g.label}
      </button>`;
    }).join('');

    const gradeInfo = Data.GRADES_CATALOG.find((g) => g.grade === selectedGrade) || Data.GRADES_CATALOG[3];
    const skills = Data.SKILLS.filter((s) => s.grade === selectedGrade);

    return `
      <div class="card">
        <h2>📚 Trilhas do 1º ao 9º Ano (Liberação Progressiva)</h2>
        <p class="muted">Domine cada habilidade com pontuação 80+ para desbloquear o próximo degrau. O responsável também pode liberar outros anos no Modo Responsável.</p>
        <div class="grade-pills">${pills}</div>
        <p><strong>${gradeInfo.stage} — ${gradeInfo.label}:</strong> ${gradeInfo.subjects.join(' • ')}</p>
      </div>

      ${selectedGrade > state.unlockedMaxGrade ? `
        <div class="card">
          <h3>🔒 Nível bloqueado por progressão</h3>
          <p class="muted">Complete as habilidades do ${state.unlockedMaxGrade}º ano (ou peça ao responsável para liberar) para avançar para o ${selectedGrade}º ano.</p>
        </div>
      ` : `
        <div class="grid-3">
          ${skills.length === 0 ? `
            <div class="card" style="grid-column:1/-1;">
              <h3>Trilha do ${selectedGrade}º Ano pronta para expansão</h3>
              <p class="muted">As habilidades do 4º e 5º ano (base CPM-PE) já estão ativas neste pacote inicial. Você pode adicionar novas habilidades deste ano direto no Supabase ou via Codex.</p>
            </div>
          ` : skills.map((s) => {
            const score = state.skillScores[s.id] || 0;
            const unlocked = isSkillUnlocked(s);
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
                  ${unlocked ? (score >= 80 ? '⭐ Revisar Habilidade' : '▶️ Praticar Agora') : 'Domine a anterior (80+)'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderSkillPractice() {
    const s = activeSkillSession.skill;
    const q = activeSkillSession.currentQ;
    const score = state.skillScores[s.id] || 0;
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <button class="btn sm secondary" id="btnExitSkill">← Voltar às Trilhas</button>
          <strong>${escapeHtml(s.subject)} • ${escapeHtml(s.title)}</strong>
          <span class="metric-chip xp">Domínio: ${score}/100</span>
        </div>

        <details style="background:var(--surface-soft);padding:10px 14px;border-radius:12px;margin-bottom:14px;">
          <summary style="cursor:pointer;font-weight:700;color:var(--primary-dark);">💡 Aprenda com um exemplo (estilo IXL)</summary>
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
          <div style="margin-top:12px;display:flex;gap:10px;">
            <button class="btn" id="btnNextSkillQ">Próxima Questão →</button>
            <button class="btn secondary" data-ask-tutor="${escapeHtml(q.stem)}">🤖 Pedir ajuda ao Tutor IA</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderTabuada() {
    if (!activeTabuada) {
      const medalsCount = Object.keys(state.tabuadaMedals).length;
      return `
        <div class="card">
          <h2>✖️ Arena da Tabuada (Método Kumon)</h2>
          <p class="muted">Faça 1 folha rápida de 10 contas. Para ganhar a medalha da folha, acerte pelo menos <strong>9 de 10</strong> em menos de <strong>90 segundos</strong>!</p>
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
              <label><strong>Tabuada (1 a 10 ou Mista)</strong></label>
              <select id="tabNum">
                <option value="0">Aleatória (2 a 9)</option>
                ${[2,3,4,5,6,7,8,9,10].map((n) => `<option value="${n}" ${n === 7 ? 'selected' : ''}>Tabuada do ${n} ${state.tabuadaMedals['mul-' + n] ? '🏅' : ''}</option>`).join('')}
              </select>
            </div>
          </div>
          <button class="btn success" id="btnStartTabuada" style="margin-top:14px;">▶️ Iniciar Folha Kumon (10 contas)</button>
        </div>
      `;
    }

    if (activeTabuada.finished) {
      const passed = activeTabuada.correct >= 9 && activeTabuada.elapsed <= 90;
      return `
        <div class="card">
          <h2>${passed ? '🏅 Folha Kumon Dominada!' : '💪 Bom treino! Vamos tentar mais rápido'}</h2>
          <p><strong>Acertos:</strong> ${activeTabuada.correct} / ${activeTabuada.items.length} &nbsp;|&nbsp; <strong>Tempo:</strong> ${activeTabuada.elapsed}s</p>
          <p class="muted">${passed ? 'Você bateu a meta de precisão (≥ 9/10) e velocidade (≤ 90s) e ganhou +40 XP!' : 'Meta Kumon: acertar 9 ou 10 em até 90 segundos. Pratique de novo para fixar!'}</p>
          <button class="btn" id="btnResetTabuada">Escolher outra folha</button>
        </div>
      `;
    }

    const item = activeTabuada.items[activeTabuada.index];
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong>Folha Kumon • Conta ${activeTabuada.index + 1} de ${activeTabuada.items.length}</strong>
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

    const last = state.simuladoHistory[state.simuladoHistory.length - 1];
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
    return `
      <div class="card">
        <h2>✝️ Ensino Religioso — Catecismo da Igreja Católica</h2>
        <p class="muted">Trilha de perguntas e respostas baseada no Compêndio oficial do Catecismo da Igreja Católica (Vatican.va), adaptada em linguagem clara para crianças e jovens.</p>
      </div>
      ${Data.CATECHISM_LESSONS.map((l) => {
        const done = Boolean(state.catechismDone[l.id]);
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

    const allBooks = [...Data.LIBRARY_ITEMS, ...state.customBooks];
    return `
      <div class="card">
        <h2>📖 Espaço de Leitura (Livros &amp; HQs no App)</h2>
        <p class="muted">Leia histórias completas dentro do DominaEdu sem abrir sites externos. Você pode adicionar novos livros/textos ou PDFs pelo Modo Responsável e Supabase Storage.</p>
        <div class="grid-3" style="margin-top:12px;">
          ${allBooks.map((b) => `
            <div class="skill-card">
              <div>
                <small style="font-weight:700;color:var(--primary-dark);">${escapeHtml(b.type)} • ${escapeHtml(b.grade)}</small>
                <h3 style="margin:6px 0;">${escapeHtml(b.title)}</h3>
                <p class="muted" style="margin:0;">${escapeHtml(b.author)} • ${state.booksRead[b.id] ? '✅ Lido' : `${b.pages.length} pág.`}</p>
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
          ${state.videos.map((v) => `
            <div class="card" style="margin:0;">
              <strong>${escapeHtml(v.title)}</strong>
              <div class="muted" style="margin-bottom:8px;">${escapeHtml(v.subject)} • ${v.grade}º Ano</div>
              ${v.youtubeId ? `
                <div class="video-frame">
                  <iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?rel=0" allowfullscreen loading="lazy" title="${escapeHtml(v.title)}"></iframe>
                </div>
              ` : `<p class="muted">${escapeHtml(v.note || 'Adicione um vídeo do YouTube no Modo Responsável.')}</p>`}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTutor() {
    const connected = Boolean(Config.TUTOR_ENDPOINT);
    return `
      <div class="card">
        <h2>🤖 Tutor IA (Gemini)</h2>
        <p class="muted">
          Status: <strong>${connected ? '🟢 Conectado à Edge Function tutor-gemini' : '🟡 Modo offline (configure SUPABASE_URL em dist/js/config.js + GEMINI_API_KEY no Supabase para ativar o Gemini)'}</strong>
        </p>
        <div style="max-height:360px;overflow-y:auto;padding:12px;background:#f8fafc;border:1px solid var(--border);border-radius:12px;margin:12px 0;">
          ${state.tutorMessages.map((m) => `
            <div style="margin-bottom:10px;text-align:${m.role === 'user' ? 'right' : 'left'};">
              <div style="display:inline-block;max-width:85%;padding:10px 14px;border-radius:14px;background:${m.role === 'user' ? 'var(--primary)' : '#fff'};color:${m.role === 'user' ? '#fff' : 'var(--text)'};border:1px solid var(--border);text-align:left;">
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
        <div class="card" style="max-width:420px;margin:0 auto;">
          <h2>🔐 Modo Responsável</h2>
          <p class="muted">Digite o PIN para configurar horários, cadastrar vídeos do YouTube, liberar anos escolares ou adicionar textos na Biblioteca. (PIN padrão: <strong>1234</strong>)</p>
          <input type="password" id="pinInput" placeholder="Digite o PIN" style="margin:10px 0;" />
          <button class="btn" id="btnUnlockGuardian">Entrar no Painel</button>
        </div>
      `;
    }

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h2>🔐 Painel do Responsável</h2>
          <button class="btn sm secondary" id="btnLockGuardian">Bloquear</button>
        </div>
        <div class="grid-2" style="margin-top:12px;">
          <div>
            <label><strong>Nome da Aluna</strong></label>
            <input type="text" id="cfgName" value="${escapeHtml(state.studentName)}" />
          </div>
          <div>
            <label><strong>Ano Escolar Liberado (1 a 9)</strong></label>
            <input type="number" id="cfgMaxGrade" min="1" max="9" value="${state.unlockedMaxGrade}" />
          </div>
        </div>
        <button class="btn success sm" id="btnSaveProfile" style="margin-top:10px;">Salvar Perfil e Nível</button>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>🎬 Cadastrar Vídeo do YouTube na Sala de Vídeo</h3>
          <p class="muted">Cole o link normal do YouTube ou apenas o ID (ex.: <code>dQw4w9WgXcQ</code>).</p>
          <input type="text" id="vidTitle" placeholder="Título da aula (ex.: Frações passo a passo)" style="margin-bottom:8px;" />
          <input type="text" id="vidSubject" placeholder="Matéria (ex.: Matemática)" style="margin-bottom:8px;" />
          <input type="text" id="vidUrl" placeholder="Link do YouTube ou ID do vídeo" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddVideo">+ Adicionar Vídeo</button>
        </div>

        <div class="card">
          <h3>📅 Adicionar Bloco na Rotina Diária</h3>
          <input type="time" id="rtTime" value="16:00" style="margin-bottom:8px;" />
          <input type="text" id="rtSubject" placeholder="Disciplina (ex.: Ciências)" style="margin-bottom:8px;" />
          <input type="text" id="rtFocus" placeholder="Objetivo (ex.: 15 min de revisão)" style="margin-bottom:8px;" />
          <button class="btn sm" id="btnAddRoutine">+ Adicionar Horário</button>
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
    const input = document.getElementById('tutorInput');
    const text = (prefill ?? (input ? input.value : '')).trim();
    if (!text) return;
    state.tutorMessages.push({ role: 'user', text });
    if (input) input.value = '';
    saveState();
    render();

    if (!Config.TUTOR_ENDPOINT) {
      state.tutorMessages.push({
        role: 'ai',
        text: 'Dica rápida (modo local): quebre o problema em partes pequenas, sublinhe os dados importantes e tente resolver um passo por vez. Quando você conectar sua conta Supabase + GEMINI_API_KEY, eu passo a responder com a IA completa do Gemini!'
      });
      saveState();
      render();
      return;
    }

    try {
      const res = await fetch(Config.TUTOR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: Config.SUPABASE_ANON_KEY },
        body: JSON.stringify({ message: text, grade: state.currentGrade, subject: 'Geral' })
      });
      const data = await res.json();
      state.tutorMessages.push({ role: 'ai', text: data.reply || data.error || 'Sem resposta no momento.' });
    } catch (_) {
      state.tutorMessages.push({ role: 'ai', text: 'Não consegui falar com o servidor do Tutor agora. Verifique sua conexão ou a configuração no Supabase.' });
    }
    saveState();
    render();
  }

  function render() {
    renderHeader();
    const root = document.getElementById('appContent');
    if (activeView === 'rotina') root.innerHTML = renderRotina();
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
    document.querySelectorAll('[data-toggle-routine]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-toggle-routine');
        const item = state.routine.find((r) => r.id === id);
        if (item) {
          item.done = !item.done;
          if (item.done) addXp(25);
          saveState();
          render();
        }
      };
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.onclick = () => setView(btn.getAttribute('data-jump'));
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
        const prev = state.skillScores[skillId] || 0;
        if (idx === activeSkillSession.currentQ.correctIndex) {
          state.skillScores[skillId] = Math.min(100, prev + 20);
          addXp(20);
        } else {
          state.skillScores[skillId] = Math.max(0, prev - 5);
          state.errorNotebook.push({
            subject: activeSkillSession.skill.subject,
            stem: activeSkillSession.currentQ.stem,
            explanation: activeSkillSession.currentQ.explanation,
            at: new Date().toISOString()
          });
        }
        saveState();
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

    // Tabuada Kumon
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
          state.tabuadaMedals[`${activeTabuada.op}-${activeTabuada.num}`] = true;
          addXp(40);
        } else {
          addXp(15);
        }
        saveState();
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
      btn.onclick = () => {
        activeSimulado.answers[activeSimulado.index] = Number(btn.getAttribute('data-sim-answer'));
        render();
      };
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
      state.simuladoHistory.push(result);
      addXp(eliminated ? 40 : 100);
      saveState();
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
          state.catechismDone[id] = true;
          addXp(25);
          alert('Muito bem! Resposta correta (+25 XP).');
          saveState();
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
        const book = [...Data.LIBRARY_ITEMS, ...state.customBooks].find((b) => b.id === id);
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
      state.booksRead[activeReader.book.id] = true;
      addXp(30);
      activeReader = null;
      saveState();
      render();
    };

    // Tutor IA
    const btnSendTutor = document.getElementById('btnSendTutor');
    if (btnSendTutor) btnSendTutor.onclick = () => handleTutorSend();
    const tutorInput = document.getElementById('tutorInput');
    if (tutorInput) tutorInput.onkeydown = (e) => { if (e.key === 'Enter') handleTutorSend(); };

    // Responsável
    const btnUnlockGuardian = document.getElementById('btnUnlockGuardian');
    if (btnUnlockGuardian) btnUnlockGuardian.onclick = () => {
      const pin = document.getElementById('pinInput').value.trim();
      if (pin === state.guardianPin) { guardianUnlocked = true; render(); }
      else alert('PIN incorreto. (Padrão: 1234)');
    };
    const btnLockGuardian = document.getElementById('btnLockGuardian');
    if (btnLockGuardian) btnLockGuardian.onclick = () => { guardianUnlocked = false; render(); };
    const btnSaveProfile = document.getElementById('btnSaveProfile');
    if (btnSaveProfile) btnSaveProfile.onclick = () => {
      state.studentName = document.getElementById('cfgName').value.trim() || 'Estudante';
      state.unlockedMaxGrade = Math.max(1, Math.min(9, Number(document.getElementById('cfgMaxGrade').value) || 5));
      saveState();
      alert('Perfil atualizado!');
      render();
    };
    const btnAddVideo = document.getElementById('btnAddVideo');
    if (btnAddVideo) btnAddVideo.onclick = () => {
      const title = document.getElementById('vidTitle').value.trim();
      const subject = document.getElementById('vidSubject').value.trim() || 'Reforço';
      const ytId = extractYoutubeId(document.getElementById('vidUrl').value);
      if (!title || !ytId) return alert('Informe um título e um link/ID válido do YouTube.');
      state.videos.unshift({ id: `vid-${Date.now()}`, title, subject, grade: state.currentGrade, youtubeId: ytId });
      saveState();
      alert('Vídeo adicionado na Sala de Vídeo!');
      render();
    };
    const btnAddRoutine = document.getElementById('btnAddRoutine');
    if (btnAddRoutine) btnAddRoutine.onclick = () => {
      const time = document.getElementById('rtTime').value || '16:00';
      const subject = document.getElementById('rtSubject').value.trim();
      const focus = document.getElementById('rtFocus').value.trim() || 'Bloco de estudo';
      if (!subject) return alert('Informe a disciplina.');
      state.routine.push({ id: `r-${Date.now()}`, time, duration: 20, subject, focus, done: false });
      state.routine.sort((a, b) => a.time.localeCompare(b.time));
      saveState();
      alert('Horário adicionado à rotina!');
      render();
    };
  }

  // Navegação global + PWA SW
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.getAttribute('data-view')));
  });
  document.getElementById('headerTimerBtn').addEventListener('click', () => { toggleTimer(); render(); });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  render();
})();
