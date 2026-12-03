/* Lineage Explorer console. Plain JS, no build step. Reads prompts/prompts.json and data/. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('lx:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('lx:' + k, JSON.stringify(v)); } catch {} }
  };
  const state = { P: null, people: [], sources: [], photos: [], albums: [], artifacts: [], books: [], index: null, leads: {}, inputs: store.get('inputs', {}), custom: { edits: {}, added: {}, skills: [] }, S: null, skills: [], C: null, status: {}, skillStatus: { git: false, skills: {} }, connStatus: {} };
  const TOKEN = ($('meta[name="lx-token"]') || {}).content || '';
  /* Calls to serve.py's /api/: every one carries this page's token (and POSTs are JSON), or the server refuses it. */
  async function api(path, body) {
    const opt = body === undefined ? { cache: 'no-store', headers: { 'X-LX-Token': TOKEN } }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-LX-Token': TOKEN }, body: JSON.stringify(body) };
    try { const r = await fetch(path, opt); let data = {}; try { data = await r.json(); } catch {} return { ok: r.ok, status: r.status, data }; }
    catch { return { ok: false, status: 0, data: { error: 'Couldn\'t reach the console: is python3 serve.py running?' } }; }
  }

  async function getJSON(url) { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } }
  async function getText(url) { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.text() : null; } catch { return null; } }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    toast('Copied. Paste it into Claude Code.');
  }
  const local = p => '/files?path=' + encodeURIComponent(p);
  const dataHref = p => (p && p.startsWith('data/')) ? '/' + p : (p ? local(p) : '');
  const years = p => {
    const y = d => (d && d.date ? String(d.date).slice(0, 4) : '');
    const b = y(p.born), d = y(p.died);
    return b || d ? `${b || '?'}–${p.living ? '' : (d || '?')}` : '';
  };
  const personById = id => state.people.find(p => p.id === id);
  const sourceById = id => state.sources.find(s => s.id === id);
  const photoById = id => state.photos.find(p => p.id === id);
  const artifactById = id => state.artifacts.find(a => a.id === id);
  const photoSrc = ph => ph ? dataHref(ph.path || (artifactById(ph.artifact) || {}).path) : '';
  const portraitOf = (p, cls = 'portrait') => { const src = p.portrait ? photoSrc(photoById(p.portrait)) : ''; return src ? `<img class="${cls}" src="${esc(src)}" alt="">` : ''; };
  const personLink = id => { const p = personById(id); return `<a href="#/relatives/${encodeURIComponent(id)}">${esc(p ? p.name : id)}</a>`; };
  const sourceLink = id => sourceById(id) ? `<a href="#/sources/${encodeURIComponent(id)}">${esc(id)}</a>` : esc(id || '');

  /* A small, safe Markdown renderer for Familypedia pages and stories. */
  function md(src) {
    const inline = s => esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_, a, u) => `<img src="${esc(dataHref(u))}" alt="${a}">`)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${/^(https?:|#|\/)/.test(u) ? u : dataHref(u)}">${t}</a>`)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<i>$2</i>').replace(/\[\^(\w+)\]/g, '<sup>$1</sup>');
    const out = []; let list = null;
    for (const raw of src.split('\n')) {
      const l = raw.trimEnd();
      if (/^\s*[-*] /.test(l)) { if (!list) { list = []; } list.push(`<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`); continue; }
      if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
      if (!l.trim() || /^---/.test(l)) continue;
      const h = l.match(/^(#{1,4})\s+(.*)/);
      if (h) out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`);
      else out.push(`<p>${inline(l)}</p>`);
    }
    if (list) out.push(`<ul>${list.join('')}</ul>`);
    return out.join('');
  }

  /* ---------- data ---------- */
  async function loadData() {
    const [P, index, rel, src, ph, art, bk] = await Promise.all(['/prompts/prompts.json', '/data/index.json', '/data/relatives.json', '/data/sources.json', '/data/photos.json', '/data/artifacts.json', '/data/books.json'].map(getJSON));
    state.P = P; state.index = index;
    const [custom, S, C, st] = await Promise.all([getJSON('/prompts/custom.json'), getJSON('/prompts/skills.json'), getJSON('/prompts/connections.json'), api('/api/status')]);
    state.custom = { edits: (custom && custom.edits) || {}, added: (custom && custom.added) || {}, skills: (custom && custom.skills) || [] };
    state.S = S; state.C = C; state.status = st.ok ? st.data : {};
    state.skills = [...((S && S.skills) || []), ...state.custom.skills.map(k => ({ ...k, mine: true }))];
    if (state.status.run && state.status.run.running && !live) { live = { name: state.status.run.name, id: state.status.run.id }; pollRun(); }
    state.people = ((rel && rel.people) || []).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    state.sources = (src && src.sources) || [];
    state.tree = (src && src.tree) || [];
    state.photos = (ph && ph.photos) || []; state.albums = (ph && ph.albums) || [];
    state.artifacts = (art && art.artifacts) || [];
    state.books = (bk && bk.books) || [];
    const n = state.people.length, m = state.sources.length;
    $('#datastatus').textContent = n || m ? [[n,'relative'],[m,'source'],[state.photos.length,'photo']].map(([k,w])=>`${k} ${w}${k===1?'':'s'}`).join(' · ') : 'Not set up yet: start with Step 1';
  }
  async function leadsFor(id) {
    if (!(id in state.leads)) state.leads[id] = await getJSON(`/data/leads/${encodeURIComponent(id)}.json`);
    return state.leads[id];
  }

  /* ---------- steps page ---------- */
  function fill(text, inputs, html) {
    return text.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      const val = (state.inputs[k] || '').trim();
      const def = (inputs.find(i => i.key === k) || {}).empty || k;
      if (html) return val ? `<span class="filled">${esc(val)}</span>` : `<mark>${esc(def)}</mark>`;
      return val || def;
    });
  }
  const withRules = t => (store.get('rules', true) && state.P.ground_rules) ? t + '\n\n' + state.P.ground_rules : t;
  const stepById = sid => state.P.steps.find(x => x.id === sid);
  // Followups: the built-in ones, then the user's own (saved in prompts/custom.json).
  const followupsOf = s => [...(s.followups || []), ...((state.custom.added || {})[s.id] || []).map(f => ({ ...f, mine: true }))];
  function original(key) {
    const [sid, fid] = key.split('/'); const s = stepById(sid);
    if (!fid) return s.prompt;
    const f = (s.followups || []).find(x => x.id === fid); return f ? f.text : null;
  }
  function rawText(key) {
    const [sid, fid] = key.split('/');
    if (fid) { const mine = ((state.custom.added || {})[sid] || []).find(x => x.id === fid); if (mine) return mine.text; }
    const e = (state.custom.edits || {})[key];
    return e != null ? e : original(key);
  }
  const textFor = key => fill(rawText(key), stepById(key.split('/')[0]).inputs);
  async function saveCustom(msg) {
    try {
      const r = await api('/api/custom', { edits: state.custom.edits, added: state.custom.added });
      if (!r.ok) throw new Error(r.status);
      toast(msg || 'Saved.');
    } catch { toast('Couldn\'t save: is python3 serve.py running?'); }
  }
  function rerender() { const y = window.scrollY; renderSteps(); window.scrollTo(0, y); }

  function renderSteps(focus) {
    const P = state.P;
    if (!P) { app.innerHTML = '<p class="empty">Couldn\'t load prompts/prompts.json. Start the console with: python3 serve.py</p>'; return; }
    const done = new Set(store.get('done', []));
    const next = P.steps.find(s => !done.has(s.id));
    const names = state.people.map(p => `<option value="${esc(p.name)}">${esc(years(p))}</option>`).join('');
    app.innerHTML = `
      <section class="hero">
        <div class="kicker">Prompt index</div>
        <h2>${esc(P.title)}</h2>
        <p class="lede">${esc(P.assumption)}</p>
        <p class="lede tip">Click any prompt to copy it, or press <b>Edit</b> to change it in place. Your edits and your own prompts are saved on this computer, in prompts/custom.json.</p>
      </section>
      <section class="card">
        <div class="row"><h4>Your progress</h4><span class="spacer"></span><span class="progress">${done.size} of ${P.steps.length} steps done</span></div>
        <div class="bar"><i style="width:${100 * done.size / P.steps.length}%"></i></div>
        <ol class="overview">${P.steps.map(s => `<li class="${done.has(s.id) ? 'is-done' : s === next ? 'is-next' : ''}"><a href="#/steps/${s.id}"><b>${s.number}</b> ${esc(s.name)}</a></li>`).join('')}</ol>
        <label class="rulesbox"><input type="checkbox" id="rules" ${store.get('rules', true) ? 'checked' : ''}> Add the ground rules to every prompt I copy</label>
        <details class="rules"><summary>Read the ground rules</summary><pre>${esc(P.ground_rules)}</pre></details>
      </section>
      <datalist id="relative-names">${names}</datalist>
      ${P.steps.map(s => renderStep(s, done.has(s.id), s === next)).join('')}
    `;
    $('#rules').addEventListener('change', e => store.set('rules', e.target.checked));
    app.querySelectorAll('[data-done]').forEach(cb => cb.addEventListener('change', () => {
      const set = new Set(store.get('done', []));
      cb.checked ? set.add(cb.dataset.done) : set.delete(cb.dataset.done);
      store.set('done', [...set]); rerender();
    }));
    app.querySelectorAll('[data-input]').forEach(inp => inp.addEventListener('input', () => {
      state.inputs[inp.dataset.input] = inp.value; store.set('inputs', state.inputs);
      app.querySelectorAll(`[data-input="${inp.dataset.input}"]`).forEach(o => { if (o !== inp) o.value = inp.value; });
      refreshPreviews();
    }));
    app.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => copy(withRules(textFor(b.dataset.copy)))));
    app.querySelectorAll('.ptext').forEach(pre => pre.addEventListener('click', () => {
      if (window.getSelection && String(window.getSelection()).length) return; // let people select text
      copy(withRules(textFor(pre.dataset.preview)));
    }));
    app.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => {
      const body = document.getElementById('body-' + b.dataset.show.replace('/', '-')); body.classList.toggle('hidden');
      b.textContent = body.classList.contains('hidden') ? 'Show prompt' : 'Hide prompt';
    }));
    app.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEditor(b.dataset.edit)));
    app.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => openAdd(b.dataset.add)));
    P.steps.forEach(checkOutputs);
    if (focus) { const el = document.getElementById('step-' + focus); if (el) el.scrollIntoView(); }
  }

  // One prompt: its buttons, its (filled) text, and an in-place editor.
  function promptBlock(key, s, opts = {}) {
    const dom = key.replace('/', '-');
    const edited = !opts.mine && (state.custom.edits || {})[key] != null;
    return `
      <div class="actions">
        ${opts.main ? `<button class="btn go big" data-copy="${key}">${esc(s.button || 'Copy prompt')}: copy the prompt</button>`
                    : `<button class="btn sm ghost" data-copy="${key}">Copy</button>`}
        <button class="btn ${opts.main ? '' : 'sm '}ghost" data-edit="${key}">Edit</button>
        <button class="btn ${opts.main ? '' : 'sm '}ghost" data-show="${key}">Show prompt</button>
        ${edited ? '<span class="pill warn">edited</span>' : ''}${opts.mine ? '<span class="pill">your prompt</span>' : ''}
        ${opts.main ? `<span class="spacer"></span><label class="donebox"><input type="checkbox" data-done="${s.id}" ${opts.done ? 'checked' : ''}> Step ${s.number} done</label>` : ''}
      </div>
      <div class="body hidden" id="body-${dom}">
        <pre class="ptext" data-preview="${key}" title="Click to copy">${fill(esc(rawText(key)), s.inputs, true)}</pre>
      </div>
      <div class="editor hidden" id="edit-${dom}"></div>`;
  }
  function renderStep(s, isDone, isNext) {
    const inputs = s.inputs.map(i => `
      <div><label for="in-${s.id}-${i.key}">${esc(i.label)}</label>
      <input type="text" id="in-${s.id}-${i.key}" data-input="${i.key}" value="${esc(state.inputs[i.key] || '')}" placeholder="${esc(i.placeholder || '')}" ${i.autocomplete ? 'list="relative-names" autocomplete="off"' : ''}></div>`).join('');
    const follow = followupsOf(s).map(f => `
      <div class="followup"><div class="ft">Then: ${esc(f.title)}</div>${promptBlock(`${s.id}/${f.id}`, s, { mine: f.mine })}</div>`).join('');
    return `
      <section class="step card ${isDone ? 'is-done' : ''} ${isNext ? 'is-next' : ''}" id="step-${s.id}">
        <div class="stephead">
          <div class="num">${isDone ? '✓' : s.number}</div>
          <div class="grow"><div class="kicker">Step ${s.number}${isNext ? ' · next up' : isDone ? ' · done' : ''}</div><h3>${esc(s.name)}</h3><p>${esc(s.summary)}</p></div>
        </div>
        ${stepChips(s)}
        ${inputs ? `<div class="inputs">${inputs}</div>` : ''}
        ${promptBlock(s.id, s, { main: true, done: isDone })}
        ${(s.outputs || []).length ? `<div class="outputs"><div class="ot">What this step creates</div><ul id="out-${s.id}">${s.outputs.map(o => `<li><span class="pill" data-out="${esc(o.path)}">checking</span> <span class="oname">${esc(o.label)}</span> <code>${esc(o.path)}</code></li>`).join('')}</ul></div>` : ''}
        ${follow}
        <div class="addrow"><button class="btn sm ghost" data-add="${s.id}">+ Add your own prompt to this step</button><div class="editor hidden" id="add-${s.id}"></div></div>
      </section>`;
  }

  // "Uses skills" and "Needs" chips on a step card, linking to the Skills and Connections tabs.
  function stepChips(s) {
    const uses = state.skills.filter(k => (k.steps || []).includes(s.id));
    const needs = ((state.C && state.C.connections) || []).filter(c => (c.steps || []).includes(s.id));
    if (!uses.length && !needs.length) return '';
    return `<div class="chips">${uses.length ? `<span class="ct">Uses skills:</span>${uses.map(k => `<a class="chip" href="#/skills/${esc(k.id)}">${esc(k.name)}</a>`).join('')}` : ''}
      ${needs.length ? `<span class="ct">Needs:</span>${needs.map(c => `<a class="chip need" href="#/connections/${esc(c.id)}">${esc(c.short || c.name)}</a>`).join('')}` : ''}</div>`;
  }

  function openEditor(key) {
    const dom = key.replace('/', '-');
    const box = document.getElementById('edit-' + dom);
    const [sid, fid] = key.split('/');
    const mine = fid && ((state.custom.added || {})[sid] || []).find(x => x.id === fid);
    const edited = !mine && (state.custom.edits || {})[key] != null;
    box.innerHTML = `
      ${mine ? `<label>Title</label><input type="text" class="ed-title" value="${esc(mine.title)}">` : ''}
      <label>Prompt <span class="hint">({{relative}}, {{folders}} and the step's other boxes are filled in when you copy)</span></label>
      <textarea class="ed-text" rows="14">${esc(rawText(key))}</textarea>
      <div class="row" style="margin-top:10px">
        <button class="btn go sm" data-save>Save</button>
        <button class="btn ghost sm" data-cancel>Cancel</button>
        <span class="spacer"></span>
        ${edited ? '<button class="btn ghost sm" data-reset>Reset to original</button>' : ''}
        ${mine ? '<button class="btn ghost sm" data-delete>Delete this prompt</button>' : ''}
      </div>`;
    box.classList.remove('hidden');
    const ta = box.querySelector('.ed-text'); ta.focus();
    box.querySelector('[data-cancel]').onclick = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    box.querySelector('[data-save]').onclick = async () => {
      const text = ta.value.trim();
      if (!text) { toast('A prompt can\'t be empty.'); return; }
      if (mine) { mine.text = text; const t = box.querySelector('.ed-title').value.trim(); if (t) mine.title = t; }
      else if (text === original(key)) delete state.custom.edits[key];
      else state.custom.edits[key] = text;
      await saveCustom('Saved. The prompt is updated.'); rerender();
    };
    const reset = box.querySelector('[data-reset]');
    if (reset) reset.onclick = async () => { delete state.custom.edits[key]; await saveCustom('Back to the original prompt.'); rerender(); };
    const del = box.querySelector('[data-delete]');
    if (del) del.onclick = async () => {
      state.custom.added[sid] = state.custom.added[sid].filter(x => x.id !== fid);
      await saveCustom('Deleted.'); rerender();
    };
  }
  function openAdd(sid) {
    const box = document.getElementById('add-' + sid);
    box.innerHTML = `
      <label>Title</label><input type="text" class="ed-title" placeholder="What this prompt does">
      <label style="margin-top:10px">Prompt <span class="hint">(paste your own giga prompt; you can use {{relative}} and this step's other boxes)</span></label>
      <textarea class="ed-text" rows="12" placeholder="Paste or write your prompt here"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn go sm" data-save>Add prompt</button><button class="btn ghost sm" data-cancel>Cancel</button></div>`;
    box.classList.remove('hidden');
    box.querySelector('.ed-title').focus();
    box.querySelector('[data-cancel]').onclick = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    box.querySelector('[data-save]').onclick = async () => {
      const title = box.querySelector('.ed-title').value.trim(), text = box.querySelector('.ed-text').value.trim();
      if (!title || !text) { toast('Give it a title and a prompt.'); return; }
      state.custom.added[sid] = state.custom.added[sid] || [];
      state.custom.added[sid].push({ id: 'my-' + Date.now().toString(36), title, text });
      await saveCustom('Added to this step.'); rerender();
    };
  }
  async function checkOutputs(s) {
    for (const o of (s.outputs || [])) {
      const res = await getJSON('/' + o.path.replace(/\/$/, ''));
      const pills = app.querySelectorAll(`#out-${s.id} [data-out="${CSS.escape(o.path)}"]`);
      let label = 'not yet', cls = 'pill', href = '';
      if (res) {
        const n = res.files ? res.files.length : ['people', 'sources', 'artifacts', 'photos', 'books', 'requests', 'leads', 'links'].map(k => Array.isArray(res[k]) ? res[k].length : null).find(x => x !== null);
        label = n === undefined || n === null ? 'ready' : `${n} ${n === 1 ? 'item' : 'items'}`; cls = 'pill ok'; href = '/' + o.path;
      } else if (o.path.endsWith('.ged')) {
        const t = await getText('/' + o.path); if (t) { label = 'ready'; cls = 'pill ok'; href = '/' + o.path; }
      }
      pills.forEach(p => {
        p.className = cls; p.textContent = label;
        const name = p.parentElement.querySelector('.oname');
        if (href && name && !name.querySelector('a')) name.innerHTML = `<a href="${esc(href)}" target="_blank" rel="noopener">${name.textContent}</a>`;
      });
    }
  }
  function refreshPreviews() {
    app.querySelectorAll('[data-preview]').forEach(pre => {
      const key = pre.dataset.preview;
      pre.innerHTML = fill(esc(rawText(key)), stepById(key.split('/')[0]).inputs, true);
    });
  }

  /* ---------- relatives ---------- */
  function notYet(what, step) {
    return `<div class="card"><p class="empty">Nothing here yet. ${what}</p><a class="btn go" href="#/steps/${step}">Go to that step</a></div>`;
  }
  function renderRelatives() {
    app.innerHTML = `<div class="kicker">Relatives</div><h2>Your relatives index</h2>
      <p class="lede">Everyone found in your material, with their dates, sources, Familypedia page and open leads.</p>`;
    if (!state.people.length) { app.insertAdjacentHTML('beforeend', notYet('Step 2 builds this list from your files.', 'scan')); return; }
    app.insertAdjacentHTML('beforeend', `
      <div class="tools"><input type="search" id="aq" placeholder="Search names, places, relations" value="${esc(store.get('aq', ''))}">
      <select id="af"><option value="">Everyone</option><option value="direct">Direct line</option><option value="nosrc">No source yet</option><option value="living">Possibly living</option></select></div>
      <div class="people" id="people"></div>`);
    const draw = () => {
      const term = $('#aq').value.toLowerCase(), f = $('#af').value;
      store.set('aq', $('#aq').value);
      const list = state.people.filter(p => {
        const hay = [p.name, ...(p.aka || []), p.relation, p.branch, p.born && p.born.place, p.died && p.died.place].join(' ').toLowerCase();
        if (term && !hay.includes(term)) return false;
        if (f === 'direct' && !/(parent|father|mother)/i.test(p.relation || '')) return false;
        if (f === 'nosrc' && (p.sources || []).length) return false;
        if (f === 'living' && !p.living) return false;
        return true;
      });
      $('#people').innerHTML = list.map(p => `
        <a class="person" href="#/relatives/${encodeURIComponent(p.id)}">${portraitOf(p)}
          <div><div class="nm">${esc(p.name)}</div><div class="dt">${esc(years(p))}${p.born && p.born.place ? ' · ' + esc(p.born.place) : ''}</div>
          <div class="meta">${p.relation ? `<span class="pill">${esc(p.relation)}</span>` : ''}${p.living ? '<span class="pill warn">possibly living</span>' : ''}
          <span class="pill ${(p.sources || []).length ? 'ok' : 'bad'}">${(p.sources || []).length} sources</span></div></div></a>`).join('') || '<p class="empty">Nobody matches.</p>';
    };
    $('#aq').addEventListener('input', draw); $('#af').addEventListener('change', draw); draw();
  }
  async function renderPerson(id) {
    const p = personById(id);
    if (!p) { app.innerHTML = `<a class="back" href="#/relatives">← Relatives</a><p class="empty">No one with the id “${esc(id)}”.</p>`; return; }
    const rel = (label, ids) => (ids && ids.length) ? `<div><b style="font-weight:500">${label}:</b> ${ids.map(personLink).join(', ')}</div>` : '';
    const [lf, page] = await Promise.all([leadsFor(id), getText(`/data/familypedia/${encodeURIComponent(id)}.md`)]);
    const leads = (lf && lf.leads) || [];
    const photos = state.photos.filter(ph => (ph.people || []).some(x => (x.person || x) === id));
    const statusPill = s => `<span class="pill ${s === 'done' ? 'ok' : s === 'dead' ? 'bad' : s === 'requested' ? 'warn' : ''}">${esc(s || 'open')}</span>`;
    app.innerHTML = `<a class="back" href="#/relatives">← Relatives</a>
      <div class="row" style="align-items:flex-start;gap:16px">${portraitOf(p, 'portrait lg')}
        <div><div class="kicker">${esc(p.relation || 'Relative')}${p.branch ? ' · ' + esc(p.branch) + ' line' : ''}</div><h2>${esc(p.name)}</h2>
        <p class="lede">${esc(years(p))}${(p.aka || []).length ? ' · also ' + p.aka.map(esc).join(', ') : ''}</p></div></div>
      ${p.summary ? `<p style="max-width:70ch">${esc(p.summary)}</p>` : ''}
      <div class="row" style="margin:14px 0 20px">
        <a class="btn go" href="#/steps/outreach" data-pick>Find what's missing for ${esc(p.name.split(' ')[0])}</a>
        ${leads.length ? '<button class="btn ghost" data-deepen>Copy “Broaden and deepen”</button>' : ''}
      </div>
      ${page ? `<div class="card wiki">${md(page)}</div>` : `<div class="card"><h4>Familypedia page</h4><p class="empty">Not written yet: Step 4 writes it.</p></div>`}
      <div class="card"><h4>Family</h4><div style="font-size:14.6px">${rel('Parents', p.parents) + rel('Spouses', p.spouses) + rel('Children', p.children) + rel('Siblings', p.siblings) || '<span class="empty">No relationships recorded yet.</span>'}</div></div>
      <div class="card"><h4>Facts</h4>${(p.facts || []).length ? `<div class="tablewrap"><table class="facts"><thead><tr><th>Fact</th><th>Date</th><th>Place</th><th>Source</th><th>Confidence</th></tr></thead><tbody>
        ${p.facts.map(f => `<tr><td>${esc(f.fact)}</td><td>${esc(f.date)}</td><td>${esc(f.place)}</td><td>${sourceLink(f.source)}</td><td>${f.confidence ? `<span class="pill ${f.confidence === 'confirmed' ? 'ok' : f.confidence === 'probable' ? 'warn' : ''}">${esc(f.confidence)}</span>` : ''}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">No facts yet.</p>'}</div>
      ${(p.conflicts || []).length ? `<div class="card"><h4>Conflicts</h4><ul>${p.conflicts.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      ${photos.length ? `<div class="card"><h4>Photos</h4><div class="gallery small">${photos.map(photoTile).join('')}</div></div>` : ''}
      <div class="card"><div class="row"><h4>Leads</h4><span class="spacer"></span>${lf ? `<span class="pill">depth ${esc(lf.depth || 1)}</span>` : ''}</div>
        ${leads.length ? `<div class="leads">${leads.map(l => `<div class="lead"><div class="row"><span class="t">${esc(l.title)}</span><span class="spacer"></span>${l.how ? `<span class="pill">${esc(l.how)}</span>` : ''}${statusPill(l.status)}</div>
          <div class="n">${esc(l.where || '')}${l.url ? ` · <a href="${esc(l.url)}" target="_blank" rel="noopener">link</a>` : ''}${l.cost ? ' · ' + esc(l.cost) : ''}</div>
          ${l.next_action ? `<div class="n"><b style="font-weight:500">Next:</b> ${esc(l.next_action)}</div>` : ''}</div>`).join('')}</div>`
        : '<p class="empty">No leads yet: Step 8 finds them.</p>'}</div>
      <div class="card"><h4>Sources</h4>${(p.sources || []).length ? `<ul>${p.sources.map(sid => { const s = sourceById(sid); return `<li>${sourceLink(sid)} ${s ? esc(s.title) : ''}</li>`; }).join('')}</ul>` : '<p class="empty">No sources linked.</p>'}</div>`;
    const pick = () => { state.inputs.relative = p.name; store.set('inputs', state.inputs); };
    $('[data-pick]').addEventListener('click', pick);
    const dp = $('[data-deepen]'); if (dp) dp.addEventListener('click', () => { pick(); copy(withRules(textFor('outreach/deepen'))); });
  }

  /* ---------- sources ---------- */
  function renderSources() {
    app.innerHTML = `<div class="kicker">Sources</div><h2>Your sources</h2>
      <p class="lede">Every record, labelled, dated and linked to the people in it; the original files (artifacts) behind them; and the books that mention the family.</p>`;
    if (!state.sources.length && !state.artifacts.length) { app.insertAdjacentHTML('beforeend', notYet('Step 2 fills the sources tree, the artifacts and the books.', 'scan')); return; }
    const types = [...new Set(state.sources.map(s => s.type).filter(Boolean))].sort();
    app.insertAdjacentHTML('beforeend', `
      <div class="subtabs"><a href="#/sources" class="on">Sources (${state.sources.length})</a><a href="#/sources/~artifacts">Artifacts (${state.artifacts.length})</a><a href="#/sources/~books">Books (${state.books.length})</a></div>
      <div class="tools"><input type="search" id="sq" placeholder="Search titles, people, places, labels" value="${esc(store.get('sq', ''))}">
      <select id="st"><option value="">All types</option>${types.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
      <div class="card tablewrap" style="padding:8px 12px"><table class="facts"><thead><tr><th>Id</th><th>Source</th><th>Type</th><th>Date</th><th>People</th><th>File</th></tr></thead><tbody id="srows"></tbody></table></div>`);
    const draw = () => {
      const term = $('#sq').value.toLowerCase(), t = $('#st').value;
      store.set('sq', $('#sq').value);
      const rows = state.sources.filter(s => {
        const hay = [s.id, s.title, s.summary, ...(s.labels || []), ...(s.places || []), ...(s.people || []).map(id => (personById(id) || {}).name || id)].join(' ').toLowerCase();
        return (!term || hay.includes(term)) && (!t || s.type === t);
      });
      $('#srows').innerHTML = rows.map(s => {
        const a = artifactById(s.artifact); const href = a ? (a.drive_url || dataHref(a.path)) : (s.url || '');
        return `<tr><td>${sourceLink(s.id)}</td><td>${esc(s.title)}${(s.labels || []).length ? `<div class="meta" style="margin-top:4px">${s.labels.map(l => `<span class="pill">${esc(l)}</span>`).join('')}</div>` : ''}</td>
          <td>${esc(s.type || '')}</td><td style="white-space:nowrap">${esc(s.date || '')}</td><td>${(s.people || []).map(personLink).join(', ')}</td>
          <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">Open</a>` : ''}</td></tr>`;
      }).join('') || '<tr><td colspan="6" class="empty">Nothing matches.</td></tr>';
    };
    $('#sq').addEventListener('input', draw); $('#st').addEventListener('change', draw); draw();
  }
  function renderArtifacts() {
    app.innerHTML = `<a class="back" href="#/sources">← Sources</a><div class="kicker">Artifacts</div><h2>Original files</h2>
      <p class="lede">The original material, exactly as it came in, kept by checksum in data/artifacts/ and on Drive.</p>
      <div class="card tablewrap" style="padding:8px 12px"><table class="facts"><thead><tr><th>Id</th><th>Original name</th><th>Type</th><th>Size</th><th>Sources</th><th>Open</th></tr></thead><tbody>
      ${state.artifacts.map(a => `<tr><td>${esc(a.id)}</td><td>${esc(a.name || a.original_path || '')}</td><td>${esc(a.type || '')}</td><td>${a.size ? Math.round(a.size / 1024) + ' KB' : ''}</td>
        <td>${(a.sources || []).map(sourceLink).join(', ')}</td><td>${a.path ? `<a href="${esc(dataHref(a.path))}" target="_blank" rel="noopener">File</a>` : ''}${a.drive_url ? ` · <a href="${esc(a.drive_url)}" target="_blank" rel="noopener">Drive</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No artifacts yet.</td></tr>'}
      </tbody></table></div>`;
  }
  function renderBooks() {
    app.innerHTML = `<a class="back" href="#/sources">← Sources</a><div class="kicker">Books</div><h2>Books that mention the family</h2>
      ${state.books.map(b => `<div class="card"><h4>${esc(b.title)}</h4><p class="sub">${esc([b.author, b.year].filter(Boolean).join(', '))}
        ${b.url ? ` · <a href="${esc(b.url)}" target="_blank" rel="noopener">online</a>` : ''}${b.artifact && artifactById(b.artifact) ? ` · <a href="${esc(dataHref(artifactById(b.artifact).path))}" target="_blank" rel="noopener">our copy</a>` : ''}</p>
        ${(b.mentions || []).length ? `<ul>${b.mentions.map(m => `<li>${personLink(m.person)}${m.pages ? ', pp. ' + esc(m.pages) : ''}${m.note ? ': ' + esc(m.note) : ''}</li>`).join('')}</ul>` : ''}</div>`).join('') || '<p class="empty">No books yet.</p>'}`;
  }
  async function renderSource(id) {
    if (id === '~artifacts') return renderArtifacts();
    if (id === '~books') return renderBooks();
    const s = sourceById(id);
    if (!s) { app.innerHTML = `<a class="back" href="#/sources">← Sources</a><p class="empty">No source “${esc(id)}”.</p>`; return; }
    const a = artifactById(s.artifact);
    const href = a ? (a.drive_url || dataHref(a.path)) : (s.url || '');
    const trans = s.transcription ? await getText('/' + s.transcription.replace(/^\/+/, '')) : null;
    const isImg = a && /\.(jpe?g|png|gif|webp|tiff?)$/i.test(a.path || '');
    app.innerHTML = `<a class="back" href="#/sources">← Sources</a>
      <div class="kicker">${esc(s.id)} · ${esc(s.type || 'source')}</div><h2>${esc(s.title)}</h2>
      <p class="lede">${esc([s.date, ...(s.places || [])].filter(Boolean).join(' · '))}</p>
      <div class="row" style="margin:14px 0 20px">${href ? `<a class="btn go" href="${esc(href)}" target="_blank" rel="noopener">Open the original</a>` : ''}</div>
      ${isImg ? `<img src="${esc(dataHref(a.path))}" alt="${esc(s.title)}" class="hero-img">` : ''}
      ${s.summary ? `<div class="card"><h4>Summary</h4><p style="margin:0">${esc(s.summary)}</p></div>` : ''}
      <div class="card"><h4>People in it</h4>${(s.people || []).length ? s.people.map(personLink).join(', ') : '<span class="empty">None linked.</span>'}</div>
      ${trans ? `<div class="card"><h4>Transcription</h4><pre class="trans">${esc(trans)}</pre></div>` : ''}`;
  }

  /* ---------- photos ---------- */
  function photoTile(ph) {
    const src = photoSrc(ph);
    return `<a class="tile" href="#/photos/${encodeURIComponent(ph.id)}">${src ? `<img src="${esc(src)}" alt="${esc(ph.caption || '')}" loading="lazy">` : ''}<span>${esc(ph.caption || ph.id)}</span></a>`;
  }
  function renderPhotos(id) {
    if (id) {
      const ph = photoById(id);
      if (!ph) { app.innerHTML = `<a class="back" href="#/photos">← Photos</a><p class="empty">No photo “${esc(id)}”.</p>`; return; }
      app.innerHTML = `<a class="back" href="#/photos">← Photos</a><div class="kicker">${esc(ph.kind || 'Photo')}${ph.date ? ' · ' + esc(ph.date) : ''}</div><h2>${esc(ph.caption || ph.id)}</h2>
        <img src="${esc(photoSrc(ph))}" alt="${esc(ph.caption || '')}" class="hero-img">
        <div class="card"><h4>Who is in it</h4>${(ph.people || []).length ? `<ul>${ph.people.map(x => `<li>${personLink(x.person || x)}${x.confidence ? ` <span class="pill">${esc(x.confidence)}</span>` : ''}${x.why ? ' ' + esc(x.why) : ''}</li>`).join('')}</ul>` : '<p class="empty">Not identified yet.</p>'}
        ${ph.place ? `<p><b style="font-weight:500">Place:</b> ${esc(ph.place)}</p>` : ''}${ph.needs_restoration ? '<p><span class="pill warn">needs restoration</span></p>' : ''}</div>`;
      return;
    }
    app.innerHTML = `<div class="kicker">Photos</div><h2>The family gallery</h2>
      <p class="lede">Every photograph, labelled with who, where and when, and grouped into albums.</p>`;
    if (!state.photos.length) { app.insertAdjacentHTML('beforeend', notYet('Step 5 gathers and labels the photos.', 'photos')); return; }
    const albums = state.albums.length ? state.albums : [{ name: 'All photos', photos: state.photos.map(p => p.id) }];
    app.insertAdjacentHTML('beforeend', albums.map(al => `<h3 class="album">${esc(al.name)}</h3><div class="gallery">${(al.photos || []).map(photoById).filter(Boolean).map(photoTile).join('')}</div>`).join(''));
  }

  /* ---------- runs: Run now starts `claude -p` through serve.py, and the log streams in under the card ---------- */
  let live = null; // { name, id, done }
  const runBox = id => document.querySelector(`[data-runbox="${CSS.escape(id)}"]`);
  function noClaude(box, prompt) {
    box.classList.remove('hidden');
    box.innerHTML = `<div class="note"><b>Run now needs the Claude Code CLI.</b> The <code>claude</code> command isn't on this computer's PATH.
      Install it (<a href="https://docs.claude.com/en/docs/claude-code/setup" target="_blank" rel="noopener">set-up guide</a>, or
      <code>npm install -g @anthropic-ai/claude-code</code>), then press Run now again. Meanwhile the prompt is copied: paste it into Claude Code.</div>`;
    copy(prompt);
  }
  async function runNow(id, prompt) {
    const box = runBox(id);
    if (!state.status.claude) { const st = await api('/api/status'); if (st.ok) state.status = st.data; }
    if (!state.status.claude) return noClaude(box, prompt);
    const r = await api('/api/run', { id, prompt });
    if (r.status === 424) { state.status.claude = false; return noClaude(box, prompt); }
    if (r.status === 409) { toast('Another run is still going. Stop it first.'); if (live) { const b = runBox(live.id); if (b) b.scrollIntoView({ block: 'center' }); } return; }
    if (!r.ok) { toast(r.data.error || 'Couldn\'t start the run.'); return; }
    live = { name: r.data.name, id, done: false };
    showRun(); pollRun();
  }
  function showRun(log) {
    if (!live) return;
    const box = runBox(live.id); if (!box) return;
    if (!box.querySelector('.runlog')) {
      box.innerHTML = `<div class="row"><b class="rt">Claude Code is working</b><span class="pill warn" data-runstate>running</span><span class="spacer"></span>
        <button class="btn sm ghost" data-stop>Stop</button></div>
        <pre class="runlog" aria-live="polite"></pre><div class="hint">Logged to data/runs/${esc(live.name)}</div>`;
      box.querySelector('[data-stop]').onclick = async () => { const r = await api('/api/run/stop', { name: live && live.name }); if (!r.ok) toast(r.data.error || 'Couldn\'t stop it.'); pollRun(true); };
    }
    box.classList.remove('hidden');
    if (log != null) {
      const pre = box.querySelector('.runlog'); const atEnd = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 30;
      pre.textContent = log; if (atEnd) pre.scrollTop = pre.scrollHeight;
    }
    if (live.done) {
      const pill = box.querySelector('[data-runstate]');
      pill.className = live.stopped ? 'pill bad' : 'pill ok'; pill.textContent = live.stopped ? 'stopped' : 'finished';
      box.querySelector('.rt').textContent = live.stopped ? 'Run stopped' : 'Run finished';
      const stop = box.querySelector('[data-stop]'); if (stop) stop.remove();
    }
  }
  async function pollRun(once) {
    if (!live || pollRun.busy) return;
    clearTimeout(pollRun.t);
    pollRun.busy = true;
    const r = await api('/api/runs/' + encodeURIComponent(live.name));
    pollRun.busy = false;
    if (r.ok) { live.done = r.data.done; live.stopped = r.data.stopped; showRun(r.data.log); }
    if (live && !live.done) pollRun.t = setTimeout(pollRun, 1000);
    else if (live && live.done && !once) loadData();
  }

  /* ---------- skills ---------- */
  const skillById = id => state.skills.find(k => k.id === id);
  const skillPrompt = k => withRules(fill(k.trigger || `Use the ${k.id} skill.`, k.inputs || []));
  async function refreshSkillStatus() {
    const [a, b] = await Promise.all([api('/api/skills'), api('/api/status')]);
    if (a.ok) state.skillStatus = a.data;
    if (b.ok) state.status = b.data;
  }
  function inputsHtml(prefix, inputs) {
    return (inputs || []).map(i => `
      <div><label for="in-${prefix}-${i.key}">${esc(i.label)}</label>
      <input type="text" id="in-${prefix}-${i.key}" data-input="${esc(i.key)}" value="${esc(state.inputs[i.key] || '')}" placeholder="${esc(i.placeholder || '')}" ${i.autocomplete ? 'list="relative-names" autocomplete="off"' : ''}></div>`).join('');
  }
  function bindInputs(onChange) {
    app.querySelectorAll('[data-input]').forEach(inp => inp.addEventListener('input', () => {
      state.inputs[inp.dataset.input] = inp.value; store.set('inputs', state.inputs);
      app.querySelectorAll(`[data-input="${inp.dataset.input}"]`).forEach(o => { if (o !== inp) o.value = inp.value; });
      onChange();
    }));
  }
  const rulesBox = () => `<label class="rulesbox"><input type="checkbox" id="rules" ${store.get('rules', true) ? 'checked' : ''}> Add the ground rules to every prompt I copy or run</label>`;
  const stepLabel = sid => { const s = state.P && stepById(sid); return s ? `${s.number} · ${s.name}` : sid; };

  function renderSkillCard(k) {
    const st = (state.skillStatus.skills || {})[k.id] || {};
    const steps = (k.steps || []).filter(sid => state.P && stepById(sid));
    return `
      <section class="card skill" id="skill-${esc(k.id)}">
        <div class="row skhead"><h3>${esc(k.name)}</h3>${k.mine ? '<span class="pill clay">your skill</span>' : ''}${st.edited ? '<span class="pill warn">edited</span>' : ''}
          <span class="spacer"></span><code class="slash" title="Or type this in Claude Code">/${esc(k.id)}</code></div>
        <p class="sksum">${esc(k.summary)}</p>
        ${k.when ? `<p class="skwhen"><b>Use it when:</b> ${esc(k.when)}</p>` : ''}
        ${steps.length ? `<div class="chips"><span class="ct">Used in:</span>${steps.map(sid => `<a class="chip" href="#/steps/${esc(sid)}">Step ${esc(stepLabel(sid))}</a>`).join('')}</div>` : ''}
        ${(k.inputs || []).length ? `<div class="inputs">${inputsHtml('sk-' + k.id, k.inputs)}</div>` : ''}
        <pre class="ptext trig" data-trig="${esc(k.id)}" title="Click to copy">${fill(esc(k.trigger || `Use the ${k.id} skill.`), k.inputs || [], true)}</pre>
        <div class="actions">
          <button class="btn go" data-use="${esc(k.id)}">Use skill</button>
          <button class="btn ghost" data-run="${esc(k.id)}">Run now</button>
          <button class="btn ghost" data-showskill="${esc(k.id)}">Show skill</button>
          <button class="btn ghost" data-editskill="${esc(k.id)}">Edit</button>
          <span class="hint">or type <code>/${esc(k.id)}</code> in Claude Code</span>
        </div>
        <div class="body hidden" id="sk-show-${esc(k.id)}"><pre class="skillmd"></pre></div>
        <div class="editor hidden" id="sk-edit-${esc(k.id)}"></div>
        <div class="runbox hidden" data-runbox="${esc(k.id)}"></div>
      </section>`;
  }
  async function renderSkills(focus) {
    const S = state.S;
    if (!S) { app.innerHTML = '<p class="empty">Couldn\'t load prompts/skills.json. Start the console with: python3 serve.py</p>'; return; }
    await refreshSkillStatus();
    const names = state.people.map(p => `<option value="${esc(p.name)}">${esc(years(p))}</option>`).join('');
    app.innerHTML = `
      <section class="hero">
        <div class="kicker">Skills</div>
        <h2>${esc(S.title)}</h2>
        <p class="lede">${esc(S.intro)}</p>
      </section>
      <section class="card">
        <ol class="overview">${state.skills.map(k => `<li><a href="#/skills/${esc(k.id)}">${esc(k.name)}</a></li>`).join('')}</ol>
        <p class="tip" style="margin:0 0 10px"><b>Use skill</b> copies a ready-made request to paste into Claude Code. <b>Run now</b> starts
          <code>claude -p</code> in this folder for you, with <code>--permission-mode acceptEdits</code> (it may edit files here without asking).
          ${state.status.claude ? '' : '<span class="pill warn">claude isn\'t installed: Run now will explain</span>'}</p>
        ${rulesBox()}
        <div class="addrow"><button class="btn sm ghost" data-newskill>+ New skill</button><div class="editor hidden" id="sk-new"></div></div>
      </section>
      <datalist id="relative-names">${names}</datalist>
      ${state.skills.map(renderSkillCard).join('')}`;
    $('#rules').addEventListener('change', e => store.set('rules', e.target.checked));
    bindInputs(() => app.querySelectorAll('[data-trig]').forEach(pre => { const k = skillById(pre.dataset.trig); pre.innerHTML = fill(esc(k.trigger || ''), k.inputs || [], true); }));
    app.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => copy(skillPrompt(skillById(b.dataset.use)))));
    app.querySelectorAll('[data-trig]').forEach(pre => pre.addEventListener('click', () => {
      if (window.getSelection && String(window.getSelection()).length) return;
      copy(skillPrompt(skillById(pre.dataset.trig)));
    }));
    app.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', () => runNow(b.dataset.run, skillPrompt(skillById(b.dataset.run)))));
    app.querySelectorAll('[data-showskill]').forEach(b => b.addEventListener('click', async () => {
      const body = document.getElementById('sk-show-' + b.dataset.showskill);
      if (body.classList.contains('hidden')) {
        const t = await getText(`/.claude/skills/${encodeURIComponent(b.dataset.showskill)}/SKILL.md`);
        body.querySelector('pre').textContent = t == null ? 'Couldn\'t read this skill\'s SKILL.md.' : t;
      }
      body.classList.toggle('hidden');
      b.textContent = body.classList.contains('hidden') ? 'Show skill' : 'Hide skill';
    }));
    app.querySelectorAll('[data-editskill]').forEach(b => b.addEventListener('click', () => openSkillEditor(b.dataset.editskill)));
    $('[data-newskill]').addEventListener('click', openNewSkill);
    if (live) { showRun(); pollRun(); }
    if (focus) { const el = document.getElementById('skill-' + focus); if (el) { el.classList.add('is-next'); el.scrollIntoView(); } }
  }
  function rerenderSkills(focus) { const y = window.scrollY; renderSkills(focus).then(() => { if (!focus) window.scrollTo(0, y); }); }

  async function openSkillEditor(id) {
    const box = document.getElementById('sk-edit-' + id);
    const k = skillById(id);
    const [text] = await Promise.all([getText(`/.claude/skills/${encodeURIComponent(id)}/SKILL.md`), refreshSkillStatus()]);
    if (text == null) { toast('Couldn\'t read this skill.'); return; }
    const st = (state.skillStatus.skills || {})[id] || {};
    const canReset = state.skillStatus.git && st.in_git;
    box.innerHTML = `
      <label>SKILL.md <span class="hint">(the real file in .claude/skills/${esc(id)}/; keep the --- name: and description: --- block at the top)</span></label>
      <textarea class="ed-text" rows="22" spellcheck="false">${esc(text)}</textarea>
      <div class="row" style="margin-top:10px">
        <button class="btn go sm" data-save>Save</button>
        <button class="btn ghost sm" data-cancel>Cancel</button>
        <span class="spacer"></span>
        ${canReset ? `<button class="btn ghost sm" data-reset ${st.edited ? '' : 'disabled title="Not edited"'}>Reset to original</button>` : ''}
        ${k && k.mine ? '<button class="btn ghost sm" data-delete>Delete this skill</button>' : ''}
      </div>`;
    box.classList.remove('hidden');
    const ta = box.querySelector('.ed-text'); ta.focus();
    box.querySelector('[data-cancel]').onclick = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    box.querySelector('[data-save]').onclick = async () => {
      const r = await api('/api/skill', { id, text: ta.value });
      if (!r.ok) { toast(r.data.error || 'Couldn\'t save.'); return; }
      toast('Saved. Claude Code will use the new instructions.'); rerenderSkills();
    };
    const reset = box.querySelector('[data-reset]');
    if (reset) reset.onclick = async () => {
      const r = await api('/api/skill/reset', { id });
      if (!r.ok) { toast(r.data.error || 'Couldn\'t reset.'); return; }
      toast('Back to the original skill.'); rerenderSkills();
    };
    const del = box.querySelector('[data-delete]');
    if (del) del.onclick = async () => {
      if (!confirm(`Delete the ${id} skill and its folder?`)) return;
      const r = await api('/api/skill/delete', { id });
      if (!r.ok) { toast(r.data.error || 'Couldn\'t delete.'); return; }
      await loadData(); toast('Deleted.'); location.hash = '#/skills'; rerenderSkills();
    };
  }
  function openNewSkill() {
    const box = $('#sk-new');
    box.innerHTML = `
      <label>Name</label><input type="text" class="ed-name" placeholder="Cemetery survey">
      <label style="margin-top:10px">Description <span class="hint">(what it does and when Claude should use it: Claude Code reads this to decide)</span></label>
      <input type="text" class="ed-desc" placeholder="Finds and records the graves of a relative's family. Use when the user asks about burials or cemeteries.">
      <label style="margin-top:10px">Instructions</label>
      <textarea class="ed-text" rows="12" placeholder="The steps, where the results go in data/, and the rules to follow"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn go sm" data-save>Create skill</button><button class="btn ghost sm" data-cancel>Cancel</button></div>`;
    box.classList.remove('hidden');
    box.querySelector('.ed-name').focus();
    box.querySelector('[data-cancel]').onclick = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    box.querySelector('[data-save]').onclick = async () => {
      const r = await api('/api/skill/new', { name: box.querySelector('.ed-name').value, description: box.querySelector('.ed-desc').value, instructions: box.querySelector('.ed-text').value });
      if (!r.ok) { toast(r.data.error || 'Couldn\'t create it.'); return; }
      await loadData(); toast(`Created .claude/skills/${r.data.id}/SKILL.md`);
      if (location.hash === '#/skills/' + r.data.id) renderSkills(r.data.id); else location.hash = '#/skills/' + r.data.id;
    };
  }

  /* ---------- connections ---------- */
  const STATUS_PILL = { connected: 'pill ok', 'not connected': 'pill bad', unknown: 'pill' };
  const connById = id => ((state.C && state.C.connections) || []).find(c => c.id === id);
  const connPrompt = c => withRules(c.prompt);
  function paintConn(id) {
    const st = state.connStatus[id]; const el = document.getElementById('conn-' + id); if (!el) return;
    const pill = el.querySelector('[data-cstatus]'), det = el.querySelector('[data-cdetail]');
    pill.className = st ? STATUS_PILL[st.status] || 'pill' : 'pill'; pill.textContent = st ? st.status : 'checking';
    det.textContent = st ? st.detail : '';
  }
  async function checkConnections(id) {
    if (id) { const el = document.getElementById('conn-' + id); if (el) { el.querySelector('[data-cstatus]').textContent = 'checking'; el.querySelector('[data-cstatus]').className = 'pill'; } }
    const r = await api('/api/connections/status' + (id ? '?id=' + encodeURIComponent(id) : ''));
    if (r.ok) Object.assign(state.connStatus, r.data);
    ((state.C && state.C.connections) || []).forEach(c => paintConn(c.id));
  }
  function renderConnections(focus) {
    const C = state.C;
    if (!C) { app.innerHTML = '<p class="empty">Couldn\'t load prompts/connections.json. Start the console with: python3 serve.py</p>'; return; }
    app.innerHTML = `
      <section class="hero">
        <div class="kicker">Connections</div>
        <h2>${esc(C.title)}</h2>
        <p class="lede">${esc(C.intro)}</p>
      </section>
      <section class="card">
        <ol class="overview">${C.connections.map(c => `<li><a href="#/connections/${esc(c.id)}">${esc(c.short || c.name)} <span class="pill" data-ov="${esc(c.id)}" style="float:right"></span></a></li>`).join('')}</ol>
        <p class="tip" style="margin:0 0 10px"><b>Connect</b> copies a prompt that walks you through it in Claude Code, one screen at a time; you sign in yourself.
          <b>Run now</b> starts it with <code>claude -p</code> (best for checks: a sign-in still needs you).</p>
        ${rulesBox()}
      </section>
      ${C.connections.map(c => `
      <section class="card conn" id="conn-${esc(c.id)}">
        <div class="row skhead"><h3>${esc(c.name)}</h3><span class="pill" data-cstatus>checking</span><span class="spacer"></span>
          <button class="btn sm ghost" data-recheck="${esc(c.id)}">Check again</button></div>
        <p class="sksum">${esc(c.summary)}</p>
        <p class="skwhen"><b>Why:</b> ${esc(c.why)}</p>
        <p class="cdetail" data-cdetail></p>
        ${(c.steps || []).length ? `<div class="chips"><span class="ct">Needed by:</span>${c.steps.map(sid => `<a class="chip" href="#/steps/${esc(sid)}">Step ${esc(stepLabel(sid))}</a>`).join('')}</div>` : ''}
        <div class="chips"><span class="ct">Open:</span>${(c.links || []).map(l => `<a class="chip ext" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>
        <div class="actions">
          <button class="btn go" data-connect="${esc(c.id)}">Connect</button>
          <button class="btn ghost" data-crun="${esc(c.id)}">Run now</button>
          <button class="btn ghost" data-cshow="${esc(c.id)}">Show prompt</button>
        </div>
        <div class="body hidden" id="conn-body-${esc(c.id)}"><pre class="ptext" data-cprompt="${esc(c.id)}" title="Click to copy">${esc(c.prompt)}</pre></div>
        <div class="runbox hidden" data-runbox="${esc(c.id)}"></div>
      </section>`).join('')}`;
    $('#rules').addEventListener('change', e => store.set('rules', e.target.checked));
    app.querySelectorAll('[data-connect]').forEach(b => b.addEventListener('click', () => copy(connPrompt(connById(b.dataset.connect)))));
    app.querySelectorAll('[data-cprompt]').forEach(pre => pre.addEventListener('click', () => { if (!String(window.getSelection())) copy(connPrompt(connById(pre.dataset.cprompt))); }));
    app.querySelectorAll('[data-crun]').forEach(b => b.addEventListener('click', () => runNow(b.dataset.crun, connPrompt(connById(b.dataset.crun)))));
    app.querySelectorAll('[data-cshow]').forEach(b => b.addEventListener('click', () => {
      const body = document.getElementById('conn-body-' + b.dataset.cshow); body.classList.toggle('hidden');
      b.textContent = body.classList.contains('hidden') ? 'Show prompt' : 'Hide prompt';
    }));
    app.querySelectorAll('[data-recheck]').forEach(b => b.addEventListener('click', () => checkConnections(b.dataset.recheck).then(paintOverview)));
    C.connections.forEach(c => paintConn(c.id)); paintOverview();
    checkConnections().then(paintOverview);
    if (live) { showRun(); pollRun(); }
    if (focus) { const el = document.getElementById('conn-' + focus); if (el) { el.classList.add('is-next'); el.scrollIntoView(); } }
  }
  function paintOverview() {
    app.querySelectorAll('[data-ov]').forEach(p => { const st = state.connStatus[p.dataset.ov]; p.className = st ? STATUS_PILL[st.status] : 'pill'; p.textContent = st ? st.status : '…'; });
  }

  /* ---------- router ---------- */
  async function route() {
    let [, tab = 'steps', arg] = (location.hash || '#/steps').split('/');
    if (tab === 'prompts') tab = 'steps';
    document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const id = arg ? decodeURIComponent(arg) : '';
    if (tab === 'relatives') id ? await renderPerson(id) : renderRelatives();
    else if (tab === 'sources') id ? await renderSource(id) : renderSources();
    else if (tab === 'photos') renderPhotos(id);
    else if (tab === 'skills') await renderSkills(id);
    else if (tab === 'connections') renderConnections(id);
    else renderSteps(id);
    if (!(['steps', 'skills', 'connections'].includes(tab) && id)) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('focus', () => loadData().then(() => { if ((location.hash || '#/steps').startsWith('#/steps')) { const y = scrollY; route().then(() => scrollTo(0, y)); } }));
  loadData().then(route);
})();
