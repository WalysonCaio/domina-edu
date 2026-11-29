# ARCHITECTURE — DominaEdu

## 1. Stack (Inspirada no Jornada do Caçador, modular desde a v1)
- **Front-end PWA:** `dist/` em HTML5, CSS3 e JavaScript modular puro (sem build complexo, abre direto e publica em segundos na Cloudflare Workers Assets via `wrangler.jsonc`).
- **Banco de Dados, Auth e Acervo:** Nova conta **Supabase** (PostgreSQL com RLS restritivo desde a migration `001`, Supabase Storage para PDFs/imagens da Biblioteca/HQs).
- **IA Tutor Segura:** `supabase/functions/tutor-gemini/index.ts` (Deno zero-deps usando `fetch` nativo para evitar estouro de memória/limite de worker). A `GEMINI_API_KEY` fica apenas como secret do Supabase.
- **Hospedagem:** Nova conta **Cloudflare Workers** (`npx wrangler deploy` ou integração direta com GitHub).

## 2. Estrutura de Pastas
```text
domina-edu/
├── README.md
├── PRD.md
├── ARCHITECTURE.md
├── CLAUDE.md
├── wrangler.jsonc
├── .gitignore
├── dist/
│   ├── index.html
│   ├── styles.css
│   ├── manifest.webmanifest
│   ├── sw.js
│   ├── icon.svg
│   └── js/
│       ├── config.js          # Chaves públicas Supabase + URL da Edge Function
│       ├── curriculum-data.js # BNCC 1º–9º, Anexo A CPM-PE, Catecismo, Biblioteca, Vídeos
│       ├── math-generator.js  # Gerador paramétrico de Matemática + Tabuada Kumon
│       └── app.js             # Estado offline-first, Rotina, Cronômetro, Simulado, Tutor IA
└── supabase/
    ├── migrations/
    │   └── 001_domina_edu_init.sql
    ├── seed/
    │   └── 001_seed_inicial.sql
    └── functions/
        └── tutor-gemini/
            └── index.ts
```

## 3. Divisão de Trabalho entre IAs
| IA | Responsabilidade Principal |
| :--- | :--- |
| **Gemini** | Arquitetura, currículo BNCC + Anexo A CPM-PE, banco de questões revisado, lições do Catecismo, histórias/tirinhas educativas e código base |
| **Codex** | Evoluções de código no repositório, sincronização completa com Supabase, novos geradores matemáticos paramétricos, testes automatizados |
| **Claude (Free)** | Revisões pontuais de UI/UX e depuração cirúrgica (sempre enviando 1 arquivo por vez) |

## 4. Roadmap de Ondas
- **Onda 1 (Entregue neste Starter Kit):** PWA completo funcionando offline/local + schema SQL com RLS + Edge Function do Tutor Gemini + Rotina/Cronômetro + Tabuada Kumon + Trilhas 1º–9º + Modo CPM-PE 6º ano + Catecismo + Biblioteca + Player YouTube + Modo Responsável por PIN.
- **Onda 2 (Codex + Supabase):** Ativar login Supabase Auth, sincronização em tempo real do progresso/XP e upload de PDFs/HQs no bucket `library-files`.
- **Onda 3 (Gemini + Codex):** Expandir banco de questões para 500+ itens do 4º/5º ano + CPM-PE (Português com tirinhas/textos longos e Matemática com figuras SVG) e flashcards estilo Quizlet.
- **Onda 4 (Polimento com Claude Free):** Micro-animações de conquista, certificado imprimível semanal e ajustes finos de acessibilidade.
