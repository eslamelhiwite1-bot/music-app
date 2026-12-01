'use strict';
const $ = s => document.querySelector(s), NAT = window.Native, A = $('#a');
const store = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
let favs = store.get('favs', []), hist = store.get('hist', []), lists = store.get('lists', []), stats = store.get('stats', { ms: 0, by: {} });
let S = Object.assign({ audius: true, deezer: true, ytm: true, saavn: '', saver: false, accent: '#6ea8ff' }, store.get('settings', {}));
let dls = {}, dlProg = {};
// ---------- network ----------
const pend = {}; let nid = 0;
window.__nres = (id, b64) => { const p = pend[id]; if (!p) return; delete pend[id]; try { p.res(decodeURIComponent(escape(atob(b64)))); } catch (e) { p.rej(e); } };
const viaNative = (fn) => new Promise((res, rej) => { const id = ++nid; pend[id] = { res, rej }; fn(id); setTimeout(() => { if (pend[id]) { delete pend[id]; rej(new Error('timeout')); } }, 20000); });
const get = async u => NAT ? viaNative(id => NAT.get(id, u)) : (await fetch(u)).text();
const post = async (u, b) => NAT ? viaNative(id => NAT.post(id, u, b)) : (await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b })).text();
const getJ = async u => JSON.parse(await get(u));
YTM.setPost(post);
// ---------- helpers ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { s = Math.max(0, s | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const img = u => { if (!u) return ''; const z = S.saver ? 160 : 400; return u.replace(/=w\d+-h\d+/, '=w' + z + '-h' + z).replace(/=s\d+/, '=s' + z); };
const jl = []; const jlog = m => { jl.unshift(new Date().toLocaleTimeString() + '  ' + m); if (jl.length > 100) jl.pop(); };
window.onerror = (m, src, ln) => { jlog('JS error: ' + m + ' @' + ln); };
window.addEventListener('unhandledrejection', e => jlog('JS promise error: ' + (e.reason && e.reason.message || e.reason)));
let tmr; const toast = (m, ms) => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(tmr); tmr = setTimeout(() => t.style.display = 'none', ms || 2400); };
const saveS = () => store.set('settings', S);
document.documentElement.style.setProperty('--ac', S.accent);
const reg = {}; let regN = 0; const keep = arr => { const k = 'l' + (++regN); reg[k] = arr; return k; };
const isFav = t => favs.some(f => f.id === t.id);
const slim = t => ({ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, url: t.url || '', vid: t.vid || '', src: t.src || '', local: (dls[t.id] && dls[t.id].path) || '' });
const norm = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
// ---------- sources ----------
const srcAudius = {
  n: t => ({ id: 'au' + t.id, title: t.title, artist: t.user.name, art: (t.artwork && (t.artwork['480x480'] || t.artwork['150x150'])) || '', dur: t.duration, url: 'https://api.audius.co/v1/tracks/' + t.id + '/stream?app_name=djhwaity', src: 'Audius', full: true }),
  search: async q => (await getJ('https://api.audius.co/v1/tracks/search?limit=15&app_name=djhwaity&query=' + encodeURIComponent(q))).data.map(srcAudius.n),
  trending: async () => (await getJ('https://api.audius.co/v1/tracks/trending?limit=25&app_name=djhwaity')).data.map(srcAudius.n)
};
const srcDeezer = {
  search: async q => (await getJ('https://api.deezer.com/search?limit=15&q=' + encodeURIComponent(q))).data.filter(t => t.preview).map(t => ({ id: 'dz' + t.id, title: t.title, artist: t.artist.name, art: t.album.cover_big || t.album.cover_medium, dur: t.duration, url: t.preview, src: '30s', full: false }))
};
const srcApi = {
  search: async q => {
    const b = S.saavn.replace(/\/$/, ''); const j = await getJ(b + '/api/search/songs?limit=20&query=' + encodeURIComponent(q));
    return ((j.data && j.data.results) || []).map(t => { const dl = t.downloadUrl || [], im = t.image || []; return { id: 'sv' + t.id, title: (t.name || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), artist: ((t.artists && t.artists.primary) || []).map(a => a.name).join(', '), art: im.length ? (im[im.length - 1].url || im[im.length - 1].link) : '', dur: +t.duration || 0, url: dl.length ? (dl[dl.length - 1].url || dl[dl.length - 1].link) : '', src: 'API', full: true }; }).filter(t => t.url);
  }
};
const safe = async p => { try { return await p; } catch (e) { jlog('Request failed: ' + (e && e.message || e)); return []; } };
async function searchAll(q) {
  const jobs = {
    songs: S.ytm ? safe(YTM.search(q, 'songs')) : [], albums: S.ytm ? safe(YTM.search(q, 'albums')) : [], artists: S.ytm ? safe(YTM.search(q, 'artists')) : [], playlists: S.ytm ? safe(YTM.search(q, 'playlists')) : [],
    au: S.audius ? safe(srcAudius.search(q)) : [], dz: S.deezer ? safe(srcDeezer.search(q)) : [], api: S.saavn ? safe(srcApi.search(q)) : []
  };
  const r = {}; for (const k in jobs) r[k] = await jobs[k];
  const songs = r.songs.filter(x => x.kind === 'song').map(YTM.toTrack);
  const seen = new Set(songs.map(t => norm(t.title) + '|' + norm(t.artist)));
  const more = [];
  for (const t of [].concat(r.api, r.au, r.dz)) { const k = norm(t.title) + '|' + norm(t.artist); if (!seen.has(k)) { seen.add(k); more.push(t); } }
  return { songs, albums: r.albums.filter(x => x.kind === 'album'), artists: r.artists.filter(x => x.kind === 'artist'), playlists: r.playlists.filter(x => x.kind === 'playlist'), more };
}
// ---------- rendering ----------
const dlBadge = t => dls[t.id] ? '<span class="badge">offline</span>' : (t.full === false ? '<span class="badge">30s</span>' : '');
function songRow(t, k, i) { const cur = q[idx] && q[idx].id === t.id; return `<div class="row ${cur ? 'cur' : ''}" data-a="play" data-k="${k}" data-i="${i}"><img loading="lazy" src="${esc(img(t.art))}"><div class="t"><b>${esc(t.title)}${dlBadge(t)}</b><span>${esc(t.artist)}${t.dur ? ' · ' + fmt(t.dur) : ''}</span></div><button class="ib ${isFav(t) ? 'on' : ''}" data-a="fav" data-k="${k}" data-i="${i}">${isFav(t) ? '♥' : '♡'}</button><button class="ib" data-a="menu" data-k="${k}" data-i="${i}">⋮</button></div>`; }
const songList = (tracks) => { const k = keep(tracks); return tracks.length ? tracks.map((t, i) => songRow(t, k, i)).join('') : '<div class="msg">Nothing here yet</div>'; };
function card(x) { const rd = x.kind === 'artist' ? 'rd' : ''; return `<div class="card ${rd}" data-a="open" data-kind="${x.kind}" data-id="${esc(x.id)}" data-art="${esc(x.art)}" data-t="${esc(x.title)}"><img loading="lazy" src="${esc(img(x.art))}"><b>${esc(x.title)}</b><span>${esc(x.sub || '')}</span></div>`; }
const carousel = (title, items) => items.length ? `<h2>${esc(title)}</h2><div class="car">${items.map(card).join('')}</div>` : '';
// navigation
let stack = [], tab = 'home';
const view = $('#view');
function go(fn, title) { stack.push({ fn, title, y: view.scrollTop }); fn(); view.scrollTop = 0; }
function back() { if (stack.length > 1) { stack.pop(); const s = stack[stack.length - 1]; s.fn(); view.scrollTop = s.y || 0; return true; } return false; }
const topb = (title) => `<div class="top"><span class="back" data-a="back">‹</span><h1>${esc(title)}</h1></div>`;
function setTab(t) { tab = t; document.querySelectorAll('#nav div').forEach(d => d.classList.toggle('on', d.dataset.v === t)); stack = []; go(pages[t]); }
document.querySelectorAll('#nav div').forEach(d => d.onclick = () => { if (d.dataset.v === tab && stack.length > 1) { stack = []; go(pages[tab]); } else if (d.dataset.v === tab) view.scrollTo(0, 0); else setTab(d.dataset.v); });
// ---------- shelves ----------
const SHELVES = [
  { t: 'Egyptian rap', q: ['Wegz', 'Marwan Pablo', 'Abyusif', 'Marwan Moussa', 'Afroto', 'Lege-Cy'] },
  { t: 'Egyptian hip hop', q: ['Egyptian hip hop', 'Shehab', 'Ahmed Santa', 'Zap Tharwat', 'Double Zuksh', 'Rap Egypt'] },
  { t: 'Mahraganat', q: ['Mahraganat', 'Hamo Bika', 'Oka w Ortega', 'Wegz Mahraganat'] },
  { t: 'Egyptian pop', q: ['Amr Diab', 'Tamer Hosny', 'Mohamed Hamaki', 'Sherine', 'Ruby', 'Hamza Namira'] },
  { t: 'Arabic classics', q: ['Umm Kulthum', 'Abdel Halim Hafez', 'Fairuz', 'Mohamed Abdel Wahab', 'Warda', 'Farid al-Atrash'] },
  { t: 'Spanish and Latin', q: ['Bad Bunny', 'Shakira', 'Rosalia', 'Karol G', 'Juanes', 'Marc Anthony'] },
  { t: 'English pop', q: ['Taylor Swift', 'The Weeknd', 'Dua Lipa', 'Ed Sheeran', 'Adele'] },
  { t: 'US hip hop', q: ['Kendrick Lamar', 'Drake', 'Travis Scott', 'Eminem', 'Tupac'] },
  { t: 'Rock classics', q: ['Queen', 'Led Zeppelin', 'Nirvana', 'Pink Floyd', 'The Beatles'] },
  { t: 'Hindi', q: ['Arijit Singh', 'Lata Mangeshkar', 'Kishore Kumar', 'A. R. Rahman'] },
  { t: 'K-pop and J-pop', q: ['BTS', 'BLACKPINK', 'NewJeans', 'YOASOBI'] },
  { t: 'French and Turkish', q: ['Stromae', 'Edith Piaf', 'Tarkan', 'Sezen Aksu'] }
];
const shelfCache = {};
async function loadShelf(sh) {
  if (shelfCache[sh.t]) return shelfCache[sh.t];
  const rs = await Promise.all(sh.q.map(x => safe(YTM.search(x, 'albums'))));
  const seen = new Set(), out = [];
  for (let i = 0; i < 3; i++) for (const r of rs) { const a = r.filter(z => z.kind === 'album')[i]; if (a && !seen.has(a.id)) { seen.add(a.id); out.push(a); } }
  return shelfCache[sh.t] = out.slice(0, 18);
}
// ---------- pages ----------
const pages = {};
pages.home = async function () {
  const myTab = tab;
  let h = '<h1>DJ Hwaity</h1>';
  const recent = []; const seen = new Set(); for (const t of hist.slice().reverse()) { if (!seen.has(t.id)) { seen.add(t.id); recent.push(t); } if (recent.length >= 15) break; }
  const most = Object.values(stats.by).sort((a, b) => b.n - a.n).slice(0, 15).map(x => x.t);
  if (recent[0]) { const k = keep(recent); h += `<div class="hero"><img src="${esc(img(recent[0].art))}"><div><b>Jump back in</b><div style="color:var(--mu);font-size:13px">${esc(recent[0].title)} · ${esc(recent[0].artist)}</div><button data-a="play" data-k="${k}" data-i="0">Play</button></div></div>`; }
  h += '<div class="chips"><div class="chip" data-a="gacha">🎲 Surprise me</div><div class="chip" data-a="trend">Trending (Audius)</div></div>';
  if (recent.length) h += '<h2>Recently played</h2>' + songList(recent.slice(0, 6));
  if (most.length > 2) h += '<h2>Most played</h2>' + songList(most.slice(0, 5));
  h += '<div id="shelves"></div>';
  view.innerHTML = h;
  const box = $('#shelves');
  for (const sh of SHELVES) {
    const ph = document.createElement('div'); ph.innerHTML = `<h2>${esc(sh.t)}</h2><div class="msg">Loading…</div>`; box.appendChild(ph);
    loadShelf(sh).then(items => { if (tab !== myTab) return; ph.innerHTML = items.length ? carousel(sh.t, items) : ''; });
  }
};
const MOODS = ['Egyptian rap', 'Egyptian hip hop', 'Mahraganat', 'Arabic pop', 'Khaleeji', 'Arabic classics', 'Spanish pop', 'Reggaeton', 'English hits', 'US hip hop', 'Rock', 'Chill', 'Workout', 'Focus', 'Sleep', 'Party', '60s hits', '70s hits', '80s hits', '90s hits', '2000s hits', '2010s hits', '2020s hits', 'Hindi', 'K-pop', 'Japanese', 'French', 'Turkish', 'Italian', 'German', 'Portuguese', 'Persian', 'Russian', 'Quran recitation'];
let sq = '', stype = 'all';
pages.search = function () {
  view.innerHTML = `<h1>Search</h1><input class="q" id="q" placeholder="Songs, albums, artists" value="${esc(sq)}" enterkeyhint="search" autocomplete="off"><div class="chips" id="types">${['all', 'songs', 'albums', 'artists', 'playlists'].map(t => `<div class="chip ${t === stype ? 'on' : ''}" data-a="type" data-t="${t}">${t}</div>`).join('')}</div><div id="res">${sq ? '' : '<h3>Moods, genres, languages</h3><div class="grid">' + MOODS.map(m => `<div class="chip" data-a="mood" data-t="${esc(m)}">${esc(m)}</div>`).join('') + '</div>'}</div>`;
  $('#q').onkeydown = e => { if (e.key === 'Enter') { sq = e.target.value.trim(); e.target.blur(); runSearch(); } };
  if (sq) runSearch();
};
let sSeq = 0;
async function runSearch() {
  if (!sq) return; const my = ++sSeq; const res = $('#res'); res.innerHTML = '<div class="msg">Searching…</div>';
  const r = await searchAll(sq); if (my !== sSeq || !$('#res')) return;
  let h = '';
  if (stype === 'all' || stype === 'artists') h += carousel('Artists', r.artists);
  if (stype === 'all' || stype === 'albums') h += carousel('Albums', r.albums);
  if (stype === 'all' || stype === 'songs') h += '<h2>Songs</h2>' + songList(stype === 'songs' ? r.songs.concat(r.more) : r.songs.slice(0, 12));
  if (stype === 'all' && r.more.length) h += '<h2>More sources</h2>' + songList(r.more);
  if (stype === 'all' || stype === 'playlists') h += carousel('Playlists', r.playlists);
  if (!r.songs.length && !r.more.length && !r.albums.length && !r.artists.length) h = '<div class="msg">No results. Check the connection or Settings > Sources.</div>';
  res.innerHTML = h;
}
pages.lib = function () {
  const sub = store.get('libtab', 'fav');
  const tabs = [['fav', 'Favorites'], ['dl', 'Downloads'], ['pl', 'Playlists'], ['hist', 'History']];
  let h = '<h1>Library</h1><div class="seg">' + tabs.map(([k, n]) => `<div class="${k === sub ? 'on' : ''}" data-a="libtab" data-t="${k}">${n}</div>`).join('') + '</div>';
  if (sub === 'fav') h += songList(favs.slice().reverse());
  else if (sub === 'dl') { const l = Object.values(dls).map(d => d.t); h += `<div class="msg">${l.length} songs · ${(Object.values(dls).reduce((a, d) => a + (d.bytes || 0), 0) / 1048576).toFixed(0)} MB offline</div>` + songList(l); }
  else if (sub === 'pl') h += '<div class="chips"><div class="chip" data-a="newpl">+ New playlist</div></div>' + (lists.length ? lists.map((p, i) => `<div class="row" data-a="openpl" data-i="${i}"><img src="${esc(img((p.tracks[0] || {}).art))}"><div class="t"><b>${esc(p.name)}</b><span>${p.tracks.length} songs</span></div></div>`).join('') : '<div class="msg">No playlists yet</div>');
  else h += songList(hist.slice().reverse().slice(0, 100));
  view.innerHTML = h;
};
pages.more = function () {
  view.innerHTML = `<h1>More</h1><div class="row" data-a="go" data-p="studio"><div class="t"><b>Studio</b><span>Equalizer, bass, 3D widen, reverb, pan, fade, speed</span></div></div>
  <div class="row" data-a="go" data-p="stats"><div class="t"><b>Stats</b><span>Listening time, top songs and artists</span></div></div>
  <div class="row" data-a="go" data-p="log"><div class="t"><b>Log</b><span>Why a song did not play, step by step</span></div></div>
  <div class="row" data-a="go" data-p="settings"><div class="t"><b>Settings</b><span>Sources, downloads limit, look</span></div></div>`;
};
pages.log = function () {
  const nat = NAT ? NAT.log() : '(not inside the Android app)';
  const web = jl.join('\n');
  view.innerHTML = topb('Log') + '<div class="chips"><div class="chip" data-a="logref">Refresh</div><div class="chip" data-a="logclr">Clear</div></div><h3>Playback</h3><textarea readonly style="width:100%;height:46vh;background:#0f1220;color:#cfd6ff;border:0;border-radius:10px;padding:8px;font-size:11px">' + esc(nat || '(empty)') + '</textarea><h3>App</h3><textarea readonly style="width:100%;height:18vh;background:#0f1220;color:#cfd6ff;border:0;border-radius:10px;padding:8px;font-size:11px">' + esc(web || '(empty)') + '</textarea>';
};
pages.stats = function () {
  const by = Object.values(stats.by); const art = {};
  by.forEach(x => { art[x.t.artist] = (art[x.t.artist] || 0) + x.ms; });
  const topA = Object.entries(art).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topS = by.sort((a, b) => b.ms - a.ms).slice(0, 10).map(x => x.t);
  view.innerHTML = topb('Stats') + `<div class="stat"><div><b>${(stats.ms / 3600000).toFixed(1)}h</b><span>listened</span></div><div><b>${by.length}</b><span>songs</span></div><div><b>${hist.length}</b><span>plays</span></div></div>` +
    '<h2>Top songs</h2>' + songList(topS) + '<h2>Top artists</h2>' + (topA.length ? topA.map(([n, ms]) => `<div class="row"><div class="t"><b>${esc(n)}</b><span>${(ms / 60000).toFixed(0)} min</span></div></div>`).join('') : '<div class="msg">Play some songs first</div>');
};
pages.settings = function () {
  const lim = NAT ? JSON.parse(NAT.dlLimits()) : { songs: 200, mb: 2048 };
  const used = NAT ? (NAT.dlBytes() / 1048576) : 0;
  const accents = ['#6ea8ff', '#b388ff', '#4dd0a1', '#ff7aa2', '#ffb454'];
  view.innerHTML = topb('Settings') + `<div class="set"><b>Sources</b>
  <label class="row"><input type="checkbox" id="sy" ${S.ytm ? 'checked' : ''}> YouTube Music catalog (all languages, albums, artists)</label>
  <label class="row"><input type="checkbox" id="sa" ${S.audius ? 'checked' : ''}> Audius (full songs, independent artists)</label>
  <label class="row"><input type="checkbox" id="sd" ${S.deezer ? 'checked' : ''}> Deezer (30s previews, last-resort fallback)</label>
  <b>Custom source</b><input type="text" id="sv" placeholder="https://your-api-host" value="${esc(S.saavn)}"><small>Optional base URL of a JioSaavn-style API (needs /api/search/songs). Leave empty to turn off.</small></div>
  <div class="set"><b>Downloads limit</b><small>Used: ${used.toFixed(0)} MB, ${Object.keys(dls).length} songs. Downloads stop when either limit is reached.</small>
  <input type="number" id="lsg" value="${lim.songs}"><small>Max songs</small><input type="number" id="lmb" value="${lim.mb}"><small>Max storage (MB)</small></div>
  <div class="set"><label class="row"><input type="checkbox" id="ssv" ${S.saver ? 'checked' : ''}> Data saver (smaller covers)</label><b>Accent</b><div class="chips" style="padding:8px 0">${accents.map(c => `<div class="chip" data-a="acc" data-c="${c}" style="background:${c};color:#000">${c === S.accent ? '✓' : '•'}</div>`).join('')}</div></div>`;
  const sv = () => { S.ytm = $('#sy').checked; S.audius = $('#sa').checked; S.deezer = $('#sd').checked; S.saavn = $('#sv').value.trim(); S.saver = $('#ssv').checked; saveS(); };
  ['#sy', '#sa', '#sd', '#sv', '#ssv'].forEach(s => $(s).onchange = sv);
  const sl = () => { if (NAT) NAT.setDlLimits(Math.max(1, +$('#lsg').value | 0), Math.max(50, +$('#lmb').value | 0)); };
  $('#lsg').onchange = sl; $('#lmb').onchange = sl;
};
pages.studio = function () {
  if (!NAT) { view.innerHTML = topb('Studio') + '<div class="msg">Studio works inside the Android app.</div>'; return; }
  const f = JSON.parse(NAT.fxInfo() || '{}');
  const sl = (label, key, min, max, step, val, show) => `<div class="sl"><label><span>${label}</span><span id="v_${key}">${show ? show(val) : val}</span></label><input type="range" data-fx="${key}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  let h = topb('Studio') + '<h3>Master</h3>' + sl('Volume', 'vol', 0, 1, 0.01, f.vol == null ? 1 : f.vol, v => Math.round(v * 100) + '%') + sl('Pan', 'pan', -1, 1, 0.05, f.pan || 0, v => v == 0 ? 'center' : (v < 0 ? 'L ' : 'R ') + Math.abs(Math.round(v * 100))) + sl('Fade in/out (s)', 'fade', 0, 10, 1, (f.fade || 0) / 1000, v => v + 's') + sl('Speed', 'speed', 0.5, 2, 0.05, f.speed || 1, v => v + 'x');
  if (f.bands && f.bands.length) { h += '<h3>Equalizer</h3><div class="chips">' + [['Flat', 0], ['Bass', 1], ['Vocal', 2], ['Treble', 3]].map(([n, i]) => `<div class="chip" data-a="eqp" data-p="${i}">${n}</div>`).join('') + '</div>'; f.bands.forEach((b, i) => { h += sl((b.hz >= 1000 ? (b.hz / 1000) + ' kHz' : b.hz + ' Hz'), 'eq' + i, f.min, f.max, 100, b.level, v => (v / 100).toFixed(0) + ' dB'); }); }
  h += '<h3>Effects</h3>';
  if (f.bass) h += sl('Bass boost', 'bass', 0, 1000, 10, f.bassV || 0, v => Math.round(v / 10) + '%');
  if (f.virt) h += sl('3D widen (virtualizer)', 'virt', 0, 1000, 10, f.virtV || 0, v => Math.round(v / 10) + '%');
  if (f.rev) h += sl('Reverb preset (0 off, 1 small room … 6 large hall)', 'rev', 0, 6, 1, f.revV || 0);
  if (f.loud) h += sl('Loudness gain', 'loud', 0, 1500, 50, f.loudV || 0, v => '+' + (v / 100).toFixed(1) + ' dB');
  h += '<div class="msg">These use the phone\'s own audio effects, so what is available depends on the phone.</div>';
  view.innerHTML = h;
  view.oninput = e => { const k = e.target.dataset && e.target.dataset.fx; if (!k) return; const v = +e.target.value; NAT.setFx(k, v); const lab = $('#v_' + k); if (lab) lab.textContent = e.target.value; };
  view.onchange = null;
  view.dataset.f = JSON.stringify(f);
};
// ---------- detail pages ----------
async function openAlbum(id, art, title) {
  go(async () => {
    view.innerHTML = topb(title || 'Album') + '<div class="msg">Loading…</div>';
    try {
      const a = await YTM.album(id); const arts = art || a.head.art;
      const tracks = a.tracks.map(t => Object.assign(t, { art: arts }));
      const k = keep(tracks);
      view.innerHTML = topb(a.head.title || title) + `<div class="hero"><img src="${esc(img(arts))}"><div><b>${esc(a.head.title || title)}</b><div style="color:var(--mu);font-size:13px">${esc(a.head.sub || a.artist)} · ${tracks.length} songs</div><button data-a="play" data-k="${k}" data-i="0">Play</button> <button data-a="dlall" data-k="${k}" style="background:var(--card2);color:var(--tx)">Download all</button></div></div>` + tracks.map((t, i) => songRow(t, k, i)).join('');
    } catch (e) { view.innerHTML = topb(title || 'Album') + '<div class="msg">Could not load this album</div>'; }
  });
}
async function openArtist(id, title) {
  go(async () => {
    view.innerHTML = topb(title || 'Artist') + '<div class="msg">Loading…</div>';
    try {
      const a = await YTM.artist(id); let h = topb(a.head.title || title) + `<div class="hero"><img src="${esc(img(a.head.art))}" style="border-radius:50%"><div><b>${esc(a.head.title)}</b></div></div>`;
      for (const sh of a.shelves) { const songs = sh.items.filter(x => x.kind === 'song'); if (songs.length && songs.length === sh.items.length) h += `<h2>${esc(sh.title)}</h2>` + songList(songs.map(YTM.toTrack)); else h += carousel(sh.title, sh.items.filter(x => x.kind !== 'song')); }
      view.innerHTML = h;
    } catch (e) { view.innerHTML = topb(title || 'Artist') + '<div class="msg">Could not load this artist</div>'; }
  });
}
async function openPlaylist(id, title, art) {
  go(async () => {
    view.innerHTML = topb(title || 'Playlist') + '<div class="msg">Loading…</div>';
    try { const p = await YTM.playlist(id); const k = keep(p.tracks); view.innerHTML = topb(p.head.title || title) + `<div class="hero"><img src="${esc(img(art || p.head.art))}"><div><b>${esc(p.head.title || title)}</b><div style="color:var(--mu);font-size:13px">${p.tracks.length} songs</div><button data-a="play" data-k="${k}" data-i="0">Play</button></div></div>` + p.tracks.map((t, i) => songRow(t, k, i)).join(''); }
    catch (e) { view.innerHTML = topb(title || 'Playlist') + '<div class="msg">Could not load this playlist</div>'; }
  });
}
// ---------- sheet ----------
function sheet(title, html) { $('#sht').textContent = title; $('#shb').innerHTML = html; $('#sheet').style.display = 'flex'; $('#scrim').style.display = 'block'; }
function closeSheet() { $('#sheet').style.display = 'none'; $('#scrim').style.display = 'none'; }
$('#shx').onclick = closeSheet; $('#scrim').onclick = closeSheet;
function trackMenu(t) {
  const k = keep([t]);
  sheet(t.title, `<a class="act" data-a="pnext" data-k="${k}">Play next</a><a class="act" data-a="qadd" data-k="${k}">Add to queue</a><a class="act" data-a="addpl" data-k="${k}">Add to playlist</a><a class="act" data-a="dl1" data-k="${k}">${dls[t.id] ? 'Remove download' : 'Download for offline'}</a>`);
}
// ---------- player ----------
let q = [], idx = -1, shuffle = false, repeat = 0, curId = '', lyrics = [], lyrIdx = -1, lyrCands = [], lyrCi = 0, lyrOff = 0, showLyr = false, playing = false, posMs = 0, durMs = 0, srcTag = '';
function play(tracks, i) {
  q = tracks.slice(); idx = i; sendQueue(true); if (NAT) onTrack(q[idx]);
}
function sendQueue(autoplay) {
  if (NAT) { NAT.setQueue(JSON.stringify(q.map(slim)), idx, autoplay); NAT.setShuffle(shuffle); NAT.setRepeat(repeat); }
  else { const t = q[idx]; if (!t.url) { toast('Playback needs the Android app'); return; } A.src = t.url; A.play().catch(() => { }); onTrack(t); }
}
function onTrack(t) {
  curId = t.id; lyrics = []; lyrIdx = -1; lyrOff = 0; srcTag = '';
  $('#mini').style.display = 'flex';
  $('#mimg').src = img(t.art); $('#mtt').textContent = t.title; $('#mta').textContent = t.artist;
  $('#art').src = t.art || ''; $('#ftitle span').textContent = t.title; $('#fart').textContent = t.artist; $('#flike').textContent = isFav(t) ? '♥' : '♡'; $('#flike').classList.toggle('on', isFav(t));
  hist.push({ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full, ts: Date.now() }); if (hist.length > 500) hist.shift(); store.set('hist', hist);
  const st = stats.by[t.id] || (stats.by[t.id] = { n: 0, ms: 0, t: { id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full } }); st.n++;
  store.set('stats', stats); fetchLyrics(t); updDl();
  document.querySelectorAll('.row.cur').forEach(e => e.classList.remove('cur'));
}
let lastSave = 0, lastErr = '';
function applyState(s) {
  playing = s.playing; posMs = s.pos; durMs = s.dur || (q[idx] ? q[idx].dur * 1000 : 0);
  if (s.idx >= 0 && s.idx !== idx && q[s.idx]) { idx = s.idx; onTrack(q[idx]); }
  if (s.src !== srcTag) { srcTag = s.src || ''; if (srcTag === 'Audius' || srcTag === '30s') toast('YouTube failed, playing from ' + srcTag + '. See More > Log.', 5000); }
  if (s.err && s.err !== lastErr) { lastErr = s.err; toast(s.err, 8000); jlog('Playback: ' + s.err); }
  if (!s.err) lastErr = '';
  const sym = playing ? '⏸' : '▶'; $('#mpp').textContent = sym; $('#pp').textContent = sym;
  const d = durMs || 1; $('#mprog i').style.width = (posMs / d * 100) + '%';
  if (!seeking) { $('#seek').value = posMs / d * 1000; $('#cur').textContent = fmt(posMs / 1000); $('#dur').textContent = fmt(d / 1000); }
  $('#fart').textContent = s.err ? 'Error: ' + s.err : (q[idx] ? q[idx].artist : '') + (s.buf ? '  · loading…' : (srcTag ? '  · ' + srcTag : ''));
  $('#fart').style.color = s.err ? '#ff6b6b' : '';
  $('#bslt').textContent = s.sleep ? Math.ceil(s.sleep / 60) + 'm' : 'Sleep';
  if (playing && q[idx]) { stats.ms += 400; const st = stats.by[q[idx].id]; if (st) st.ms += 400; if (Date.now() - lastSave > 10000) { lastSave = Date.now(); store.set('stats', stats); } }
  syncLyr();
}
if (NAT) setInterval(() => { try { applyState(JSON.parse(NAT.state())); } catch (e) { } }, 400);
else { A.ontimeupdate = () => applyState({ playing: !A.paused, pos: A.currentTime * 1000, dur: (A.duration || 0) * 1000, idx, src: '' }); A.onplay = A.onpause = A.ontimeupdate; A.onended = () => { if (idx + 1 < q.length) { idx++; sendQueue(true); } }; }
let seeking = false;
$('#seek').oninput = () => { seeking = true; $('#cur').textContent = fmt($('#seek').value / 1000 * durMs / 1000); };
$('#seek').onchange = () => { const ms = $('#seek').value / 1000 * durMs; if (NAT) NAT.seek(ms | 0); else A.currentTime = ms / 1000; seeking = false; };
const tgl = () => NAT ? (lastErr ? NAT.retry() : NAT.toggle()) : (A.paused ? A.play() : A.pause());
$('#pp').onclick = tgl; $('#mpp').onclick = e => { e.stopPropagation(); tgl(); };
$('#next').onclick = () => NAT && NAT.next(); $('#mnext').onclick = e => { e.stopPropagation(); NAT && NAT.next(); }; $('#prev').onclick = () => NAT && NAT.prev();
$('#shuf').onclick = () => { shuffle = !shuffle; $('#shuf').style.color = shuffle ? 'var(--ac)' : ''; NAT && NAT.setShuffle(shuffle); };
$('#rep').onclick = () => { repeat = (repeat + 1) % 3; $('#rep').style.color = repeat ? 'var(--ac)' : ''; $('#rep').textContent = repeat === 2 ? '↻1' : '↻'; NAT && NAT.setRepeat(repeat); };
$('#mini').onclick = () => { $('#full').style.display = 'flex'; };
$('#close').onclick = () => { $('#full').style.display = 'none'; };
$('#flike').onclick = () => { const t = q[idx]; if (!t) return; toggleFav(t); $('#flike').textContent = isFav(t) ? '♥' : '♡'; $('#flike').classList.toggle('on', isFav(t)); };
$('#fmenu').onclick = () => { if (q[idx]) trackMenu(q[idx]); };
$('#blyr').onclick = () => { showLyr = !showLyr; $('#lyr').style.display = showLyr ? 'block' : 'none'; $('#lt').style.display = showLyr ? 'flex' : 'none'; $('#art').style.display = showLyr ? 'none' : 'block'; $('#blyr').classList.toggle('on', showLyr); };
$('#bq').onclick = () => sheet('Queue (' + q.length + ')', q.map((t, i) => `<div class="row ${i === idx ? 'cur' : ''}" data-a="qjump" data-i="${i}"><img src="${esc(img(t.art))}" style="width:40px;height:40px"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div></div>`).join(''));
$('#bsl').onclick = () => sheet('Sleep timer', [0, 10, 20, 30, 45, 60, 90].map(m => `<a class="act" data-a="sleep" data-m="${m}">${m ? m + ' minutes' : 'Off'}</a>`).join(''));
$('#bst').onclick = () => { $('#full').style.display = 'none'; go(pages.studio); };
$('#bdl').onclick = () => { if (q[idx]) toggleDl(q[idx]); };
// ---------- favorites, playlists, downloads ----------
function toggleFav(t) { favs = isFav(t) ? favs.filter(x => x.id !== t.id) : favs.concat([{ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full }]); store.set('favs', favs); }
function refreshDls() { if (!NAT) return; try { const l = JSON.parse(NAT.dlList()); dls = {}; l.forEach(m => { dls[m.id] = m; }); } catch (e) { } }
function toggleDl(t) {
  if (!NAT) { toast('Downloads work inside the Android app'); return; }
  if (dls[t.id]) { NAT.dlDelete(t.id); refreshDls(); toast('Removed'); updDl(); return; }
  if (t.full === false) { toast('Only a 30s preview is available, not downloading'); return; }
  const meta = Object.assign(slim(t), { bytes: 0 });
  const r = NAT.dlStart(t.id, t.url || '', JSON.stringify(Object.assign({}, meta, { t: { id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full } })));
  toast({ ok: 'Downloading…', busy: 'Already downloading', have: 'Already downloaded', limit_songs: 'Download limit reached (songs). Change it in Settings.', limit_storage: 'Download limit reached (storage). Change it in Settings.' }[r] || r); updDl();
}
function updDl() {
  const t = q[idx]; if (!t) return; const p = dlProg[t.id];
  $('#bdlt').textContent = dls[t.id] ? 'Saved' : (p != null ? p + '%' : 'Save'); $('#bdl').classList.toggle('on', !!dls[t.id]);
}
if (NAT) { refreshDls(); setInterval(() => { try { const p = JSON.parse(NAT.dlProgress()); const was = Object.keys(dlProg).length; dlProg = p; if (was && !Object.keys(p).length) { refreshDls(); if (tab === 'lib') pages.lib(); } updDl(); } catch (e) { } }, 1000); }
// ---------- lyrics ----------
function parseLrc(s) { return s.split('\n').map(l => { const m = l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)/); return m ? { t: +m[1] * 60 + +m[2], x: m[3].trim() } : null; }).filter(x => x && x.x); }
async function fetchLyrics(t) {
  const L = $('#lyr'); L.innerHTML = '<p>Loading lyrics…</p>'; lyrCands = []; lyrCi = 0;
  const qs = 'track_name=' + encodeURIComponent(t.title) + '&artist_name=' + encodeURIComponent(t.artist);
  try {
    let c = [];
    try { const g = await getJ('https://lrclib.net/api/get?' + qs + (t.dur ? '&duration=' + Math.round(t.dur) : '')); if (g && (g.syncedLyrics || g.plainLyrics)) c.push(g); } catch (e) { }
    try { const r = await getJ('https://lrclib.net/api/search?' + qs); c = c.concat(r.filter(x => x.syncedLyrics || x.plainLyrics)); } catch (e) { }
    if (curId !== t.id) return;
    c.sort((a, b) => (b.syncedLyrics ? 1 : 0) - (a.syncedLyrics ? 1 : 0)); lyrCands = c; showCand();
  } catch (e) { L.innerHTML = '<p>No lyrics found</p>'; }
}
function showCand() {
  const L = $('#lyr'); const j = lyrCands[lyrCi]; lyrIdx = -1;
  if (!j) { L.innerHTML = '<p>No lyrics found</p>'; $('#lsrc').textContent = 'No lyrics'; return; }
  $('#lsrc').textContent = 'Source ' + (lyrCi + 1) + '/' + lyrCands.length + (j.syncedLyrics ? ' · synced' : ' · plain');
  if (j.syncedLyrics) { lyrics = parseLrc(j.syncedLyrics); L.innerHTML = lyrics.map((l, i) => `<p data-t="${l.t}" id="ly${i}">${esc(l.x)}</p>`).join(''); }
  else { lyrics = []; L.innerHTML = j.plainLyrics.split('\n').map(x => `<p>${esc(x)}</p>`).join(''); }
}
$('#lsrc').onclick = () => { if (lyrCands.length > 1) { lyrCi = (lyrCi + 1) % lyrCands.length; showCand(); } };
$('#lm').onclick = () => { lyrOff -= 0.5; toast('Lyrics timing ' + lyrOff.toFixed(1) + 's'); }; $('#lp').onclick = () => { lyrOff += 0.5; toast('Lyrics timing +' + lyrOff.toFixed(1) + 's'); };
$('#lyr').onclick = e => { const p = e.target.closest('[data-t]'); if (p) { const ms = (+p.dataset.t - lyrOff) * 1000; NAT ? NAT.seek(ms | 0) : (A.currentTime = ms / 1000); } };
function syncLyr() {
  if (!lyrics.length || !showLyr) return; const now = posMs / 1000 + lyrOff; let i = -1;
  for (let k = 0; k < lyrics.length; k++) { if (lyrics[k].t <= now + 0.2) i = k; else break; }
  if (i !== lyrIdx) { lyrIdx = i; document.querySelectorAll('#lyr .cur').forEach(e => e.classList.remove('cur')); const el = $('#ly' + i); if (el) { el.classList.add('cur'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
}
// ---------- events ----------
const EQP = [[0, 0, 0, 0, 0], [500, 300, 0, 0, 0], [-200, 0, 300, 300, 0], [0, 0, 0, 300, 500]];
view.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a, d = el.dataset;
  if (a === 'back') back();
  else if (a === 'play') { const l = reg[d.k]; play(l, +d.i); }
  else if (a === 'fav') { e.stopPropagation(); const t = reg[d.k][+d.i]; toggleFav(t); el.textContent = isFav(t) ? '♥' : '♡'; el.classList.toggle('on', isFav(t)); }
  else if (a === 'menu') { e.stopPropagation(); trackMenu(reg[d.k][+d.i]); }
  else if (a === 'open') { if (d.kind === 'album') openAlbum(d.id, d.art, d.t); else if (d.kind === 'artist') openArtist(d.id, d.t); else if (d.kind === 'playlist') openPlaylist(d.id, d.t, d.art); }
  else if (a === 'type') { stype = d.t; document.querySelectorAll('#types .chip').forEach(c => c.classList.toggle('on', c.dataset.t === stype)); runSearch(); }
  else if (a === 'mood') { sq = d.t; pages.search(); }
  else if (a === 'libtab') { store.set('libtab', d.t); pages.lib(); }
  else if (a === 'go') go(pages[d.p]);
  else if (a === 'logref') pages.log();
  else if (a === 'logclr') { NAT && NAT.clearLog(); jl.length = 0; pages.log(); }
  else if (a === 'acc') { S.accent = d.c; saveS(); document.documentElement.style.setProperty('--ac', S.accent); pages.settings(); }
  else if (a === 'trend') { const t = await safe(srcAudius.trending()); go(() => { view.innerHTML = topb('Trending on Audius') + songList(t); }); }
  else if (a === 'gacha') { const seeds = SHELVES.flatMap(s => s.q); const s = seeds[Math.random() * seeds.length | 0]; toast('Rolling… ' + s); const r = await safe(YTM.search(s, 'songs')); const songs = r.filter(x => x.kind === 'song').map(YTM.toTrack); if (songs.length) play([songs[Math.random() * songs.length | 0]], 0); }
  else if (a === 'newpl') { const n = prompt('Playlist name'); if (n) { lists.push({ name: n, tracks: [] }); store.set('lists', lists); pages.lib(); } }
  else if (a === 'openpl') { const p = lists[+d.i]; go(() => { view.innerHTML = topb(p.name) + (p.tracks.length ? `<div class="chips"><div class="chip" data-a="plplay" data-i="${d.i}">▶ Play all</div></div>` : '') + songList(p.tracks); }); }
  else if (a === 'plplay') { play(lists[+d.i].tracks, 0); }
  else if (a === 'dlall') { const l = reg[d.k]; let n = 0; for (const t of l) { if (!dls[t.id]) { toggleDl(t); n++; } } }
  else if (a === 'eqp') { const f = JSON.parse(view.dataset.f || '{}'); const p = EQP[+d.p]; (f.bands || []).forEach((b, i) => { const v = Math.max(f.min, Math.min(f.max, (p[Math.min(i, 4)] || 0))); NAT.setFx('eq' + i, v); }); pages.studio(); }
});
$('#sheet').addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a, d = el.dataset;
  if (a === 'qjump') { idx = +d.i; sendQueue(true); if (NAT) onTrack(q[idx]); closeSheet(); }
  else if (a === 'sleep') { NAT && NAT.sleep(+d.m); closeSheet(); toast(+d.m ? 'Sleep in ' + d.m + ' min' : 'Sleep timer off'); }
  else if (a === 'pnext') { const t = reg[d.k][0]; q.splice(idx + 1, 0, t); if (NAT) NAT.setQueue(JSON.stringify(q.map(slim)), idx, playing); closeSheet(); toast('Playing next'); }
  else if (a === 'qadd') { const t = reg[d.k][0]; q.push(t); if (NAT) NAT.setQueue(JSON.stringify(q.map(slim)), idx, playing); closeSheet(); toast('Added to queue'); }
  else if (a === 'dl1') { toggleDl(reg[d.k][0]); closeSheet(); }
  else if (a === 'addpl') { const t = reg[d.k][0]; if (!lists.length) { const n = prompt('New playlist name'); if (!n) return; lists.push({ name: n, tracks: [] }); } sheet('Add to playlist', lists.map((p, i) => `<a class="act" data-a="pladd" data-i="${i}" data-k="${d.k}">${esc(p.name)}</a>`).join('') + `<a class="act" data-a="plnew" data-k="${d.k}">+ New playlist</a>`); }
  else if (a === 'pladd') { lists[+d.i].tracks.push(reg[d.k][0]); store.set('lists', lists); closeSheet(); toast('Added'); }
  else if (a === 'plnew') { const n = prompt('Playlist name'); if (n) { lists.push({ name: n, tracks: [reg[d.k][0]] }); store.set('lists', lists); closeSheet(); toast('Created'); } }
});
window.hwBack = () => { if ($('#sheet').style.display === 'flex') { closeSheet(); return 1; } if ($('#full').style.display === 'flex') { $('#full').style.display = 'none'; return 1; } return back() ? 1 : 0; };
setTab('home');
