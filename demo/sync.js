/* Guarda tudo no aparelho primeiro e envia quando há sinal.
   base = cópia do que está na nuvem; fila = o que foi lançado aqui e ainda não subiu.
   O que a tela mostra é sempre base + fila. */
(function (raiz) {
  const TABS = ['retiros', 'pastos', 'categorias', 'movs'];
  const vazia = () => ({ config: null, retiros: [], pastos: [], categorias: [], movs: [], destinos: [] });
  const token = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

  /* ---------- onde fica gravado no aparelho ---------- */
  function Memoria() {
    const kv = new Map(), fila = new Map(), k = x => x.uid + '|' + x.tab + '|' + x.id, c = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
    return {
      le: async x => c(kv.get(x)), grava: async (x, v) => { kv.set(x, c(v)); }, apaga: async x => { kv.delete(x); },
      lista: async uid => [...fila.values()].filter(x => x.uid === uid).map(c),
      poe: async x => { const a = fila.get(k(x)); fila.set(k(x), c({ ...x, n: a ? a.n : x.n })); },
      tira: async x => { const a = fila.get(k(x)); if (a && a.v === x.v) fila.delete(k(x)); },
    };
  }
  function Aparelho() {
    const abre = new Promise((ok, erro) => {
      const r = indexedDB.open('manejo-de-pastos', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('fila', { keyPath: ['uid', 'tab', 'id'] }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
    });
    const faz = async (loja, modo, fn) => {
      const db = await abre;
      return new Promise((ok, erro) => { const t = db.transaction(loja, modo), s = t.objectStore(loja); let r; fn(s, v => { r = v; }); t.oncomplete = () => ok(r); t.onerror = t.onabort = () => erro(t.error); });
    };
    return {
      le: k => faz('kv', 'readonly', (s, d) => { s.get(k).onsuccess = e => d(e.target.result); }),
      grava: (k, v) => faz('kv', 'readwrite', s => s.put(v, k)), apaga: k => faz('kv', 'readwrite', s => s.delete(k)),
      lista: uid => faz('fila', 'readonly', (s, d) => { s.getAll().onsuccess = e => d(e.target.result.filter(x => x.uid === uid)); }),
      // regravar o mesmo item troca o conteúdo mas mantém o lugar na fila
      poe: x => faz('fila', 'readwrite', s => { s.get([x.uid, x.tab, x.id]).onsuccess = e => s.put({ ...x, n: e.target.result ? e.target.result.n : x.n }); }),
      // só tira se ninguém regravou enquanto enviava
      tira: x => faz('fila', 'readwrite', s => { s.get([x.uid, x.tab, x.id]).onsuccess = e => { if (e.target.result && e.target.result.v === x.v) s.delete([x.uid, x.tab, x.id]); }; }),
    };
  }

  /* ---------- nuvem de verdade (Supabase) ---------- */
  const PARA = { pastos: { descansoMin: 'descanso_min', ocupMax: 'ocup_max', lotMax: 'lot_max' }, movs: { criadoEm: 'criado_app' } };
  const CAMPOS = {
    retiros: ['id', 'nome', 'ordem', 'excluido'], categorias: ['id', 'nome', 'peso', 'ua', 'ordem', 'oculta', 'excluido'],
    pastos: ['id', 'retiro', 'nome', 'area', 'capim', 'descansoMin', 'ocupMax', 'lotMax', 'vedado', 'ordem', 'excluido'],
    movs: ['id', 'tipo', 'data', 'origem', 'destino', 'itens', 'motivo', 'para', 'obs', 'animal', 'causa', 'criadoEm', 'excluido'],
  };
  const linha = (t, o) => Object.fromEntries(CAMPOS[t].map(c => [(PARA[t] || {})[c] || c, o[c] ?? (c === 'excluido' || c === 'oculta' || c === 'vedado' ? false : c === 'obs' || c === 'animal' || c === 'causa' ? '' : c === 'ordem' || c === 'criadoEm' || c === 'descansoMin' ? 0 : null)]));
  const objeto = (t, l) => {
    const o = Object.fromEntries(CAMPOS[t].map(c => [c, l[(PARA[t] || {})[c] || c]]));
    if (t === 'movs') { o.autor = l.autor; o.criadoPor = l.criado_por; o.origemNome = l.origem_nome; o.destinoNome = l.destino_nome; for (const c of ['origem', 'destino', 'motivo', 'para']) if (o[c] === null) delete o[c]; }
    return o;
  };
  function situacao(e, status) {
    const s = status || e.status || 0;
    if (s === 401 || e.code === 'PGRST301' || e.code === 'PGRST303') return { tipo: 'login' };
    if (!s || s >= 500 || s === 408 || s === 429) return { tipo: 'rede' };
    return { tipo: 'recusa', texto: e.code === '42501' ? (/^new row|^permission|row-level/.test(e.message) ? 'Seu acesso não permite este lançamento.' : e.message) : e.code === '23503' ? 'Depende de um cadastro que não foi aceito.' : e.message };
  }
  class Falha extends Error { constructor(s) { super(s.texto || s.tipo); Object.assign(this, s); } }

  function Supabase(cfg) {
    const comPrazo = (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
    // storageKey próprio: no mesmo endereço moram outros apps com o mesmo projeto
    const sb = raiz.supabase.createClient(cfg.url, cfg.chave, { auth: { storageKey: 'mpastos-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, global: { fetch: comPrazo } });
    const ve = r => { if (r.error) throw new Falha(situacao(r.error, r.status)); return r.data; };
    const tudo = async faz => { const L = []; for (let i = 0; ; i += 1000) { const p = ve(await faz().order('id').range(i, i + 999)); L.push(...p); if (p.length < 1000) return L; } };
    const email = l => l.includes('@') ? l.trim().toLowerCase() : l.trim().toLowerCase() + '@iatf.local';
    const acesso = u => u && { id: u.id, nome: u.nome, login: u.login, papel: u.papel, todos: u.todos, retiros: u.retiros, permissoes: u.permissoes, ativo: u.ativo, trocaSenha: u.troca_senha };
    return {
      async entrar(login, senha) {
        const r = await sb.auth.signInWithPassword({ email: email(login), password: senha });
        if (r.error) throw new Falha(r.error.name === 'AuthRetryableFetchError' || !r.error.status ? { tipo: 'rede' } : { tipo: 'recusa', texto: 'Usuário ou senha incorretos.' });
        return r.data.user.id;
      },
      sair: () => sb.auth.signOut({ scope: 'local' }),
      async sessao() {
        const r = await sb.auth.getSession();
        if (r.error && (r.error.name === 'AuthRetryableFetchError' || !r.error.status)) throw new Falha({ tipo: 'rede' });
        if (!r.data.session) throw new Falha({ tipo: 'login' });
        return r.data.session.user.id;
      },
      async perfil() { const uid = await this.sessao(); return acesso(ve(await sb.from('mp_usuarios').select('*').eq('id', uid).maybeSingle())); },
      async trocarSenha(nova) {
        const r = await sb.auth.updateUser({ password: nova });
        if (r.error) throw new Falha(r.error.name === 'AuthRetryableFetchError' ? { tipo: 'rede' } : { tipo: 'recusa', texto: /different/.test(r.error.message) ? 'Escolha uma senha diferente da provisória.' : r.error.message });
        ve(await sb.rpc('mp_senha_trocada'));
      },
      async enviar(tab, o) {
        if (tab === 'config') return ve(await sb.from('mp_config').update({ nome: o.nome, logo: o.logo }).eq('id', 1));
        ve(await sb.from('mp_' + tab).upsert(linha(tab, o)));
      },
      async puxar(desde, idsPastos) {
        const [c, destinos, retiros, pastos, categorias] = await Promise.all([sb.from('mp_config').select('nome,logo').eq('id', 1).maybeSingle().then(ve), sb.rpc('mp_destinos').then(ve), ...['retiros', 'pastos', 'categorias'].map(t => tudo(() => t === 'categorias' ? sb.from('mp_categorias').select('*') : sb.from('mp_' + t).select('*').eq('excluido', false)).then(L => L.map(l => objeto(t, l))))]);
        // mudou o conjunto de pastos visíveis: os movimentos precisam vir de novo por inteiro
        const ids = pastos.map(p => p.id).sort().join(), inteiro = !desde || ids !== idsPastos;
        const L = await tudo(() => { const q = sb.from('mp_movs').select('*'); return inteiro ? q.eq('excluido', false) : q.gte('atualizado_em', new Date(Date.parse(desde) - 120000).toISOString()); });
        return { config: c, destinos: destinos.map(x => ({ id: x.id, nome: x.nome, retiro: x.retiro, retiroNome: x.retiro_nome })), retiros, pastos, categorias, movs: L.map(l => objeto('movs', l)), inteiro, ids, ate: L.reduce((a, l) => l.atualizado_em > a ? l.atualizado_em : a, inteiro ? '2000-01-01T00:00:00Z' : desde) };
      },
      async acessos() { return ve(await sb.from('mp_usuarios').select('*').order('nome')).map(acesso); },
      criarAcesso: async a => ve(await sb.rpc('mp_criar_acesso', { p_login: a.login, p_nome: a.nome, p_papel: a.papel, p_todos: a.todos, p_retiros: a.retiros, p_permissoes: a.permissoes, p_senha: a.senha })),
      mudarAcesso: async a => ve(await sb.rpc('mp_mudar_acesso', { p_id: a.id, p_nome: a.nome, p_papel: a.papel, p_todos: a.todos, p_retiros: a.retiros, p_permissoes: a.permissoes, p_ativo: a.ativo })),
      novaSenha: async (id, s) => ve(await sb.rpc('mp_nova_senha', { p_id: id, p_senha: s })),
    };
  }

  /* ---------- nuvem de mentira, para a prévia ---------- */
  function Exemplo(d, usuarios) {
    const B = { config: { nome: 'Fazenda Santa Aurora', logo: null }, ...d }, eu = { id: usuarios[0].id }, c = v => JSON.parse(JSON.stringify(v));
    const u = () => usuarios.find(x => x.id === eu.id), ve = r => u().papel === 'Administrador' || u().todos || u().retiros.includes(r);
    const vePasto = id => { const p = B.pastos.find(x => x.id === id); return !!p && ve(p.retiro); };
    const retiroDe = id => B.pastos.find(x => x.id === id)?.retiro, tem = p => u().papel === 'Administrador' || u().permissoes.includes(p);
    const nomeCheio = id => { const p = B.pastos.find(x => x.id === id); return p ? p.nome + ' (' + B.retiros.find(r => r.id === p.retiro).nome + ')' : null; };
    const N = {
      local: true, // demonstração: a "nuvem" fica no próprio aparelho, então funciona sem internet
      semSinal: false, usuarios, como: id => { eu.id = id; },
      sessao: async () => { if (N.semSinal) throw new Falha({ tipo: 'rede' }); return eu.id; }, sair: async () => {},
      perfil: async () => { await N.sessao(); return c(u()); },
      async enviar(t, o) {
        await N.sessao();
        const op = t === 'movs' ? raiz.Manejo.operacao(o, retiroDe) : t === 'config' ? '' : t === 'categorias' ? 'cadcat' : 'cadastrar', i0 = t === 'movs' && B.movs.find(x => x.id === o.id);
        if (u().papel !== 'Administrador' && (!tem(op) && !(i0 && tem('corrigir')) || (i0 && i0.criadoPor !== eu.id && !tem('corrigir')) || (t === 'movs' && ((o.origem && !vePasto(o.origem)) || (o.destino && !vePasto(o.destino) && op !== 'retiros'))) || (t === 'pastos' && !ve(o.retiro)))) throw new Falha({ tipo: 'recusa', texto: 'Seu acesso não permite este lançamento.' });
        if (t === 'config') { B.config = c(o); return; }
        const i = B[t].findIndex(x => x.id === o.id), n = c({ ...o, autor: i < 0 ? u().nome : B[t][i].autor, criadoPor: i < 0 ? eu.id : B[t][i].criadoPor });
        if (o.excluido && t !== 'categorias') { if (i >= 0) B[t].splice(i, 1); } else if (i < 0) B[t].push(n); else B[t][i] = n;
      },
      async puxar() { await N.sessao(); const pastos = B.pastos.filter(p => ve(p.retiro)); return c({ config: B.config, destinos: tem('retiros') ? B.pastos.filter(p => !ve(p.retiro) && !p.vedado).map(p => ({ id: p.id, nome: p.nome, retiro: p.retiro, retiroNome: B.retiros.find(r => r.id === p.retiro).nome })) : [], retiros: B.retiros.filter(r => ve(r.id)), pastos, categorias: B.categorias, movs: B.movs.filter(m => vePasto(m.origem) || vePasto(m.destino)).map(m => ({ ...m, origemNome: nomeCheio(m.origem), destinoNome: nomeCheio(m.destino) })), inteiro: true, ids: '', ate: 'x' }); },
      acessos: async () => { await N.sessao(); return c(usuarios); },
      async criarAcesso(a) { await N.sessao(); if (usuarios.some(x => x.login === a.login.trim().toLowerCase())) throw new Falha({ tipo: 'recusa', texto: 'Esse usuário já tem acesso.' }); usuarios.push({ ...a, id: token(), ativo: true, trocaSenha: true, login: a.login.trim().toLowerCase() }); return { novo: true }; },
      async mudarAcesso(a) { await N.sessao(); Object.assign(usuarios.find(x => x.id === a.id), a); }, async novaSenha(id) { await N.sessao(); usuarios.find(x => x.id === id).trocaSenha = true; },
    };
    return N;
  }

  /* ---------- o que a tela usa ---------- */
  function Guarda(loja, nuvem, mudou) {
    const G = { uid: null, perfil: null, base: vazia(), fila: [], recusados: [], cursor: null, ids: '', ultimo: 0, inteiroEm: 0, estado: 'parado' };
    let correndo = null, deNovo = false, passo = 0;
    const canal = typeof BroadcastChannel !== 'undefined' && loja.canal !== false ? new BroadcastChannel('manejo-de-pastos') : null;
    const salva = () => loja.grava('u:' + G.uid, { perfil: G.perfil, base: G.base, recusados: G.recusados, cursor: G.cursor, ids: G.ids, ultimo: G.ultimo, inteiroEm: G.inteiroEm });
    const leFila = async () => { G.fila = (await loja.lista(G.uid)).sort((a, b) => a.n - b.n); };
    const avisaAbas = () => canal && canal.postMessage(G.uid);
    if (canal) canal.onmessage = async e => { if (e.data !== G.uid || !G.uid) return; await le(); mudou(); };
    async function le() { const s = await loja.le('u:' + G.uid); if (s) Object.assign(G, s); await leFila(); return !!s; }

    G.abrir = async uid => { Object.assign(G, { uid, perfil: null, base: vazia(), recusados: [], cursor: null, ids: '', ultimo: 0, inteiroEm: 0, estado: 'parado' }); await loja.grava('sessao', uid); return le(); };
    G.fechar = async () => { if (G.uid) await loja.apaga('u:' + G.uid); await loja.apaga('sessao'); Object.assign(G, { uid: null, perfil: null, base: vazia(), fila: [], recusados: [], cursor: null, estado: 'parado' }); };
    G.dados = () => {
      const r = { config: G.base.config, destinos: G.base.destinos || [] };
      for (const t of TABS) {
        const m = new Map(G.base[t].map(x => [x.id, x]));
        for (const f of G.fila) if (f.tab === t) { if (f.obj.excluido && t !== 'categorias') m.delete(f.id); else m.set(f.id, { ...f.obj, pendente: true }); }
        r[t] = [...m.values()];
      }
      for (const f of G.fila) if (f.tab === 'config') r.config = f.obj;
      return r;
    };
    // Só volta depois de gravado no aparelho
    G.gravar = async (tab, obj) => {
      const { pendente, ...o } = obj;
      await loja.poe({ uid: G.uid, tab, id: o.id || tab, obj: o, n: Date.now() * 100 + (passo++ % 100), v: token() });
      await leFila(); avisaAbas(); G.sincronizar();
    };
    G.apagar = async (tab, obj) => {
      const f = G.fila.find(x => x.tab === tab && x.id === obj.id);
      // nunca subiu e não está sendo enviado agora: some daqui mesmo
      if (f && !G.base[tab].some(x => x.id === obj.id) && G.enviando !== f.v && !f.tentou) { await loja.tira(f); await leFila(); avisaAbas(); return; }
      await G.gravar(tab, { ...obj, excluido: true });
    };
    G.tentarRecusado = async i => { const x = G.recusados.splice(i, 1)[0]; await salva(); await G.gravar(x.tab, x.obj); };
    G.descartarRecusado = async i => { G.recusados.splice(i, 1); await salva(); avisaAbas(); mudou(); };

    G.sincronizar = () => {
      if (!G.uid) return Promise.resolve();
      if (correndo) { deNovo = true; return correndo; }
      const roda = () => volta().catch(e => { G.estado = e.tipo || 'rede'; if (!e.tipo) console.error(e); });
      correndo = (async () => {
        do { deNovo = false; await (loja.canal !== false && navigator.locks ? navigator.locks.request('manejo-de-pastos', roda) : roda()); } while (deNovo && G.estado === 'ok');
      })().finally(() => { correndo = null; mudou(); });
      mudou();
      return correndo;
    };
    async function volta() {
      const uid = G.uid, mesmo = () => { if (G.uid !== uid) throw new Falha({ tipo: 'parado' }); };
      if (!nuvem.local && typeof navigator !== 'undefined' && navigator.onLine === false) throw new Falha({ tipo: 'rede' });
      const p = await nuvem.perfil(); mesmo();
      if (p && p.id !== uid) throw new Falha({ tipo: 'login' });
      if (!p || !p.ativo) { G.perfil = p; G.base = vazia(); G.cursor = null; await salva(); throw new Falha({ tipo: 'bloqueado' }); }
      const antes = G.perfil && JSON.stringify([G.perfil.papel, G.perfil.todos, G.perfil.retiros]);
      if (antes !== JSON.stringify([p.papel, p.todos, p.retiros])) G.cursor = null;
      G.perfil = p;
      if (p.trocaSenha) { await salva(); throw new Falha({ tipo: 'trocaSenha' }); }
      await leFila();
      for (const f of [...G.fila]) {
        G.enviando = f.v;
        try {
          await loja.poe({ ...f, tentou: true });
          await nuvem.enviar(f.tab, f.obj); mesmo();
          if (f.tab === 'config') G.base.config = f.obj;
          else { G.base[f.tab] = G.base[f.tab].filter(x => x.id !== f.id); if (!f.obj.excluido || f.tab === 'categorias') G.base[f.tab].push({ autor: p.nome, criadoPor: p.id, ...f.obj }); }
          await salva(); await loja.tira(f);
        } catch (e) {
          if (e.tipo !== 'recusa') throw e;
          G.recusados.push({ tab: f.tab, obj: f.obj, desc: G.descreve ? G.descreve(f) : '', texto: e.texto, quando: Date.now() });
          await salva(); await loja.tira(f);
        } finally { G.enviando = null; }
        await leFila(); mesmo(); mudou();
      }
      if (Date.now() - G.inteiroEm > 864e5) G.cursor = null;
      const r = await nuvem.puxar(G.cursor, G.ids); mesmo();
      let movs = r.movs;
      if (!r.inteiro) { const m = new Map(G.base.movs.map(x => [x.id, x])); for (const x of r.movs) if (x.excluido) m.delete(x.id); else m.set(x.id, x); movs = [...m.values()]; } else G.inteiroEm = Date.now();
      G.base = { config: r.config, destinos: r.destinos, retiros: r.retiros, pastos: r.pastos, categorias: r.categorias, movs };
      G.cursor = r.ate; G.ids = r.ids; G.ultimo = Date.now(); G.estado = 'ok';
      await salva(); avisaAbas();
    }
    return G;
  }

  raiz.Sync = { Memoria: () => ({ ...Memoria(), canal: false }), Aparelho, Supabase, Exemplo, Guarda, Falha };
})(self);
