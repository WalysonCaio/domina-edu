# PRD — DominaEdu

## 1. Visão do Produto
O **DominaEdu** é uma plataforma web/PWA de reforço escolar contínuo para o **Ensino Fundamental (1º ao 9º ano)** com foco em **rotina diária estruturada** e preparação de longo prazo para o processo seletivo do **Colégio da Polícia Militar de Pernambuco (CPM-PE — 6º ano EF, banca IAUPE)**.

## 2. Perfil Inicial de Uso
- **Aluna-alvo inicial:** 10 anos, concluindo o 4º ano EF (2026), cursando o 5º ano em 2027, com prova prevista para ingresso no 6º ano do CPM-PE em 2028.
- **Experiência desejada:** leve, gamificada (XP, ofensiva diária, classes/patentes inspiradas no Duolingo), prática diária progressiva (estilo Kumon), habilidades adaptativas (estilo IXL/ANTON) e tudo dentro do próprio app sem distrações externas.

## 3. Pilares Funcionais
1. **Rotina com Horário por Disciplina:** grade diária/semanal configurável pelo responsável, cronômetro ativo de foco, registro automático de tempo estudado e heatmap semanal.
2. **Trilhas Progressivas (1º ao 5º e 6º ao 9º ano):** todas as disciplinas da BNCC (Português, Matemática, Ciências, História, Geografia, Inglês e Ensino Religioso), com desbloqueio progressivo conforme o domínio (SmartScore >= 80) ou ajuste do responsável.
3. **Arena da Tabuada e Cálculo Mental (Kumon):** treino diário de adição, subtração, multiplicação (1 a 10) e divisão com meta de tempo + precisão (>= 90%), repetindo automaticamente os fatos errados até fixar.
4. **Modo Foco Colégio Militar (CPM-PE — 6º Ano):**
   - Árvore completa do **Anexo A** oficial (Português: Leitura/Compreensão + Análise Linguística; Matemática: 9 eixos oficiais).
   - **Simulado Oficial IAUPE:** 20 questões (10 Português + 10 Matemática, alternativas A–E), cronômetro de 3h, cálculo da **MEI = (NPP + NPM) / 2**, alerta de eliminação para nota < 4,0 em qualquer prova e destaque do critério de desempate (maior nota em Português).
5. **Ensino Religioso (Catecismo Católico):** trilha em perguntas e respostas baseada no [Compêndio do Catecismo da Igreja Católica (Vatican.va)](https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_po.html) (Credo, Sacramentos, Mandamentos/Virtudes e Orações), com explicação acessível e quiz.
6. **Biblioteca Interna (Livros e HQs):** leitor interno para obras de domínio público ([MEC Livros](https://www.gov.br/mec/pt-br/mec-livros)), livros ilustrados abertos ([StoryWeaver](https://storyweaver.org.in/)) e tirinhas/HQs educativas, gerando XP por leitura concluída.
7. **Sala de Vídeo Curada (YouTube interno):** reprodutor embutido (`youtube-nocookie.com`) apenas com vídeos aprovados e cadastrados pelo responsável.
8. **Tutor IA (Gemini):** assistente pedagógico seguro via Edge Function do Supabase que explica passo a passo para crianças sem entregar a resposta pronta logo de cara.
9. **Modo Responsável (PIN):** área protegida por PIN (padrão `1234`) para configurar horários, cadastrar vídeos do YouTube, adicionar livros/PDFs, desbloquear anos/habilidades e acompanhar o boletim.
