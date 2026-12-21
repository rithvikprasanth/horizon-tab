// Saved tabs: keep the tabs open in this window as a group, and reopen them all later in one click.
// Only web pages are kept (not settings or extension pages). Groups are part of your setup, so backups have them.

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h17v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 8.5v-3a2 2 0 0 1 2-2h4l2 2.5M12.5 8.5V6h6a2 2 0 0 1 2 2"/></svg>';
const icon = (url) => `/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`; // Chrome's own copy, nothing sent out
const host = (url) => new URL(url).hostname.replace(/^www\./, '');

export const tabsWidgets = {
  tabgroups: {
    name: 'Saved tabs',
    description: 'Save the tabs open in this window as a group, and reopen them all in one click.',
    icon: ICON,
    hideName: true,
    size: '2x4',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ groups: [] }),
    mount(body, w, api) {
      const d = w.data;
      body.innerHTML = `
        <div class="tg">
          <div class="tg-head"><b>Saved tabs</b><button type="button" class="tg-save" aria-label="Save open tabs" title="Save the tabs open in this window">+<span> Save open tabs</span></button></div>
          <ul class="tg-list" aria-label="Saved tab groups"></ul>
          <p class="tg-empty" role="status"></p>
        </div>`;
      const list = body.querySelector('.tg-list'), empty = body.querySelector('.tg-empty'), saveBtn = body.querySelector('.tg-save');

      function draw(message = '') {
        const groups = d.groups || [];
        empty.textContent = message || (groups.length ? '' : 'Save the tabs open in this window to come back to them later.');
        empty.hidden = !empty.textContent;
        list.replaceChildren(...groups.map((g) => {
          const li = document.createElement('li');
          li.className = 'tg-row';
          li.innerHTML = '<button type="button" class="tg-open"><span class="tg-icons" aria-hidden="true"></span><span class="tg-text"><b></b><small></small></span></button><button type="button" class="tg-del">×</button>';
          const open = li.querySelector('.tg-open');
          li.querySelector('b').textContent = g.name;
          li.querySelector('small').textContent = `${g.tabs.length} tab${g.tabs.length === 1 ? '' : 's'} · ${[...new Set(g.tabs.map((t) => host(t.url)))].slice(0, 3).join(', ')}`;
          open.title = g.tabs.map((t) => t.title || t.url).join('\n');
          open.setAttribute('aria-label', `Open ${g.tabs.length} tabs: ${g.name}`);
          li.querySelector('.tg-icons').innerHTML = g.tabs.slice(0, 3).map((t) => `<img src="${icon(t.url)}" alt="" width="16" height="16">`).join('');
          open.addEventListener('click', () => chrome.windows.create({ url: g.tabs.map((t) => t.url), focused: true }));
          const del = li.querySelector('.tg-del');
          del.setAttribute('aria-label', `Remove ${g.name}`);
          del.addEventListener('click', () => {
            const at = d.groups.indexOf(g);
            d.groups.splice(at, 1); api.save(); draw();
            api.undo('Group removed', (now) => now.groups.splice(at, 0, g));
          });
          return li;
        }));
      }

      saveBtn.addEventListener('click', async () => {
        const open = await chrome.tabs.query({ currentWindow: true });
        const tabs = open.filter((t) => /^https?:/.test(t.url)).map((t) => ({ url: t.url, title: (t.title || '').slice(0, 200) }));
        if (!tabs.length) return draw('No web pages are open in this window.');
        const at = new Date();
        const name = `${host(tabs[0].url)}${tabs.length > 1 ? ` and ${tabs.length - 1} more` : ''}`;
        (d.groups = d.groups || []).unshift({ id: crypto.randomUUID(), name, at: at.getTime(), tabs });
        api.save();
        draw();
        // Closing them is your choice: the setting is off unless you turn it on.
        if (d.closeAfter) chrome.tabs.remove(open.filter((t) => /^https?:/.test(t.url) && !t.pinned).map((t) => t.id));
      });
      draw();
    },
    settings: (w) => [
      { label: 'Close tabs after saving', hint: 'Pinned tabs stay open', get: () => !!w.data.closeAfter, set: (v) => { w.data.closeAfter = v; } },
      { actions: [{ label: 'Remove all…', danger: true, disabled: () => !w.data.groups?.length, run: () => { w.data.groups = []; } }] },
    ],
  },
};
