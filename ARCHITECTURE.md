# ARCHITECTURE — DominaEdu

## 1. Stack (Inspirada no Jornada do Caçador, modular desde a v1)
- **Front-end PWA:** `dist/` em HTML5, CSS3 e JavaScript modular puro (publicado na Cloudflare Workers Assets via `wrangler.jsonc`).
- **Banco de Dados, Auth e Acervo:** **Supabase** (`ktdzlgjpbxupkssaxexc`) com RLS restritivo (`001` e `002`), bucket `library-files` e cliente REST leve sem dependências (`dist/js/supabase-client.js`).
- **IA Tutor Segura:** `supabase/functions/tutor-gemini/index.ts` (Deno zero-deps com `fetch` nativo e validação JWT).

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
│       ├── config.js          # Chaves públicas Supabase
│       ├── supabase-client.js # Auth do Responsável + Sync de student_profiles + Tutor JWT
│       ├── curriculum-data.js # BNCC 1º–9º, Anexo A CPM-PE, Catecismo, Biblioteca, Vídeos
│       ├── math-generator.js  # Gerador paramétrico de Matemática + Arena da Tabuada
│       └── app.js             # Perfis, Rotina, Perfil do Aluno, Trilhas, Simulado, Responsável
└── supabase/
    ├── migrations/
    │   ├── 001_domina_edu_init.sql
    │   └── 002_family_profiles_and_sync.sql
    ├── seed/
    │   └── 001_seed_inicial.sql
    └── functions/
        └── tutor-gemini/
            └── index.ts
```

## 3. Roadmap de Ondas
- **Etapa 2.1 (Entregue agora):** Conta do Responsável (Login/Cadastro Supabase), criação/gestão de múltiplos Perfis de Alunos (`student_profiles`), revisão livre de anos anteriores, tela de Perfil e responsividade inspiradas no Jornada do Caçador, remoção de marcas de terceiros e envio do JWT ao Tutor Gemini.
- **Etapa 2.2 (Próxima):** Biblioteca extensa de aulas-resumo escolares (1º ao 9º ano) + Ensino Religioso completo (4 partes do Compêndio) + upload de PDFs/HQs no Storage.
- **Etapa 2.3:** Expansão do banco de questões 4º/5º ano + 3 simulados completos padrão IAUPE (CPM-PE).
