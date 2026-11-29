// DominaEdu — Motor Paramétrico de Matemática + Arena da Tabuada (Cálculo Rápido)
(function (root) {
  'use strict';

  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  function gcd(a, b) {
    let x = Math.abs(a), y = Math.abs(b);
    while (y) { [x, y] = [y, x % y]; }
    return x || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function makeNumericOptions(answer, spread = 8, count = 4) {
    const set = new Set([answer]);
    let guard = 0;
    while (set.size < count && guard < 100) {
      guard++;
      const delta = randInt(-spread, spread);
      const candidate = answer + delta;
      if (candidate >= 0 && candidate !== answer) set.add(candidate);
    }
    const list = shuffle([...set]);
    return {
      options: list.map(String),
      correctIndex: list.indexOf(answer)
    };
  }

  // Gera uma folha de Cálculo Rápido da Arena da Tabuada (10 contas)
  function generateTabuadaSheet(operation = 'mul', tableNumber = 7, count = 10) {
    const items = [];
    const baseNums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (let i = 0; i < count; i++) {
      const n = baseNums[i % baseNums.length];
      const t = tableNumber === 0 ? randInt(2, 9) : tableNumber;
      let prompt = '', answer = 0, hint = '';
      if (operation === 'mul') {
        prompt = `${t} × ${n} = ?`;
        answer = t * n;
        hint = `Pense em somar ${t} repetido ${n} vezes.`;
      } else if (operation === 'div') {
        const dividend = t * n;
        prompt = `${dividend} ÷ ${t} = ?`;
        answer = n;
        hint = `Qual número multiplicado por ${t} dá ${dividend}?`;
      } else if (operation === 'add') {
        const b = randInt(4, 25);
        prompt = `${t + 10} + ${b} = ?`;
        answer = t + 10 + b;
        hint = `Some primeiro as dezenas e depois as unidades.`;
      } else if (operation === 'sub') {
        const big = t + randInt(12, 35);
        const small = randInt(3, t + 9);
        prompt = `${big} − ${small} = ?`;
        answer = big - small;
        hint = `Conte quanto falta de ${small} para chegar em ${big}.`;
      } else {
        const pick = i % 2 === 0 ? 'mul' : 'div';
        if (pick === 'mul') {
          prompt = `${t} × ${n} = ?`;
          answer = t * n;
          hint = `Tabuada do ${t}.`;
        } else {
          prompt = `${t * n} ÷ ${t} = ?`;
          answer = n;
          hint = `Operação inversa da multiplicação por ${t}.`;
        }
      }
      items.push({ id: `tab-${i}-${Date.now()}`, prompt, answer, hint });
    }
    return items;
  }

  // Gera questões paramétricas infinitas por habilidade de Matemática (1º ao 9º + CPM-PE)
  function generateSkillQuestion(skillId) {
    if (skillId === 'mat-1-soma') {
      const a = randInt(3, 12), b = randInt(2, 9);
      const ans = a + b;
      const { options, correctIndex } = makeNumericOptions(ans, 5, 4);
      return {
        stem: `Maria tinha ${a} figurinhas e ganhou mais ${b}. Com quantas figurinhas ela ficou?`,
        options, correctIndex,
        explanation: `Juntando as figurinhas: ${a} + ${b} = ${ans}.`
      };
    }

    if (skillId === 'mat-2-sub') {
      const a = randInt(25, 68), b = randInt(6, 22);
      const ans = a - b;
      const { options, correctIndex } = makeNumericOptions(ans, 8, 4);
      return {
        stem: `Havia ${a} pássaros no parque e ${b} voaram. Quantos pássaros ficaram?`,
        options, correctIndex,
        explanation: `Subtraindo os que voaram: ${a} − ${b} = ${ans}.`
      };
    }

    if (skillId === 'mat-3-mult') {
      const a = randInt(3, 9), b = randInt(4, 9);
      const ans = a * b;
      const { options, correctIndex } = makeNumericOptions(ans, 10, 4);
      return {
        stem: `Em uma sala há ${a} fileiras com ${b} carteiras cada. Quantas carteiras há no total?`,
        options, correctIndex,
        explanation: `Multiplicamos ${a} × ${b} = ${ans} carteiras.`
      };
    }

    if (skillId === 'mat-4-num') {
      const m = randInt(2, 9), c = randInt(1, 9), d = randInt(1, 9), u = randInt(1, 9);
      const num = m * 1000 + c * 100 + d * 10 + u;
      const ans = c * 100;
      const { options, correctIndex } = makeNumericOptions(ans, 300, 4);
      return {
        stem: `No número ${num.toLocaleString('pt-BR')}, qual é o valor posicional do algarismo ${c}?`,
        options, correctIndex,
        explanation: `O algarismo ${c} está na casa das centenas, portanto seu valor posicional é ${c} × 100 = ${ans}.`
      };
    }

    if (skillId === 'mat-4-op') {
      const caixas = randInt(4, 9);
      const lapis = randInt(12, 24);
      const extra = randInt(5, 15);
      const ans = caixas * lapis + extra;
      const { options, correctIndex } = makeNumericOptions(ans, 18, 4);
      return {
        stem: `Uma escola comprou ${caixas} caixas com ${lapis} lápis cada e ganhou mais ${extra} lápis avulsos. Quantos lápis há ao todo?`,
        options, correctIndex,
        explanation: `Primeiro multiplicamos ${caixas} × ${lapis} = ${caixas * lapis}. Depois somamos os ${extra} lápis avulsos: ${caixas * lapis} + ${extra} = ${ans}.`
      };
    }

    if (skillId === 'mat-4-frac' || skillId === 'mat-5-frac-op') {
      const denom = [2, 3, 4, 5, 6][randInt(0, 4)];
      const numer = randInt(1, denom - 1);
      const total = denom * randInt(4, 12);
      const ans = (total / denom) * numer;
      const { options, correctIndex } = makeNumericOptions(ans, 10, 4);
      return {
        stem: `Em uma biblioteca escolar há ${total} livros. Se ${numer}/${denom} desses livros são de aventuras, quantos livros são de aventuras?`,
        options, correctIndex,
        explanation: `Dividimos o total pelo denominador: ${total} ÷ ${denom} = ${total / denom}. Depois multiplicamos pelo numerador: ${total / denom} × ${numer} = ${ans}.`
      };
    }

    if (skillId === 'mat-5-mmc') {
      const a = [4, 6, 8, 9, 10, 12][randInt(0, 5)];
      const b = [6, 8, 10, 12, 15][randInt(0, 4)];
      const aVal = a === b ? a + 2 : a;
      const ans = lcm(aVal, b);
      const { options, correctIndex } = makeNumericOptions(ans, 16, 4);
      return {
        stem: `No pátio do colégio, um sinal toca a cada ${aVal} minutos e outro a cada ${b} minutos. Se tocaram juntos às 8h, depois de quantos minutos tocarão juntos novamente?`,
        options, correctIndex,
        explanation: `Basta calcular o Mínimo Múltiplo Comum: MMC(${aVal}, ${b}) = ${ans} minutos.`
      };
    }

    if (skillId === 'mat-5-porc') {
      const pct = [10, 20, 25, 50][randInt(0, 3)];
      const base = [40, 60, 80, 120, 200, 240][randInt(0, 5)];
      const ans = (base * pct) / 100;
      const { options, correctIndex } = makeNumericOptions(ans, 15, 4);
      return {
        stem: `Um kit escolar custa R$ ${base},00 e recebeu um desconto de ${pct}%. Qual foi o valor do desconto em reais?`,
        options: options.map((v) => `R$ ${v},00`),
        correctIndex,
        explanation: `Calculamos ${pct}% de ${base}: (${pct} × ${base}) ÷ 100 = R$ ${ans},00.`
      };
    }

    const x = randInt(6, 19);
    const y = randInt(3, 12);
    const ans = x * y;
    const { options, correctIndex } = makeNumericOptions(ans, 14, 4);
    return {
      stem: `Calcule o produto: ${x} × ${y} = ?`,
      options, correctIndex,
      explanation: `Multiplicando ${x} por ${y}, encontramos ${ans}.`
    };
  }

  root.DominaMath = {
    generateTabuadaSheet,
    generateSkillQuestion,
    gcd,
    lcm
  };
})(window);
