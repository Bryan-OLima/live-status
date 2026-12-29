// Persistência local em data/state.json (fonte da verdade).
// Backup no GitHub Gist: pendente (ver docs/ARCHITECTURE_HUD.md §3).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA_DIR, 'state.json');

export const DEFAULT_STATE = {
  layout: { ancora: 'bottom-left', largura: 'auto', offsetX: 40, offsetY: 40, escala: 1 },
  slots: [
    { id: 's1', rotacao: 'none', blocos: ['plataforma'] },
    { id: 's2', rotacao: 8, blocos: ['jogo', 'meta'] },
    { id: 's3', rotacao: 'none', blocos: ['mortes'] },
  ],
  blocos: {
    plataforma: {
      tipo: 'plataforma', img: 'icons/switch-oled.png', titulo: '', texto: 'SWITCH OLED', visivel: true,
      opcoes: [
        { texto: 'PC', img: 'icons/pc.png' },
        { texto: 'SWITCH OLED', img: 'icons/switch-oled.png' },
        { texto: 'SWITCH 2', img: 'icons/switch-2.png' },
        { texto: 'PS4', img: 'icons/ps4.png' },
        { texto: 'XBOX ONE', img: 'icons/xbox-one.png' },
        { texto: 'PS2', img: 'icons/ps2.png' },
        { texto: 'BROWSER', img: 'icons/browser.png' },
        { texto: 'RECOMP', img: 'icons/recomp.png' },
      ],
    },
    jogo: { tipo: 'texto', img: 'icons/espada.png', titulo: 'JOGO', texto: 'Zelda: Breath of the Wild', visivel: true },
    meta: { tipo: 'texto', img: 'icons/alvo.png', titulo: 'META', texto: 'Derrotar o Lynel', visivel: true },
    mortes: { tipo: 'contador', img: 'icons/caveira.png', titulo: 'MORTES', texto: '0', visivel: true },
  },
  atalhos: [
    { id: 'morri', teclas: 'Ctrl+Alt+Shift+End', tipo: 'unico', acao: 'mortes.add' },
    { id: 'boss', teclas: 'Ctrl+Alt+Shift+Home', tipo: 'composto', nome: 'Boss derrotado',
      acoes: ['mortes.reset', 'meta.set:Próximo boss', 'meta.highlight'] },
  ],
};

export function loadState() {
  try {
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveStateNow(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, FILE); // escrita atômica
}

let timer;
export function saveStateDebounced(state, ms = 500) {
  clearTimeout(timer);
  timer = setTimeout(() => saveStateNow(state), ms);
}
