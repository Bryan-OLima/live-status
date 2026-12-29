// Ações de bloco. Cada tipo define as suas; show/hide/highlight valem para todos.
// Retorna { effects } ou { erro }. Effects são eventos extras para o overlay (ex.: highlight).

const COMUNS = {
  show: (b) => { b.visivel = true; },
  hide: (b) => { b.visivel = false; },
  highlight: () => {},
};

const POR_TIPO = {
  contador: {
    add: (b, v) => { b.texto = String(num(b.texto) + (v != null ? num(v) : 1)); },
    sub: (b, v) => { b.texto = String(num(b.texto) - (v != null ? num(v) : 1)); },
    reset: (b) => { b.texto = '0'; },
    set: (b, v) => { b.texto = String(num(v)); },
  },
  texto: {
    set: (b, v) => { b.texto = String(v ?? ''); },
  },
  plataforma: {
    set: (b, v) => {
      const op = (b.opcoes || []).find((o) => o.texto.toLowerCase() === String(v).toLowerCase());
      if (op) Object.assign(b, { texto: op.texto, img: op.img }); else b.texto = String(v ?? '');
    },
    next: (b) => {
      const ops = b.opcoes || [];
      if (!ops.length) return;
      const i = ops.findIndex((o) => o.texto === b.texto);
      Object.assign(b, ops[(i + 1) % ops.length]);
    },
  },
};

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function actionsFor(tipo) {
  return [...Object.keys(POR_TIPO[tipo] || {}), ...Object.keys(COMUNS)];
}

export function applyAction(state, id, acao, valor) {
  const bloco = state.blocos[id];
  if (!bloco) return { erro: `bloco '${id}' não existe` };
  const fn = POR_TIPO[bloco.tipo]?.[acao] || COMUNS[acao];
  if (!fn) return { erro: `ação '${acao}' não existe para o tipo '${bloco.tipo}'` };
  fn(bloco, valor);
  // Toda ação (exceto hide) traz o bloco para a frente e destaca no overlay.
  return { effects: acao === 'hide' ? [] : [{ type: 'highlight', bloco: id }] };
}

// "mortes.add" | "meta.set:Próximo boss" -> { id, acao, valor }
export function parseRef(ref) {
  const [alvo, ...resto] = ref.split(':');
  const [id, acao] = alvo.split('.');
  return { id, acao, valor: resto.length ? resto.join(':') : undefined };
}

export function runShortcut(state, atalhoId) {
  const at = (state.atalhos || []).find((a) => a.id === atalhoId);
  if (!at) return { erro: `atalho '${atalhoId}' não existe` };
  const refs = at.tipo === 'composto' ? at.acoes || [] : [at.acao];
  const effects = [];
  for (const ref of refs) {
    const { id, acao, valor } = parseRef(ref);
    const r = applyAction(state, id, acao, valor);
    if (r.erro) return r;
    effects.push(...r.effects);
  }
  return { effects };
}
