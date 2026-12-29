// Renderizador da barra do HUD (overlay e prévia). Uso:
//   const hud = createHud(containerEl);  hud.update(state);  hud.highlight(blocoId);

const ANCORAS = {
  'top-left': { top: 1, left: 1 }, 'top-center': { top: 1, cx: 1 }, 'top-right': { top: 1, right: 1 },
  'middle-left': { cy: 1, left: 1 }, 'middle-center': { cy: 1, cx: 1 }, 'middle-right': { cy: 1, right: 1 },
  'bottom-left': { bottom: 1, left: 1 }, 'bottom-center': { bottom: 1, cx: 1 }, 'bottom-right': { bottom: 1, right: 1 },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function itemHtml(id, b) {
  const img = b.img ? `<img class="hud-img" src="${esc(b.img)}" alt="">` : '';
  const title = b.tipo !== 'plataforma' && b.titulo ? `<span class="hud-title">${esc(b.titulo)}</span>` : '';
  return `<div class="hud-item ${esc(b.tipo)}" data-bloco="${esc(id)}">${img}<div class="hud-txt">${title}<span class="hud-value">${esc(b.texto)}</span></div></div>`;
}

export function createHud(root) {
  const bar = document.createElement('div');
  bar.className = 'hud-bar';
  root.appendChild(bar);

  let state = null;
  const slots = new Map(); // slotId -> { el, idx, timer, current: blocoId, html }

  function visibleBlocks(slot) {
    return slot.blocos.filter((id) => state.blocos[id]?.visivel !== false);
  }

  function applyLayout() {
    const l = state.layout || {};
    const a = ANCORAS[l.ancora] || ANCORAS['bottom-left'];
    const ox = Number(l.offsetX) || 0, oy = Number(l.offsetY) || 0;
    bar.style.cssText = '';
    bar.style.setProperty('--s', Number(l.escala) || 1);
    bar.classList.toggle('full', l.largura === 'full');
    const t = [];
    if (a.top) bar.style.top = `${oy}px`;
    if (a.bottom) bar.style.bottom = `${oy}px`;
    if (a.cy) { bar.style.top = `calc(50% + ${oy}px)`; t.push('translateY(-50%)'); }
    if (a.left) bar.style.left = `${ox}px`;
    if (a.right) bar.style.right = `${ox}px`;
    if (a.cx && l.largura !== 'full') { bar.style.left = `calc(50% + ${ox}px)`; t.push('translateX(-50%)'); }
    if (t.length) bar.style.transform = t.join(' ');
  }

  // Mostra um bloco no slot; anima como roleta se já havia outro conteúdo.
  function show(s, blocoId, animate) {
    const b = state.blocos[blocoId];
    const html = b ? itemHtml(blocoId, b) : '';
    if (s.current === blocoId && s.html === html) return;
    const old = s.el.querySelector('.hud-item:not(.out):not(.hud-sizer)');
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const neu = tmp.firstElementChild;
    if (!neu) { s.el.innerHTML = ''; s.current = null; s.html = ''; s.sizers = ''; return; }
    s.el.appendChild(neu);
    const rolar = animate && old && s.current !== blocoId;
    if (old) {
      if (rolar) {
        old.classList.remove('in');
        old.classList.add('out');
        neu.classList.add('in');
        neu.addEventListener('animationend', (e) => { if (e.target === neu) neu.classList.remove('in'); });
        // remoção garantida mesmo se a animação não rodar (ex.: fonte oculta no OBS)
        setTimeout(() => old.remove(), 600);
      } else old.remove();
    }
    // limpa qualquer resto de trocas anteriores
    s.el.querySelectorAll('.hud-item:not(.hud-sizer)').forEach((el) => { if (el !== neu && el !== old) el.remove(); });
    s.current = blocoId;
    s.html = html;
  }

  function schedule(s, slot) {
    clearInterval(s.timer);
    const ids = visibleBlocks(slot);
    const secs = Number(slot.rotacao);
    if (ids.length > 1 && secs > 0) {
      s.timer = setInterval(() => {
        const vis = visibleBlocks(slot);
        if (vis.length < 2) return;
        s.idx = (vis.indexOf(s.current) + 1) % vis.length;
        show(s, vis[s.idx], true);
      }, secs * 1000);
    }
  }

  function update(next) {
    state = next;
    applyLayout();
    const seen = new Set();
    state.slots.forEach((slot, order) => {
      seen.add(slot.id);
      let s = slots.get(slot.id);
      if (!s) {
        const el = document.createElement('div');
        el.className = 'hud-slot';
        s = { el, idx: 0, timer: null, current: null, html: '', rot: null };
        slots.set(slot.id, s);
      }
      bar.appendChild(s.el); // garante a ordem
      const vis = visibleBlocks(slot);
      s.el.style.display = vis.length ? '' : 'none';
      const keep = vis.includes(s.current) ? s.current : vis[0];
      show(s, keep, false);
      // cópias invisíveis de todos os blocos visíveis: o slot fica com a largura do maior
      const sizers = vis.length > 1 ? vis.map((id) => itemHtml(id, state.blocos[id]).replace('class="hud-item', 'class="hud-item hud-sizer')).join('') : '';
      if (s.sizers !== sizers) {
        s.el.querySelectorAll('.hud-sizer').forEach((el) => el.remove());
        s.el.insertAdjacentHTML('afterbegin', sizers);
        s.sizers = sizers;
      }
      const sig = `${slot.rotacao}|${vis.join(',')}`;
      if (s.rot !== sig) { s.rot = sig; schedule(s, slot); }
    });
    for (const [id, s] of slots) if (!seen.has(id)) { clearInterval(s.timer); s.el.remove(); slots.delete(id); }
  }

  function highlight(blocoId) {
    const slot = state?.slots.find((sl) => sl.blocos.includes(blocoId));
    if (!slot) return;
    const s = slots.get(slot.id);
    if (!s || state.blocos[blocoId]?.visivel === false) return;
    show(s, blocoId, true);
    schedule(s, slot); // reinicia a contagem para o bloco ficar o tempo todo visível
    s.el.classList.remove('hl');
    void s.el.offsetWidth;
    s.el.classList.add('hl');
  }

  return { update, highlight };
}

// Conecta ao serviço via SSE e mantém a barra atualizada.
export function connect(hud, onState) {
  const es = new EventSource('/api/events');
  es.addEventListener('state', (e) => { const st = JSON.parse(e.data); hud.update(st); onState?.(st); });
  es.addEventListener('highlight', (e) => hud.highlight(JSON.parse(e.data).bloco));
  return es;
}
