/* Regras do manejo de pastos. Sem tela, sem banco: só cálculo, para poder ser testado sozinho.
   Tudo nasce do livro de movimentos; saldo, entrada, saída, ocupação e descanso são calculados dele. */
(function (raiz) {
  const dia = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const soma = o => Object.values(o).reduce((a, b) => a + b, 0);

  // UA = 450 kg de peso vivo. Fatores de referência, editáveis em Cadastros.
  const CATEGORIAS = [
    ['touro', 'Touro', 1.25], ['vaca-parida', 'Vaca parida', 1], ['vaca-solteira', 'Vaca solteira', 1],
    ['novilha-25', 'Novilha 25 a 36 meses', .75], ['novilha-13', 'Novilha 13 a 24 meses', .5],
    ['bezerra-mamando', 'Bezerra mamando', .25], ['bezerro-mamando', 'Bezerro mamando', .25],
    ['bezerra-desmamada', 'Bezerra desmamada', .4], ['bezerro-desmamado', 'Bezerro desmamado', .4],
    ['garrote-13', 'Garrote 13 a 24 meses', .5], ['boi-25', 'Boi 25 a 36 meses', .75], ['boi-36', 'Boi acima de 36 meses', 1],
  ].map(([id, nome, ua], i) => ({ id, nome, ua, ordem: i }));

  // Altura de entrada e saída em pastejo rotacionado (cm), publicações da Embrapa.
  const CAPINS = {
    'Marandu': [35, 20], 'Piatã': [35, 20], 'Xaraés': [45, 20], 'Decumbens': [30, 15],
    'Humidicola': [20, 10], 'Mombaça': [90, 40], 'Zuri': [70, 35], 'Andropogon': [50, 27], 'Outro': null,
  };
  // De onde vem a altura, quando não é da Embrapa
  const FONTE = { 'Andropogon': 'UFV, cultivar Planaltina' };

  const ENTRADAS = ['Nascimento', 'Refugo de cocho', 'Confinamento', 'Saldo inicial'];
  const SAIDAS = ['Morte', 'Venda', 'Confinamento'];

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
    for (const c in cab) t += cab[c] * (cats[c] ? cats[c].ua : 1);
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
      const mexidos = new Set();
      while (fila.length) {
        let i = fila.findIndex(cabe);
        if (i < 0) i = 0;
        const m = fila.splice(i, 1)[0];
        aplicar(m);
        if (P[m.origem]) mexidos.add(m.origem);
        if (P[m.destino]) mexidos.add(m.destino);
      }
      for (const pid of mexidos) {
        const cab = {};
        for (const e of P[pid].abertas) cab[e.cat] = (cab[e.cat] || 0) + e.q;
        P[pid].linha.push({ data, cab, total: soma(cab), ua: uaDe(cab, cats) });
      }
    }

    const hoje = dia(ate);
    for (const E of Object.values(P)) {
      // Períodos de ocupação: do dia em que o pasto deixa de estar vazio até o dia em que esvazia
      let ab = null;
      E.linha.forEach((l, i) => {
        if (!ab && l.total > 0) {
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
    const retiros = [['af', 'Água Funda'], ['po', 'Pontal'], ['pl', 'Placa'], ['se', 'Seringa']].map(([id, nome], ordem) => ({ id, nome, ordem }));
    const def = {
      af: [[48, 'Marandu'], [52, 'Marandu'], [36, 'Mombaça'], [61, 'Marandu'], [44, 'Xaraés'], [27, 'Mombaça']],
      po: [[55, 'Marandu'], [47, 'Piatã'], [63, 'Marandu'], [39, 'Zuri'], [51, 'Xaraés']],
      pl: [[72, 'Marandu'], [58, 'Marandu'], [41, 'Mombaça'], [66, 'Piatã'], [33, 'Zuri'], [70, 'Decumbens']],
      se: [[45, 'Marandu'], [38, 'Mombaça'], [57, 'Humidicola'], [49, 'Marandu'], [29, 'Zuri']],
    };
    const pastos = [];
    for (const r in def) def[r].forEach(([area, capim], i) => pastos.push({
      id: r + (i + 1), retiro: r, nome: r.toUpperCase() + '-0' + (i + 1), area, capim, descansoMin: 28, ocupMax: 30,
      lotMax: capim === 'Mombaça' || capim === 'Zuri' ? 4 : 3, vedado: r === 'pl' && i === 5,
    }));
    const movs = []; let s = 0;
    const add = (n, m) => { s++; movs.push({ id: 'ex' + s, data: D(n), criadoEm: s, obs: '', ...m }); };
    const rota = (itens, passos) => passos.forEach(([p, n], i) => i
      ? add(n, { tipo: 'transferencia', origem: passos[i - 1][0], destino: p, itens: { ...itens } })
      : add(n, { tipo: 'entrada', destino: p, motivo: 'Saldo inicial', itens: { ...itens } }));
    rota({ 'vaca-parida': 110, 'bezerro-mamando': 56, 'bezerra-mamando': 52, touro: 4 }, [['af1', 95], ['af2', 67], ['af4', 38], ['af1', 9]]);
    rota({ 'novilha-13': 140 }, [['af3', 95], ['af6', 72], ['af5', 45], ['af3', 18]]);
    rota({ 'vaca-solteira': 130, touro: 4 }, [['po1', 95], ['po3', 60], ['po2', 26]]);
    rota({ 'garrote-13': 150 }, [['po4', 95], ['po5', 70], ['po4', 41], ['po1', 12]]);
    rota({ 'vaca-parida': 150, 'bezerro-mamando': 74, 'bezerra-mamando': 72, touro: 5 }, [['pl1', 95], ['pl4', 58], ['pl1', 31], ['pl2', 4]]);
    rota({ 'boi-25': 120 }, [['pl5', 95], ['pl3', 61], ['pl5', 35]]);
    rota({ 'novilha-25': 95 }, [['se1', 95], ['se4', 50], ['se2', 20]]);
    rota({ 'bezerro-desmamado': 88, 'bezerra-desmamada': 90 }, [['se3', 95], ['se5', 48], ['se3', 25], ['se1', 6]]);
    add(14, { tipo: 'saida', origem: 'pl5', motivo: 'Morte', itens: { 'boi-25': 1 } });
    add(7, { tipo: 'saida', origem: 'af1', motivo: 'Morte', itens: { 'bezerro-mamando': 1 } });
    add(3, { tipo: 'categoria', origem: 'se1', para: 'novilha-13', itens: { 'bezerra-desmamada': 20 } });
    add(2, { tipo: 'transferencia', origem: 'po2', destino: 'po5', itens: { 'vaca-solteira': 40, touro: 1 } });
    add(5, { tipo: 'entrada', destino: 'pl5', motivo: 'Refugo de cocho', itens: { 'boi-25': 6 } });
    add(3, { tipo: 'transferencia', origem: 'pl5', destino: 'af2', itens: { 'boi-25': 30 } });
    add(1, { tipo: 'entrada', destino: 'af1', motivo: 'Nascimento', itens: { 'bezerro-mamando': 2, 'bezerra-mamando': 1 } });
    add(0, { tipo: 'ajuste', origem: 'se2', motivo: 'Contagem', itens: { 'novilha-25': -1 } });
    return { retiros, pastos, movs, categorias: CATEGORIAS.map(c => ({ ...c })) };
  }

  const M = { dia, iso, soma, uaDe, calcular, permanencias, validar, novosErros, sugestoes, exemplo, CATEGORIAS, CAPINS, FONTE, ENTRADAS, SAIDAS, AJUSTES, MOTIVO, operacao };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.Manejo = M;
})(typeof self !== 'undefined' ? self : globalThis);
