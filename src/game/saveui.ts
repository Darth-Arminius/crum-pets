import { decodeSave, encodeSave, writeSave, type SaveData } from './state';

/**
 * Save-code transfer: a fully static copy/paste panel. Export the whole
 * save as a `CRUM1.…` code, or paste one in to continue on another device.
 * No server, no accounts — just a code you can text to yourself.
 */

const btnStyle =
  'font-family:monospace;font-size:13px;font-weight:bold;color:#fff7ef;background:#8a5a30;' +
  'border:none;border-radius:6px;padding:7px 14px;cursor:pointer;';

export function openSavePanel(getSave: () => SaveData): void {
  if (document.getElementById('crum-save-panel')) return;

  const panel = document.createElement('div');
  panel.id = 'crum-save-panel';
  panel.style.cssText =
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(42,30,47,0.55);z-index:50;font-family:monospace;';

  const card = document.createElement('div');
  card.style.cssText =
    'background:#fff7ef;border:3px solid #c9a06a;border-radius:10px;padding:16px 18px;' +
    'width:min(430px,92vw);color:#5a4032;max-height:88vh;overflow-y:auto;';

  const title = document.createElement('div');
  title.textContent = '💾 Save code';
  title.style.cssText = 'font-size:15px;font-weight:bold;margin-bottom:10px;';

  const mk = (text: string): HTMLElement => {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'font-size:11px;margin:10px 0 4px;color:#8a6a52;';
    return el;
  };

  const msgEl = document.createElement('div');
  msgEl.style.cssText = 'font-size:11px;min-height:14px;margin-top:8px;color:#b05a6a;';
  const say = (t: string): void => {
    msgEl.textContent = t;
  };

  // --- export ---
  const codeArea = document.createElement('textarea');
  codeArea.readOnly = true;
  codeArea.value = encodeSave(getSave());
  codeArea.style.cssText =
    'width:100%;box-sizing:border-box;height:64px;resize:none;border:2px solid #e0cdb8;' +
    'border-radius:6px;background:#fffdf8;color:#5a4032;font-family:monospace;font-size:10px;padding:6px;';

  const copyRow = document.createElement('div');
  copyRow.style.cssText = 'display:flex;gap:8px;margin-top:6px;align-items:center;';
  const copyBtn = document.createElement('button');
  copyBtn.textContent = 'Copy code';
  copyBtn.style.cssText = btnStyle;
  copyBtn.onclick = () => {
    codeArea.select();
    const done = (): void => say('Copied! Keep it safe — it holds your whole dog. 🐕');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(codeArea.value).then(done, () => {
        document.execCommand('copy');
        done();
      });
    } else {
      document.execCommand('copy');
      done();
    }
  };
  const refreshBtn = document.createElement('button');
  refreshBtn.textContent = '↻ Refresh';
  refreshBtn.style.cssText = btnStyle + 'background:#b98d5f;';
  refreshBtn.title = 'Regenerate the code from the current save';
  refreshBtn.onclick = () => {
    codeArea.value = encodeSave(getSave());
    say('Code refreshed with the latest save.');
  };
  copyRow.append(copyBtn, refreshBtn);

  // --- import ---
  const importArea = document.createElement('textarea');
  importArea.placeholder = 'Paste a CRUM1.… code here';
  importArea.style.cssText =
    'width:100%;box-sizing:border-box;height:40px;resize:none;border:2px solid #e0cdb8;' +
    'border-radius:6px;background:#fffdf8;color:#5a4032;font-family:monospace;font-size:10px;padding:6px;';

  const loadBtn = document.createElement('button');
  loadBtn.textContent = 'Load this dog';
  loadBtn.style.cssText = btnStyle + 'margin-top:6px;';
  loadBtn.onclick = () => {
    const save = decodeSave(importArea.value);
    if (!save) {
      say('Hmm, that code doesn’t look right — any characters missing?');
      return;
    }
    // Swap the live in-memory save FIRST: the scene's autosave/visibility
    // handlers would otherwise overwrite the import with the old dog.
    Object.assign(getSave(), save);
    writeSave(getSave());
    say(`Welcome, ${save.name}! Waking the dog up…`);
    window.setTimeout(() => window.location.reload(), 800);
  };

  const closeBtn = document.createElement('button');
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText = btnStyle + 'background:#5a4032;margin-top:12px;width:100%;';
  closeBtn.onclick = () => panel.remove();

  card.append(
    title,
    mk('Take Crumpet with you — copy this code:'),
    codeArea,
    copyRow,
    mk('Already have a code? Paste it here:'),
    importArea,
    loadBtn,
    msgEl,
    closeBtn,
  );
  panel.appendChild(card);
  // tapping the dim backdrop closes too
  panel.addEventListener('pointerdown', (e) => {
    if (e.target === panel) panel.remove();
  });
  document.body.appendChild(panel);
}