// Runs on AI chat sites whose links can't carry a question (Gemini, Claude).
//
// How it works
//   1. You search from the new tab. Before opening the site, the new tab saves your question in
//      chrome.storage.local as { host, text, at }.
//   2. This script loads on that site, picks the question up (only if it's for this site and less
//      than a minute old), and deletes it so it's used exactly once.
//   3. It waits for the site's message box to appear, types the question in the way a person would
//      (so the site's editor notices), then presses Send.
// Nothing is sent anywhere else: the question goes from your new tab straight into the site's box.
(() => {
  if (window.__htPromptFill) return;
  window.__htPromptFill = true;

  const KEY = 'ht:prompt';
  const MAX_AGE = 60 * 1000;

  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };

  // Each site's message box and send button. The generic ones at the end are fallbacks
  // in case a site renames its classes.
  const EDITORS = [
    'rich-textarea .ql-editor[contenteditable="true"]',          // Gemini
    'div.ProseMirror[contenteditable="true"]',                    // Claude
    '#prompt-textarea[contenteditable="true"]', 'textarea#prompt-textarea', // ChatGPT
    'div[contenteditable="true"][role="textbox"]',
    'div[contenteditable="true"]',
    'textarea',
  ];
  const SENDS = [
    'button[aria-label="Send message" i]',
    'button[aria-label*="send" i]',
    'button[data-testid="send-button"]',
    'button[type="submit"]',
  ];

  const visible = (el) => !!el && el.getClientRects().length > 0 && !el.closest('[hidden],[aria-hidden="true"]');
  const findFirst = (sels) => { for (const s of sels) for (const el of document.querySelectorAll(s)) if (visible(el)) return el; return null; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, timeout) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(150); }
    return null;
  }
  const textOf = (el) => (el.isContentEditable ? el.innerText : el.value) || '';

  function insert(editor, text) {
    editor.focus();
    if (editor.isContentEditable) {
      // Put the caret at the end, then insert like typing: rich editors (Quill, ProseMirror)
      // listen for these input events and update their own state from them.
      const sel = getSelection();
      sel.selectAllChildren(editor);
      sel.collapseToEnd();
      document.execCommand('insertText', false, text);
      if (!textOf(editor).includes(text.slice(0, 40))) {
        // Some editors ignore execCommand: a paste works for them.
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      }
    } else {
      // Plain <textarea> in a React app: set the value through the native setter so React sees it.
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      set.call(editor, text);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return textOf(editor).includes(text.slice(0, 40));
  }

  async function fill(text) {
    const editor = await waitFor(() => findFirst(EDITORS), 20000);
    if (!editor) return false;
    await sleep(300); // let the site finish wiring up its editor
    if (!insert(editor, text)) return false;
    const send = await waitFor(() => {
      const b = findFirst(SENDS);
      return b && !b.disabled && b.getAttribute('aria-disabled') !== 'true' ? b : null;
    }, 5000);
    if (send) send.click();
    else editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    return true;
  }

  async function run() {
    if (!alive()) return;
    let p;
    try { p = (await chrome.storage.local.get(KEY))[KEY]; } catch { return; }
    if (!p || !p.text || Date.now() - p.at > MAX_AGE) return;
    const host = location.hostname;
    if (!(host === p.host || host.endsWith('.' + p.host))) return;
    // Claim it first, so a second tab or a reload can't send it twice.
    try { await chrome.storage.local.remove(KEY); } catch { /* fine */ }
    const ok = await fill(p.text);
    // Couldn't find the box (e.g. you were asked to sign in first)? Put it back for a minute,
    // so it goes through once you land on the chat page.
    if (!ok && Date.now() - p.at < MAX_AGE) { try { await chrome.storage.local.set({ [KEY]: p }); } catch { /* fine */ } }
  }

  run();
  // Single-page sites: after signing in you may land on the chat without a full page load.
  let last = location.href;
  setInterval(() => { if (location.href !== last) { last = location.href; run(); } }, 1000);
})();
