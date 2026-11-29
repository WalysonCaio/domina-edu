# PRD — DominaEdu

## 1. Visão do Produto
O **DominaEdu** é uma plataforma web/PWA de reforço escolar contínuo para o **Ensino Fundamental (1º ao 9º ano)** com foco em **rotina diária estruturada** e preparação gradual para o processo seletivo do **Colégio da Polícia Militar de Pernambuco (CPM-PE — 6º ano EF, banca IAUPE)**.

## 2. Modelo de Contas e Perfis
- **Conta do Responsável (Supabase Auth):** login por e-mail e senha para sincronizar o progresso na nuvem entre celular e notebook e autenticar o Tutor IA (Gemini).
- **Perfis de Alunos:** criados e gerenciados pelo Responsável dentro da conta da família (nome, avatar, ano atual, meta CPM-PE, rotina por disciplina e boletim). O aluno acessa seu perfil com 1 toque; o Painel do Responsável é protegido por PIN.

## 3. Pilares Funcionais
1. **Rotina com Horário por Disciplina:** grade diária configurável pelo responsável, cronômetro ativo de foco, registro automático de tempo estudado e heatmap semanal.
2. **Trilhas Progressivas (1º ao 5º e 6º ao 9º ano) com Revisão Livre:** todos os anos até o ano atual do aluno ficam **100% liberados para revisão**; os anos seguintes desbloqueiam por domínio (SmartScore >= 80) ou liberação manual do responsável.
3. **Arena da Tabuada (Cálculo Rápido):** treino diário cronometrado de adição, subtração, multiplicação (1 a 10) e divisão com meta de precisão (>= 90%) e velocidade (<= 90s), repetindo os pontos fracos até fixar.
4. **Modo Foco Colégio Militar (CPM-PE — 6º Ano):** Anexo A oficial + Simulado Oficial IAUPE (20 questões: 10 PT + 10 MAT, A–E, 3h, corte 4,0 por prova, MEI e desempate em Português).
5. **Ensino Religioso (Catecismo Católico):** trilha em perguntas e respostas baseada no [Compêndio do Catecismo da Igreja Católica (Vatican.va)](https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_po.html).
6. **Biblioteca Interna (Livros, HQs e Assuntos Escolares) + Sala de Vídeo Curada:** leitor interno para obras abertas ([MEC Livros](https://www.gov.br/mec/pt-br/mec-livros), [StoryWeaver](https://storyweaver.org.in/)) + reprodutor `youtube-nocookie.com` sem distrações.
7. **Tutor IA (Gemini):** assistente pedagógico seguro via Edge Function do Supabase.
