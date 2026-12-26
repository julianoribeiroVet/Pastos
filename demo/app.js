{
const M = Manejo, $ = id => document.getElementById(id), tela = $('tela'), dlg = $('dlg'), conf = $('conf');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dt = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4) : '';
const num = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const dias = n => n === 1 ? '1 dia' : num(n) + ' dias';
const cabs = n => n === 1 ? '1 cabeça' : num(n) + ' cabeças';
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ordena = (a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true });
const computador = () => matchMedia('(hover:hover) and (pointer:fine)').matches;

const IC = {
  mov: '<path d="M4 8h13l-4-4M20 16H7l4 4"/>',
  mapa: '<path d="M3 5h8v7H3zM14 5h7v5h-7zM3 15h6v5H3zM12 13h9v7h-9z"/>',
  painel: '<path d="M4 4v16h16M8 16v-4M12 16V7M16 16v-6"/>',
  rebanho: '<path d="M4 5c0 3 2 4 4 4h8c2 0 4-1 4-4M8 9c-1 6 1 11 4 11s5-5 4-11M10.500 16h3"/>',
  permanencias: '<path d="M12 7v5l3 2M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500"/>',
  livro: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
  cadastros: '<path d="M4 21V5M20 21V5M4 9h16M4 15h16M12 21V5"/>',
  config: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4.500h4v5h-4zM7 14.500h4v5H7z"/>',
};
const TELAS = [['mapa', 'Pastos'], ['painel', 'Dashboard'], ['mov', 'Movimentação'], ['rebanho', 'Rebanho'], ['permanencias', 'Histórico dos pastos'], ['cadastros', 'Cadastros'], ['config', 'Configurações']];
// Tudo o que se pode lançar. A chave é também a permissão dada em cada acesso; pc = só no computador
const OPS = {
  pastos: { nome: 'Movimentação de pastos', curto: 'Entre pastos', tipo: 'transferencia', data: 'Data da movimentação', exp: 'Leva o gado de um pasto para outro no mesmo retiro.' },
  retiros: { nome: 'Movimentar de Retiros', curto: 'Entre retiros', tipo: 'transferencia', data: 'Data da movimentação', exp: 'Leva o gado para um pasto de outro retiro.' },
  nascimento: { nome: 'Nascimento', curto: 'Nascimento', tipo: 'entrada', motivo: 'Nascimento', data: 'Data do nascimento', exp: 'Entrada de bezerros e bezerras no pasto.' },
  morte: { nome: 'Morte', curto: 'Morte', tipo: 'saida', motivo: 'Morte', data: 'Data da morte', exp: 'Saída por morte.' },
  refugo: { nome: 'Refugo de cocho', curto: 'Refugo de cocho', tipo: 'entrada', motivo: 'Refugo de cocho', data: 'Data da entrada', exp: 'Entrada de animal que não se adaptou ao cocho.' },
  entconf: { nome: 'Confinamento', curto: 'Entrada do confinamento', lista: 'Confinamento (entrada)', tipo: 'entrada', motivo: 'Confinamento', data: 'Data da entrada', exp: 'Entrada de gado que voltou do confinamento.' },
  venda: { nome: 'Venda', curto: 'Venda', tipo: 'saida', motivo: 'Venda', data: 'Data da venda', exp: 'Saída de gado vendido.' },
  confinamento: { nome: 'Confinamento', curto: 'Saída para confinamento', lista: 'Confinamento (saída)', tipo: 'saida', motivo: 'Confinamento', data: 'Data do envio', exp: 'Saída de gado que vai para o confinamento.' },
  ajuste: { nome: 'Corrigir quantidade', curto: 'Correção de quantidade', tipo: 'ajuste', data: 'Data da contagem', exp: 'Acerta o pasto com a contagem feita no campo.' },
  saldo: { nome: 'Saldo inicial', curto: 'Saldo inicial', tipo: 'entrada', motivo: 'Saldo inicial', data: 'Data de entrada no pasto', pc: 1, exp: 'Gado que já estava no pasto quando o controle começou.' },
  categoria: { nome: 'Mudar categoria', curto: 'Mudança de categoria', tipo: 'categoria', data: 'Data da mudança', pc: 1, exp: 'Passa animais para outra categoria no mesmo pasto.' },
};
const VER = { rebanho: 'Rebanho por categoria', permanencias: 'Histórico dos pastos (entrada e saída)', livro: 'Livro de movimentos de todos', lotacao: 'UA e lotação (UA/ha)', avisos: 'Avisos e próximos pastos a liberar' };
const SO_PC = { saldo: 'Saldo inicial', categoria: 'Mudar categoria', cadastrar: 'Cadastrar retiro e pasto', cadcat: 'Incluir, editar e excluir categoria', corrigir: 'Editar e excluir movimentos' };
const PADRAO = { Campo: [...Object.keys(VER).filter(v => v !== 'livro'), 'pastos', 'nascimento', 'morte', 'refugo', 'ajuste'], 'Escritório': [...Object.keys(VER), ...Object.keys(OPS), 'cadastrar', 'corrigir'], Gerente: [...Object.keys(VER), ...Object.keys(OPS).filter(o => !OPS[o].pc)], Administrador: [] };
const SIT = { ocupado: 'Ocupado', descanso: 'Em descanso', pronto: 'Pronto', vedado: 'Vedado' };

let G = null, N = null, modo = null, dl = null; // G = dados no aparelho, N = nuvem; modo: 'exemplo' ou 'nuvem'
let acessos = null, instalar = null;
const ui = { tela: 'mapa', retiro: '', sit: '', posicao: '', perm: 'todas', cat: '', de: '', ateF: '', tipoL: '', limite: 200, per: '12m' };
let form = null;   // lançamento aberto
let aberto = null; // pasto aberto

const usaCat = (m, id) => id in m.itens || m.para === id;
const dados = () => {
  const d = G.dados(), mapa = new Map(M.CATEGORIAS.map(c => [c.id, c]));
  d.categorias.forEach(c => { const x = { ...mapa.get(c.id), ...c }; mapa.set(c.id, { ...x, ua: M.uaCat(x) }); });
  // excluída some; mas se um movimento feito sem sinal ainda usa, continua aparecendo como fora de uso
  for (const c of [...mapa.values()]) if (c.excluido) { if (d.movs.some(m => usaCat(m, c.id))) mapa.set(c.id, { ...c, oculta: true }); else mapa.delete(c.id); }
  return { config: d.config, destinos: d.destinos, retiros: d.retiros.sort(ordena), pastos: d.pastos.sort(ordena), movs: d.movs, categorias: [...mapa.values()].sort(ordena) };
};
// O que a pessoa pode ver e fazer, conforme o acesso dela. O banco confere de novo cada lançamento.
const papel = () => G.perfil?.papel || 'Campo', admin = () => papel() === 'Administrador', tem = p => admin() || !!G.perfil?.permissoes?.includes(p);
const pode = op => tem(op) && (!OPS[op].pc || computador()), podeCad = () => computador() && tem('cadastrar'), podeCat = () => computador() && tem('cadcat'), podeCorrigir = () => computador() && tem('corrigir'), criaRetiro = () => podeCad() && (admin() || G.perfil?.todos);
const VE_PAINEL = ['Administrador', 'Gerente', 'Escritório'], podePainel = () => computador() && VE_PAINEL.includes(papel()); // Campo não vê o Dashboard
const ENTRA = ['nascimento', 'refugo', 'entconf'], SAI = ['morte', 'venda', 'confinamento'], ENTSAI = [...ENTRA, ...SAI];
const ret = (d, id) => d.retiros.find(r => r.id === id)?.nome ?? 'Sem retiro';
const pas = (d, id) => { const p = d.pastos.find(x => x.id === id), f = !p && d.destinos.find(x => x.id === id); return p ? p.nome : f ? `${f.nome} (${f.retiroNome})` : 'outro retiro'; };
const ve = (d, id) => d.pastos.some(p => p.id === id);
const lado = (d, m, k) => ve(d, m[k]) || !m[k + 'Nome'] ? pas(d, m[k]) : m[k + 'Nome'];
const opDe = (d, m) => M.operacao(m, id => (d.pastos.find(p => p.id === id) || d.destinos.find(p => p.id === id))?.retiro), nomeOp = (d, m) => OPS[opDe(d, m)]?.curto || m.motivo || 'Movimento';
const cat = (d, id) => d.categorias.find(c => c.id === id)?.nome ?? id;
const numeros = t => (t || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
// texto de morte para o histórico: animal e causa (ou a observação antiga)
const txMorte = m => [m.animal ? 'Animal ' + m.animal : '', m.causa ? 'Causa: ' + m.causa : ''].filter(Boolean).join(' · ');
const compo = (d, cab) => d.categorias.filter(c => cab[c.id]).map(c => num(cab[c.id]) + ' ' + c.nome).join(', ');

/* ---------- gravação ---------- */
let gravando = false;
const gravar = (col, obj) => G.gravar(col, obj);
const apagar = (col, id) => { const o = G.dados()[col].find(x => x.id === id); return o ? G.apagar(col, o) : undefined; };
const falha = e => e?.tipo === 'recusa' ? e.texto : e?.tipo === 'rede' ? 'Sem sinal. Isso só funciona com internet.' : e?.tipo === 'login' ? 'Entre de novo com usuário e senha.' : 'Não foi salvo no aparelho. Confira o espaço livre e tente de novo.';
const semEnvio = () => G.estado === 'rede' || G.estado === 'login' ? ' Fica no aparelho e sobe quando houver sinal.' : '';
let relogio;
function avisa(txt, rotulo, fn) {
  clearTimeout(relogio);
  const c = document.createElement('div'), s = document.createElement('span'); s.textContent = txt; c.append(s);
  if (rotulo) { const b = document.createElement('button'); b.textContent = rotulo; b.onclick = () => { $('avisos').textContent = ''; fn(); }; c.append(b); }
  (dlg.open ? dlg : document.body).append($('avisos'));
  $('avisos').replaceChildren(c); relogio = setTimeout(() => { $('avisos').textContent = ''; }, 8000);
}
function confirma(titulo, texto, botao, fn) {
  conf.innerHTML = `<h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="pe" style="margin-top:18px"><button class="b" id="cNao">Cancelar</button>${botao ? `<button class="b x" id="cSim">${esc(botao)}</button>` : ''}</div>`;
  $('cNao').onclick = () => conf.close();
  if (botao) $('cSim').onclick = async () => { conf.close(); try { await fn(); } catch (e) { avisa(falha(e)); } desenha(); };
  else $('cNao').textContent = 'Entendi';
  conf.showModal();
}

/* ---------- telas ---------- */
function desenha() {
  if (!modo) return;
  if (portao()) return;
  const d = dados(), r = M.calcular(d, hoje());
  marca(d);
  if (ui.retiro && !d.retiros.some(x => x.id === ui.retiro)) ui.retiro = '';
  $('lado').querySelectorAll('button').forEach(b => b.dataset.t === ui.tela ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const sel = $('fRetiro'), html = '<option value="">Todos</option>' + d.retiros.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('');
  if (sel.dataset.h !== html) { sel.innerHTML = html; sel.dataset.h = html; }
  sel.value = ui.retiro;
  faixa();
  const cad = podeCad() || podeCat(), some = { painel: !podePainel(), rebanho: !tem('rebanho'), permanencias: !tem('permanencias'), cadastros: !cad };
  if (ui.tela === 'livro') ui.tela = 'mov';
  if (some[ui.tela]) ui.tela = 'mapa';
  for (const t in some) $('lado').querySelector(`[data-t=${t}]`).hidden = some[t];
  $('smPastos').hidden = $('bTransf').hidden = !pode('pastos'); $('smRetiros').hidden = !pode('retiros'); $('smES').hidden = $('bEntrada').hidden = !ENTSAI.some(pode);
  $('topo').hidden = ui.tela === 'cadastros' || ui.tela === 'config'; sel.parentNode.hidden = d.retiros.length < 2; $('bTransf').parentNode.hidden = ui.tela === 'mov';
  const foco = document.activeElement?.id, pos = foco && tela.contains(document.activeElement) ? foco : null;
  if (!d.pastos.length && ui.tela !== 'cadastros' && ui.tela !== 'config') tela.innerHTML = vazio(d);
  else tela.innerHTML = { mapa, painel, mov, rebanho, permanencias, cadastros, config }[ui.tela](d, r);
  if (pos) $(pos)?.focus({ preventScroll: true });
  alertaLotacao(d, r);
}
/* ---------- alerta de lotação: aparece uma vez quando o pasto passa do limite de UA/ha, e de novo se piorar ---------- */
const chaveLot = () => 'mp-lotacao-' + (G.uid || '');
const lePv = () => { try { return JSON.parse(localStorage.getItem(chaveLot())) || {}; } catch { return {}; } };
const gravaPv = v => { try { localStorage.setItem(chaveLot(), JSON.stringify(v)); } catch { } };
function alertaLotacao(d = dados(), r = M.calcular(d, hoje())) {
  if (!modo || portao() || dlg.open || conf.open || !tem('avisos')) return;
  const acima = Object.values(r.P).filter(e => e.avisos.some(a => a.tipo === 'lotacao')), visto = lePv(), agora = {};
  for (const e of acima) agora[e.p.id] = Math.max(e.lotacao, visto[e.p.id] || 0);
  const novos = acima.filter(e => !(visto[e.p.id] >= e.lotacao - .005)).sort((a, b) => b.lotacao / b.p.lotMax - a.lotacao / a.p.lotMax);
  if (JSON.stringify(agora) !== JSON.stringify(visto) && !novos.length) gravaPv(agora); // pasto que voltou ao limite volta a alertar se passar de novo
  if (!novos.length) return;
  const vt = tem('lotacao'), um = novos.length === 1;
  const linha = e => { const sobra = e.ua - e.p.lotMax * e.p.area, porCab = e.ua / e.total, tira = Math.min(e.total, Math.ceil(sobra / porCab - 1e-9));
    return `<li><button type="button" data-p="${esc(e.p.id)}"><b>${esc(e.p.nome)}</b>, ${esc(ret(d, e.p.retiro))}<br>${vt ? `Está com <b>${num(e.lotacao, 2)} UA/ha</b>. O limite é ${num(e.p.lotMax, 2)} UA/ha.<br>Para voltar ao limite, tire cerca de ${cabs(tira)} (${num(sobra, 1)} UA) ou leve o lote para um pasto maior.` : 'Tem mais gado do que o limite de lotação cadastrado. Avise o gerente.'}</button></li>`; };
  conf.innerHTML = `<div class="alerta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 20h20L12 3zM12 10v4M12 17v.01"/></svg><h2>${um ? 'Pasto acima do limite de lotação' : num(novos.length) + ' pastos acima do limite de lotação'}</h2></div><ul class="lst alertas">${novos.map(linha).join('')}</ul><div class="pe" style="margin-top:18px">${um ? '<button class="b" id="aVer">Ver o pasto</button>' : ''}<button class="b p" id="cNao">Entendi</button></div>`;
  const fecha = () => { gravaPv(agora); conf.close(); };
  $('cNao').onclick = fecha;
  conf.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { fecha(); abrePasto(b.dataset.p); });
  if (um) $('aVer').onclick = () => { fecha(); abrePasto(novos[0].p.id); };
  conf.oncancel = () => gravaPv(agora);
  conf.showModal(); $('cNao').focus();
}
const vazio = () => !G.ultimo ? '<p class="sub">Baixando os dados do retiro…</p>' : `<div class="vazio"><h2>${podeCad() ? 'Comece pelos cadastros' : 'Nenhum pasto liberado ainda'}</h2>${podeCad()
  ? '<ol><li>Cadastre os retiros.</li><li>Cadastre os pastos, um a um ou colando da sua planilha.</li><li>Em Movimentação, lance o saldo inicial de cada pasto.</li></ol><button class="b p" data-a="ir" data-v="cadastros">Abrir cadastros</button>'
  : '<p>Retiros, pastos e categorias são cadastrados no computador. Assim que forem salvos lá, aparecem aqui.</p>'}</div>`;

function textoAviso(a) {
  return a.tipo === 'lotacao' ? `lotação de ${num(a.lotacao, 2)} UA/ha, acima do limite de ${num(a.max, 2)}`
    : a.tipo === 'ocupacao' ? `${dias(a.dias)} de ocupação, acima do limite de ${num(a.max)}`
    : a.tipo === 'descanso' ? `o gado entrou com ${dias(a.dias)} de descanso; o mínimo é ${num(a.min)}`
    : 'há gado em pasto vedado';
}
function mapa(d, r) {
  const E = Object.values(r.P).filter(e => !ui.retiro || e.p.retiro === ui.retiro), cont = s => E.filter(e => e.status === s).length;
  const tot = E.reduce((a, e) => ({ c: a.c + e.total, u: a.u + e.ua, h: a.h + (+e.p.area || 0) }), { c: 0, u: 0, h: 0 });
  const vejo = a => tem('avisos') && (a.tipo !== 'lotacao' || tem('lotacao')), av = E.flatMap(e => e.avisos.filter(vejo).map(a => [e, a])), pr = E.filter(e => e.status === 'pronto').sort((a, b) => (b.descanso ?? 1e6) - (a.descanso ?? 1e6));
  const desc = E.filter(e => e.status === 'descanso').sort((a, b) => (a.p.descansoMin - a.descanso) - (b.p.descansoMin - b.descanso));
  const semLim = E.filter(e => !e.p.vedado && (!e.p.lotMax || !e.p.ocupMax)).length;
  const plot = e => {
    const p = e.p, pc = e.status === 'descanso' ? Math.round(100 * e.descanso / p.descansoMin) : 0;
    const miolo = e.status === 'ocupado' ? `<small>${dias(e.dias)} de ocupação</small><span class="g">${num(e.total)}</span><small>cabeças${e.lotacao !== null && tem('lotacao') ? ', ' + num(e.lotacao, 2) + ' UA/ha' : ''}</small>`
      : e.status === 'descanso' ? `<small>Em descanso</small><span class="g">${dias(e.descanso)}</span><small>de ${num(p.descansoMin)} necessários</small><span class="bar"><i style="width:${pc}%"></i></span>`
      : e.status === 'vedado' ? '<small>Vedado</small>'
      : `<small>Pronto${M.CAPINS[p.capim] ? ', entrar com ' + M.CAPINS[p.capim][0] + ' cm' : ''}</small>${e.descanso === null ? '<span class="g">Livre</span><small>sem uso registrado</small>' : `<span class="g">${dias(e.descanso)}</span><small>de descanso</small>`}`;
    return `<button class="plot ${e.status}${ui.sit && ui.sit !== e.status ? ' fora' : ''}" data-a="pasto" data-v="${esc(p.id)}"${e.status === 'descanso' ? ` style="background-color:color-mix(in oklab,var(--broto) ${pc}%,var(--palha))"` : ''}>${e.avisos.some(vejo) ? '<span class="av">Atenção</span>' : ''}<span class="n">${esc(p.nome)} <small>${num(p.area, p.area % 1 ? 1 : 0)} ha</small></span>${miolo}</button>`;
  };
  return `<div class="nums"><div><b>${num(tot.c)}</b>cabeças</div>${tem('lotacao') ? `<div><b>${num(tot.u)}</b>UA</div><div><b>${tot.h ? num(tot.u / tot.h, 2) : '0,00'}</b>UA/ha na área total</div>` : ''}</div>
  <div class="chips">${Object.keys(SIT).map(s => `<button id="ch-${s}" data-a="sit" data-v="${s}" aria-pressed="${ui.sit === s}"><i class="i-${s}"></i>${SIT[s]} ${cont(s)}</button>`).join('')}</div>
  <div class="grade"><div>${d.retiros.filter(x => !ui.retiro || x.id === ui.retiro).map(x => {
    const L = d.pastos.filter(p => p.retiro === x.id).map(p => r.P[p.id]), c = L.reduce((a, e) => a + e.total, 0), u = L.reduce((a, e) => a + e.ua, 0), h = L.reduce((a, e) => a + (+e.p.area || 0), 0);
    return `<section class="ret"><header><h2>${esc(x.nome)}</h2><span class="sub">${cabs(c)}${tem('lotacao') ? ', ' + num(u) + ' UA' : ''} em ${num(h)} ha${h && tem('lotacao') ? ' (' + num(u / h, 2) + ' UA/ha)' : ''}</span></header>${L.length ? `<div class="plots">${L.map(plot).join('')}</div>` : '<p class="sub">Nenhum pasto cadastrado neste retiro.</p>'}</section>`;
  }).join('')}<p class="sub">${computador() ? 'Clique em um pasto para ver os detalhes e lançar.' : 'Toque em um pasto para transferir o gado ou corrigir as quantidades.'}</p></div>
  <aside class="lado2"${tem('avisos') ? '' : ' hidden'}><div><h2>Precisa de atenção</h2>${av.length || r.erros.length ? `<ul class="lst">${r.erros.map(x => `<li><button data-a="ir" data-v="mov"><b class="err">Saldo negativo</b> em ${esc(pas(d, x.pasto))}, ${dt(x.data)}. Confira os movimentos.</button></li>`).join('')}${av.map(([e, a]) => `<li><button data-a="pasto" data-v="${esc(e.p.id)}"><b>${esc(e.p.nome)}</b>: ${textoAviso(a)}.</button></li>`).join('')}</ul>` : '<p class="sub" style="margin-bottom:26px">Nenhum pasto fora dos limites cadastrados.</p>'}${semLim ? `<p class="sub" style="margin:-14px 0 26px">${num(semLim)} pasto(s) sem limite de ocupação ou de lotação no cadastro não geram esse aviso.</p>` : ''}</div>
  <div><h2>Próximos a liberar</h2>${desc.length ? `<ul class="lst">${desc.slice(0, 5).map(e => `<li><button data-a="pasto" data-v="${esc(e.p.id)}"><b>${esc(e.p.nome)}</b> em ${dias(e.p.descansoMin - e.descanso)}, ${dt(M.iso(M.dia(hoje()) + e.p.descansoMin - e.descanso))}</button></li>`).join('')}</ul>` : `<p class="sub">Nenhum pasto em descanso. ${pr.length ? 'Já há ' + num(pr.length) + ' pronto(s).' : ''}</p>`}</div></aside></div>`;
}

/* ---------- dashboard (só no computador) ---------- */
const PER = { mes: 'Este mês', '3m': 'Últimos 3 meses', '12m': 'Últimos 12 meses', ano: 'Este ano', tudo: 'Desde o início' };
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], mesTx = k => MES[+k.slice(5) - 1] + '/' + k.slice(2, 4);
function desdeQuando() {
  const h = hoje(), [y, m] = h.split('-').map(Number), volta = n => { const t = y * 12 + m - 1 - n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0') + '-01'; };
  return { mes: volta(0), '3m': volta(2), '12m': volta(11), ano: y + '-01-01', tudo: '0000-01-01' }[ui.per];
}
const nomeRet = (d, id) => d.retiros.find(x => x.id === id)?.nome || d.destinos.find(x => x.retiro === id)?.retiroNome || 'Outro retiro';
// Colunas por mês. series = [[chave, nome no plural, classe da cor]]
function colunas(meses, series) {
  const max = Math.max(1, ...meses.flatMap(m => series.map(([k]) => m[k])));
  return `<div class="scroll"><div class="cols">${meses.map(m => { const t = mesTx(m.mes) + ': ' + series.map(([k, n]) => num(m[k]) + ' ' + n).join(', '); return `<div class="mes" role="img" tabindex="0" aria-label="${t}" data-dica="${t}"><div>${series.map(([k, , c]) => `<span><b>${m[k] ? num(m[k]) : ''}</b><i class="${c}" style="height:${m[k] ? Math.max(2, Math.round(130 * m[k] / max)) : 0}px"></i></span>`).join('')}</div><small>${mesTx(m.mes)}</small></div>`; }).join('')}</div></div>`;
}
const resumoPainel = (d, r) => M.painel(d, r, desdeQuando(), hoje(), ui.retiro);
const COLS = [['nascimento', 'Nascimentos'], ['morte', 'Mortes'], ['venda', 'Vendas'], ['confinamento', 'Foi para confinamento'], ['entconf', 'Voltou do confinamento'], ['refugo', 'Refugo de cocho'], ['trocas', 'Mudanças de pasto'], ['veio', 'Veio de outro retiro'], ['foi', 'Foi para outro retiro']];
// Uma tabela por retiro: categorias nas linhas, tipos de movimento nas colunas
const COLCAT = [['nascimento', 'Nascimentos'], ['morte', 'Mortes'], ['venda', 'Vendas'], ['confinamento', 'Foi para confinamento'], ['entconf', 'Voltou do confinamento'], ['refugo', 'Refugo de cocho'], ['trocas', 'Mudou de pasto'], ['veio', 'Veio de outro retiro'], ['foi', 'Foi para outro retiro']];
function quadroCat(d, x, R) {
  const tem = (rt, k) => Object.values(x.porCat[rt] || {}).some(y => y[k]), cols = COLCAT.filter(([k]) => R.some(q => tem(q.id, k)));
  const z = n => n ? num(n) : '<span class="sub">0</span>';
  const um = q => { const P = x.porCat[q.id] || {}, cs = d.categorias.filter(c => P[c.id]).concat(Object.keys(P).filter(c => !d.categorias.some(k => k.id === c)).map(c => ({ id: c, nome: c })));
    return `<div class="qcat">${R.length > 1 ? `<h3>${esc(q.nome)}</h3>` : ''}${cs.length ? `<div class="scroll"><table><thead><tr><th>Categoria</th>${cols.map(([, n]) => `<th class="r">${n}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.nome)}</td>${cols.map(([k]) => `<td class="r">${P[c.id][k] ? `<button class="lk" data-a="detPainel" data-v="${k}" data-r="${esc(q.id)}" data-c="${esc(c.id)}">${num(P[c.id][k])}</button>` : z(0)}</td>`).join('')}</tr>`).join('')}${cs.length > 1 ? `<tr class="tot"><td>Total</td>${cols.map(([k]) => `<td class="r">${num(cs.reduce((a, c) => a + (P[c.id][k] || 0), 0))}</td>`).join('')}</tr>` : ''}</tbody></table></div>` : '<p class="sub">Nenhum movimento neste período.</p>'}</div>`; };
  return cols.length ? R.map(um).join('') : '<p class="sub">Nenhum movimento neste período.</p>';
}
// Detalhe de um número do Dashboard: em que pasto e em que dia aconteceu cada lançamento
const DET = { nascimento: 'Nascimentos', morte: 'Mortes', venda: 'Vendas', confinamento: 'Foi para confinamento', entconf: 'Voltou do confinamento', refugo: 'Refugo de cocho', trocas: 'Mudanças de pasto', mudancas: 'Mudanças de retiro', veio: 'Veio de outro retiro', foi: 'Foi para outro retiro' };
const causaTx = m => m.causa ? esc(m.causa) : m.obs ? `${esc(m.obs)} <span class="sub">(observação)</span>` : '<span class="sub">Não informada</span>';
function detPainel(k, rt, c) {
  const d = dados(), x = resumoPainel(d, M.calcular(d, hoje())), op = { trocas: 'pastos', mudancas: 'retiros', veio: 'retiros', foi: 'retiros' }[k] || k;
  const L = x.eventos.filter(e => e.op === op && (!rt || (k === 'veio' ? e.para : k === 'foi' ? e.de : e.de || e.para) === rt) && (!c || e.m.itens[c] > 0)).sort((a, b) => b.m.data.localeCompare(a.m.data) || (b.m.criadoEm || 0) - (a.m.criadoEm || 0));
  const qt = e => c ? e.m.itens[c] : M.soma(e.m.itens), tr = op === 'pastos' || op === 'retiros', abreP = id => d.pastos.some(p => p.id === id) ? `<button class="lk" data-a="pasto" data-v="${esc(id)}">${esc(pas(d, id))}</button>` : esc(pas(d, id));
  const onde = e => tr ? `${abreP(e.m.origem)} → ${abreP(e.m.destino)}${op === 'retiros' ? `<br><span class="sub">${esc(nomeRet(d, e.de))} → ${esc(nomeRet(d, e.para))}</span>` : ''}` : `${abreP(e.m.origem || e.m.destino)}<br><span class="sub">${esc(nomeRet(d, e.de || e.para))}</span>`;
  form = null; aberto = null;
  solta().innerHTML = `<header><h2 id="dlgT">${DET[k]}${c ? ': ' + esc(cat(d, c)) : ''}</h2><button data-a="fecha" aria-label="Fechar">×</button></header><div class="corpo">
  <p class="sub">${esc(rt ? nomeRet(d, rt) : ui.retiro ? ret(d, ui.retiro) : 'Todos os retiros')} · ${PER[ui.per]} · ${L.length === 1 ? '1 lançamento' : num(L.length) + ' lançamentos'}, ${cabs(L.reduce((a, e) => a + qt(e), 0))}</p>
  ${L.length ? `<table class="det"><thead><tr><th>Data</th>${op === 'morte' ? '<th>Animal</th><th>Causa da morte</th>' : ''}<th>${tr ? 'De → para' : 'Pasto'}</th><th>Categoria</th><th class="r">Cabeças</th></tr></thead><tbody>${L.map(e => `<tr><td>${dt(e.m.data)}</td>${op === 'morte' ? `<td><b>${esc(e.m.animal || '—')}</b></td><td>${causaTx(e.m)}</td>` : ''}<td>${onde(e)}</td><td>${esc(c ? cat(d, c) : compo(d, e.m.itens))}${e.m.autor ? `<br><span class="sub">por ${esc(e.m.autor)}</span>` : ''}</td><td class="r"><b>${num(qt(e))}</b></td></tr>`).join('')}</tbody></table>` : '<p class="sub">Nenhum lançamento.</p>'}
  <p class="sub">Clique no nome do pasto para abri-lo.</p></div>`;
  abre();
}
// Mortes do período: número do animal, causa e onde morreu, e o total por causa
function secMortes(d, x) {
  const L = x.eventos.filter(e => e.op === 'morte').sort((a, b) => b.m.data.localeCompare(a.m.data) || (b.m.criadoEm || 0) - (a.m.criadoEm || 0)), por = {};
  for (const e of L) { const k = e.m.causa || (e.m.obs ? 'Sem causa (ver observação)' : 'Não informada'); por[k] = (por[k] || 0) + M.soma(e.m.itens); }
  const lado2 = Object.entries(por).sort((a, b) => b[1] - a[1]), max = 12;
  return `<section><h2>Mortes: animal, causa e local</h2><div class="pn2 pmor"><div class="scroll"><table class="det"><thead><tr><th>Data</th><th>Animal</th><th>Causa da morte</th><th>Pasto</th><th>Categoria</th></tr></thead><tbody>${L.slice(0, max).map(e => `<tr><td>${dt(e.m.data)}</td><td><b>${esc(e.m.animal || '—')}</b></td><td>${causaTx(e.m)}</td><td>${d.pastos.some(p => p.id === e.m.origem) ? `<button class="lk" data-a="pasto" data-v="${esc(e.m.origem)}">${esc(pas(d, e.m.origem))}</button>` : esc(pas(d, e.m.origem))}<br><span class="sub">${esc(nomeRet(d, e.de))}</span></td><td>${esc(compo(d, e.m.itens))}</td></tr>`).join('')}</tbody></table>${L.length > max ? `<button class="b s" data-a="detPainel" data-v="morte" style="margin-top:10px">Ver as ${num(L.length)} mortes</button>` : ''}</div>
  <div><h3>Por causa</h3><table><thead><tr><th>Causa</th><th class="r">Cabeças</th></tr></thead><tbody>${lado2.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="r">${num(n)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="r">${num(x.tot.morte)}</td></tr></tbody></table></div></div></section>`;
}
function painel(d, r) {
  const x = resumoPainel(d, r), t = x.tot, z = n => n ? num(n) : '<span class="sub">0</span>', R = d.retiros.filter(q => x.retiros[q.id]);
  const teto = Math.max(1, ...x.tempo.flatMap(q => q.agora.slice(0, 5).flatMap(a => [a.dias, a.max || 0]))), pc = n => Math.round(1000 * n / teto) / 10;
  const cs = d.categorias.filter(c => x.cats[c.id]), cols = COLS.filter(([k]) => ['nascimento', 'morte', 'trocas', 'veio', 'foi'].includes(k) || t[k]), vezes = n => n === 1 ? '1 vez' : num(n) + ' vezes';
  const faixaT = a => `<li><button data-a="pasto" data-v="${esc(a.id)}" data-dica="${cabs(a.total)} desde ${dt(a.entrada)}${a.max ? '. Limite de ' + dias(a.max) : ''}"><span class="np">${esc(pas(d, a.id))}</span><span class="tr"><i style="width:${Math.max(pc(a.dias), .6)}%"></i>${a.max ? `<u style="left:${pc(a.max)}%"></u>` : ''}</span><b>${dias(a.dias)}</b>${a.max && a.dias > a.max ? `<em>${dias(a.dias - a.max)} acima do limite</em>` : ''}</button></li>`;
  const bloco = q => `<section><h3>${esc(ret(d, q.retiro))}</h3>${q.agora.length ? `<ul class="tp">${q.agora.slice(0, 5).map(faixaT).join('')}</ul>` : '<p class="sub">Nenhum pasto com gado agora.</p>'}${q.maior ? `<p class="sub">Maior ocupação no período: <b>${esc(pas(d, q.maior.id))}</b>, ${dias(q.maior.dias)}, ${q.maior.saida ? `de ${dt(q.maior.entrada)} a ${dt(q.maior.saida)}` : `desde ${dt(q.maior.entrada)}, ainda com gado`}.</p>` : ''}</section>`;
  return `<div class="pn"><div class="cab"><h2>Dashboard${ui.retiro ? ' de ' + esc(ret(d, ui.retiro)) : ''}</h2><label for="per" style="flex-basis:200px">Período<select id="per">${Object.entries(PER).map(([v, n]) => `<option value="${v}"${ui.per === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${dl ? '<button class="b" data-a="csvPainel">Baixar planilha</button>' : ''}</div>
  <div class="nums pnums">${[['nascimento', t.nascimento, 'nascimento', 'nascimentos'], ['morte', t.morte, 'morte', 'mortes'], ['trocas', t.trocas, 'mudança de pasto', 'mudanças de pasto'], ['mudancas', t.mudancas, 'mudança de retiro', 'mudanças de retiro']].map(([k, n, um, v]) => `<button data-a="detPainel" data-v="${k}" ${n ? '' : 'disabled'} aria-label="${num(n)} ${n === 1 ? um : v}: ver onde aconteceu"><b>${num(n)}</b>${n === 1 ? um : v}</button>`).join('')}</div>
  <section><h2>Quantidades por categoria</h2><p class="sub">Cabeças de cada categoria que entraram ou saíram de cada retiro no período. Em Mudou de pasto, o mesmo animal conta de novo a cada mudança.</p>${quadroCat(d, x, R)}</section>
  <section><h2>Maior tempo no pasto</h2><p class="sub">Os pastos há mais dias com gado em cada retiro, hoje. O traço marca a ocupação máxima do cadastro.</p><div class="pn2">${x.tempo.map(bloco).join('')}</div></section>
  <section><h2>Nascimentos e mortes</h2>${cs.length ? `<div class="pn2 pnl"><div><p class="leg"><span><i class="s1"></i>Nascimentos</span><span><i class="s2"></i>Mortes</span><span class="sub">cabeças por mês</span></p>${colunas(x.meses, [['nascimento', 'nascimentos', 's1'], ['morte', 'mortes', 's2']])}</div>
  <table><thead><tr><th>Categoria</th><th class="r">Nascimentos</th><th class="r">Mortes</th></tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.nome)}</td><td class="r">${z(x.cats[c.id].nascimento)}</td><td class="r">${z(x.cats[c.id].morte)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="r">${num(t.nascimento)}</td><td class="r">${num(t.morte)}</td></tr></tbody></table></div>` : '<p class="sub">Nenhum nascimento ou morte lançado neste período.</p>'}</section>
  ${t.morte ? secMortes(d, x) : ''}
  <section><h2>Movimentações</h2>${t.trocas + t.mudancas ? `<div class="pn2 pnl"><div><p class="leg"><span class="sub">Mudanças de pasto e de retiro por mês</span></p>${colunas(x.meses, [['mov', 'movimentações', 's3']])}</div>
  <div><h3>Entre retiros</h3>${x.fluxos.length ? `<table><thead><tr><th>Saiu de</th><th>Foi para</th><th class="r">Vezes</th><th class="r">Cabeças</th></tr></thead><tbody>${x.fluxos.slice(0, 12).map(f => `<tr><td>${esc(nomeRet(d, f.de))}</td><td>${esc(nomeRet(d, f.para))}</td><td class="r">${num(f.vezes)}</td><td class="r">${num(f.cab)}</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Nenhum gado mudou de retiro neste período.</p>'}</div></div>` : '<p class="sub">Nenhuma mudança de pasto ou de retiro neste período.</p>'}</section>
  <section><h2>Resumo por retiro</h2><div class="scroll"><table id="tPainel"><thead><tr><th>Retiro</th>${cols.map(([, n]) => `<th class="r">${n}</th>`).join('')}</tr></thead><tbody>${R.map(q => `<tr><td style="white-space:nowrap"><b>${esc(q.nome)}</b></td>${cols.map(([k]) => `<td class="r">${z(x.retiros[q.id][k])}${k === 'trocas' && x.retiros[q.id].trocas ? `<br><span class="sub">${cabs(x.retiros[q.id].trocasCab)}</span>` : ''}</td>`).join('')}</tr>`).join('')}${R.length > 1 ? `<tr class="tot"><td>Total</td>${cols.map(([k]) => `<td class="r">${num(t[k])}</td>`).join('')}</tr>` : ''}</tbody></table></div><p class="sub" style="margin-top:10px">Números em cabeças. Em Mudanças de pasto, quantas vezes o gado mudou e, embaixo, as cabeças somadas: o mesmo animal conta de novo a cada mudança. Saldo inicial, correção de quantidade e mudança de categoria não entram.</p></section></div>`;
}

function rebanho(d) {
  const ate = ui.posicao && ui.posicao <= hoje() ? ui.posicao : hoje(), r = M.calcular(d, ate);
  const cols = ui.retiro ? d.pastos.filter(p => p.retiro === ui.retiro && r.P[p.id].total).map(p => [p.nome, [r.P[p.id]]]) : d.retiros.map(x => [x.nome, Object.values(r.P).filter(e => e.p.retiro === x.id)]);
  const q = (L, c) => L.reduce((a, e) => a + (e.cab[c] || 0), 0), todos = cols.flatMap(c => c[1]);
  const cs = d.categorias.filter(c => q(todos, c.id)), soma = (L, k) => L.reduce((a, e) => a + e[k], 0), z = n => n ? num(n) : '';
  return `<div class="cab"><h2>Rebanho por categoria${ui.retiro ? ' em ' + esc(ret(d, ui.retiro)) : ''}</h2><label for="posicao">Posição em<input type="date" id="posicao" max="${hoje()}" value="${ate}"></label>${dl ? '<button class="b" data-a="csvRebanho">Baixar planilha</button>' : ''}</div>
  ${cs.length ? `<div class="scroll"><table id="tReb"><thead><tr><th>Categoria</th>${cols.map(c => `<th class="r">${esc(c[0])}</th>`).join('')}<th class="r">Total</th>${tem('lotacao') ? '<th class="r">UA</th>' : ''}</tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.nome)}</td>${cols.map(k => `<td class="r">${z(q(k[1], c.id))}</td>`).join('')}<td class="r"><b>${num(q(todos, c.id))}</b></td>${tem('lotacao') ? `<td class="r">${num(q(todos, c.id) * c.ua, 1)}</td>` : ''}</tr>`).join('')}
  <tr class="tot"><td>Cabeças</td>${cols.map(k => `<td class="r">${num(soma(k[1], 'total'))}</td>`).join('')}<td class="r">${num(soma(todos, 'total'))}</td>${tem('lotacao') ? '<td></td>' : ''}</tr>${tem('lotacao') ? `<tr class="tot"><td>UA</td>${cols.map(k => `<td class="r">${num(soma(k[1], 'ua'), 1)}</td>`).join('')}<td></td><td class="r">${num(soma(todos, 'ua'), 1)}</td></tr>` : ''}</tbody></table></div>${tem('lotacao') ? '<p class="sub" style="margin-top:12px">1 UA = 450 kg de peso vivo. O fator de cada categoria é editável em Cadastros.</p>' : ''}` : `<p class="sub">Não há gado lançado até ${dt(ate)}.</p>`}`;
}

const saiPara = (d, l) => { const m = d.movs.find(x => x.id === l.mS); return !m ? '' : m.tipo === 'transferencia' ? 'Para ' + lado(d, m, 'destino') : m.tipo === 'ajuste' ? 'Correção: ' + m.motivo.toLowerCase() : m.motivo; };
const veioDe = (d, l) => { const m = d.movs.find(x => x.id === l.mE); return !m ? '' : m.tipo === 'transferencia' ? 'De ' + lado(d, m, 'origem') : m.tipo === 'ajuste' ? 'Correção: ' + m.motivo.toLowerCase() : m.motivo; };
function linhasPerm(d, r) {
  return M.permanencias(r).filter(l => (!ui.retiro || l.retiro === ui.retiro) && (ui.perm === 'todas' || (ui.perm === 'abertas') === !l.saida) && (!ui.cat || l.cab[ui.cat]) && (!ui.de || !l.saida || l.saida >= ui.de) && (!ui.ateF || l.entrada <= ui.ateF));
}
const diasPerm = l => M.dia(l.saida || hoje()) - M.dia(l.entrada);
function permanencias(d, r) {
  const L = linhasPerm(d, r);
  return `<div class="cab"><h2>Histórico dos pastos</h2>${dl ? '<button class="b" data-a="csvPerm">Baixar planilha</button>' : ''}</div>
  <div class="cab"><label for="perm">Situação<select id="perm">${[['todas', 'Todas'], ['abertas', 'No pasto agora'], ['fechadas', 'Já saíram']].map(([v, t]) => `<option value="${v}"${ui.perm === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label for="cat" style="flex-basis:220px">Categoria<select id="cat"><option value="">Todas</option>${d.categorias.map(c => `<option value="${esc(c.id)}"${ui.cat === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
  <label for="de">No pasto desde<input type="date" id="de" value="${ui.de}"></label><label for="ateF">até<input type="date" id="ateF" value="${ui.ateF}"></label></div>
  ${L.length ? `<table class="stack" id="tPerm"><thead><tr><th>Retiro</th><th>Pasto</th><th>Data da entrada</th><th>Data da saída</th><th class="r">Dias</th><th>Categorias e quantidades</th><th class="r">Total</th></tr></thead><tbody>${L.slice(0, ui.limite).map(l => `<tr><td>${esc(ret(d, l.retiro))}</td><td><b>${esc(pas(d, l.pasto))}</b></td><td>${dt(l.entrada)}<br><span class="sub">${esc(veioDe(d, l))}</span></td><td>${l.saida ? dt(l.saida) + `<br><span class="sub">${esc(saiPara(d, l))}</span>` : '<span class="ok">No pasto</span>'}</td><td class="r">${num(diasPerm(l))}</td><td>${esc(compo(d, l.cab))}</td><td class="r"><b>${num(l.total)}</b></td></tr>`).join('')}</tbody></table>${mais(L.length)}` : '<p class="sub">Nenhum registro com esses filtros.</p>'}`;
}
const mais = n => n > ui.limite ? `<button class="b" style="margin-top:14px" data-a="mais">Mostrar mais (${num(n - ui.limite)})</button>` : '';

const itensTx = (d, m) => m.tipo !== 'ajuste' ? compo(d, m.itens) : d.categorias.filter(c => m.itens[c.id]).map(c => (m.itens[c.id] > 0 ? '+' : '−') + num(Math.abs(m.itens[c.id])) + ' ' + c.nome).join(', ');
const trajeto = (d, m) => m.tipo === 'transferencia' ? `${lado(d, m, 'origem')} para ${lado(d, m, 'destino')}` : pas(d, m.destino || m.origem);
const linhasLivro = d => d.movs.filter(m => (tem('livro') || m.pendente || m.criadoPor === G.uid) && (!ui.tipoL || opDe(d, m) === ui.tipoL) && (!ui.retiro || [m.origem, m.destino].some(p => p && d.pastos.find(x => x.id === p)?.retiro === ui.retiro))).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : (b.criadoEm || 0) - (a.criadoEm || 0));
const cartao = op => `<button data-a="op" data-v="${op}"><b>${OPS[op].nome}</b><span>${OPS[op].exp}</span></button>`;
function mov(d) {
  const g = (t, ks) => { const L = ks.filter(pode); return L.length ? `<section><h3>${t}</h3><div class="cartoes">${L.map(cartao).join('')}</div></section>` : ''; };
  return `<div class="mv"><h2 style="font-size:32px">Movimentação</h2>${g('Mudar o gado de lugar', ['pastos', 'retiros'])}${g('Entrada', ENTRA)}${g('Saída', SAI)}${g('Acertos', ['ajuste', 'categoria', 'saldo'])}</div>${livro(d)}`;
}
function livro(d) {
  const L = linhasLivro(d), pc = podeCorrigir(), muda = m => !m.origem || ve(d, m.origem);
  return `<div class="cab"><h2>${tem('livro') ? 'Livro de movimentos' : 'Meus lançamentos'}</h2><label for="tipoL" style="flex-basis:200px">Tipo<select id="tipoL"><option value="">Todos</option>${Object.entries(OPS).map(([v, o]) => `<option value="${v}"${ui.tipoL === v ? ' selected' : ''}>${o.curto}</option>`).join('')}</select></label>${dl ? '<button class="b" data-a="csvLivro">Baixar planilha</button>' : ''}</div>
  ${L.length ? `<table class="stack" id="tLivro"><thead><tr><th>Data</th><th>Tipo</th><th>Pasto</th><th>Categorias e quantidades</th><th>Observação</th><th>Lançado por</th><th></th></tr></thead><tbody>${L.slice(0, ui.limite).map(m => `<tr><td>${dt(m.data)}</td><td>${esc(nomeOp(d, m))}</td><td><b>${esc(trajeto(d, m))}</b></td><td>${esc(itensTx(d, m))}${m.tipo === 'categoria' ? ' passou a ' + esc(cat(d, m.para)) : ''}</td><td>${esc([m.tipo === 'ajuste' ? m.motivo : '', txMorte(m), m.obs].filter(Boolean).join('. '))}</td><td>${esc(m.autor || '')}${m.pendente ? '<span class="pend">Aguardando envio</span>' : ''}</td><td><div class="linhas"${pc && muda(m) ? '' : ' hidden'}><button class="b s" data-a="editar" data-v="${esc(m.id)}" aria-label="Editar movimento de ${dt(m.data)}">Editar</button><button class="b s x" data-a="excluir" data-v="${esc(m.id)}" aria-label="Excluir movimento de ${dt(m.data)}">Excluir</button></div></td></tr>`).join('')}</tbody></table>${mais(L.length)}` : '<p class="sub">Nenhum movimento lançado.</p>'}`;
}

function cadastros(d) {
  const pc = podeCad(), bt = (t, id) => pc ? `<td><button class="b s" data-a="cad" data-t="${t}" data-v="${esc(id)}">Editar</button></td>` : '', novo = (t, n) => pc ? `<button class="b p" data-a="cad" data-t="${t}">${n}</button>` : '';
  return `<div class="cad" style="padding-top:22px">${pc ? '' : '<p class="prev">Retiros, pastos e categorias são cadastrados no computador. No celular só se editam as quantidades.</p>'}
  <section><div class="cab"><h2>Retiros</h2>${criaRetiro() ? novo('retiros', 'Novo retiro') : ''}</div>${d.retiros.length ? `<table><thead><tr><th>Retiro</th><th class="r">Pastos</th><th class="r">Área (ha)</th>${pc ? '<th></th>' : ''}</tr></thead><tbody>${d.retiros.map(x => { const L = d.pastos.filter(p => p.retiro === x.id); return `<tr><td><b>${esc(x.nome)}</b></td><td class="r">${L.length}</td><td class="r">${num(L.reduce((a, p) => a + (+p.area || 0), 0), 1)}</td>${bt('retiros', x.id)}</tr>`; }).join('')}</tbody></table>` : '<p class="sub">Nenhum retiro cadastrado.</p>'}</section>
  <section><div class="cab"><h2>Pastos</h2>${pc ? '<button class="b" data-a="colar">Colar da planilha</button>' : ''}${novo('pastos', 'Novo pasto')}</div>${d.pastos.length ? `<table class="stack"><thead><tr><th>Retiro</th><th>Pasto</th><th class="r">Área (ha)</th><th>Capim</th><th class="r">Descanso mínimo</th><th class="r">Ocupação máxima</th><th class="r">Lotação máxima</th>${pc ? '<th></th>' : ''}</tr></thead><tbody>${d.retiros.flatMap(x => d.pastos.filter(p => p.retiro === x.id)).map(p => `<tr><td>${esc(ret(d, p.retiro))}</td><td><b>${esc(p.nome)}</b>${p.vedado ? ' (vedado)' : ''}</td><td class="r">${num(p.area, 1)}</td><td>${esc(p.capim)}</td><td class="r">${dias(p.descansoMin || 0)}</td><td class="r">${p.ocupMax ? dias(p.ocupMax) : 'sem limite'}</td><td class="r">${p.lotMax ? num(p.lotMax, 2) + ' UA/ha' : 'sem limite'}</td>${bt('pastos', p.id)}</tr>`).join('')}</tbody></table>` : '<p class="sub">Nenhum pasto cadastrado.</p>'}</section>
  <section><div class="cab"><h2>Categorias de animal</h2>${podeCat() ? '<button class="b p" data-a="cad" data-t="categorias">Nova categoria</button>' : ''}</div>${podeCat() ? '' : '<p class="sub" style="margin-bottom:10px">Só o Administrador, ou quem ele autorizar, inclui ou exclui categoria.</p>'}<table><thead><tr><th>Categoria</th><th class="r">Peso médio</th><th class="r">UA por cabeça</th>${podeCat() ? '<th></th>' : ''}</tr></thead><tbody>${d.categorias.map(c => `<tr><td><b>${esc(c.nome)}</b>${c.oculta ? ' <span class="sub">(fora de uso)</span>' : ''}</td><td class="r">${c.peso > 0 ? num(c.peso, c.peso % 1 ? 1 : 0) + ' kg' : '<span class="sub">não informado</span>'}</td><td class="r">${num(c.ua, 2)}</td>${podeCat() ? `<td><div class="linhas" style="justify-content:flex-end"><button class="b s" data-a="cad" data-t="categorias" data-v="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">Editar</button><button class="b s x" data-a="excluiCat" data-v="${esc(c.id)}" aria-label="Excluir ${esc(c.nome)}">Excluir</button></div></td>` : ''}</tr>`).join('')}</tbody></table><p class="sub" style="margin-top:10px">A UA de cada categoria é o peso médio dividido por 450 kg (1 UA). Ela entra no cálculo de UA e UA/ha de todos os pastos. Atualize os pesos quando o rebanho mudar, por exemplo depois de uma pesagem.</p></section>
</div>`;
}

/* ---------- pasto aberto ---------- */
function botoes(e) {
  const b = (t, rot, p) => `<button class="b${p ? ' p' : ''}" data-a="novo" data-t="${t}" data-v="${esc(e.p.id)}">${rot}</button>`, L = [];
  if (e.total) { if (pode('pastos')) L.push(['pastos', 'Mudar de pasto']); if (pode('retiros')) L.push(['retiros', 'Mudar de retiro']); if (pode('nascimento')) L.push(['nascimento', 'Nascimento']); for (const t of SAI) if (pode(t)) L.push([t, t === 'confinamento' ? OPS[t].curto : OPS[t].nome]); }
  else if (pode('pastos') && !e.p.vedado) L.push(['receber', 'Trazer gado para cá']);
  if (pode('refugo') && !e.p.vedado) L.push(['refugo', 'Refugo de cocho']);
  if (pode('entconf') && !e.p.vedado) L.push(['entconf', 'Entrada do confinamento']);
  if (pode('ajuste')) L.push(['ajuste', 'Corrigir quantidade']);
  if (pode('categoria') && e.total) L.push(['categoria', 'Mudar categoria']);
  if (pode('saldo') && !e.periodos.length) L.push(['saldo', 'Saldo inicial']);
  return L.map(([t, r], i) => b(t, r, !i)).join('');
}
function abrePasto(id) {
  const d = dados(), r = M.calcular(d, hoje()), e = r.P[id]; if (!e) return;
  aberto = id; form = null;
  const p = e.p, h = M.CAPINS[p.capim], sg = e.status === 'ocupado' && pode('pastos') ? M.sugestoes(r, p.retiro, e.ua, id).slice(0, 3) : [], pc = e.status === 'descanso' ? Math.round(100 * e.descanso / p.descansoMin) : 0;
  solta().innerHTML = `<header><h2 id="dlgT">${esc(p.nome)}, ${esc(ret(d, p.retiro))}</h2><button data-a="fecha" aria-label="Fechar">×</button></header>
  <div class="tit ${e.status}"${pc || e.status === 'descanso' ? ` style="background-color:color-mix(in oklab,var(--broto) ${pc}%,var(--palha))"` : ''}><span>${SIT[e.status]}</span><b>${e.status === 'ocupado' ? cabs(e.total) : e.descanso !== null ? dias(e.descanso) + ' de descanso' : e.status === 'vedado' ? 'Fora de uso' : 'Livre'}</b><span>${e.status === 'ocupado' ? 'desde ' + dt(e.periodo.entrada) + ', há ' + dias(e.dias) : e.vazioDesde ? 'vazio desde ' + dt(e.vazioDesde) : 'sem uso registrado'}</span></div>
  <div class="corpo">${e.avisos.filter(a => tem('avisos') && (a.tipo !== 'lotacao' || tem('lotacao'))).map(a => `<p class="err">Atenção: ${textoAviso(a)}.</p>`).join('')}
  ${e.total ? `<table><thead><tr><th>Categoria</th><th class="r">Cabeças</th>${tem('lotacao') ? '<th class="r">UA</th>' : ''}</tr></thead><tbody>${d.categorias.filter(c => e.cab[c.id]).map(c => `<tr><td>${esc(c.nome)}</td><td class="r">${num(e.cab[c.id])}</td>${tem('lotacao') ? `<td class="r">${num(e.cab[c.id] * c.ua, 1)}</td>` : ''}</tr>`).join('')}<tr class="tot"><td>Total</td><td class="r">${num(e.total)}</td>${tem('lotacao') ? `<td class="r">${num(e.ua, 1)}</td>` : ''}</tr></tbody></table>` : ''}
  <div class="pe">${botoes(e)}</div>
  <dl><dt>Área</dt><dd>${num(p.area, 1)} ha</dd>${e.total && e.lotacao !== null && tem('lotacao') ? `<dt>Lotação</dt><dd>${num(e.lotacao, 2)} UA/ha${p.lotMax ? ', limite de ' + num(p.lotMax, 2) : ''}</dd>` : ''}<dt>Capim</dt><dd>${esc(p.capim || 'Não informado')}</dd>${h ? `<dt>Altura</dt><dd>entrar com ${h[0]} cm, sair com ${h[1]} cm <span class="sub">(referência ${M.FONTE[p.capim] || 'Embrapa'}, pastejo rotacionado)</span></dd>` : M.FONTE[p.capim] ? `<dt>Altura</dt><dd class="sub">${esc(M.FONTE[p.capim])}</dd>` : ''}<dt>Descanso mínimo</dt><dd>${dias(p.descansoMin || 0)}</dd></dl>
  ${sg.length ? `<div><h3 style="font-size:21px;margin-bottom:6px">Para onde este lote pode ir</h3><ul class="lst" style="margin:0">${sg.map(s => `<li><button data-a="novo" data-t="pastos" data-v="${esc(id)}" data-p="${esc(s.id)}"><b>${esc(pas(d, s.id))}</b>, ${s.descanso === null ? 'sem uso registrado' : dias(s.descanso) + ' de descanso'}${tem('lotacao') ? '. Ficaria com ' + num(s.lotacao ?? 0, 2) + ' UA/ha' : ''}${s.cabe ? '' : ', acima do limite'}.</button></li>`).join('')}</ul></div>` : ''}
  ${e.periodos.length ? `<div><h3 style="font-size:21px;margin-bottom:6px">Ocupações deste pasto</h3><table><thead><tr><th>Entrada</th><th>Saída</th><th class="r">Dias</th>${tem('lotacao') ? '<th class="r">UA/ha média</th>' : ''}</tr></thead><tbody>${[...e.periodos].reverse().slice(0, 12).map(q => `<tr><td>${dt(q.entrada)}</td><td>${q.saida ? dt(q.saida) : 'No pasto'}</td><td class="r">${num(q.dias)}</td>${tem('lotacao') ? `<td class="r">${q.uaMedia !== null && p.area ? num(q.uaMedia / p.area, 2) : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : ''}</div>`;
  abre();
}
// tira os avisos de dentro da janela antes de trocar o conteúdo dela
function solta() { document.body.append($('avisos')); return dlg; }
const abre = () => { if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };

/* ---------- lançamento ---------- */
function novoForm(op, x = {}) { const O = OPS[op]; aberto = null; form = { op, tipo: O.tipo, id: null, data: hoje(), origem: '', destino: '', paraRetiro: '', itens: {}, para: '', obs: '', animal: '', causa: '', ...x, motivo: O.motivo || x.motivo || (O.tipo === 'ajuste' ? 'Contagem' : '') }; formHTML(); abre(); }
// saldo disponível na data, sem contar o próprio lançamento em edição
const semEste = d => ({ ...d, movs: d.movs.filter(m => m.id !== form.id) });
const posicaoForm = d => M.calcular(semEste(d), form.data && form.data <= hoje() ? form.data : hoje());
function opcoes(d, r, valor, filtro, texto) {
  return '<option value="">Escolha</option>' + d.retiros.map(x => { const L = d.pastos.filter(p => p.retiro === x.id && (p.id === valor || filtro(r.P[p.id]))); return L.length ? `<optgroup label="${esc(x.nome)}">${L.map(p => `<option value="${esc(p.id)}"${p.id === valor ? ' selected' : ''}>${esc(p.nome)} · ${esc(texto(r.P[p.id]))}</option>`).join('')}</optgroup>` : ''; }).join('');
}
const txOrig = e => e.total ? cabs(e.total) : 'vazio';
const txDest = e => e.total ? 'ocupado, ' + cabs(e.total) : e.status === 'vedado' ? 'vedado' : e.descanso === null ? 'livre' : `${dias(e.descanso)} de descanso${e.status === 'pronto' ? ', pronto' : ''}`;
// Destinos em outro retiro: os que a pessoa vê, com a situação, e os demais só pelo nome
function destinoRetiro(d, r, f, o) {
  const R = new Map(); d.retiros.forEach(x => { if (x.id !== o?.p.retiro && d.pastos.some(p => p.retiro === x.id)) R.set(x.id, x.nome); }); d.destinos.forEach(x => { if (!R.has(x.retiro)) R.set(x.retiro, x.retiroNome); });
  if (f.destino && !f.paraRetiro) f.paraRetiro = (d.pastos.find(p => p.id === f.destino) || d.destinos.find(p => p.id === f.destino))?.retiro || '';
  const P = [...d.pastos.filter(p => p.retiro === f.paraRetiro && (r.P[p.id].status !== 'vedado' || p.id === f.destino)).map(p => [p.id, p.nome + ' · ' + txDest(r.P[p.id])]), ...d.destinos.filter(p => p.retiro === f.paraRetiro).map(p => [p.id, p.nome])];
  const op = (L, v) => '<option value="">Escolha</option>' + L.map(([i, n]) => `<option value="${esc(i)}"${i === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
  return `<label for="fRet">Vai para o retiro<select id="fRet">${op([...R], f.paraRetiro)}</select></label>${f.paraRetiro ? `<label for="fDestino">Vai para o pasto<select id="fDestino">${op(P, f.destino)}</select></label>` : ''}`;
}
function formHTML() {
  const d = dados(), r = posicaoForm(d), f = form, O = OPS[f.op], T = f.tipo, o = r.P[f.origem], dest = r.P[f.destino], semData = T === 'ajuste' && !computador(), foco = document.activeElement?.id, rol = dlg.scrollTop;
  if (T === 'ajuste' && o) { f.base = { ...o.cab }; d.categorias.forEach(c => { if (f.tocado?.[c.id]) return; if (o.cab[c.id]) f.itens[c.id] = o.cab[c.id]; else delete f.itens[c.id]; }); }
  // categorias que aparecem direto; as outras ficam em "Outra categoria"
  const direto = c => T === 'ajuste' ? !!o?.cab[c.id] : f.op === 'nascimento' ? /mamando|nascid/i.test(c.nome) : true;
  const cs = T === 'ajuste' || T === 'entrada' ? d.categorias.filter(c => !c.oculta || f.itens[c.id] || o?.cab[c.id]) : d.categorias.filter(c => o?.cab[c.id] || f.itens[c.id]);
  const porCat = f.op === 'saldo' && !f.id && f.porCat; // saldo inicial com uma data de entrada por categoria
  const A = cs.filter(direto), B = cs.filter(c => !direto(c)), lote = T === 'transferencia' || f.op === 'venda' || f.op === 'confinamento', todos = lote || T === 'categoria';
  const campo = c => `<div class="qt"><label for="q-${esc(c.id)}">${esc(c.nome)}${T === 'entrada' || (T === 'ajuste' && !o.cab[c.id]) ? '' : `<small>${T === 'ajuste' ? 'estava com' : 'tem'} ${num(o.cab[c.id] || 0)}</small>`}</label><input type="number" inputmode="numeric" min="0" step="1" id="q-${esc(c.id)}" data-q="${esc(c.id)}" value="${f.itens[c.id] ?? ''}" placeholder="0">${todos ? `<button type="button" data-a="todos" data-v="${esc(c.id)}" aria-label="Todos: ${esc(c.nome)}">Todos</button>` : porCat ? `<input type="date" data-d="${esc(c.id)}" max="${hoje()}" value="${esc(f.datas?.[c.id] || f.data)}" aria-label="Data de entrada: ${esc(c.nome)}">` : '<span></span>'}</div>`;
  const mesmo = e => !o || e.p.retiro === o.p.retiro, sg = f.op === 'pastos' && o ? M.sugestoes(r, o.p.retiro, M.uaDe(f.itens, r.cats) || o.ua, f.origem).slice(0, 3) : [];
  solta().innerHTML = `<header><h2 id="dlgT">${f.id ? 'Editar: ' : ''}${T === 'transferencia' ? O.nome : O.curto}</h2><button data-a="fecha" aria-label="Fechar">×</button></header><form id="fm" novalidate${porCat ? ' class="pcat"' : ''}>
  <label for="fData"${semData ? ' hidden' : ''}>${porCat ? 'Data de entrada padrão' : O.data}<input type="date" id="fData" max="${hoje()}" value="${esc(f.data)}"></label>
  ${f.op === 'saldo' && !f.id ? `<label class="ck" for="fPorCat"><input type="checkbox" id="fPorCat"${porCat ? ' checked' : ''}>Cada categoria entrou no pasto em uma data</label>${porCat ? '<p class="sub" style="margin-top:-8px">Ajuste a data ao lado de cada categoria. A data de entrada conta os dias de ocupação.</p>' : ''}` : ''}
  ${T !== 'entrada' ? `<label for="fOrigem">${T === 'transferencia' ? 'Sai do pasto' : 'Pasto'}<select id="fOrigem">${opcoes(d, r, f.origem, e => (e.total > 0 || T === 'ajuste') && (f.op !== 'pastos' || !dest || f.origem || e.p.retiro === dest.p.retiro), txOrig)}</select></label>` : `<label for="fDestino">Pasto<select id="fDestino">${opcoes(d, r, f.destino, e => f.op === 'nascimento' ? e.total > 0 : e.status !== 'vedado', txDest)}</select></label>`}
  ${T === 'entrada' || o ? `<div><div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><b style="flex:1">${T === 'ajuste' ? 'Quantas cabeças há no pasto' : T === 'categoria' ? 'Categoria atual e quantidade' : 'Quantidade por categoria'}</b>${lote ? '<button type="button" class="b s" data-a="tudo" id="bTudo">Todo o gado</button>' : ''}</div>
  ${A.map(campo).join('')}${B.length ? `<details${!A.length || B.some(c => f.itens[c.id]) ? ' open' : ''}><summary>Outra categoria</summary>${B.map(campo).join('')}</details>` : ''}${cs.length ? '' : '<p class="sub">Este pasto está vazio nessa data.</p>'}</div>` : ''}
  ${T === 'categoria' && o ? `<label for="fPara">Passa a ser<select id="fPara"><option value="">Escolha</option>${d.categorias.filter(c => !c.oculta || c.id === f.para).map(c => `<option value="${esc(c.id)}"${c.id === f.para ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
  ${f.op === 'retiros' ? destinoRetiro(d, r, f, o) : f.op === 'pastos' ? `<label for="fDestino">Vai para o pasto<select id="fDestino">${opcoes(d, r, f.destino, e => e.p.id !== f.origem && e.status !== 'vedado' && mesmo(e), txDest)}</select></label>${sg.length ? `<div><p class="sub" style="margin-bottom:6px">Pastos prontos neste retiro:</p><div class="linhas">${sg.map(s => `<button type="button" class="b s" id="sg-${esc(s.id)}" data-a="dest" data-v="${esc(s.id)}">${esc(pas(d, s.id))}, ${s.descanso === null ? 'livre' : dias(s.descanso)}${s.cabe || !tem('lotacao') ? '' : ' (lotação alta)'}</button>`).join('')}</div></div>` : ''}` : ''}
  ${T === 'ajuste' ? `<label for="fMotivo">Motivo<select id="fMotivo">${M.AJUSTES.map(x => `<option${x === f.motivo ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}
  ${f.op === 'morte' ? `<label for="fAnimal">Número do animal<input id="fAnimal" maxlength="300" autocomplete="off" value="${esc(f.animal)}" aria-describedby="fAnimalTx"></label><p class="sub" id="fAnimalTx" style="margin-top:-8px">Mais de um animal: separe por vírgula, por exemplo 1203, 1210. Sem brinco: escreva s/n.</p>
  <label for="fCausa">Causa da morte<input id="fCausa" maxlength="120" list="lCausas" autocomplete="off" value="${esc(f.causa)}"></label><datalist id="lCausas">${M.CAUSAS.map(c => `<option value="${esc(c)}">`).join('')}</datalist>${f.obs ? `<p class="sub">Observação antiga: ${esc(f.obs)}</p>` : ''}` : `<label for="fObs">${f.op === 'venda' ? 'Comprador ou observação (opcional)' : 'Observação (opcional)'}<input id="fObs" maxlength="200" value="${esc(f.obs)}"></label>`}
  <div class="prev" id="prev" hidden></div><p class="err" id="fErr" role="alert"></p>
  <div class="pe"><button type="button" class="b" data-a="fecha">Cancelar</button><button class="b p" id="bSalvar">Salvar</button></div></form>`;
  if (foco) $(foco)?.focus({ preventScroll: true });
  dlg.scrollTop = rol; previa();
}
function previa() { const b = $('prev'); if (!b) return; const L = linhasPrevia(); b.hidden = !L.length; b.innerHTML = L.join(''); }
function linhasPrevia() {
  const d = dados(), r = posicaoForm(d), f = form;
  const itens = Object.fromEntries(Object.entries(f.itens).filter(([, q]) => q > 0)), n = M.soma(itens), ua = M.uaDe(itens, r.cats), o = r.P[f.origem], e = r.P[f.destino], L = [];
  if (f.tipo === 'ajuste' && o) {
    const df = diferenca(o, f.itens), k = { itens: df, tipo: 'ajuste' }, t = o.total + M.soma(df);
    const lt = o.p.area > 0 ? (o.ua + M.uaDe(df, r.cats)) / o.p.area : null;
    if (Object.values(df).some(v => v)) { L.push(`<b>${esc(itensTx(d, k))}</b>`, `<span>${esc(o.p.nome)} passa de ${cabs(o.total)} para ${cabs(t)}${lt !== null && tem('lotacao') ? ', ' + num(lt, 2) + ' UA/ha' : ''}.</span>`); if (tem('lotacao') && lt !== null && o.p.lotMax && lt > o.p.lotMax + 1e-9 && lt > o.lotacao + 1e-9) L.push(`<span class="ruim">Fica acima do limite de ${num(o.p.lotMax, 2)} UA/ha deste pasto.</span>`); if (Math.abs(M.soma(df)) > 5) L.push('<span>Se o gado mudou de pasto, o certo é lançar a transferência.</span>'); }
    return L;
  }
  if (n && f.tipo !== 'categoria') L.push(`<b>${cabs(n)}${tem('lotacao') ? ', ' + num(ua, 1) + ' UA' : ''}</b>`);
  if (n && o && (f.tipo === 'transferencia' || f.tipo === 'saida')) {
    const falta = Object.entries(itens).filter(([c, q]) => q > (o.cab[c] || 0));
    L.push(falta.length ? `<span class="ruim">${esc(o.p.nome)} não tem essa quantidade de ${esc(falta.map(([c]) => cat(d, c)).join(', '))}.</span>` : o.total - n ? `<span>${esc(o.p.nome)} fica com ${cabs(o.total - n)}.</span>` : `<span>${esc(o.p.nome)} fica vazio e começa o descanso em ${dt(f.data)}.</span>`);
  }
  if (n && !e && f.destino) L.push(`<span>O gado vai para ${esc(pas(d, f.destino))}.</span>`);
  if (n && e && (f.tipo === 'transferencia' || f.tipo === 'entrada')) {
    const lot = e.p.area > 0 ? (e.ua + ua) / e.p.area : null;
    L.push(`<span>${esc(e.p.nome)} fica com ${cabs(e.total + n)}${lot !== null && tem('lotacao') ? ' e ' + num(lot, 2) + ' UA/ha' : ''}.</span>`);
    if (tem('lotacao') && lot !== null && e.p.lotMax && lot > e.p.lotMax + 1e-9) L.push(`<span class="ruim">${esc(e.p.nome)} fica acima do limite de ${num(e.p.lotMax, 2)} UA/ha. Se confirmar, o app vai alertar.</span>`);
    if (!e.total && e.descanso !== null && e.descanso < e.p.descansoMin) L.push(`<span class="ruim">Só ${dias(e.descanso)} de descanso; o mínimo é ${num(e.p.descansoMin)}.</span>`);
    const hj = f.data < hoje() && M.calcular(semEste(d), hoje()).P[f.destino];
    if (hj && !hj.total && hj.vazioDesde > f.data) L.push(`<span class="ruim">${esc(e.p.nome)} foi esvaziado em ${dt(hj.vazioDesde)}. Com este lançamento, ${cabs(n)} continuam lá até hoje; se também saíram, lance a saída.</span>`);
    if (e.p.vedado) L.push('<span class="ruim">Este pasto está vedado.</span>');
  }
  return L;
}
// só entra no ajuste a categoria que a pessoa mexeu
const diferenca = (o, itens) => { const x = {}; for (const c of Object.keys(form.tocado || {})) { const v = (itens[c] ?? 0) - (o.cab[c] || 0); if (v !== 0) x[c] = v; } return x; };
// Depois de Salvar: mostra o que vai acontecer. Só grava em Confirmar; Refazer volta com tudo preenchido
function confere(m) {
  clearTimeout(espData);
  const d = dados(), r = posicaoForm(d), f = form, T = f.tipo, o = r.P[f.origem], e = r.P[f.destino], n = M.soma(m.itens), cs = d.categorias.filter(c => m.itens[c.id]);
  const nomes = { transferencia: ['Sai de', 'Vai para'], entrada: ['', 'Entra em'], saida: ['Sai de', ''], ajuste: ['Pasto', ''], categoria: ['Pasto', ''] }[T];
  const fica = T === 'ajuste' ? n : T === 'categoria' ? 0 : -n;
  const bloco = (rot, E, dif, fora) => `<div class="cf"><span>${rot}</span><b>${esc(E ? E.p.nome : fora)}</b>${E ? `<span>${esc(ret(d, E.p.retiro))}</span><p>${dif ? `${num(E.total)} <i aria-label="passa para">→</i> <strong>${num(E.total + dif)}</strong> cabeças` : cabs(E.total)}${dif && E.total + dif === 0 ? '<br>fica vazio e começa o descanso' : ''}</p>` : '<p>em outro retiro</p>'}</div>`;
  const ruins = linhasPrevia().filter(x => x.includes('class="ruim"'));
  solta().innerHTML = `<header><h2 id="dlgT">Confira antes de confirmar</h2><button data-a="fecha" aria-label="Fechar">×</button></header><div class="corpo" id="cfe">
  <div><b style="font-size:21px">${OPS[f.op].tipo === 'transferencia' ? OPS[f.op].nome : OPS[f.op].curto}</b><p class="sub">${m.datas ? 'Entrada no pasto: ' + [...new Set(Object.values(m.datas))].sort().map(dt).join(', ') : `${OPS[f.op].data}: <b style="color:var(--ink)">${dt(m.data)}</b>`}</p></div>
  <div class="cfs">${m.origem ? bloco(nomes[0], o, fica) : ''}${T === 'transferencia' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M14 5.500l6.500 6.500-6.500 6.500"/></svg>' : ''}${m.destino ? bloco(nomes[1], e, n, pas(d, m.destino)) : ''}</div>
  <table><thead><tr><th>Categoria</th>${m.datas ? '<th>Entrada</th>' : ''}${T === 'ajuste' ? '<th class="r">Estava</th><th class="r">Fica</th>' : '<th class="r">Quantidade</th>'}</tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.nome)}${T === 'categoria' ? ' passa a ' + esc(cat(d, m.para)) : ''}</td>${m.datas ? `<td>${dt(m.datas[c.id])}</td>` : ''}${T === 'ajuste' ? `<td class="r">${num(o.cab[c.id] || 0)}</td><td class="r"><b>${num((o.cab[c.id] || 0) + m.itens[c.id])}</b></td>` : `<td class="r"><b>${num(m.itens[c.id])}</b></td>`}</tr>`).join('')}${T !== 'ajuste' ? `<tr class="tot"><td>Total</td>${m.datas ? '<td></td>' : ''}<td class="r">${num(n)}</td></tr>` : ''}</tbody></table>
  ${ruins.length ? `<div class="prev"><b>Atenção</b>${ruins.join('')}</div>` : ''}
  ${m.causa || m.animal ? `<p>${m.animal ? `Animal: <b>${esc(m.animal)}</b>. ` : ''}${m.causa ? `Causa da morte: <b>${esc(m.causa)}</b>.` : ''}</p>` : ''}
  ${T === 'ajuste' || m.obs ? `<p>${esc([T === 'ajuste' ? 'Motivo: ' + m.motivo : '', m.obs ? 'Observação: ' + m.obs : ''].filter(Boolean).join('. '))}</p>` : ''}
  <p class="err" id="fErr" role="alert"></p>
  <div class="pe fixo"><button class="b" data-a="refazer" id="bRefaz">Refazer</button><button class="b p" data-a="confirma" id="bOk">Confirmar</button></div></div>`;
  dlg.scrollTop = 0; $('bOk').focus({ preventScroll: true }); f.abriu = Date.now();
}
async function salvaForm(F, certo) {
  if (gravando || !form) return;
  // erro achado só na hora de confirmar (chegou dado novo): volta ao formulário com o aviso
  const erro = t => { if (certo && !$('fm')) formHTML(); $('fErr').textContent = t; $('fErr').scrollIntoView({ block: 'nearest' }); };
  const f = form, d = dados(), antigo = d.movs.find(m => m.id === f.id), T = f.tipo;
  const m = { id: f.id || (f.novo = f.novo || novoId()), tipo: T, data: f.data, criadoEm: antigo?.criadoEm ?? Date.now(), obs: f.obs.trim(), animal: f.op === 'morte' ? f.animal.trim().replace(/\s*[,;]\s*/g, ', ').replace(/,\s*$/, '') : '', causa: f.op === 'morte' ? f.causa.trim() : '', itens: Object.fromEntries(Object.entries(f.itens).filter(([, q]) => q !== 0 && q !== null)), autor: antigo ? antigo.autor : G.perfil?.nome };
  if (T !== 'entrada') m.origem = f.origem; if (T === 'entrada' || T === 'transferencia') m.destino = f.destino;
  if (T !== 'transferencia' && T !== 'categoria') m.motivo = f.motivo; if (T === 'categoria') m.para = f.para;
  const abs = Object.values(f.itens);
  if (T === 'ajuste' && f.origem) {
    const o = posicaoForm(d).P[f.origem], mexeu = Object.keys(f.tocado || {}), mudou = mexeu.filter(c => (o.cab[c] || 0) !== (f.base?.[c] || 0)), branco = mexeu.filter(c => o.cab[c] && f.itens[c] === undefined);
    if (mudou.length) { formHTML(); erro(`O saldo de ${mudou.map(c => cat(d, c)).join(', ')} mudou em outro aparelho enquanto você editava. Confira e salve de novo.`); return; }
    if (branco.length) { erro(`Informe a quantidade de ${branco.map(c => cat(d, c)).join(', ')}. Use 0 se não houver.`); return; }
    m.itens = diferenca(o, f.itens);
  }
  const rd = id => (d.pastos.find(p => p.id === id) || d.destinos.find(p => p.id === id))?.retiro;
  if (T === 'transferencia') m.destinoNome = ve(d, f.destino) ? undefined : pas(d, f.destino);
  // saldo inicial por categoria: um lançamento para cada data de entrada
  const partes = [];
  if (f.op === 'saldo' && !f.id && f.porCat) {
    const G2 = {}; for (const c in m.itens) { const dd = f.datas?.[c] || f.data; (G2[dd] = G2[dd] || {})[c] = m.itens[c]; }
    Object.keys(G2).sort().forEach((dd, i) => partes.push({ ...m, id: i ? (f.novos = f.novos || {})[dd] = f.novos?.[dd] || novoId() : m.id, data: dd, itens: G2[dd], criadoEm: m.criadoEm + i }));
    m.datas = Object.fromEntries(Object.keys(m.itens).map(c => [c, f.datas?.[c] || f.data]));
  }
  const v = M.validar(d, m, hoje());
  if (f.op === 'morte' && !v.campos.length) { // número de cada animal e a causa são obrigatórios
    const n = M.soma(m.itens), k = numeros(m.animal).length;
    if (!m.animal) { erro('Digite o número do animal que morreu. Sem brinco: escreva s/n.'); $('fAnimal')?.focus(); return; }
    if (n && k !== n) { erro(`Você lançou ${cabs(n)} e digitou ${k === 1 ? '1 número' : num(k) + ' números'}. Digite o número de cada animal, separados por vírgula.`); $('fAnimal')?.focus(); return; }
    if (!m.causa) { erro('Digite a causa da morte. Se não souber, escolha Desconhecida.'); $('fCausa')?.focus(); return; }
  }
  for (const p of partes) { const w = M.validar(d, p, hoje()); v.campos.push(...w.campos.filter(x => !v.campos.includes(x))); v.saldo.push(...w.saldo); }
  if (T === 'transferencia' && m.origem && m.destino && (rd(m.origem) === rd(m.destino)) !== (f.op === 'pastos')) v.campos.push(f.op === 'pastos' ? 'Escolha um pasto do mesmo retiro.' : 'Escolha um pasto de outro retiro.');
  if (T === 'ajuste' && abs.some(q => !(q >= 0))) v.campos = ['As quantidades não podem ser negativas.'];
  const txt = v.campos.length ? v.campos.join(' ') : v.saldo.slice(0, 3).map(e => `Em ${dt(e.data)} faltaria(m) ${num(e.falta)} ${cat(d, e.cat)} em ${pas(d, e.pasto)}${e.mov === m.id ? '.' : ', por causa de um movimento já lançado depois.'}`).join(' ');
  if (txt) { erro(txt); return; }
  if (!certo) { confere(m); return; }
  gravando = true; $('bOk').disabled = $('bRefaz').disabled = true; $('bOk').textContent = 'Salvando…';
  try {
    if (partes.length > 1) { for (const p of partes) await gravar('movs', p); gravando = false; dlg.close(); desenha(); avisa(`Saldo inicial salvo em ${partes.length} datas de entrada.${semEnvio()}`, 'Desfazer', async () => { for (const p of partes) await apagar('movs', p.id); desenha(); }); return; }
    if (partes.length === 1) m.data = partes[0].data;
    delete m.datas;
    await gravar('movs', m); gravando = false; dlg.close(); desenha();
    avisa(T === 'transferencia' ? `Movimentação salva: ${cabs(M.soma(m.itens))} para ${pas(d, m.destino)}.${semEnvio()}` : 'Lançamento salvo.' + semEnvio(), antigo ? '' : 'Desfazer', () => tiraMov(m, true));
  } catch (e) { const er = $('fErr'); if (!er) avisa(falha(e)); else { er.textContent = falha(e); $('bOk').disabled = $('bRefaz').disabled = false; $('bOk').textContent = 'Tentar de novo'; } }
  gravando = false;
}
async function tiraMov(m, direto) {
  const d = dados(), e = M.novosErros(d, d.movs.filter(x => x.id !== m.id), hoje());
  if (e.length) return confirma('Não dá para excluir', `Sem este movimento faltariam ${num(e[0].falta)} ${cat(d, e[0].cat)} em ${pas(d, e[0].pasto)} no dia ${dt(e[0].data)}. Exclua ou corrija primeiro os movimentos feitos depois dele.`, '');
  const fn = async () => { await apagar('movs', m.id); desenha(); avisa('Movimento excluído.', 'Desfazer', async () => { try { await gravar('movs', m); } catch (x) { avisa(falha(x)); } desenha(); }); };
  if (direto) { try { await fn(); } catch (x) { avisa(falha(x)); } } else confirma('Excluir movimento?', `${nomeOp(d, m)} de ${dt(m.data)}: ${trajeto(d, m)}, ${itensTx(d, m)}.`, 'Excluir', fn);
}

/* ---------- cadastros (computador) ---------- */
function abreCad(t, id) {
  const d = dados(), x = d[t].find(y => y.id === id) || {}, nome = { retiros: 'retiro', pastos: 'pasto', categorias: 'categoria' }[t];
  if (t === 'pastos' && !d.retiros.length) return confirma('Cadastre um retiro antes', 'Todo pasto pertence a um retiro.', '');
  form = null; aberto = null;
  const n = (i, rot, v, pl) => `<label for="${i}">${rot}<input id="${i}" type="text" inputmode="decimal" autocomplete="off" value="${v == null ? '' : String(v).replace('.', ',')}" placeholder="${pl}"></label>`;
  solta().innerHTML = `<header><h2 id="dlgT">${id ? 'Editar ' + nome : t === 'categorias' ? 'Nova categoria' : 'Novo ' + nome}</h2><button data-a="fecha" aria-label="Fechar">×</button></header><form id="fc" data-t="${t}" data-v="${esc(id || '')}" novalidate>
  ${t === 'pastos' ? `<label for="cRetiro">Retiro<select id="cRetiro">${d.retiros.map(r => `<option value="${esc(r.id)}"${(x.retiro || ui.retiro) === r.id ? ' selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label>` : ''}
  <label for="cNome">Nome<input id="cNome" maxlength="60" value="${esc(x.nome)}"></label>
  ${t === 'pastos' ? `<div class="duas">${n('cArea', 'Área (ha)', x.area, '0')}<label for="cCapim">Capim<select id="cCapim">${Object.keys(M.CAPINS).map(c => `<option${(x.capim || 'Marandu') === c ? ' selected' : ''}>${c}</option>`).join('')}</select></label>${n('cDesc', 'Descanso mínimo (dias)', id ? x.descansoMin : 28, '0')}${n('cOcup', 'Ocupação máxima (dias)', x.ocupMax, 'sem limite')}${n('cLot', 'Lotação máxima (UA/ha)', x.lotMax, 'sem limite')}</div><p class="sub">Descanso, ocupação e lotação geram os avisos do mapa. Ajuste conforme o capim e a época do ano.</p><label class="ck" for="cVed"><input type="checkbox" id="cVed"${x.vedado ? ' checked' : ''}>Vedado ou em reforma (não recebe gado)</label>` : ''}
  ${t === 'categorias' ? `${n('cPeso', 'Peso médio (kg)', x.peso > 0 ? x.peso : x.ua ? Math.round(x.ua * M.KG_UA * 10) / 10 : null, 'ex.: 450')}<p class="sub" id="cUaTx" aria-live="polite"></p>${id ? `<label class="ck" for="cOc"><input type="checkbox" id="cOc"${x.oculta ? ' checked' : ''}>Fora de uso (não aparece em novas entradas)</label>` : ''}` : ''}
  <p class="err" id="fErr" role="alert"></p><div class="pe">${id ? '<button type="button" class="b x" data-a="apagaCad">Excluir</button>' : ''}<button class="b p" id="bSalvar">Salvar</button></div></form>`;
  if (t === 'categorias') { const u = () => { const p = lido('cPeso'); $('cUaTx').textContent = p > 0 ? `Equivale a ${num(p / M.KG_UA, 2)} UA por cabeça (peso ÷ 450 kg).` : 'A UA por cabeça é o peso médio dividido por 450 kg.'; }; $('cPeso').oninput = u; u(); }
  abre(); $('cNome').focus();
}
const lido = (id, vazio = null) => { const v = $(id).value.trim(); return v === '' ? vazio : Number(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v); };
async function salvaCad(F) {
  if (gravando) return;
  const t = F.dataset.t, id = F.dataset.v, d = dados(), x = d[t].find(y => y.id === id) || {}, nome = $('cNome').value.trim(), er = $('fErr');
  let o = { ...x, id: id || (F.dataset.novo = F.dataset.novo || novoId()), nome }, erro = nome ? '' : 'Informe o nome.';
  if (t === 'pastos') {
    o = { ...o, retiro: $('cRetiro').value, area: lido('cArea'), capim: $('cCapim').value, descansoMin: lido('cDesc', 0), ocupMax: lido('cOcup'), lotMax: lido('cLot'), vedado: $('cVed').checked };
    if (!erro && !(o.area > 0)) erro = 'Informe a área em hectares, maior que zero.';
    if (!erro && [o.descansoMin, o.ocupMax, o.lotMax].some(v => v !== null && !(v >= 0))) erro = 'Confira os números de descanso, ocupação e lotação.';
  }
  if (t === 'categorias') { o.peso = lido('cPeso'); o.oculta = !!$('cOc')?.checked; if (!erro && !(o.peso > 0 && o.peso < 3000)) erro = 'Informe o peso médio em kg, maior que zero.'; else o.ua = o.peso / M.KG_UA; }
  if (!erro && d[t].some(y => y.id !== o.id && (t !== 'pastos' || y.retiro === o.retiro) && y.nome.toLowerCase() === nome.toLowerCase())) erro = 'Já existe um cadastro com esse nome.';
  er.textContent = erro; if (erro) return;
  if (o.ordem === undefined) o.ordem = Math.max(-1, ...d[t].map(y => y.ordem ?? -1)) + 1;
  gravando = true; $('bSalvar').disabled = true;
  try { await gravar(t, o); gravando = false; dlg.close(); desenha(); avisa('Cadastro salvo.' + semEnvio()); } catch (e) { gravando = false; if (er.isConnected) { er.textContent = falha(e); $('bSalvar').disabled = false; } else avisa(falha(e)); }
}
function excluiCat(id) {
  const d = dados(), x = d.categorias.find(c => c.id === id); if (!x || gravando || !podeCat()) return;
  const { pendente, ...c } = x, poe = o => gravar('categorias', { ...c, ...o });
  if (d.movs.some(m => usaCat(m, id))) {
    const t = `${x.nome} já tem movimentos lançados. Para não perder o histórico, ela não pode ser excluída.`;
    return c.oculta ? confirma('Esta categoria tem histórico', t + ' Ela já está fora de uso e não aparece em novas entradas.', '')
      : confirma('Esta categoria tem histórico', t + ' Você pode deixá-la fora de uso: ela some das novas entradas e continua no histórico.', 'Deixar fora de uso', async () => { await poe({ oculta: true }); dlg.close(); avisa(x.nome + ' está fora de uso.' + semEnvio()); });
  }
  confirma(`Excluir ${x.nome}?`, 'Ela sai do computador e do celular de todos.', 'Excluir', async () => {
    await poe({ excluido: true }); dlg.close();
    avisa(x.nome + ' foi excluída.' + semEnvio(), 'Desfazer', async () => { try { await poe({ excluido: false }); } catch (e) { avisa(falha(e)); } desenha(); });
  });
}
function apagaCad() {
  const F = $('fc'), t = F.dataset.t, id = F.dataset.v, d = dados(), x = d[t].find(y => y.id === id);
  if (t === 'categorias') return excluiCat(id);
  if (t === 'retiros' && d.pastos.some(p => p.retiro === id)) return confirma('Este retiro tem pastos', 'Mova os pastos para outro retiro ou exclua-os antes.', '');
  if (t === 'pastos' && d.movs.some(m => m.origem === id || m.destino === id)) return confirma('Este pasto tem movimentos', 'Para não perder o histórico, ele não pode ser excluído. Se não usa mais, marque como vedado.', '');
  confirma(`Excluir ${x.nome}?`, 'O cadastro sai do computador e do celular.', 'Excluir', async () => { await apagar(t, id); dlg.close(); });
}
function abreColar() {
  form = null; aberto = null;
  solta().innerHTML = `<header><h2 id="dlgT">Colar pastos da planilha</h2><button data-a="fecha" aria-label="Fechar">×</button></header><form id="fp" novalidate><p>Copie do Excel três colunas, nesta ordem: <b>Retiro, Pasto, Área em hectares</b>. O capim pode ir em uma quarta coluna. Retiros que ainda não existem são criados.</p><label for="cTxt">Linhas copiadas<textarea id="cTxt" rows="9"></textarea></label><div class="prev" id="pv" hidden></div><p class="err" id="fErr" role="alert"></p><button class="b p" id="bSalvar">Cadastrar pastos</button></form>`;
  abre(); $('cTxt').focus();
}
// Capim escrito na planilha. Consórcio precisa de "+", "e", "com" ou "consórcio" entre os nomes; "Brachiaria humidicola" sozinho é o Humidicola
function capimDe(t) {
  const x = semAcento(t), cons = /\+|\b(e|com|consorcio)\b/.test(x) && /bra[qc]h?iaria|braquiaria|brizantha|marandu|decumbens/.test(x);
  if (cons && /humid/.test(x)) return 'Brachiaria + Humidicola';
  if (cons && /andropogon/.test(x)) return 'Brachiaria + Andropogon';
  return Object.keys(M.CAPINS).sort((a, b) => b.length - a.length).find(k => soLetra(t).includes(soLetra(k)));
}
const soLetra = t => semAcento(t).replace(/[^a-z0-9]/g, ''); // MG5, MG 5 e MG-5 contam igual
const semAcento = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function leColar() {
  let rep = 0; const d = dados(), ok = [], ruins = [], vistos = new Set(d.pastos.map(p => (ret(d, p.retiro) + '|' + p.nome).toLowerCase()));
  $('cTxt').value.split(/\r?\n/).forEach((l, i) => {
    if (!l.trim()) return;
    const c = l.split(/\t|;/).map(s => s.trim()), s = (c[2] || '').replace(/\s|ha/gi, ''), area = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s), k = (c[0] + '|' + c[1]).toLowerCase();
    if (!i && c.length > 2 && !(area > 0) && /retiro/i.test(c[0])) return;
    if (!c[0] || !c[1] || !(area > 0)) ruins.push(i + 1); else if (vistos.has(k)) rep++; else { vistos.add(k); ok.push({ retiro: c[0].slice(0, 60), nome: c[1].slice(0, 60), area, capim: capimDe(c[3]) || 'Outro' }); }
  });
  return { ok, ruins, rep };
}
async function salvaColar() {
  if (gravando) return;
  const { ok, ruins, rep } = leColar(), d = dados(), er = $('fErr'); er.textContent = !ok.length ? rep && !ruins.length ? 'Esses pastos já estão cadastrados.' : 'Nenhum pasto novo encontrado. Confira as três colunas.' : ''; if (!ok.length) return;
  if (ruins.length && !$('fp').dataset.sim) { $('fp').dataset.sim = 1; er.textContent = `Linha(s) ${ruins.slice(0, 8).join(', ')} sem retiro, pasto ou área. Corrija, ou clique de novo para cadastrar só as outras.`; return; }
  if (!criaRetiro() && ok.some(x => !d.retiros.some(r => r.nome.toLowerCase() === x.retiro.toLowerCase()))) { er.textContent = 'Há retiros que não estão liberados para você. Só quem vê todos os retiros cria retiro novo.'; return; }
  gravando = true; $('bSalvar').disabled = true;
  try {
    const R = new Map(d.retiros.map(r => [r.nome.toLowerCase(), r.id])); let or = d.retiros.length, op = d.pastos.length;
    for (const x of ok) {
      const k = x.retiro.toLowerCase();
      if (!R.has(k)) { const id = novoId(); await gravar('retiros', { id, nome: x.retiro, ordem: or++ }); R.set(k, id); }
      await gravar('pastos', { id: novoId(), retiro: R.get(k), nome: x.nome, area: x.area, capim: x.capim, descansoMin: 28, ocupMax: null, lotMax: null, vedado: false, ordem: op++ });
    }
    gravando = false; dlg.close(); desenha(); avisa(`${ok.length} pasto(s) cadastrado(s).`);
  } catch (e) { gravando = false; er.textContent = falha(e) + ' Os que já entraram não serão repetidos.'; $('bSalvar').disabled = false; desenha(); }
}

/* ---------- marca, situação do envio e porta de entrada ---------- */
const USU = { Administrador: 'Vê e faz tudo, em todos os retiros, e libera os acessos.', Gerente: 'Vê tudo, com o Dashboard no computador, e lança as movimentações. Cadastrar e corrigir só se você marcar abaixo.', 'Escritório': 'Já marca tudo e vê o Dashboard no computador. Desmarque abaixo o que esta pessoa não deve ver ou lançar.', Campo: 'Já marca o uso de campo. Não vê o Dashboard. Marque ou desmarque abaixo o que precisar.' };
// Logo clara com fundo transparente vai sobre o azul da marca; as outras, sobre branco
function claraTransp(img) {
  const c = document.createElement('canvas'); c.width = 120; c.height = 60; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 120, 60);
  const p = x.getImageData(0, 0, 120, 60).data; let vazio = 0, n = 0, luz = 0;
  for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 40) vazio++; else if (p[i + 3] > 200) { n++; luz += (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255; } }
  return vazio > 720 && n > 0 && luz / n > .72;
}
const claras = new Map();
function ehClara(src) {
  if (!src.startsWith('data:')) return true;
  if (!claras.has(src)) { claras.clear(); claras.set(src, true); const i = new Image(); i.onload = () => { if (!claraTransp(i)) { claras.set(src, false); telaPorta = ''; desenha(); } }; i.src = src; }
  return claras.get(src);
}
const logo = c => /^data:image\//.test(c?.logo || '') ? c.logo : 'icons/logo-branca.png', classeLogo = c => ehClara(logo(c)) ? 'marca clara' : 'marca', fazenda = c => c?.nome || 'Fazenda Santa Aurora';
function situacaoEnvio() {
  const n = G.fila.length, q = n === 1 ? '1 lançamento' : num(n) + ' lançamentos';
  return G.recusados.length ? ['ruim', 'Há lançamento não aceito'] : G.estado === 'login' ? ['ruim', n ? q + ' esperando você entrar' : 'Entre de novo para atualizar'] : G.estado === 'rede' ? ['off', n ? 'Sem sinal, ' + q + ' no aparelho' : 'Sem sinal'] : n ? ['off', 'Enviando ' + q] : G.ultimo ? ['', 'Tudo enviado'] : ['off', 'Atualizando…'];
}
// mesma situação em poucas palavras, para caber no topo do celular
const curto = () => { const n = G.fila.length; return G.recusados.length ? 'Não aceito' : G.estado === 'login' ? 'Entre de novo' : G.estado === 'rede' ? n ? num(n) + ' sem enviar' : 'Sem sinal' : n ? 'Enviando ' + num(n) : G.ultimo ? 'Tudo enviado' : 'Atualizando…'; };
function marca(d) {
  for (const i of document.querySelectorAll('.marca img')) { if (i.getAttribute('src') !== logo(d.config)) i.src = logo(d.config); i.parentNode.className = classeLogo(d.config); }
  document.querySelector('.fz').textContent = fazenda(d.config);
  const [c, t] = situacaoEnvio();
  for (const e of document.querySelectorAll('.est')) { e.className = 'est ' + c; const i = document.createElement('i'), s = document.createElement('span'); if (e.closest('#est')) { s.textContent = t + (G.perfil ? '\n' + G.perfil.nome : ''); s.style.whiteSpace = 'pre-line'; } else { const b = document.createElement('b'); b.textContent = 'Sincronizar'; const l = document.createElement('small'); l.append(i, curto()); s.append(b, l); e.parentNode.setAttribute('aria-label', 'Sincronizar. ' + t); } e.replaceChildren(...(i.parentNode ? [s] : [i, s])); }
}
function faixa() {
  const F = $('faixa'), h = modo === 'exemplo'
    ? `<span><b>Demonstração</b> · fazenda e dados fictícios. Pode lançar à vontade: nada é gravado.</span>${podeInstDemo() ? '<button class="b s" data-a="instDemo">Instalar no celular</button>' : ''}<label for="como">Ver como<select id="como">${N.usuarios.filter(u => u.ativo).map(u => `<option value="${esc(u.id)}"${u.id === G.uid ? ' selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></label><label for="semsinal"><input type="checkbox" id="semsinal"${N.semSinal ? ' checked' : ''}>Simular sem sinal</label>`
    : G.estado === 'login' ? '<span>Seu acesso expirou neste aparelho. Pode continuar lançando; entre de novo para enviar.</span><button class="b s" data-a="entrar">Entrar</button>'
    : G.recusados.length ? `<span>${num(G.recusados.length)} lançamento(s) não foram aceitos.</span><button class="b s" data-a="ir" data-v="config">Ver</button>` : '';
  F.hidden = !h; if (F.dataset.h !== h) { F.innerHTML = h; F.dataset.h = h; }
}
// ---------- link para instalar no celular ----------
const LINK = 'https://julianoribeirovet.github.io/Pastos/demo/';
const zap = t => `<a class="b p zap" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">Enviar pelo WhatsApp</a>`;
const noSite = /github\.io$/.test(location.hostname), podeInstDemo = () => noSite && !instalado() && !jaInstalou;
async function instDemo() {
  if (instalar && !ehIOS()) { const p = instalar; p.prompt(); await p.userChoice.catch(() => {}); return; }
  const passos = ehIOS() ? ['Abra esta página no <b>Safari</b>.', 'Toque em <b>Compartilhar</b>, na barra do Safari.', 'Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.', 'Abra pelo ícone <b>Pastos Demo</b>.'] : ['Toque no menu do navegador, os <b>três pontinhos</b>.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.', 'Abra pelo ícone <b>Pastos Demo</b>.'];
  form = null; aberto = null;
  solta().innerHTML = `<header><h2 id="dlgT">Instalar a demonstração</h2><button data-a="fecha" aria-label="Fechar">×</button></header><div class="corpo"><ol class="passos">${passos.map(p => `<li>${p}</li>`).join('')}</ol><p class="sub">Depois de instalada, a demonstração abre sem internet.</p></div>`; abre();
}
const instalado = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let querInstalar = /[?&]instalar/.test(location.search) && !instalado(), jaInstalou = false;
function paginaInstalar(L) {
  const passos = ehIOS()
    ? ['Abra esta página no <b>Safari</b>.', 'Toque em <b>Compartilhar</b> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>, na barra do Safari.', 'Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.', 'Abra pelo ícone <b>Pastos Demo</b>, na tela do aparelho.']
    : ['Toque no menu do navegador, os <b>três pontinhos</b>.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.', 'Abra pelo ícone <b>Pastos Demo</b>, na tela do aparelho.'];
  return `<div class="cx">${L}${jaInstalou ? '<h2>App instalado</h2><p>Feche esta página e abra o app pelo ícone <b>Pastos Demo</b>, na tela do aparelho.</p>'
    : instalar && !ehIOS() ? '<h2>Instale o app</h2><p>O ícone <b>Pastos Demo</b> vai aparecer na tela do aparelho. Use internet agora; depois o app funciona sem sinal.</p><button class="b p grande" data-a="instalar">Instalar agora</button>'
    : `<h2>Instale o app</h2><ol class="passos">${passos.map(p => `<li>${p}</li>`).join('')}</ol>`}<button class="b" data-a="semInstalar">${jaInstalou ? 'Continuar por aqui' : 'Usar sem instalar'}</button></div>`;
}
let pedeLogin = false, erroPorta = '', telaPorta = '';
function portao() {
  const P = $('portao'), T = modo !== 'nuvem' ? '' : querInstalar ? 'instalar' : !G.uid || pedeLogin ? 'login' : G.estado === 'trocaSenha' || G.perfil?.trocaSenha ? 'senha' : G.perfil && !G.perfil.ativo || G.estado === 'bloqueado' ? 'bloqueado' : '';
  P.hidden = !T; document.getElementById('app').inert = !!T;
  if (!T) { telaPorta = ''; return false; }
  if (telaPorta === T) return true;
  telaPorta = T; const L = `<div class="${classeLogo(G.base.config)}"><img alt="${esc(fazenda(G.base.config))}" src="${esc(logo(G.base.config))}"></div>`;
  P.innerHTML = T === 'instalar' ? paginaInstalar(L) : T === 'login' ? `<form id="pl" novalidate>${L}<h2>Manejo de pastos</h2><label for="pUsu">Usuário<input id="pUsu" autocomplete="username" autocapitalize="none" spellcheck="false"></label><label for="pSen">Senha<input id="pSen" type="password" autocomplete="current-password"></label><p class="err" id="pErr" role="alert"></p><button class="b p" id="pOk">Entrar</button>${pedeLogin ? '<button type="button" class="b" id="pVolta">Agora não</button>' : '<p class="sub">O primeiro acesso em cada aparelho precisa de internet. Depois disso o app funciona sem sinal.</p>'}</form>`
    : T === 'senha' ? `<form id="pn" novalidate>${L}<h2>Crie a sua senha</h2><p>A senha que você recebeu é provisória.</p><label for="pN1">Nova senha<input id="pN1" type="password" autocomplete="new-password"></label><label for="pN2">Repita a nova senha<input id="pN2" type="password" autocomplete="new-password"></label><p class="err" id="pErr" role="alert"></p><button class="b p" id="pOk">Salvar senha</button></form>`
    : `<div class="cx">${L}<h2>Acesso não liberado</h2><p>Peça ao administrador da fazenda para liberar seu usuário neste app.</p><button class="b p" data-a="enviar">Conferir de novo</button><button class="b" id="pSai">Entrar com outro usuário</button></div>`;
  if ($('pVolta')) $('pVolta').onclick = () => { pedeLogin = false; desenha(); };
  if ($('pSai')) $('pSai').onclick = async () => { await N.sair(); await G.fechar(); desenha(); };
  const F = P.querySelector('form'); if (!F) return true;
  F.onsubmit = async e => {
    e.preventDefault(); const er = $('pErr'), b = $('pOk'); er.textContent = '';
    if (T === 'senha') { if ($('pN1').value.length < 6) { er.textContent = 'Use pelo menos 6 caracteres.'; return; } if ($('pN1').value !== $('pN2').value) { er.textContent = 'As duas senhas estão diferentes.'; return; } }
    else if (!$('pUsu').value.trim() || !$('pSen').value) { er.textContent = 'Informe usuário e senha.'; return; }
    b.disabled = true;
    try {
      if (T === 'senha') { await N.trocarSenha($('pN1').value); G.perfil.trocaSenha = false; G.estado = 'parado'; }
      else { const uid = await N.entrar($('pUsu').value, $('pSen').value); pedeLogin = false; if (uid !== G.uid) await G.abrir(uid); ui.tela = 'mapa'; ui.retiro = ''; acessos = null; }
      await G.sincronizar(); desenha();
    } catch (x) { er.textContent = x.tipo === 'rede' ? 'Sem internet. Este passo precisa de sinal.' : falha(x); }
    b.disabled = false;
  };
  F.querySelector('input').focus();
  return true;
}

/* ---------- configurações ---------- */
let erroAcessos = '';
async function carregaAcessos() {
  if (!admin()) return;
  try { acessos = await N.acessos(); erroAcessos = ''; } catch (e) { erroAcessos = falha(e); }
  if (ui.tela === 'config' && !dlg.open) desenha();
}
const ultimaVez = () => G.ultimo ? new Date(G.ultimo).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'ainda não';
const veRetiros = (d, a) => a.papel === 'Administrador' || a.todos ? 'Todos os retiros' : a.retiros.map(r => ret(d, r)).join(', ');
function descreve(d, x) { return x.tab === 'movs' ? `${nomeOp(d, x.obj)} de ${dt(x.obj.data)}, ${trajeto(d, x.obj)}: ${itensTx(d, x.obj)}` : 'Cadastro de ' + (x.obj.nome || ''); }
function config(d) {
  const ios = /iPhone|iPad/.test(navigator.userAgent), inst = matchMedia('(display-mode:standalone)').matches;
  return `<div class="cad" style="padding-top:22px">${admin() ? `<section><div class="cab"><h2>Fazenda</h2></div><div class="fzd"><form id="fNome" novalidate><label for="zNome">Nome da fazenda<input id="zNome" type="text" maxlength="60" autocomplete="off" value="${esc(rascNome ?? fazenda(d.config))}"></label><button class="b p">Salvar nome</button></form>
  <div><b style="font-size:15px">Logomarca</b><div class="${classeLogo(d.config)}" style="border:1px solid var(--line);margin:4px 0 10px;min-height:96px"><img alt="Logomarca da fazenda" src="${esc(logo(d.config))}"></div><div class="linhas"><label class="b arq" for="zArq">Trocar logomarca<input id="zArq" type="file" accept="image/*"></label>${d.config?.logo ? '<button class="b" data-a="logoPadrao">Voltar para JS Rural</button>' : ''}</div><p class="err" id="zErr" role="alert"></p></div></div></section>
  <section><div class="cab"><h2>Acessos</h2><button class="b p" data-a="acesso">Liberar acesso</button></div><p class="sub" style="margin-bottom:10px">Cada pessoa vê só os retiros e os campos marcados no acesso dela. Só o Administrador muda isto.</p>${acessos ? `<div class="ac">${acessos.map(a => `<div><b>${esc(a.nome)}</b><span>${esc(a.papel)}, usuário ${esc(a.login)}</span><span>${esc(veRetiros(d, a))}</span>${a.papel !== 'Administrador' ? `<span class="sub">Lança: ${esc(lanca(a))}</span>` : ''}${!a.ativo ? '<span class="err">Bloqueado</span>' : a.trocaSenha ? '<span class="sub">Ainda não entrou com a senha provisória</span>' : ''}<div class="linhas"><button class="b s" data-a="acesso" data-v="${esc(a.id)}">Editar</button>${a.papel !== 'Administrador' ? `<button class="b s" data-a="senha" data-v="${esc(a.id)}">Nova senha</button>` : ''}</div></div>`).join('')}</div>` : `<p class="sub">${esc(erroAcessos || 'Carregando…')}</p>`}</section>` : ''}
  ${G.recusados.length ? `<section><div class="cab"><h2>Não aceitos</h2></div><ul class="lst">${G.recusados.map((x, i) => `<li style="padding:12px 0">${esc(x.desc || descreve(d, x))}<p class="err">${esc(x.texto)}</p><div class="linhas"><button class="b s" data-a="tentar" data-v="${i}">Tentar de novo</button><button class="b s x" data-a="descartar" data-v="${i}">Descartar</button></div></li>`).join('')}</ul></section>` : ''}
  <section><div class="cab"><h2>Instalar no celular</h2></div><div class="inst"><div style="display:grid;gap:12px;align-content:start;justify-items:start"><p>Mande este link para quem vai ver a demonstração. A pessoa toca e instala o app de demonstração no celular.</p><p class="lk" id="lkInst">${LINK}</p><div class="linhas">${zap(`Demonstração do app Manejo de pastos\nAbra este link no celular, com internet, para instalar:\n${LINK}`)}<button class="b" data-a="copiaLink">Copiar link</button></div><p class="sub">A demonstração usa só dados fictícios. Ao fechar e abrir de novo, os dados voltam ao início.</p></div><figure><img src="icons/qr-instalar.svg" alt="Código QR com o link de instalação" width="170" height="170"><figcaption class="sub">Ou aponte a câmera do celular</figcaption></figure></div></section>
  <section><div class="cab"><h2>Este aparelho</h2></div><dl style="margin-bottom:14px"><dt>Usuário</dt><dd>${esc(G.perfil?.nome)} (${esc(papel())})</dd><dt>Retiros</dt><dd>${G.perfil ? esc(veRetiros(d, G.perfil)) : ''}</dd><dt>Situação</dt><dd>${esc(situacaoEnvio()[1])}</dd><dt>Última atualização</dt><dd>${ultimaVez()}</dd></dl>
  ${G.fila.length ? `<p style="font-weight:600">Aguardando envio</p><ul class="lst">${G.fila.slice(0, 30).map(x => `<li style="padding:9px 0">${esc(x.tab === 'config' ? 'Nome e logomarca da fazenda' : descreve(d, x))}${x.obj.excluido ? ' (exclusão)' : ''}</li>`).join('')}</ul>` : ''}
  <div class="linhas"><button class="b" data-a="enviar">Atualizar agora</button>${podeBaixar() ? '<button class="b" data-a="copia">Baixar cópia de segurança</button>' : ''}${instalar ? '<button class="b" data-a="instalar">Instalar o app</button>' : ''}${modo === 'nuvem' ? '<button class="b x" data-a="sair">Sair</button>' : ''}</div>${modo === 'nuvem' && ios && !inst ? '<p class="sub" style="margin-top:10px">Para instalar no iPhone: no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>' : ''}</section></div>`;
}
const lanca = a => [...Object.keys(OPS)].filter(o => a.permissoes?.includes(o)).map(o => OPS[o].curto.toLowerCase()).join(', ') || 'nada, só consulta';
const podeBaixar = () => modo === 'nuvem' || !!dl;
function pedeSaida() {
  const n = G.fila.length;
  confirma('Sair deste aparelho?', n ? `Há ${num(n)} lançamento(s) sem enviar. Eles ficam guardados aqui e só sobem quando você entrar de novo neste aparelho.` : 'Para entrar de novo será preciso internet.', 'Sair', async () => { await N.sair(); await G.fechar(); acessos = null; });
}
const cabecalho = t => `<header><h2 id="dlgT">${esc(t)}</h2><button data-a="fecha" aria-label="Fechar">×</button></header>`;
const senhaNova = () => 'pasto' + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
const grupo = (t, L, a) => `<fieldset><legend>${t}</legend><div class="caixas">${Object.entries(L).map(([k, n]) => `<label class="ck" for="pm-${k}"><input type="checkbox" id="pm-${k}" data-perm="${k}"${a.permissoes?.includes(k) ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
function abreAcesso(id) {
  const d = dados(), a = (acessos || []).find(x => x.id === id) || { papel: 'Campo', retiros: [], permissoes: PADRAO.Campo, ativo: true }, eu = id && id === G.uid;
  form = null; aberto = null;
  solta().innerHTML = cabecalho(id ? 'Editar acesso' : 'Liberar acesso') + `<form id="fa" data-v="${esc(id || '')}" novalidate>
  <label for="aNome">Nome da pessoa<input id="aNome" maxlength="60" value="${esc(a.nome)}"></label>
  ${id ? `<p class="sub">Usuário: ${esc(a.login)}</p>` : `<label for="aLogin">Usuário para entrar<input id="aLogin" maxlength="60" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="ex.: joao.placa"></label><label for="aSenha">Senha provisória<span style="display:flex;gap:8px"><input id="aSenha" autocomplete="off" value="${senhaNova()}"><button type="button" class="b s" data-a="gera">Gerar</button></span></label><p class="sub">Se a pessoa já usa a Gestão de Lotes IATF, digite o mesmo usuário: ela entra com a senha que já tem.</p>`}
  <label for="aPapel">Papel<select id="aPapel"${eu ? ' disabled' : ''}>${Object.keys(USU).map(p => `<option${p === a.papel ? ' selected' : ''}>${p}</option>`).join('')}</select></label><p class="sub" id="aExp"></p>
  <fieldset id="aRet" style="border:0;padding:0;margin:0"><legend style="font-weight:600;padding:0">Retiros que esta pessoa vê</legend><label class="ck" for="aTodos"><input type="checkbox" id="aTodos"${a.todos ? ' checked' : ''}>Todos os retiros</label><div class="caixas">${d.retiros.map(r => `<label class="ck" for="ar-${esc(r.id)}"><input type="checkbox" id="ar-${esc(r.id)}" data-r="${esc(r.id)}"${a.retiros.includes(r.id) ? ' checked' : ''}>${esc(r.nome)}</label>`).join('') || '<p class="sub">Cadastre os retiros antes.</p>'}</div></fieldset>
  <div id="aPerm">${grupo('O que esta pessoa vê', VER, a)}<p class="sub">O mapa dos pastos dela aparece sempre.</p>${grupo('O que pode lançar', Object.fromEntries(Object.entries(OPS).filter(([, o]) => !o.pc).map(([k, o]) => [k, o.lista || o.nome])), a)}<p class="sub">Quem tem Movimentar de Retiros vê o nome dos pastos dos outros retiros para escolher o destino, sem ver o gado.</p>${grupo('Só no computador', SO_PC, a)}</div>
  ${id && !eu ? `<label class="ck" for="aAtivo"><input type="checkbox" id="aAtivo"${a.ativo ? ' checked' : ''}>Acesso liberado</label>` : ''}
  <p class="err" id="fErr" role="alert"></p><button class="b p" id="bSalvar">${id ? 'Salvar' : 'Liberar acesso'}</button></form>`;
  const mostra = () => { $('aExp').textContent = USU[$('aPapel').value]; $('aRet').hidden = $('aPerm').hidden = $('aPapel').value === 'Administrador'; $('aRet').querySelector('.caixas').hidden = $('aTodos').checked; };
  $('aTodos').onchange = mostra; $('aPapel').onchange = () => { const P = PADRAO[$('aPapel').value]; dlg.querySelectorAll('[data-perm]').forEach(x => { x.checked = P.includes(x.dataset.perm); }); mostra(); }; mostra(); abre(); $('aNome').focus();
}
async function naNuvem(fn) { // ações que só existem com internet
  if (gravando) return; const er = $('fErr'); er.textContent = ''; gravando = true; $('bSalvar').disabled = true;
  try { const r = await fn(); gravando = false; return r ?? true; } catch (e) { er.textContent = falha(e); $('bSalvar').disabled = false; } finally { gravando = false; }
}
async function salvaAcesso(F) {
  const id = F.dataset.v, er = $('fErr'), p = $('aPapel').value, todos = p === 'Administrador' || $('aTodos').checked;
  const a = { id, nome: $('aNome').value.trim(), papel: p, todos, retiros: todos ? [] : [...F.querySelectorAll('[data-r]:checked')].map(x => x.dataset.r), permissoes: p === 'Administrador' ? [] : [...F.querySelectorAll('[data-perm]:checked')].map(x => x.dataset.perm), ativo: $('aAtivo') ? $('aAtivo').checked : true };
  if (!id) { a.login = $('aLogin').value.trim().toLowerCase(); a.senha = $('aSenha').value.trim(); }
  const erro = !a.nome ? 'Informe o nome da pessoa.' : !id && !/^([a-z0-9._-]{3,30}|[^@ ]+@[^@ ]+\.[^@ ]+)$/.test(a.login) ? 'Usuário: de 3 a 30 letras minúsculas sem acento, números, ponto ou traço.' : !id && a.senha.length < 6 ? 'A senha provisória precisa de pelo menos 6 caracteres.' : !todos && !a.retiros.length ? 'Marque pelo menos um retiro.' : '';
  er.textContent = erro; if (erro) return;
  const r = await naNuvem(() => id ? N.mudarAcesso(a) : N.criarAcesso(a)); if (!r) return;
  await carregaAcessos();
  if (id) { dlg.close(); desenha(); avisa('Acesso alterado. Vale assim que o aparelho da pessoa tiver sinal.'); } else mensagem(a, r.novo);
}
let textoMsg = '';
function mensagem(a, novo) {
  textoMsg = `Olá, ${a.nome}! Seu acesso ao app Manejo de pastos (${fazenda(dados().config)}) está liberado.\n\n1. Abra este link no celular, com internet, e instale:\n${LINK}\n\n2. Abra o app pelo ícone Pastos e entre:\nUsuário: ${a.login}\n${novo ? `Senha provisória: ${a.senha}\n\n3. O app vai pedir para você criar a sua senha.` : 'Senha: a mesma que você já usa na Gestão de Lotes IATF.'}`;
  solta().innerHTML = cabecalho('Acesso liberado') + `<div class="corpo"><p>Envie esta mensagem para a pessoa. A senha provisória não aparece de novo.</p><div class="prev" style="white-space:pre-wrap;overflow-wrap:anywhere" id="msg"></div>${zap(textoMsg)}<button class="b" data-a="copiaMsg">Copiar mensagem</button><button class="b" data-a="fecha">Concluir</button></div>`;
  $('msg').textContent = textoMsg; abre(); desenha();
}
async function copiaTexto(t, id, ok) { try { await navigator.clipboard.writeText(t); avisa(ok); } catch (e) { getSelection().selectAllChildren($(id)); avisa('Selecionei o texto: copie com o botão do aparelho.'); } }
const copiaMsg = () => copiaTexto(textoMsg, 'msg', 'Mensagem copiada.');
function abreSenha(id) {
  const a = acessos.find(x => x.id === id);
  solta().innerHTML = cabecalho('Nova senha provisória') + `<form id="fs" data-v="${esc(id)}" novalidate><p>Para ${esc(a.nome)}. A senha é a mesma dos outros apps da fazenda, então muda neles também.</p><label for="aSenha">Senha provisória<span style="display:flex;gap:8px"><input id="aSenha" autocomplete="off" value="${senhaNova()}"><button type="button" class="b s" data-a="gera">Gerar</button></span></label><p class="err" id="fErr" role="alert"></p><button class="b p" id="bSalvar">Trocar a senha</button></form>`; abre();
}
async function salvaSenha(F) {
  const a = acessos.find(x => x.id === F.dataset.v), s = $('aSenha').value.trim();
  if (s.length < 6) { $('fErr').textContent = 'Use pelo menos 6 caracteres.'; return; }
  if (await naNuvem(() => N.novaSenha(a.id, s))) { await carregaAcessos(); mensagem({ ...a, senha: s }, true); }
}
let rascNome = null;
async function salvaNome() {
  const nome = $('zNome').value.trim(); if (!nome) { avisa('Informe o nome da fazenda.'); return; }
  try { await gravar('config', { nome, logo: dados().config?.logo || null }); rascNome = null; document.activeElement?.blur(); desenha(); avisa('Nome da fazenda salvo.' + semEnvio()); } catch (e) { avisa(falha(e)); }
}
async function trocaLogo(nova) {
  const c = dados().config, antes = c?.logo || null, poe = l => gravar('config', { nome: fazenda(dados().config), logo: l });
  try { await poe(nova); desenha(); avisa('Logomarca trocada.' + semEnvio(), 'Desfazer', async () => { try { await poe(antes); } catch (e) { avisa(falha(e)); } desenha(); }); } catch (e) { avisa(falha(e)); }
}
async function lerLogo(arq) {
  if (!arq) return;
  let l; try { l = await reduz(arq); } catch (e) { $('zErr').textContent = 'Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.'; return; }
  await trocaLogo(l);
}
async function reduz(arq) {
  const u = URL.createObjectURL(arq), i = new Image();
  try { await new Promise((ok, n) => { i.onload = ok; i.onerror = n; i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  for (let larg = 640; larg > 100; larg *= .7) {
    const k = Math.min(1, larg / i.naturalWidth, larg / 2 / i.naturalHeight), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const x = c.getContext('2d'); if (!claraTransp(i)) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(i, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/png'); if (d.length < 250000) return d;
  }
  throw 0;
}
/* ---------- planilhas ---------- */
const cel = v => { let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t]/.test(s)) s = "'" + s; if (typeof v === 'number') s = s.replace('.', ','); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
async function baixa(nome, linhas) {
  try { const data = typeof linhas === 'string' ? linhas : '\ufeff' + linhas.map(l => l.map(cel).join(';')).join('\r\n');
    if (modo === 'nuvem') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } else await dl.save({ filename: nome, data }); } catch (e) { if (e?.code !== 'declined') avisa('O arquivo não foi baixado.'); }
}
const dc = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const tabPerm = (d, r) => [['Retiro', 'Pasto', 'Data da entrada', 'Data da saída', 'Dias', 'Categoria animal', 'Quantidade', 'Origem', 'Destino'], ...linhasPerm(d, r).flatMap(l => d.categorias.filter(c => l.cab[c.id]).map(c => [ret(d, l.retiro), pas(d, l.pasto), dc(l.entrada), dc(l.saida), diasPerm(l), c.nome, l.cab[c.id], veioDe(d, l), saiPara(d, l)]))];
const tabPainel = (d, r) => { const x = resumoPainel(d, r), q = id => x.tempo.find(y => y.retiro === id); return [['Retiro', ...COLS.map(c => c[1]), 'Cabeças nas mudanças de pasto', 'Pasto há mais tempo com gado', 'Dias', 'Maior ocupação no período', 'Dias da maior ocupação'], ...d.retiros.filter(y => x.retiros[y.id]).map(y => { const v = x.retiros[y.id], a = q(y.id).agora[0], m = q(y.id).maior; return [y.nome, ...COLS.map(([k]) => v[k]), v.trocasCab, a ? pas(d, a.id) : '', a ? a.dias : '', m ? pas(d, m.id) : '', m ? m.dias : '']; })]; };
const tabLivro = d => [['Data', 'Tipo', 'Origem', 'Destino', 'Categoria', 'Nova categoria', 'Quantidade', 'Motivo', 'Número do animal', 'Causa da morte', 'Observação', 'Lançado por'], ...linhasLivro(d).flatMap(m => Object.entries(m.itens).map(([c, q]) => [dc(m.data), nomeOp(d, m), m.origem ? lado(d, m, 'origem') : '', m.destino ? lado(d, m, 'destino') : '', cat(d, c), m.para ? cat(d, m.para) : '', q, m.motivo || '', m.animal || '', m.causa || '', m.obs || '', m.autor || '']))];

/* ---------- botão Sincronizar (topo do celular) ---------- */
let girando = false;
async function sincroniza() {
  if (girando) return;
  girando = true; $('bSinc').classList.add('gira');
  const antes = G.fila.length, nao = G.recusados.length, tudo = n => n === 1 ? '1 lançamento' : num(n) + ' lançamentos';
  try { await Promise.all([G.sincronizar(), new Promise(ok => setTimeout(ok, 700))]); } finally { girando = false; $('bSinc').classList.remove('gira'); }
  const n = G.fila.length, novos = G.recusados.length - nao, foi = Math.max(0, antes - n - novos), h = new Date().toTimeString().slice(0, 5);
  navigator.serviceWorker?.getRegistration?.().then(r => r?.update()).catch(() => {});
  if (novos > 0) avisa(`${tudo(novos)} ${novos === 1 ? 'não foi aceito' : 'não foram aceitos'}.`, 'Ver', () => AC.ir('config'));
  else if (G.estado === 'ok') avisa((foi ? `${tudo(foi)} ${foi === 1 ? 'enviado' : 'enviados'}. ` : '') + `Tudo sincronizado às ${h}.`);
  else if (G.estado === 'login') avisa('Entre de novo para sincronizar.', 'Entrar', () => AC.entrar());
  else if (G.estado === 'rede') avisa('Sem sinal agora. ' + (n ? `${tudo(n)} ${n === 1 ? 'guardado' : 'guardados'} no aparelho. ${n === 1 ? 'Sobe' : 'Sobem'} quando houver sinal.` : 'Nada esperando envio.'));
  else if (!['bloqueado', 'trocaSenha', 'parado'].includes(G.estado)) avisa('Não consegui sincronizar. Tente de novo daqui a pouco.');
}

/* ---------- ações ---------- */
const AC = {
  ir: v => { ui.tela = v; if (v === 'config') carregaAcessos(); ui.limite = 200; desenha(); scrollTo(0, 0); },
  sit: v => { ui.sit = ui.sit === v ? '' : v; desenha(); }, mais: () => { ui.limite += 200; desenha(); }, pasto: v => abrePasto(v), fecha: () => { if (!gravando) dlg.close(); },
  entrar: () => { pedeLogin = true; desenha(); }, enviar: () => G.sincronizar(), sincroniza, tentar: v => G.tentarRecusado(+v), descartar: v => G.descartarRecusado(+v), sair: pedeSaida, instalar: async () => { const p = instalar; if (!p) return; p.prompt(); const e = await p.userChoice.catch(() => null); instalar = null; if (e?.outcome === 'accepted') jaInstalou = true; telaPorta = ''; desenha(); },
  instDemo, semInstalar: () => { querInstalar = false; history.replaceState(null, '', location.pathname); telaPorta = ''; desenha(); }, copiaLink: () => copiaTexto(LINK, 'lkInst', 'Link copiado.'),
  acesso: v => abreAcesso(v), logoPadrao: () => trocaLogo(null), senha: v => abreSenha(v), gera: () => { $('aSenha').value = senhaNova(); }, copiaMsg,
  op: v => { if (pode(v)) novoForm(v); },
  entsai: () => { form = null; aberto = null; solta().innerHTML = cabecalho('Entrada e saída') + `<div class="corpo">${[['Entrada', ENTRA], ['Saída', SAI]].map(([t, ks]) => ks.some(pode) ? `<div><h3 style="font-size:21px;margin-bottom:8px">${t}</h3><div class="cartoes" style="grid-template-columns:minmax(0,1fr)">${ks.filter(pode).map(cartao).join('')}</div></div>` : '').join('')}</div>`; abre(); },
  novo: (v, b) => { const T = b.dataset.t, d = dados();
    if (T === 'receber') novoForm('pastos', { destino: v }); else if (OPS[T].tipo === 'entrada') novoForm(T, { destino: v });
    else novoForm(T, { origem: v, destino: b.dataset.p || '', itens: OPS[T].tipo === 'transferencia' ? { ...M.calcular(d, hoje()).P[v].cab } : {} }); },
  refazer: () => { if (!gravando) { formHTML(); dlg.scrollTop = 0; } }, confirma: () => { if (Date.now() - form.abriu > 600) salvaForm(null, true); }, // ignora o toque duplo em Salvar
 
  tudo: () => { form.itens = { ...posicaoForm(dados()).P[form.origem].cab }; formHTML(); },
  todos: v => { const n = posicaoForm(dados()).P[form.origem].cab[v] || 0; if (form.tipo === 'categoria') form.itens = {}; form.itens[v] = n; formHTML(); },
  dest: v => { form.destino = v; formHTML(); },
  editar: v => { const m = dados().movs.find(x => x.id === v); if (!m) return; const op = opDe(dados(), m); if (!op) return; novoForm(op, { origem: '', destino: '', para: '', motivo: '', obs: '', ...m, itens: m.tipo === 'ajuste' ? {} : { ...m.itens } });
    if (m.tipo === 'ajuste') { const o = posicaoForm(dados()).P[m.origem].cab; form.itens = { ...o }; for (const c in m.itens) form.itens[c] = (o[c] || 0) + m.itens[c]; form.tocado = { ...m.itens }; formHTML(); } },
  excluir: v => { const m = dados().movs.find(x => x.id === v); if (m) tiraMov(m); },
  cad: (v, b) => abreCad(b.dataset.t, v), apagaCad, excluiCat, colar: abreColar,
  csvPerm: () => { const d = dados(); baixa('entradas_e_saidas_' + hoje() + '.csv', tabPerm(d, M.calcular(d, hoje()))); },
  detPainel: (v, b) => detPainel(v, b.dataset.r || '', b.dataset.c || ''),
  csvPainel: () => { const d = dados(); baixa('dashboard_' + hoje() + '.csv', tabPainel(d, M.calcular(d, hoje()))); },
  csvLivro: () => baixa('movimentos_' + hoje() + '.csv', tabLivro(dados())),
  csvRebanho: () => baixa('rebanho_' + (ui.posicao || hoje()) + '.csv', [...$('tReb').rows].map(l => [...l.cells].map((c, i) => i && l.rowIndex ? (c.textContent ? Number(c.textContent.replace(/\./g, '').replace(',', '.')) : '') : c.textContent))),
  copia: () => baixa('copia_manejo_de_pastos_' + hoje() + '.json', JSON.stringify(dados(), null, 1)),
};
$('lado').insertAdjacentHTML('beforeend', TELAS.map(([v, t]) => `<button class="${v === 'config' || v === 'painel' ? 'so-pc' : ''}" data-a="ir" data-t="${v}" data-v="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg>${t}</button>`).join(''));
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && (modo || b.closest('#portao'))) { e.preventDefault(); AC[b.dataset.a](b.dataset.v, b); } else if (e.target === dlg && !gravando && !form && !dlg.querySelector('form')) dlg.close(); });
$('lado').querySelector('[data-t=mov]').insertAdjacentHTML('afterend', '<div class="subm"><button id="smPastos" data-a="op" data-v="pastos">Movimentação de pastos</button><button id="smRetiros" data-a="op" data-v="retiros">Movimentar de Retiros</button><button id="smES" data-a="entsai">Entrada e saída</button></div>');
tela.addEventListener('input', e => { if (e.target.id === 'zNome') rascNome = e.target.value; });
tela.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'fNome') salvaNome(); });
// explicação das barras do dashboard, com o mouse ou pelo teclado
const dica = e => { const x = e.type === 'focusout' || e.type === 'pointerleave' ? null : e.target.closest?.('[data-dica]'), D = $('dica'); D.hidden = !x; if (!x) return; D.textContent = x.dataset.dica; const c = x.getBoundingClientRect(), w = D.offsetWidth, h = D.offsetHeight, m = e.type === 'focusin' ? [c.left + c.width / 2, c.top] : [e.clientX, e.clientY]; D.style.left = Math.max(8, Math.min(innerWidth - w - 8, m[0] - w / 2)) + 'px'; D.style.top = (m[1] - h - 12 < 8 ? m[1] + 18 : m[1] - h - 12) + 'px'; };
for (const t of ['pointermove', 'pointerleave', 'focusin', 'focusout']) tela.addEventListener(t, dica); tela.addEventListener('click', () => { $('dica').hidden = true; });
$('fRetiro').onchange = e => { ui.retiro = e.target.value; desenha(); };
// data digitada dispara a cada tecla: guarda o valor e só redesenha depois da pausa
let espData, espTela;
const dataPronta = v => !v || v >= '2000';
tela.addEventListener('change', e => { const i = e.target.id, v = e.target.value; if (i === 'zArq') { lerLogo(e.target.files[0]); return; } if (!(i in ui)) return; clearTimeout(espTela); if (e.target.type !== 'date') { ui[i] = v; ui.limite = 200; desenha(); } else if (dataPronta(v)) espTela = setTimeout(() => { ui[i] = v; ui.limite = 200; desenha(); }, 1000); });
dlg.addEventListener('submit', e => { e.preventDefault(); ({ fm: salvaForm, fc: () => salvaCad(e.target), fp: salvaColar, fa: salvaAcesso, fs: salvaSenha })[e.target.id](e.target); });
dlg.addEventListener('close', () => { clearTimeout(espData); form = null; aberto = null; solta().innerHTML = ''; });
dlg.addEventListener('cancel', e => { if (gravando) e.preventDefault(); });
dlg.addEventListener('keydown', e => { if (e.key === 'Escape' && gravando) e.preventDefault(); });
document.addEventListener('wheel', () => { const a = document.activeElement; if (a?.type === 'number') a.blur(); }, { passive: true });
dlg.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'cTxt') { const { ok, ruins } = leColar(); delete $('fp').dataset.sim; $('pv').hidden = !ok.length && !ruins.length; $('pv').textContent = `${ok.length} pasto(s) novo(s), ${num(ok.reduce((a, x) => a + x.area, 0), 1)} ha.${ruins.length ? ' Linhas com problema: ' + ruins.slice(0, 8).join(', ') + '.' : ''}`; }
  if (!form) return;
  if (t.dataset.d) { (form.datas = form.datas || {})[t.dataset.d] = t.value; $('fErr').textContent = ''; lembra(); return; }
  if (t.dataset.q) {
    const q = t.value === '' ? null : Number(t.value);
    if (form.tipo === 'categoria' && q) { dlg.querySelectorAll('[data-q]').forEach(x => { if (x !== t) x.value = ''; }); form.itens = {}; }
    (form.tocado = form.tocado || {})[t.dataset.q] = 1;
    if (q === null && !t.validity.badInput) delete form.itens[t.dataset.q]; else form.itens[t.dataset.q] = t.validity.badInput ? NaN : q;
    $('fErr').textContent = ''; previa();
  } else if (t.id === 'fObs') form.obs = t.value;
  else if (t.id === 'fAnimal' || t.id === 'fCausa') { form[t.id === 'fAnimal' ? 'animal' : 'causa'] = t.value; $('fErr').textContent = ''; }
  lembra();
});
dlg.addEventListener('change', e => {
  if (!form) return;
  if (e.target.id === 'fPorCat') { form.porCat = e.target.checked; if (form.porCat) form.datas = form.datas || {}; formHTML(); lembra(); return; }
  const k = { fData: 'data', fOrigem: 'origem', fDestino: 'destino', fMotivo: 'motivo', fPara: 'para', fRet: 'paraRetiro' }[e.target.id]; if (!k) return;
  form[k] = e.target.value;
  if (k === 'paraRetiro') form.destino = '';
  if (form.tipo === 'ajuste' && (k === 'origem' || k === 'data')) { form.itens = {}; form.tocado = {}; }
  if (k === 'origem') { form.itens = {}; const d = dados(), R = id => (d.pastos.find(p => p.id === id) || d.destinos.find(p => p.id === id))?.retiro; if (form.destino && form.origem && (R(form.destino) === R(form.origem)) !== (form.op === 'pastos') || form.destino === form.origem) form.destino = form.paraRetiro = ''; if (form.paraRetiro && form.paraRetiro === R(form.origem)) form.paraRetiro = ''; if (form.tipo === 'transferencia' && form.origem) form.itens = { ...posicaoForm(dados()).P[form.origem].cab }; }
  clearTimeout(espData);
  if (k === 'motivo' || k === 'para') $('fErr').textContent = ''; else if (k === 'data') { previa(); if (form.data && dataPronta(form.data)) espData = setTimeout(() => { if (form && !gravando) formHTML(); }, 1000); } else formHTML();
  lembra();
});
addEventListener('claude:export', e => { const d = dados(), r = M.calcular(d, hoje()), obj = T => T.slice(1).map(l => Object.fromEntries(T[0].map((h, i) => [h, l[i]]))); if ($('tPerm')) e.detail.setRows('#tPerm', obj(tabPerm(d, r))); if ($('tLivro')) e.detail.setRows('#tLivro', obj(tabLivro(d))); });
let diaAtual = hoje(); setInterval(() => { if (hoje() !== diaAtual) { diaAtual = hoje(); if (!dlg.open) desenha(); } }, 60000);

/* ---------- partida ---------- */
const hot = window.claude?.hot;
const lembra = () => hot?.snapshot?.(() => ({ ui, form }));
let volta = {}, espRed;
// Chega dado novo: redesenha, menos enquanto a pessoa digita uma data no filtro
function mudou() {
  if (!modo) return;
  const a = document.activeElement;
  if (a && tela.contains(a) && (a.type === 'date' || a.type === 'text')) { clearTimeout(espRed); espRed = setTimeout(mudou, 3000); if (!portao()) marca(dados()); return; }
  desenha();
}
$('faixa').addEventListener('change', async e => {
  if (e.target.id === 'semsinal') { N.semSinal = e.target.checked; await G.sincronizar(); }
  if (e.target.id === 'como') { N.semSinal = false; N.como(e.target.value); N.usuarios.find(u => u.id === e.target.value).trocaSenha = false; ui.retiro = ''; ui.sit = ''; acessos = null; await G.abrir(e.target.value); await G.sincronizar(); if (ui.tela === 'config') carregaAcessos(); }
  desenha();
});
document.querySelector('#barra [data-v=config]').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC.config}</svg>`;
$('lado').insertAdjacentHTML('beforeend', '<div id="est"><div class="est"></div></div>');
dlg.addEventListener('close', () => setTimeout(() => alertaLotacao(), 50)); // alerta guardado enquanto havia uma janela aberta
async function liga() {
  if (!window.MP_CONFIG) {
    const p = (id, nome, papel, retiros) => ({ id, nome, login: id, papel, todos: papel === 'Administrador', retiros, permissoes: PADRAO[papel], ativo: true, trocaSenha: false });
    N = Sync.Exemplo(M.exemplo(hoje()), [p('administrador', 'Administrador', 'Administrador', []), p('gerente', 'Gerente', 'Gerente', ['af', 'po', 'pl', 'se']), p('escritorio', 'Escritório (Boa Vista e Cabeceira)', 'Escritório', ['af', 'po']), p('campo.aguafunda', 'Campo Boa Vista', 'Campo', ['af']), p('campo.pontal', 'Campo Cabeceira', 'Campo', ['po']), p('campo.placa', 'Campo Lagoa Seca', 'Campo', ['pl']), p('campo.seringa', 'Campo Capão Alto', 'Campo', ['se'])]);
    G = Sync.Guarda(Sync.Memoria(), N, mudou); await G.abrir('administrador'); await G.sincronizar(); modo = 'exemplo';
    window.claude?.use?.('downloads').then(x => { dl = x; desenha(); }, () => {});
    if (noSite) { // demonstração instalável: funciona sem internet e vira app no celular
      addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; desenha(); });
      addEventListener('appinstalled', () => { instalar = null; jaInstalou = true; desenha(); avisa('App instalado. Abra pelo ícone Pastos Demo.'); });
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { if (navigator.onLine) r.active.postMessage('completa'); }, () => {});
    }
  } else {
    await new Promise((ok, n) => { const x = document.createElement('script'); x.src = 'vendor/supabase.js'; x.onload = ok; x.onerror = n; document.head.append(x); });
    const loja = Sync.Aparelho(); N = Sync.Supabase(window.MP_CONFIG); G = Sync.Guarda(loja, N, mudou);
    const uid = await loja.le('sessao'); if (uid) await G.abrir(uid);
    modo = 'nuvem'; dl = true; G.sincronizar();
    navigator.storage?.persist?.();
    addEventListener('online', () => G.sincronizar()); addEventListener('offline', () => G.sincronizar());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) G.sincronizar(); });
    setInterval(() => { if (!document.hidden && G.uid) G.sincronizar(); }, 60000);
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; telaPorta = ''; if (querInstalar || ui.tela === 'config') desenha(); });
    addEventListener('appinstalled', () => { instalar = null; jaInstalou = true; telaPorta = ''; desenha(); });
    if ('serviceWorker' in navigator) { const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !dlg.open) avisa('Nova versão do app pronta.', 'Atualizar', () => location.reload()); }); navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { if (navigator.onLine) r.active.postMessage('completa'); }, () => {}); }
  }
  G.descreve = x => descreve(dados(), x);
  if (volta.ui) Object.assign(ui, volta.ui);
  desenha(); if (volta.form) novoForm(volta.form.tipo, volta.form); lembra();
}
const parte = x => { volta = x || {}; liga().catch(e => { console.error(e); tela.innerHTML = '<p class="err">Este navegador não deixou guardar os dados no aparelho. Abra o app fora da janela anônima.</p>'; }); };
hot?.ready ? hot.ready(parte) : parte(hot?.data);
}
