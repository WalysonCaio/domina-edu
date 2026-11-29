// DominaEdu — Ensino Religioso Completo baseado no Compêndio do Catecismo da Igreja Católica (Vatican.va)
(function (root) {
  'use strict';

  const CATECHISM_PARTS = [
    'Todas',
    'Parte I — Profissão da Fé',
    'Parte II — Os Sacramentos',
    'Parte III — Vida em Cristo',
    'Parte IV — A Oração Cristã'
  ];

  const CATECHISM_FULL_LESSONS = [
    // PARTE I — PROFISSÃO DA FÉ
    {
      id: 'cat-01', part: 'Parte I — Profissão da Fé', num: 1,
      question: 'Qual é o desígnio de Deus acerca do homem?',
      official: 'Deus, infinitamente perfeito e bem-aventurado em si mesmo, num desígnio de pura bondade, criou livremente o homem para o tornar participante da sua vida bem-aventurada.',
      kidText: 'Deus não precisava de nada, mas criou cada pessoa por amor puro para que possamos conhecê-Lo, amar o próximo e ser felizes para sempre com Ele.',
      prayer: 'Obrigado, Senhor, pela minha vida e pela minha família. Ensina-me a aprender com alegria hoje.',
      quiz: { stem: 'Segundo o Compêndio do Catecismo, por que Deus criou o ser humano?', options: ['Por pura bondade e amor, para participar da Sua vida feliz', 'Por obrigação', 'Por acaso, sem propósito', 'Apenas para acumular riquezas'], correctIndex: 0 }
    },
    {
      id: 'cat-02', part: 'Parte I — Profissão da Fé', num: 18,
      question: 'Como a Sagrada Escritura (Bíblia) nos ensina a verdade?',
      official: 'A Sagrada Escritura é a Palavra de Deus enquanto escrita sob a inspiração do Espírito Santo, dividida em Antigo Testamento (46 livros) e Novo Testamento (27 livros).',
      kidText: 'A Bíblia é como uma grande biblioteca de 73 livros inspirados por Deus. O Antigo Testamento prepara a vinda de Jesus, e o Novo Testamento conta a vida, os ensinamentos e a Ressurreição de Jesus.',
      prayer: 'Senhor, abre meu coração para entender e viver a Tua Palavra.',
      quiz: { stem: 'Em quais duas grandes partes a Bíblia Católica é dividida?', options: ['Antigo Testamento e Novo Testamento', 'Livro das Leis e Livro dos Mapas', 'Salmos e Cartas apenas', 'Gênesis e Apocalipse apenas'], correctIndex: 0 }
    },
    {
      id: 'cat-03', part: 'Parte I — Profissão da Fé', num: 33,
      question: 'O que são os Símbolos da Fé (O Credo)?',
      official: 'São fórmulas articuladas, também chamadas profissões de fé ou Credo, mediante as quais a Igreja exprimiu resumidamente e transmitiu a própria fé.',
      kidText: 'O Credo é o resumo oficial daquilo em que todos os católicos acreditam. Quando rezamos o Credo na Missa, professamos fé em Deus Pai, em Jesus Cristo e no Espírito Santo.',
      prayer: 'Creio em Deus Pai todo-poderoso, Criador do céu e da terra.',
      quiz: { stem: 'Para que serve o Credo (Símbolo da Fé)?', options: ['Substituir os Evangelhos', 'Resumir e professar em comunidade as verdades da fé', 'Listar datas de reis antigos', 'Ser rezado apenas no Natal'], correctIndex: 1 }
    },
    {
      id: 'cat-04', part: 'Parte I — Profissão da Fé', num: 44,
      question: 'Qual é o mistério central da fé cristã (Santíssima Trindade)?',
      official: 'O mistério da Santíssima Trindade: um só Deus em três Pessoas divinas realmente distintas — Pai, Filho e Espírito Santo.',
      kidText: 'Existe um único Deus, mas Ele é uma família perfeita de amor formada por três Pessoas: o Pai (Criador), o Filho (Jesus Salvador) e o Espírito Santo (Santificador).',
      prayer: 'Glória ao Pai, e ao Filho, e ao Espírito Santo!',
      quiz: { stem: 'Quem são as três Pessoas da Santíssima Trindade?', options: ['Pai, Filho e Espírito Santo', 'Pedro, Tiago e João', 'Miguel, Gabriel e Rafael', 'Abraão, Isaac e Jacó'], correctIndex: 0 }
    },
    {
      id: 'cat-05', part: 'Parte I — Profissão da Fé', num: 85,
      question: 'Por que o Filho de Deus se fez homem (Encarnação)?',
      official: 'O Filho de Deus encarnou no seio da Virgem Maria, por obra do Espírito Santo, por nós homens e para nossa salvação, para nos reconciliar com Deus e ser modelo de santidade.',
      kidText: 'Jesus é verdadeiro Deus e verdadeiro homem. Ele nasceu da Virgem Maria para nos mostrar o amor do Pai, nos ensinar a viver o bem e nos salvar na Cruz e na Ressurreição.',
      prayer: 'Jesus, manso e humilde de coração, fazei o meu coração semelhante ao Vosso.',
      quiz: { stem: 'Qual é o nome do mistério em que o Filho de Deus assumiu a natureza humana no seio de Maria?', options: ['Encarnação', 'Pentecostes', 'Êxodo', 'Dilúvio'], correctIndex: 0 }
    },

    // PARTE II — OS SACRAMENTOS
    {
      id: 'cat-06', part: 'Parte II — Os Sacramentos', num: 250,
      question: 'O que são e quais são os Sete Sacramentos da Igreja?',
      official: 'Os sacramentos são sinais eficazes da graça, instituídos por Cristo e confiados à Igreja: Batismo, Confirmação (Crisma), Eucaristia, Penitência, Unção dos Enfermos, Ordem e Matrimônio.',
      kidText: 'Os sete sacramentos são presentes visíveis de Jesus que trazem a graça invisível de Deus em cada momento importante da nossa vida cristã.',
      prayer: 'Jesus, obrigado pelos sacramentos que nos fortalecem na caminhada.',
      quiz: { stem: 'Quantos são os Sacramentos instituídos por Cristo na Igreja Católica?', options: ['Três', 'Cinco', 'Sete', 'Doze'], correctIndex: 2 }
    },
    {
      id: 'cat-07', part: 'Parte II — Os Sacramentos', num: 252,
      question: 'Quais são os três Sacramentos da Iniciação Cristã?',
      official: 'Batismo, Confirmação (Crisma) e Eucaristia lançam os fundamentos da vida cristã.',
      kidText: 'Pelo Batismo nos tornamos filhos de Deus e membros da Igreja; na Crisma recebemos a força do Espírito Santo; e na Eucaristia recebemos o próprio Jesus como alimento espiritual.',
      prayer: 'Espírito Santo, ilumina minha mente nos estudos e nas decisões de hoje.',
      quiz: { stem: 'Quais sacramentos formam a Iniciação Cristã?', options: ['Batismo, Crisma e Eucaristia', 'Ordem, Matrimônio e Unção', 'Apenas Batismo e Matrimônio', 'Confissão e Ordem'], correctIndex: 0 }
    },
    {
      id: 'cat-08', part: 'Parte II — Os Sacramentos', num: 271,
      question: 'O que é a Eucaristia (Santa Missa)?',
      official: 'A Eucaristia é o próprio sacrifício do Corpo e do Sangue do Senhor Jesus, que Ele instituiu na Última Ceia para perpetuar o sacrifício da Cruz, sendo fonte e ápice de toda a vida cristã.',
      kidText: 'Na Santa Missa, o pão e o vinho consagrados tornam-se verdadeiramente o Corpo e o Sangue de Jesus. Por isso a Eucaristia é o maior tesouro da Igreja!',
      prayer: 'Jesus presente na Eucaristia, eu Te adoro e Te agradeço.',
      quiz: { stem: 'Em qual momento Jesus instituiu a Eucaristia?', options: ['Na Última Ceia com os Apóstolos', 'Na fuga para o Egito', 'No Sermão da Montanha apenas', 'Após a Ascensão'], correctIndex: 0 }
    },
    {
      id: 'cat-09', part: 'Parte II — Os Sacramentos', num: 296,
      question: 'Quais são os dois Sacramentos de Cura?',
      official: 'Penitência (Reconciliação/Confissão) e Unção dos Enfermos curam a alma e confortam os doentes.',
      kidText: 'Quando erramos e nos arrependemos de verdade, Jesus nos perdoa e renova nosso coração na Confissão. E quando alguém está muito doente, a Unção dos Enfermos traz força e paz.',
      prayer: 'Senhor, dá-me humildade para reconhecer meus erros e coragem para melhorar.',
      quiz: { stem: 'Quais são os dois Sacramentos de Cura?', options: ['Confissão (Penitência) e Unção dos Enfermos', 'Batismo e Crisma', 'Ordem e Matrimônio', 'Eucaristia e Batismo'], correctIndex: 0 }
    },

    // PARTE III — VIDA EM CRISTO
    {
      id: 'cat-10', part: 'Parte III — Vida em Cristo', num: 377,
      question: 'Quais são as Virtudes Teologais e as Virtudes Cardeais?',
      official: 'Virtudes Teologais: Fé, Esperança e Caridade. Virtudes Cardeais (humanas): Prudência, Justiça, Fortaleza e Temperança.',
      kidText: 'Virtude é o hábito firme de fazer o bem! As 3 virtudes que nos ligam a Deus são Fé, Esperança e Caridade (amor). E as 4 virtudes do dia a dia são Prudência (pensar antes de agir), Justiça (dar a cada um o que é justo), Fortaleza (coragem) e Temperança (equilíbrio).',
      prayer: 'Senhor, aumenta minha fé, minha esperança e meu amor ao próximo.',
      quiz: { stem: 'Quais são as três Virtudes Teologais?', options: ['Fé, Esperança e Caridade', 'Força, Velocidade e Sorte', 'Silêncio, Leitura e Escrita', 'Prudência, Riqueza e Fama'], correctIndex: 0 }
    },
    {
      id: 'cat-11', part: 'Parte III — Vida em Cristo', num: 434,
      question: 'Os Dez Mandamentos: Amar a Deus (1º ao 3º) e ao Próximo (4º ao 10º)',
      official: 'Os três primeiros mandamentos dizem respeito ao amor de Deus (adorar só a Deus, respeitar Seu nome, guardar os domingos); os sete seguintes ao amor do próximo (honrar pai e mãe, defender a vida, pureza, honestidade, verdade e não cobiçar).',
      kidText: 'Os Dez Mandamentos são como placas de trânsito que protegem nossa felicidade: os 3 primeiros ensinam a amar e respeitar a Deus; os outros 7 ensinam a honrar pai e mãe, dizer a verdade, respeitar a vida e não pegar o que é dos outros.',
      prayer: 'Senhor, ajuda-me a honrar minha família e a dizer sempre a verdade.',
      quiz: { stem: 'O 4º Mandamento ("Honrar pai e mãe") faz parte de qual grupo?', options: ['Amor e respeito ao próximo (4º ao 10º)', 'Apenas regras de trânsito', 'Três primeiros mandamentos', 'Não existe nos Dez Mandamentos'], correctIndex: 0 }
    },
    {
      id: 'cat-12', part: 'Parte III — Vida em Cristo', num: 360,
      question: 'O que são as Bem-Aventuranças ensinadas por Jesus?',
      official: 'As Bem-Aventuranças estão no centro da pregação de Jesus (Mt 5,3-12) e retratam o rosto do próprio Cristo: felizes os humildes, mansos, misericordiosos, puros de coração e promotores da paz.',
      kidText: 'As Bem-Aventuranças são o "mapa da verdadeira felicidade" segundo Jesus: ser humilde, ter coração limpo, perdoar e construir a paz onde vivemos.',
      prayer: 'Faz de mim, Senhor, um instrumento da Tua paz!',
      quiz: { stem: 'O que as Bem-Aventuranças ensinam?', options: ['O caminho da verdadeira felicidade vivendo humildade, misericórdia e paz', 'A buscar apenas dinheiro e fama', 'A nunca ajudar ninguém', 'Regras apenas de matemática'], correctIndex: 0 }
    },

    // PARTE IV — A ORAÇÃO CRISTÃ
    {
      id: 'cat-13', part: 'Parte IV — A Oração Cristã', num: 534,
      question: 'O que é a Oração Cristã?',
      official: 'A oração é a elevação da alma a Deus ou o pedido a Deus de bens conformes à Sua vontade. É sempre um encontro pessoal e vivo dos filhos de Deus com o Pai.',
      kidText: 'Rezar é conversar com Deus como um amigo e um Pai amoroso: agradecer, louvar, pedir perdão e pedir ajuda — falando com sinceridade e ouvindo no silêncio.',
      prayer: 'Fala, Senhor, que o Teu servo escuta.',
      quiz: { stem: 'De forma simples, o que é a oração cristã?', options: ['Uma conversa sincera e encontro de amor com Deus', 'Repetir palavras sem pensar', 'Falar apenas quando algo dá errado', 'Um texto obrigatório só para adultos'], correctIndex: 0 }
    },
    {
      id: 'cat-14', part: 'Parte IV — A Oração Cristã', num: 578,
      question: 'Por que o Pai-Nosso é chamado de síntese de todo o Evangelho?',
      official: 'O Pai-Nosso foi ensinado pelo próprio Jesus aos discípulos e contém sete pedidos: os três primeiros voltados à glória de Deus e os quatro últimos às nossas necessidades diárias.',
      kidText: 'No Pai-Nosso, primeiro colocamos Deus no centro ("santificado seja o Vosso nome, venha o Vosso Reino") e depois pedimos o pão de cada dia, o perdão e a proteção contra o mal.',
      prayer: 'Reze hoje o Pai-Nosso bem devagar, prestando atenção em cada frase.',
      quiz: { stem: 'Quantas petições (pedidos) existem na oração do Pai-Nosso?', options: ['Duas', 'Cinco', 'Sete', 'Dez'], correctIndex: 2 }
    },
    {
      id: 'cat-15', part: 'Parte IV — A Oração Cristã', num: 562,
      question: 'Qual o papel de Maria na oração da Igreja (Ave-Maria e Santo Rosário)?',
      official: 'A Igreja reza com Maria e a Maria, Mãe de Jesus e nossa Mãe, especialmente na Ave-Maria e no Santo Rosário, que medita os mistérios da vida de Cristo.',
      kidText: 'Quando rezamos a Ave-Maria e o Terço, caminhamos de mãos dadas com Nossa Senhora lembrando os momentos mais bonitos da vida de Jesus (Mistérios Gozosos, Luminosos, Dolorosos e Gloriosos).',
      prayer: 'Ave Maria, cheia de graça, o Senhor é convosco...',
      quiz: { stem: 'O que meditamos ao rezar o Santo Rosário / Terço?', options: ['Os mistérios da vida de Jesus com Maria', 'Apenas histórias de guerra', 'Nenhuma passagem bíblica', 'Apenas o Antigo Testamento'], correctIndex: 0 }
    }
  ];

  const COMMON_PRAYERS = [
    { title: 'Sinal da Cruz', text: 'Em nome do Pai, e do Filho, e do Espírito Santo. Amém.' },
    { title: 'Pai-Nosso', text: 'Pai nosso que estais nos céus, santificado seja o Vosso nome; venha a nós o Vosso Reino; seja feita a Vossa vontade assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.' },
    { title: 'Ave-Maria', text: 'Ave Maria, cheia de graça, o Senhor é convosco; bendita sois Vós entre as mulheres e bendito é o fruto do Vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora da nossa morte. Amém.' },
    { title: 'Glória ao Pai', text: 'Glória ao Pai, e ao Filho, e ao Espírito Santo. Como era no princípio, agora e sempre. Amém.' },
    { title: 'Santo Anjo', text: 'Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, me guarda, me governa e me ilumina. Amém.' },
    { title: 'Oração antes dos Estudos', text: 'Senhor Deus, fonte de toda sabedoria, ilumina minha inteligência, dá-me calma, atenção e disciplina nestes estudos, para que eu aprenda bem e faça o bem. Amém.' }
  ];

  root.DominaCatechism = {
    PARTS: CATECHISM_PARTS,
    LESSONS: CATECHISM_FULL_LESSONS,
    PRAYERS: COMMON_PRAYERS
  };
})(window);
