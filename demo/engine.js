/* Regras do manejo de pastos. Sem tela, sem banco: só cálculo, para poder ser testado sozinho.
   Tudo nasce do livro de movimentos; saldo, entrada, saída, ocupação e descanso são calculados dele. */
(function (raiz) {
  const dia = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const soma = o => Object.values(o).reduce((a, b) => a + b, 0);

  // UA = 450 kg de peso vivo. Fatores de referência, editáveis em Cadastros.
  const KG_UA = 450; // 1 UA = 450 kg de peso vivo
  // UA por cabeça: vem do peso médio digitado no cadastro; categoria antiga, sem peso, usa a UA guardada
  const uaCat = c => c && c.peso > 0 ? c.peso / KG_UA : c ? c.ua : 1;
  const CATEGORIAS = [
    ['touro', 'Touro', 1.25], ['vaca-parida', 'Vaca parida', 1], ['vaca-solteira', 'Vaca solteira', 1],
    ['novilha-25', 'Novilha 25 a 36 meses', .75], ['novilha-13', 'Novilha 13 a 24 meses', .5],
    ['bezerra-mamando', 'Bezerra mamando', .25], ['bezerro-mamando', 'Bezerro mamando', .25],
    ['bezerra-desmamada', 'Bezerra desmamada', .4], ['bezerro-desmamado', 'Bezerro desmamado', .4],
    ['garrote-13', 'Garrote 13 a 24 meses', .5], ['boi-25', 'Boi 25 a 36 meses', .75], ['boi-36', 'Boi acima de 36 meses', 1],
  ].map(([id, nome, ua], i) => ({ id, nome, peso: ua * KG_UA, ua, ordem: i }));

  // Altura de entrada e saída em pastejo rotacionado (cm), publicações da Embrapa.
  const CAPINS = {
    'Marandu': [35, 20], 'Piatã': [35, 20], 'Xaraés': [45, 20], 'MG-5': [45, 20], 'Decumbens': [30, 15],
    'Humidicola': [20, 10], 'Mombaça': [90, 40], 'Zuri': [70, 35], 'Massai': [55, 30], 'Miyagi': null, 'Ruziziensis': null, 'Andropogon': [50, 27],
    'Brachiaria + Andropogon': null, 'Brachiaria + Humidicola': null, 'Outro': null,
  };
  // De onde vem a altura, quando não é da Embrapa
  const SEM_ALTURA = 'Sem altura de referência da Embrapa para este capim. Ajuste pelo que funciona na sua fazenda.';
  const FONTE = { 'Andropogon': 'UFV, cultivar Planaltina', 'Miyagi': SEM_ALTURA, 'Ruziziensis': SEM_ALTURA,
    'Brachiaria + Andropogon': 'Consórcio: siga a altura do capim que predomina no pasto.', 'Brachiaria + Humidicola': 'Consórcio: siga a altura do capim que predomina no pasto.', 'MG-5': 'Embrapa para o Xaraés, que é a mesma cultivar' };

  const ENTRADAS = ['Nascimento', 'Refugo de cocho', 'Confinamento', 'Saldo inicial'];
  const SAIDAS = ['Morte', 'Venda', 'Confinamento'];

  // Sugestões no campo Causa da morte (pode digitar outra)
  const CAUSAS = ['Desconhecida', 'Picada de cobra', 'Raio', 'Tristeza parasitária', 'Clostridiose', 'Botulismo', 'Intoxicação por planta', 'Pneumonia', 'Diarreia', 'Parto difícil', 'Acidente ou atolamento', 'Predador', 'Raiva', 'Fraqueza ou desnutrição'];
  const AJUSTES = ['Contagem', 'Outro'];
  // O que a pessoa está fazendo. É também o nome da permissão
  const MOTIVO = { 'Saldo inicial': 'saldo', 'Nascimento': 'nascimento', 'Refugo de cocho': 'refugo', 'Morte': 'morte', 'Venda': 'venda', 'Confinamento': 'confinamento' };
  function operacao(m, retiroDe) {
    if (m.tipo === 'ajuste' || m.tipo === 'categoria') return m.tipo;
    if (m.tipo === 'entrada' && m.motivo === 'Confinamento') return 'entconf';
    if (m.tipo !== 'transferencia') return MOTIVO[m.motivo] || null;
    const a = retiroDe(m.origem), b = retiroDe(m.destino);
    return a && a === b ? 'pastos' : 'retiros';
  }

  function uaDe(cab, cats) {
    let t = 0;
    for (const c in cab) t += cab[c] * (cats[c] ? uaCat(cats[c]) : 1);
    return t;
  }

  /* d = {retiros, pastos, categorias, movs}; ate = data da posição (AAAA-MM-DD) */
  function calcular(d, ate) {
    const cats = Object.fromEntries(d.categorias.map(c => [c.id, c]));
    const P = {}, erros = [];
    for (const p of d.pastos) P[p.id] = { p, abertas: [], encerradas: [], linha: [], periodos: [] };

    const ter = (pid, c) => P[pid] ? P[pid].abertas.reduce((a, e) => a + (e.cat === c ? e.q : 0), 0) : 0;
    const por = (pid, cat, q, entrada, mE) => {
      const L = P[pid].abertas, igual = L.find(e => e.cat === cat && e.entrada === entrada && e.mE === mE);
      if (igual) igual.q += q; else L.push({ cat, q, entrada, mE });
    };
    // Sai primeiro quem entrou primeiro
    const tirar = (pid, cat, q, m, fecha) => {
      const E = P[pid], fatias = [];
      E.abertas.sort((a, b) => a.entrada < b.entrada ? -1 : a.entrada > b.entrada ? 1 : 0);
      for (const e of E.abertas) {
        if (!q) break;
        if (e.cat !== cat) continue;
        const n = Math.min(q, e.q);
        e.q -= n; q -= n;
        fatias.push({ q: n, entrada: e.entrada, mE: e.mE });
        if (fecha) E.encerradas.push({ cat, q: n, entrada: e.entrada, mE: e.mE, saida: m.data, mS: m.id, aj: m.tipo === 'ajuste' });
      }
      E.abertas = E.abertas.filter(e => e.q > 0);
      return fatias;
    };
    // 'ajuste' guarda a diferença: positiva soma, negativa tira
    const cabe = m => m.tipo === 'entrada' || !P[m.origem] || Object.entries(m.itens).every(([c, q]) => ter(m.origem, c) >= (m.tipo === 'ajuste' ? -q : q));
    const aplicar = m => {
      for (const [c, pedido] of Object.entries(m.itens)) {
        let q = pedido;
        // Transferência com outro retiro que a pessoa não vê: só o lado de cá conta
        if (m.tipo === 'transferencia' && !P[m.origem]) { por(m.destino, c, q, m.data, m.id); continue; }
        if (m.tipo === 'ajuste') {
          if (q > 0) {
            // Correção de uma correção do mesmo dia: reabre quem tinha sido baixado. O resto entra na data do ajuste
            const F = P[m.origem].encerradas;
            for (let i = F.length - 1; i >= 0 && q; i--) {
              const e = F[i];
              if (e.cat !== c || !e.aj || e.saida !== m.data) continue;
              const n = Math.min(q, e.q);
              q -= n; e.q -= n;
              por(m.origem, c, n, e.entrada, e.mE);
              if (!e.q) F.splice(i, 1);
            }
            if (q) por(m.origem, c, q, m.data, m.id);
            continue;
          }
          q = -q;
        }
        if (m.tipo !== 'entrada') {
          const tem = ter(m.origem, c);
          if (tem < q) { erros.push({ mov: m.id, pasto: m.origem, cat: c, falta: q - tem, data: m.data }); q = tem; }
          if (!q) continue;
        }
        if (m.tipo === 'entrada') por(m.destino, c, q, m.data, m.id);
        else if (m.tipo === 'saida' || m.tipo === 'ajuste') tirar(m.origem, c, q, m, true);
        else if (m.tipo === 'transferencia') { tirar(m.origem, c, q, m, true); if (P[m.destino]) por(m.destino, c, q, m.data, m.id); }
        else if (m.tipo === 'categoria') tirar(m.origem, c, q, m, false).forEach(f => por(m.origem, m.para, f.q, f.entrada, f.mE));
      }
    };

    const porDia = {};
    for (const m of d.movs) {
      if (m.data > ate) continue;
      if (!P[m.origem] && !P[m.destino]) continue;
      (porDia[m.data] = porDia[m.data] || []).push(m);
    }
    for (const data of Object.keys(porDia).sort()) {
      // No mesmo dia a ordem de digitação não importa: aplica o que já tem saldo e repete
      let fila = porDia[data].sort((a, b) => (a.tipo === 'entrada' ? 0 : 1) - (b.tipo === 'entrada' ? 0 : 1) || (a.criadoEm || 0) - (b.criadoEm || 0));
      const mexidos = new Set(), saiu = new Set(); // saiu: pastos de onde o gado foi retirado neste dia
      while (fila.length) {
        let i = fila.findIndex(cabe);
        if (i < 0) i = 0;
        const m = fila.splice(i, 1)[0];
        if ((m.tipo === 'saida' || m.tipo === 'transferencia') && P[m.origem] && P[m.origem].abertas.some(e => m.itens[e.cat] > 0)) saiu.add(m.origem);
        aplicar(m);
        if (P[m.origem]) mexidos.add(m.origem);
        if (P[m.destino]) mexidos.add(m.destino);
      }
      for (const pid of mexidos) {
        const cab = {};
        for (const e of P[pid].abertas) cab[e.cat] = (cab[e.cat] || 0) + e.q;
        P[pid].linha.push({ data, cab, total: soma(cab), ua: uaDe(cab, cats), saiu: saiu.has(pid) });
      }
    }

    const hoje = dia(ate);
    for (const E of Object.values(P)) {
      // Períodos de ocupação: do dia em que o pasto deixa de estar vazio até o dia em que esvazia
      let ab = null;
      E.linha.forEach((l, i) => {
        // Entrou e saiu no mesmo dia: o pasto foi usado e o descanso começa nesse dia do mesmo jeito
        if (!ab && l.total > 0 || !ab && l.saiu) {
          const ant = E.periodos[E.periodos.length - 1];
          ab = { entrada: l.data, saida: null, uaDias: 0, descansoAntes: ant ? dia(l.data) - dia(ant.saida) : null };
          E.periodos.push(ab);
        }
        if (ab) {
          if (l.total === 0) { ab.saida = l.data; ab = null; }
          else {
            const prox = E.linha[i + 1];
            ab.uaDias += l.ua * ((prox ? dia(prox.data) : hoje) - dia(l.data));
          }
        }
      });
      for (const q of E.periodos) {
        q.dias = (q.saida ? dia(q.saida) : hoje) - dia(q.entrada);
        q.uaMedia = q.dias ? q.uaDias / q.dias : null;
      }
      const ult = E.linha[E.linha.length - 1], per = E.periodos[E.periodos.length - 1], p = E.p;
      E.cab = ult ? ult.cab : {};
      E.total = ult ? ult.total : 0;
      E.ua = ult ? ult.ua : 0;
      E.lotacao = p.area > 0 ? E.ua / p.area : null;
      E.periodo = per && !per.saida ? per : null;
      E.dias = E.periodo ? E.periodo.dias : null;
      E.vazioDesde = per && per.saida ? per.saida : null;
      E.descanso = E.vazioDesde ? hoje - dia(E.vazioDesde) : null;
      const min = p.descansoMin || 0;
      E.status = E.total > 0 ? 'ocupado' : p.vedado ? 'vedado' : E.descanso !== null && E.descanso < min ? 'descanso' : 'pronto';
      E.avisos = [];
      if (E.total > 0) {
        if (p.lotMax && E.lotacao !== null && E.lotacao > p.lotMax + 1e-9) E.avisos.push({ tipo: 'lotacao', lotacao: E.lotacao, max: p.lotMax });
        if (p.ocupMax && E.dias > p.ocupMax) E.avisos.push({ tipo: 'ocupacao', dias: E.dias, max: p.ocupMax });
        const da = E.periodo.descansoAntes;
        if (da !== null && min && da < min) E.avisos.push({ tipo: 'descanso', dias: da, min });
        if (p.vedado) E.avisos.push({ tipo: 'vedado' });
      }
    }
    return { P, erros, cats };
  }

  /* Permanências: quem entrou junto e saiu junto vira uma linha, com as quantidades por categoria */
  function permanencias(r) {
    const linhas = [];
    for (const E of Object.values(r.P)) {
      const G = {};
      for (const e of [...E.encerradas, ...E.abertas]) {
        const k = e.mE + '|' + (e.mS || '');
        const g = G[k] = G[k] || { pasto: E.p.id, retiro: E.p.retiro, entrada: e.entrada, saida: e.saida || null, mE: e.mE, mS: e.mS || null, cab: {}, total: 0 };
        g.cab[e.cat] = (g.cab[e.cat] || 0) + e.q;
        g.total += e.q;
      }
      linhas.push(...Object.values(G));
    }
    return linhas.sort((a, b) => a.entrada < b.entrada ? 1 : a.entrada > b.entrada ? -1 : 0);
  }

  /* Resumo do Dashboard entre duas datas. retiro vazio = todos. Saldo inicial, correção e mudança de categoria não contam */
  function painel(d, r, de, ate, retiro) {
    const onde = new Map([...(d.destinos || []), ...d.pastos].map(p => [p.id, p.retiro])), R = id => onde.get(id);
    const zero = () => ({ nascimento: 0, morte: 0, venda: 0, confinamento: 0, refugo: 0, entconf: 0, trocas: 0, trocasCab: 0, mudancas: 0, veio: 0, foi: 0 });
    const tot = { ...zero(), mudancasCab: 0 }, retiros = {}, cats = {}, meses = {}, fluxos = {}, porCat = {}, eventos = []; // eventos: os lançamentos contados, para abrir o detalhe
    // cabeças de cada categoria por retiro e por tipo de movimento
    const conta = (rt, op, itens) => { if (!retiros[rt]) return; const X = porCat[rt] = porCat[rt] || {}; for (const c in itens) { const y = X[c] = X[c] || {}; y[op] = (y[op] || 0) + itens[c]; } };
    for (const x of d.retiros) if (!retiro || x.id === retiro) retiros[x.id] = zero();
    let primeiro = null;
    for (const m of d.movs) {
      if (m.data < de || m.data > ate) continue;
      const op = operacao(m, R), a = R(m.origem), b = R(m.destino), n = soma(m.itens);
      if (!op || op === 'saldo' || op === 'ajuste' || op === 'categoria' || (retiro && a !== retiro && b !== retiro)) continue;
      eventos.push({ op, m, de: a || null, para: b || null });
      const k = m.data.slice(0, 7), M = meses[k] = meses[k] || { nascimento: 0, morte: 0, mov: 0 };
      if (!primeiro || k < primeiro) primeiro = k;
      if (op === 'pastos') { tot.trocas++; tot.trocasCab += n; M.mov++; if (retiros[a]) { retiros[a].trocas++; retiros[a].trocasCab += n; } conta(a, 'trocas', m.itens); }
      else if (op === 'retiros') {
        tot.mudancas++; tot.mudancasCab += n; M.mov++;
        if (retiros[a]) { retiros[a].foi += n; tot.foi += n; }
        if (retiros[b]) { retiros[b].veio += n; tot.veio += n; }
        conta(a, 'foi', m.itens); conta(b, 'veio', m.itens);
        const f = fluxos[(a || '') + '|' + (b || '')] = fluxos[(a || '') + '|' + (b || '')] || { de: a || null, para: b || null, vezes: 0, cab: 0 };
        f.vezes++; f.cab += n;
      } else {
        tot[op] += n; const x = retiros[a || b]; if (x) x[op] += n; conta(a || b, op, m.itens);
        if (op === 'nascimento' || op === 'morte') { M[op] += n; for (const c in m.itens) { cats[c] = cats[c] || { nascimento: 0, morte: 0 }; cats[c][op] += m.itens[c]; } }
      }
    }
    // Todos os meses do primeiro lançamento até o fim, inclusive os zerados
    const linha = [];
    for (let k = primeiro; k && k <= ate.slice(0, 7);) { linha.push({ mes: k, ...(meses[k] || { nascimento: 0, morte: 0, mov: 0 }) }); const [y, q] = k.split('-').map(Number); k = q === 12 ? y + 1 + '-01' : y + '-' + String(q + 1).padStart(2, '0'); }
    const tempo = Object.keys(retiros).map(id => {
      const E = Object.values(r.P).filter(e => e.p.retiro === id);
      const agora = E.filter(e => e.total > 0).map(e => ({ id: e.p.id, dias: e.dias, entrada: e.periodo.entrada, total: e.total, max: e.p.ocupMax || null })).sort((x, y) => y.dias - x.dias);
      const maior = E.flatMap(e => e.periodos.filter(q => q.entrada <= ate && (!q.saida || q.saida >= de)).map(q => ({ id: e.p.id, dias: q.dias, entrada: q.entrada, saida: q.saida }))).sort((x, y) => y.dias - x.dias)[0] || null;
      return { retiro: id, agora, maior };
    });
    return { tot, retiros, cats, porCat, eventos, meses: linha, fluxos: Object.values(fluxos).sort((x, y) => y.cab - x.cab), tempo };
  }

  const chave = e => e.mov + '|' + e.pasto + '|' + e.cat;

  /* Erros de saldo que passariam a existir se o livro virasse `movs` */
  function novosErros(d, movs, hoje) {
    const antes = new Map(calcular(d, hoje).erros.map(e => [chave(e), e.falta]));
    return calcular({ ...d, movs }, hoje).erros.filter(e => !antes.has(chave(e)) || e.falta > antes.get(chave(e)));
  }

  /* Confere um lançamento novo ou editado. Devolve {campos:[texto], saldo:[erro]} */
  function validar(d, m, hoje) {
    const campos = [], usa = t => (t === 'origem' ? m.tipo !== 'entrada' : m.tipo === 'entrada' || m.tipo === 'transferencia');
    if (!/^\d{4}-\d\d-\d\d$/.test(m.data || '') || isNaN(dia(m.data))) campos.push('Informe a data.');
    else if (m.data > hoje) campos.push('A data não pode ser depois de hoje.');
    if (usa('origem') && !m.origem) campos.push('Escolha o pasto de origem.');
    if (usa('destino') && !m.destino) campos.push('Escolha o pasto de destino.');
    if (m.tipo === 'transferencia' && m.origem && m.origem === m.destino) campos.push('Origem e destino são o mesmo pasto.');
    const qs = Object.values(m.itens || {});
    if (!qs.length) campos.push(m.tipo === 'ajuste' ? 'Nenhuma quantidade foi alterada.' : 'Informe a quantidade de pelo menos uma categoria.');
    if (qs.some(q => !Number.isInteger(q) || (m.tipo === 'ajuste' ? q === 0 : q <= 0))) campos.push('As quantidades precisam ser números inteiros maiores que zero.');
    if (['entrada', 'saida', 'ajuste'].includes(m.tipo) && !m.motivo) campos.push('Escolha o motivo.');
    if (m.tipo === 'ajuste' && ((m.motivo === 'Morte' && qs.some(q => q > 0)) || (m.motivo === 'Nascimento' && qs.some(q => q < 0)))) campos.push(m.motivo === 'Morte' ? 'Com o motivo Morte a quantidade só pode diminuir. Lance o aumento em outra correção.' : 'Com o motivo Nascimento a quantidade só pode aumentar. Lance a diminuição em outra correção.');
    if (m.tipo === 'categoria') {
      if (!m.para) campos.push('Escolha a nova categoria.');
      else if (m.itens && m.itens[m.para]) campos.push('A nova categoria precisa ser diferente da atual.');
    }
    if (campos.length) return { campos, saldo: [] };
    const i = d.movs.findIndex(x => x.id === m.id);
    const movs = i < 0 ? [...d.movs, m] : d.movs.map(x => x.id === m.id ? m : x);
    return { campos, saldo: novosErros(d, movs, hoje) };
  }

  /* Pastos livres, do mais descansado para o menos, com a lotação que teriam ao receber `ua` */
  function sugestoes(r, retiro, ua, fora) {
    return Object.values(r.P)
      .filter(E => E.status === 'pronto' && E.p.retiro === retiro && E.p.id !== fora)
      .map(E => ({ id: E.p.id, descanso: E.descanso, lotacao: E.p.area > 0 ? ua / E.p.area : null, cabe: !E.p.lotMax || !(E.p.area > 0) || ua / E.p.area <= E.p.lotMax }))
      .sort((a, b) => (b.cabe - a.cabe) || ((b.descanso === null ? 1e6 : b.descanso) - (a.descanso === null ? 1e6 : a.descanso)));
  }

  function exemplo(hoje) {
    const h = dia(hoje), D = n => iso(h - n);
    const retiros = [['af', 'Boa Vista'], ['po', 'Cabeceira'], ['pl', 'Lagoa Seca'], ['se', 'Capão Alto']].map(([id, nome], ordem) => ({ id, nome, ordem }));
    const def = {
      af: [[48, 'Marandu'], [52, 'Marandu'], [36, 'Mombaça'], [61, 'Marandu'], [44, 'Xaraés'], [27, 'Mombaça']],
      po: [[55, 'Marandu'], [47, 'Piatã'], [63, 'Marandu'], [39, 'Zuri'], [51, 'Xaraés']],
      pl: [[72, 'Marandu'], [58, 'Marandu'], [41, 'Mombaça'], [66, 'Piatã'], [33, 'Zuri'], [70, 'Decumbens']],
      se: [[45, 'Marandu'], [38, 'Mombaça'], [57, 'Humidicola'], [49, 'Marandu'], [29, 'Zuri']],
    };
    const pastos = [];
    for (const r in def) def[r].forEach(([area, capim], i) => pastos.push({
      id: r + (i + 1), retiro: r, nome: { af: 'BV', po: 'CB', pl: 'LS', se: 'CA' }[r] + '-0' + (i + 1), area, capim, descansoMin: 28, ocupMax: 30,
      lotMax: capim === 'Mombaça' || capim === 'Zuri' ? 4 : 3, vedado: r === 'pl' && i === 5,
    }));
    const movs = []; let s = 0;
    const add = (n, m) => { s++; movs.push({ id: 'ex' + s, data: D(n), criadoEm: s, obs: '', ...m }); };
    // `itens` é o que sobra no fim; os acontecimentos do caminho (dia, motivo, categoria, quantidade) são descontados do saldo inicial
    const rota = (itens, passos, acont = []) => {
      const tem = { ...itens };
      for (const [, mot, c, q] of acont) tem[c] += mot === 'Nascimento' ? -q : q;
      let onde = null;
      for (const x of [...passos.map(([p, n]) => [n, p]), ...acont].sort((a, b) => b[0] - a[0] || a.length - b.length)) {
        if (x.length === 2) { add(x[0], onde ? { tipo: 'transferencia', origem: onde, destino: x[1], itens: { ...tem } } : { tipo: 'entrada', destino: x[1], motivo: 'Saldo inicial', itens: { ...tem } }); onde = x[1]; continue; }
        const [n, mot, c, q] = x, nasce = mot === 'Nascimento';
        tem[c] += nasce ? q : -q;
        add(n, { tipo: nasce ? 'entrada' : 'saida', [nasce ? 'destino' : 'origem']: onde, motivo: mot, itens: { [c]: q }, ...(mot === 'Morte' ? { animal: Array.from({ length: q }, (_, i) => String(4100 + n * 7 + i)).join(', '), causa: CAUSAS[[1, 3, 0, 8, 5, 2, 9, 4][(n * 5) % 8]] } : {}) });
      }
    };
    rota({ 'vaca-parida': 110, 'bezerro-mamando': 56, 'bezerra-mamando': 52, touro: 4 }, [['af1', 95], ['af2', 67], ['af4', 38], ['af1', 9]],
      [[88, 'Nascimento', 'bezerro-mamando', 6], [80, 'Nascimento', 'bezerra-mamando', 7], [71, 'Morte', 'bezerra-mamando', 1], [58, 'Nascimento', 'bezerro-mamando', 9], [49, 'Nascimento', 'bezerra-mamando', 8], [33, 'Nascimento', 'bezerro-mamando', 5], [30, 'Morte', 'vaca-parida', 1]]);
    rota({ 'novilha-13': 140 }, [['af3', 95], ['af6', 72], ['af5', 45], ['af3', 18]]);
    rota({ 'vaca-solteira': 130, touro: 4 }, [['po1', 95], ['po3', 60], ['po2', 26]], [[40, 'Venda', 'vaca-solteira', 12], [34, 'Morte', 'vaca-solteira', 1]]);
    rota({ 'garrote-13': 150 }, [['po4', 95], ['po5', 70], ['po4', 41], ['po1', 12]], [[50, 'Morte', 'garrote-13', 2]]);
    rota({ 'vaca-parida': 150, 'bezerro-mamando': 74, 'bezerra-mamando': 72, touro: 5 }, [['pl1', 95], ['pl4', 58], ['pl1', 31], ['pl2', 4]],
      [[90, 'Nascimento', 'bezerra-mamando', 8], [77, 'Nascimento', 'bezerro-mamando', 11], [64, 'Morte', 'bezerro-mamando', 2], [52, 'Nascimento', 'bezerra-mamando', 10], [40, 'Nascimento', 'bezerro-mamando', 7], [24, 'Nascimento', 'bezerra-mamando', 6], [22, 'Morte', 'bezerro-mamando', 1]]);
    rota({ 'boi-25': 120 }, [['pl5', 95], ['pl3', 61], ['pl5', 35]], [[46, 'Confinamento', 'boi-25', 18]]);
    rota({ 'novilha-25': 95 }, [['po2', 95], ['se1', 82], ['se4', 50], ['se2', 20]], [[65, 'Morte', 'novilha-25', 1]]);
    rota({ 'bezerro-desmamado': 88, 'bezerra-desmamada': 90 }, [['se3', 95], ['se5', 48], ['se3', 25], ['se1', 6]], [[30, 'Venda', 'bezerro-desmamado', 15]]);
    add(14, { tipo: 'saida', origem: 'pl5', motivo: 'Morte', itens: { 'boi-25': 1 }, animal: '3871', causa: 'Raio' });
    add(7, { tipo: 'saida', origem: 'af1', motivo: 'Morte', itens: { 'bezerro-mamando': 1 }, animal: 's/n', causa: 'Diarreia' });
    add(3, { tipo: 'categoria', origem: 'se1', para: 'novilha-13', itens: { 'bezerra-desmamada': 20 } });
    add(2, { tipo: 'transferencia', origem: 'po2', destino: 'po5', itens: { 'vaca-solteira': 40, touro: 1 } });
    add(5, { tipo: 'entrada', destino: 'pl5', motivo: 'Refugo de cocho', itens: { 'boi-25': 6 } });
    add(3, { tipo: 'transferencia', origem: 'pl5', destino: 'af2', itens: { 'boi-25': 30 } });
    add(1, { tipo: 'entrada', destino: 'af1', motivo: 'Nascimento', itens: { 'bezerro-mamando': 2, 'bezerra-mamando': 1 } });
    add(0, { tipo: 'ajuste', origem: 'se2', motivo: 'Contagem', itens: { 'novilha-25': -1 } });
    return { retiros, pastos, movs, categorias: CATEGORIAS.map(c => ({ ...c })) };
  }

  const M = { dia, iso, soma, uaDe, uaCat, KG_UA, CAUSAS, calcular, permanencias, painel, validar, novosErros, sugestoes, exemplo, CATEGORIAS, CAPINS, FONTE, ENTRADAS, SAIDAS, AJUSTES, MOTIVO, operacao };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Manejo = M;
})(typeof self !== 'undefined' ? self : globalThis);
