'use strict';
const $ = s => document.querySelector(s), NAT = window.Native, A = $('#a');

const IC = {
  play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeat1: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  heart: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  heart0: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  lyrics: 'M3 5h18v2H3zm0 4h12v2H3zm0 4h18v2H3zm0 4h12v2H3z',
  queue: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z', check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z',
  moon: 'M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
  tune: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z', more: 'M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  lib: 'M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 5h-3v5.5c0 1.38-1.12 2.5-2.5 2.5S10 13.88 10 12.5s1.12-2.5 2.5-2.5c.57 0 1.08.19 1.5.51V5h4v2zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6z',
  gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  back: 'M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z', dice: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM16.5 18c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5S15.67 6 16.5 6s1.5.67 1.5 1.5S17.33 9 16.5 9z'
};
const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>';
document.querySelectorAll('#nav span[data-i]').forEach(s => { s.innerHTML = ic(s.dataset.i); });
const store = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
let favs = store.get('favs', []), hist = store.get('hist', []), lists = store.get('lists', []), stats = store.get('stats', { ms: 0, by: {} });
let S = Object.assign({ audius: true, deezer: true, ytm: true, saavn: '', saver: false, autodl: true, accent: '#6ea8ff' }, store.get('settings', {}));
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
// Neutral tile for tracks with no cover: flat, dark, a quiet music note. No colour accent.
const PLACE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#1b1b1d"/><g fill="#4a4a51"><circle cx="63" cy="108" r="15"/><rect x="74" y="52" width="8" height="58" rx="4"/><path d="M82 52c16 5 28 13 28 26V52z"/></g></svg>');
const img = u => { if (!u) return PLACE; const z = S.saver ? 160 : 400; return u.replace(/=w\d+-h\d+/, '=w' + z + '-h' + z).replace(/=s\d+/, '=s' + z); };
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = PLACE; } }, true);
const jl = []; const failed = {}; const jlog = m => { jl.unshift(new Date().toLocaleTimeString() + '  ' + m); if (jl.length > 100) jl.pop(); };
window.onerror = (m, src, ln) => { jlog('JS error: ' + m + ' @' + ln); };
window.addEventListener('unhandledrejection', e => jlog('JS promise error: ' + (e.reason && e.reason.message || e.reason)));
let tmr; const toast = (m, ms) => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(tmr); tmr = setTimeout(() => t.style.display = 'none', ms || 2400); };
const saveS = () => store.set('settings', S);
document.documentElement.style.setProperty('--ac', S.accent);
const reg = {}; let regN = 0; const keep = arr => { const k = 'l' + (++regN); reg[k] = arr; return k; };
const isFav = t => favs.some(f => f.id === t.id);
// Uploader names on Audius often carry a channel-style suffix ("Y.T production",
// "X Records", "Official"). Strip the suffix when a real name is left.
function cleanArtist(n){
  let s=String(n||'').trim();
  const re=/^(.*?)[\s\-–_]*\b(official|topic|vevo|productions?|records?|entertainment|studio|studios|music|channel|tv|media|group|company)\b[\s\-–_.]*$/i;
  for(let i=0;i<3;i++){ const m=s.match(re); if(!m||!m[1]||m[1].trim().length<2) break; s=m[1].trim(); }
  return s||String(n||'').trim();
}
// Artist names in Arabic and Latin for the names the shelves already surface.
// Used only to recognise the artist inside a track title, never to rename one.
const ARTIST_ALIASES = {
  'marwan pablo': ['مروان بابلو', 'مروان پابلو', 'مروان بابل'],
  'wegz': ['ويجز', 'ويجيز', 'ويجذ'],
  'cairokee': ['كايروكي', 'كايروكى'],
  'amr diab': ['عمرو دياب'],
  'tamer hosny': ['تامر حسني', 'تامر حسنى'],
  'sherine': ['شيرين', 'شيرين عبد الوهاب'],
  'mohamed ramadan': ['محمد رمضان'],
  'ahmed saad': ['احمد سعد', 'أحمد سعد'],
  'ramy sabry': ['رامي صبري', 'رامى صبرى'],
  'hassan shakosh': ['حسن شاكوش'],
  'bahaa sultan': ['بهاء سلطان'],
  'saad lamjarred': ['سعد لمجرد'],
  'abyusif': ['ابيوسف', 'أبيوسف'],
  'marwan moussa': ['مروان موسى', 'مروان موسي'],
  'afroto': ['افروتو', 'أفروتو'],
  'lege-cy': ['ليج سي', 'ليجسى'],
  'shehab': ['شهاب'],
  'ahmed santa': ['احمد سانتا', 'أحمد سانتا'],
  'zap tharwat': ['زاب ثروت'],
  'double zuksh': ['دبل زوكش'],
  'hamo bika': ['حمو بيكا'],
  'mohamed hamaki': ['محمد حماقي', 'محمد حماقى'],
  'hamza namira': ['حمزة نمرة', 'حمزه نمره'],
  'oka w ortega': ['أوكا وأورتيجا', 'ايكا واورتيجا'],
  'umm kulthum': ['ام كلثوم', 'أم كلثوم'],
  'abdel halim hafez': ['عبد الحليم حافظ'],
  'fairuz': ['فيروز'],
  'mohamed abdel wahab': ['محمد عبد الوهاب'],
  'warda': ['وردة'],
  'farid al-atrash': ['فريد الأطرش', 'فريد الاطرش']
};
// Matching key: lowercase, no diacritics, and the Arabic letters uploaders mix up folded together.
function titleKey(s){
  return String(s || '').toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
    .replace(/پ/g, 'ب').replace(/چ/g, 'ج').replace(/ژ/g, 'ز').replace(/گ/g, 'ك').replace(/ڤ/g, 'ف')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
const ALIAS_INDEX = (() => {
  const ix = {};
  Object.keys(ARTIST_ALIASES).forEach(latin => {
    const all = [latin].concat(ARTIST_ALIASES[latin]);
    all.forEach(n => { ix[titleKey(n)] = all; });
  });
  return ix;
})();
function artistKeys(artist){
  const keys = new Set();
  const add = v => { const k = titleKey(v); if (k.length >= 3) keys.add(k); };
  add(artist);
  const group = ALIAS_INDEX[titleKey(artist)];
  if (group) group.forEach(add);
  return keys;
}
// "Wegz - 3afareet El Nas", "EL HALAL _ مروان بابلو", "X | Y": split the parts,
// drop the ones that are just the artist, keep the first of what is left.
function splitTitleParts(s){
  return String(s || '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s*[_|•·]\s*/g, ' \u0001 ')
    .replace(/\s*\/\s*/g, ' \u0001 ')
    .replace(/\s+-{1,2}\s+/g, ' \u0001 ')
    .split('\u0001')
    .map(x => x.replace(/^[\s\-_|•·\/]+|[\s\-_|•·\/]+$/g, '').trim())
    .filter(Boolean);
}
function cleanTitle(t, artist){
  const raw = String(t || '').replace(/[\u00a0]/g, ' ').trim();
  if (!raw) return raw;
  const keys = artistKeys(artist);
  const parts = splitTitleParts(raw);
  let kept = parts;
  if (keys.size) {
    const without = parts.filter(p => !keys.has(titleKey(p)));
    if (without.length) kept = without;
  }
  let out = (kept.length ? kept[0] : raw).replace(/^[\s\-_|•·\/]+|[\s\-_|•·\/]+$/g, '').trim();
  if (!out) out = raw;
  return out;
}
const slim = t => ({ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, url: t.url || '', vid: t.vid || '', src: t.src || '', local: (dls[t.id] && dls[t.id].path) || '' });
const norm = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
// ---------- sources ----------
const srcAudius = {
  n: t => ({ id: 'au' + t.id, title: t.title, artist: cleanArtist(t.user.name), art: (t.artwork && (t.artwork['480x480'] || t.artwork['150x150'])) || '', dur: t.duration, url: 'https://api.audius.co/v1/tracks/' + t.id + '/stream?app_name=djhwaity', src: 'Audius', full: true }),
  search: async q => (await getJ('https://api.audius.co/v1/tracks/search?limit=15&app_name=djhwaity&query=' + encodeURIComponent(q))).data.map(srcAudius.n),
  // Audius has no artist accounts for this catalogue: the tracks are uploaded by
  // many different users, so an artist page is every track whose title or uploader
  // carries the artist's name.
  artistTracks: async name => {
    const raw = ((await getJ('https://api.audius.co/v1/tracks/search?limit=100&app_name=djhwaity&query=' + encodeURIComponent(name))).data || []);
    const n = norm(name);
    const hit = raw.filter(t => norm(t.title).indexOf(n) >= 0 || norm((t.user && t.user.name) || '').indexOf(n) >= 0);
    // The uploader is just the account that posted it: the rows carry the artist
    // the user came in on. The uploader stays in the Log.
    return (hit.length >= 3 ? hit : raw).map(t => { const x = srcAudius.n(t); x.artist = name; return x; });
  },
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
// words without accents (Beyonce = Beyoncé), like Mochy's search scorer
const swords = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function matchScore(x, words, typed) {
  const title = swords(x.title), cred = swords((x.artist || '') + ' ' + (x.sub || ''));
  const known = new Set(title.concat(cred)); const found = words.filter(w => known.has(w)).length;
  if (!found) return 0;
  let sc = Math.round(found * 100 / words.length);
  if (title.join(' ') === typed) sc += 100; else if (found === words.length) sc += 40;
  if (/video|live|lyric/i.test(x.type || '')) sc -= 5;
  return Math.max(sc, 1);
}
function pickTop(items, q) {
  if (!items.length) return null;
  const words = swords(q); if (!words.length) return items[0]; const typed = words.join(' ');
  const art = items.find(x => x.kind === 'artist' && swords(x.title).join(' ') === typed); if (art) return art;
  let best = null, bs = 0; for (const x of items) { const sc = matchScore(x, words, typed); if (sc > bs) { best = x; bs = sc; } }
  return best || items[0];
}
const dedupe = arr => { const s = new Set(); return arr.filter(x => { const k = x.id; if (s.has(k)) return false; s.add(k); return true; }); };
// Fast pass: only what the All view shows. Videos, playlists and the extra
// sources wait until their chip is picked, or until the fast pass comes back thin.
async function searchAll(q) {
  const yt = S.ytm;
  let au = S.audius ? await safe(srcAudius.search(q)) : [];
  const words = swords(q), typed = words.join(' ');
  // A title query Audius cannot answer falls back to the artist named in it:
  // retry with the trailing words of the query, which is where the artist name sits.
  let artName = '';
  if (!au.length && words.length > 1) {
    for (let i = words.length - 1; i >= 0 && !au.length; i--) {
      const sub = words.slice(i).join(' ');
      const t = await safe(srcAudius.search(sub));
      if (t.length) { au = t; artName = sub; }
    }
  }
  // A short query that merely returns many Audius hits is not an artist name: anyone can
  // upload under any name, so demand that the top hit's uploader actually carries the query.
  const topAuArtist = au[0] && au[0].artist ? swords(au[0].artist).join(' ') : '';
  if (!artName && words.length <= 2 && au.length >= 3 && typed && topAuArtist.indexOf(typed) >= 0) artName = q.trim();
  const jobs = {
    sum: yt ? safe2(YTM.searchAllShelves(q), { top: null, shelves: [] }) : { top: null, shelves: [] },
    songs: yt ? safe(YTM.search(q, 'songs')) : [],
    albums: yt ? safe(YTM.search(q, 'albums')) : [],
    artists: yt ? safe(YTM.search(q, 'artists')) : []
  };
  const r = {}; for (const k in jobs) r[k] = await jobs[k];
  const fromSum = [].concat(...r.sum.shelves.map(x => x.items));
  const ytSongs = dedupe(r.songs.filter(x => x.kind === 'song').concat(fromSum.filter(x => x.kind === 'song')));
  const albums = dedupe(r.albums.filter(x => x.kind === 'album').concat(fromSum.filter(x => x.kind === 'album')));
  const artists = dedupe(r.artists.filter(x => x.kind === 'artist').concat(fromSum.filter(x => x.kind === 'artist')));
  let songs = au.slice();
  let art = null;
  if (artName) {
    art = { id: 'aua' + artName, kind: 'artist', title: artName, sub: 'Audius', art: (au[0] && au[0].art) || '' };
    const full = await safe(srcAudius.artistTracks(artName));
    if (full.length) { songs = full; art.art = full[0].art || art.art; }
  }
  // The YouTube Music catalogue comes first: it is the real one, and Audius is full of
  // uploads whose names collide with a song title. Audius stays in the list, below.
  songs = dedupe(ytSongs.map(YTM.toTrack).concat(songs));
  const pool = [].concat(r.sum.top ? [r.sum.top] : [], artists.slice(0, 3), ytSongs.slice(0, 10), albums.slice(0, 3));
  const top = art || pickTop(pool, q);
  return { top, songs, videos: [], albums, artists, playlists: [], more: [] };
}
async function searchExtra(q) {
  const yt = S.ytm;
  const jobs = {
    videos: yt ? safe(YTM.search(q, 'videos')) : [],
    playlists: yt ? safe(YTM.search(q, 'playlists')) : [],
    dz: S.deezer ? safe(srcDeezer.search(q)) : [],
    api: S.saavn ? safe(srcApi.search(q)) : []
  };
  const r = {}; for (const k in jobs) r[k] = await jobs[k];
  return {
    videos: dedupe(r.videos.filter(x => x.kind === 'song')).map(YTM.toTrack),
    playlists: dedupe(r.playlists.filter(x => x.kind === 'playlist')),
    more: [].concat(r.api, r.dz)
  };
}
async function safe2(p, d) { try { return await p; } catch (e) { return d; } }
const RECENTQ = () => { try { return JSON.parse(localStorage.getItem('recentq') || '[]'); } catch (e) { return []; } };
const addRecentQ = q => { const l = RECENTQ().filter(x => x !== q); l.unshift(q); localStorage.setItem('recentq', JSON.stringify(l.slice(0, 12))); };
// ---------- rendering ----------
const dlBadge = t => dls[t.id] ? (dls[t.id].missing ? '<span class="badge">!</span>' : '<span class="dlok">' + ic('check') + '</span>') : (dlProg[t.id] != null ? '<span class="dlspin"></span>' : (t.full === false ? '<span class="badge">30s</span>' : ''));
function songRow(t, k, i) { const cur = q[idx] && q[idx].id === t.id; const devArt = t.art && t.art.indexOf('dev:') === 0; return `<div class="row ${cur ? 'cur' : ''}" data-a="play" data-k="${k}" data-i="${i}"><img loading="lazy" ${devArt ? 'data-dev="' + esc(t.art.slice(4)) + '" ' : ''}src="${devArt ? PLACE : esc(img(t.art))}"><div class="t"><b>${esc(t.title)}</b><span>${dlBadge(t)}<i>${esc(t.artist)}${t.dur ? ' · ' + fmt(t.dur) : ''}</i>${failed[t.id] ? '<i class="nf">No playable source</i>' : ''}</span></div><button class="ib ${isFav(t) ? 'on' : ''}" data-a="fav" data-k="${k}" data-i="${i}">${ic(isFav(t) ? 'heart' : 'heart0')}</button><button class="ib" data-a="menu" data-k="${k}" data-i="${i}">${ic('more')}</button></div>`; }
const songList = (tracks) => { const k = keep(tracks); return tracks.length ? tracks.map((t, i) => songRow(t, k, i)).join('') : '<div class="msg">Nothing here yet</div>'; };
function card(x) { const rd = x.kind === 'artist' ? 'rd' : ''; return `<div class="card ${rd}" data-a="open" data-kind="${x.kind}" data-id="${esc(x.id)}" data-art="${esc(x.art)}" data-t="${esc(x.title)}"><img loading="lazy" src="${esc(img(x.art))}"><b>${esc(x.title)}</b><span>${esc(x.sub || '')}</span></div>`; }
const carousel = (title, items) => items.length ? `<h2>${esc(title)}</h2><div class="car">${items.map(card).join('')}</div>` : '';
// navigation
let stack = [], tab = 'home';
const view = $('#view');
function go(fn, title) { stack.push({ fn, title, y: view.scrollTop }); fn(); view.scrollTop = 0; }
function back() { if (stack.length > 1) { stack.pop(); const s = stack[stack.length - 1]; s.fn(); view.scrollTop = s.y || 0; return true; } return false; }
const topb = (title) => `<div class="top"><span class="back" data-a="back">${ic('back')}</span><h1>${esc(title)}</h1></div>`;
function setTab(t) {
  tab = t; document.querySelectorAll('#nav div').forEach(d => d.classList.toggle('on', d.dataset.v === t)); stack = [];
  if (reduced()) { go(pages[t]); return; }
  view.style.transition = 'opacity .12s linear'; view.style.opacity = '0';
  setTimeout(() => { go(pages[t]); view.style.transition = 'opacity .34s cubic-bezier(.3,0,.1,1)'; view.style.opacity = '1'; }, 110);
}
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
  try { const c = JSON.parse(localStorage.getItem('shelf:' + sh.t) || 'null'); if (c && Date.now() - c.at < 12 * 3600e3 && c.items.length) return shelfCache[sh.t] = c.items; } catch (e) { }
  const rs = await Promise.all(sh.q.slice(0, 3).map(x => safe(YTM.search(x, 'albums'))));
  const seen = new Set(), out = [];
  for (let i = 0; i < 3; i++) for (const r of rs) { const a = r.filter(z => z.kind === 'album')[i]; if (a && !seen.has(a.id)) { seen.add(a.id); out.push(a); } }
  const fin = out.slice(0, 18); if (fin.length) { try { localStorage.setItem('shelf:' + sh.t, JSON.stringify({ at: Date.now(), items: fin })); } catch (e) { } }
  return shelfCache[sh.t] = fin;
}

// ---------- motion: Mochy ui/motion curves (seconds, bounce) ----------
const MC = { sheets:[0.42,0.05], player:[0.46,0], pages:[0.40,0.05], bars:[0.38,0.05], tabs:[0.40,0.08], taps:[0.30,0.12] };
const mSpring = (t, sec, b) => {
  const w = 2 * Math.PI / sec;
  if (b < 0.02) return 1 - (1 + w * t) * Math.exp(-w * t);
  const z = 1 - b, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
};
const mSettle = (sec, b) => { const w = 2 * Math.PI / sec; return b < 0.02 ? 9.24 / w : -Math.log(0.001) / ((1 - b) * w); };
const mAnimate = (kind, onStep, onEnd, capMs) => {
  const sec = MC[kind][0], b = MC[kind][1], t0 = performance.now();
  const dur = Math.min(mSettle(sec, b) * 1000, capMs || 1e9);
  const step = () => {
    const t = Math.min(performance.now() - t0, dur);
    onStep(mSpring(t / 1000, sec, b));
    if (t < dur) setTimeout(step, 16); else if (onEnd) onEnd();
  };
  setTimeout(step, 16);
};
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// the player: the cover flies out of whatever opened it while the page behind dims and steps back
function openPlayer(fromEl) {
  const full = $('#full'), art = $('#bg');
  if (!full || full.style.display === 'flex') return;
  const src = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
  full.style.display = 'flex';
  wireSheet();
  setTimeout(() => applySheet(sheetV), 60);
  view.classList.add('pushing');
  $('#nav').classList.add('pushing');
  if (reduced() || !src || !src.width || !art.src) return;
  const dst = art.getBoundingClientRect();
  const fly = document.createElement('img');
  fly.src = art.src; fly.className = 'fly';
  fly.style.cssText = 'left:' + src.left + 'px;top:' + src.top + 'px;width:' + src.width + 'px;height:' + src.height + 'px;border-radius:' + (src.width > 90 ? 18 : 10) + 'px';
  document.body.appendChild(fly);
  art.style.opacity = '0';
  mAnimate('player', v => {
    const w = src.width + (dst.width - src.width) * v;
    fly.style.width = w + 'px'; fly.style.height = w + 'px';
    fly.style.left = (src.left + (dst.left - src.left) * v) + 'px';
    fly.style.top = (src.top + (dst.top - src.top) * v) + 'px';
    fly.style.borderRadius = (18 + 4 * v) + 'px';
    fly.style.opacity = String(Math.max(0, 1 - v * v * v));
    art.style.opacity = String(Math.min(1, Math.max(0, v * 1.4 - 0.4)));
  }, () => { fly.remove(); art.style.opacity = '1'; }, 430);
}
function closePlayer() {
  const full = $('#full');
  if (!full) return;
  full.style.display = 'none';
  view.classList.remove('pushing');
  $('#nav').classList.remove('pushing');
}

// the bottom sheet: follows the finger, then springs to the nearest detent
let sheetV = 0, sheetDrag = null;
function applySheet(v) {
  sheetV = v;
  const full = $('#full');
  const peek = $('#full .peek');
  if (!peek) return;
  const hidden = Math.max(0, window.innerHeight * 0.46 - 76);
  peek.style.transform = 'translateY(' + (1 - v) * hidden + 'px)';
  const cr = $('#bg');

  const dim = $('#full .dim');
  if (dim) dim.style.opacity = String(1 - 0.35 * v);
  full.classList.toggle('sheetopen', v > 0.5);
}
function wireSheet() {
  const peek = $('#full .peek');
  if (!peek || peek.dataset.wired) return;
  peek.dataset.wired = '1';
  applySheet(sheetV);
  peek.addEventListener('pointerdown', e => {
    if (e.target.closest('button,input,.pkctl,#lyr')) return;
    sheetDrag = { y: e.clientY, v0: sheetV, moved: 0 };
    try { peek.setPointerCapture(e.pointerId); } catch (err) { }
  });
  peek.addEventListener('pointermove', e => {
    if (!sheetDrag) return;
    const h = Math.max(1, window.innerHeight * 0.46 - 96);
    sheetDrag.moved = Math.max(sheetDrag.moved, Math.abs(sheetDrag.y - e.clientY));
    applySheet(Math.max(0, Math.min(1, sheetDrag.v0 + (sheetDrag.y - e.clientY) / h)));
  });
  const land = () => {
    if (!sheetDrag) return;
    const target = sheetDrag.moved < 8 ? (sheetV > 0.5 ? 0 : 1) : (sheetV > 0.35 ? 1 : 0), from = sheetV;
    sheetDrag = null;
    if (reduced()) { applySheet(target); return; }
    mAnimate('sheets', v => applySheet(from + (target - from) * v));
  };
  peek.addEventListener('pointerup', land);
  peek.addEventListener('pointercancel', land);
}

// the mini player slides up over the tab bar and leaves the same way
function showMini(on) {
  const m = $('#mini');
  if (!m) return;
  if (on) {
    if (m.style.display === 'flex') return;
    m.style.display = 'flex';
    void m.offsetHeight;
    m.classList.add('show');
  } else {
    m.classList.remove('show');
    setTimeout(() => { if (!m.classList.contains('show')) m.style.display = 'none'; }, 360);
  }
}

// ---------- pages ----------
const pages = {};
pages.home = async function () {
  const myTab = tab;
  let h = '';
  const recent = []; const seen = new Set(); for (const t of hist.slice().reverse()) { if (!seen.has(t.id)) { seen.add(t.id); recent.push(t); } if (recent.length >= 15) break; }
  const most = Object.values(stats.by).sort((a, b) => b.n - a.n).slice(0, 15).map(x => x.t);
  if (!recent.length && most[0]) { recent.push(most[0]); }
  if (recent[0]) { const k = keep(recent); h += `<div class="hhero"><img class="hbg" src="${esc(img(recent[0].art))}"><div class="hdim"></div><div class="hbody"><img class="hart" src="${esc(img(recent[0].art))}"><div class="hmeta"><span class="onrep">On repeat</span><b>${esc(recent[0].title)}</b><button id="hplay" data-a="hplay" data-k="${k}" data-i="0" data-tid="${esc(recent[0].id)}">${ic('play')} Play</button></div></div></div>`; }
  if (!recent[0]) h += '<h1>Listen</h1>';
  h += '<div class="chips"><div class="chip" data-a="gacha">' + ic('dice') + ' Surprise me</div><div class="chip" data-a="trend">Trending (Audius)</div></div>';
  if (recent.length) h += '<h2>Recently played</h2><div class="hrow">' + recent.slice(0, 8).map((t, i) => `<div class="tile" data-a="play" data-k="${keep(recent)}" data-i="${i}"><img src="${esc(img(t.art))}"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>`).join('') + '</div>';
  if (most.length > 2) h += '<h2>Most played</h2>' + songList(most.slice(0, 5));
  h += '<div id="shelves"></div>';
  view.innerHTML = h;
  const box = $('#shelves');
  const pend = [];
  for (const sh of SHELVES) {
    const ph = document.createElement('div'); ph.innerHTML = `<h2>${esc(sh.t)}</h2><div class="msg">Loading…</div>`; box.appendChild(ph); pend.push([ph, sh]);
  }
  const fill = p => {
    const ph = p[0], sh = p[1];
    if (ph.dataset.done) return; ph.dataset.done = '1';
    loadShelf(sh).then(items => { if (tab !== myTab) return; ph.innerHTML = items.length ? carousel(sh.t, items) : ''; });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) { const hit = pend.find(p => p[0] === e.target); if (hit) { io.unobserve(e.target); fill(hit); } }
    }, { root: view, rootMargin: '500px' });
    pend.forEach(p => io.observe(p[0]));
  } else pend.slice(0, 3).forEach(fill);
};
const MOODS = ['Egyptian rap', 'Egyptian hip hop', 'Mahraganat', 'Arabic pop', 'Khaleeji', 'Arabic classics', 'Spanish pop', 'Reggaeton', 'English hits', 'US hip hop', 'Rock', 'Chill', 'Workout', 'Focus', 'Sleep', 'Party', '60s hits', '70s hits', '80s hits', '90s hits', '2000s hits', '2010s hits', '2020s hits', 'Hindi', 'K-pop', 'Japanese', 'French', 'Turkish', 'Italian', 'German', 'Portuguese', 'Persian', 'Russian', 'Quran recitation'];
let sq = '', stype = 'all', sugTimer = 0;
const STYPES = [['all', 'All'], ['songs', 'Songs'], ['videos', 'Videos'], ['albums', 'Albums'], ['artists', 'Artists'], ['playlists', 'Playlists']];
pages.search = function () {
  view.innerHTML = `<h1>Search</h1><input class="q" id="q" placeholder="Search songs, albums, artists" value="${esc(sq)}" enterkeyhint="search" autocomplete="off"><div id="sug"></div><div class="chips" id="types">${STYPES.map(([t, n]) => `<div class="chip ${t === stype ? 'on' : ''}" data-a="type" data-t="${t}">${n}</div>`).join('')}</div><div id="res"></div>`;
  const inp = $('#q');
  inp.onkeydown = e => { if (e.key === 'Enter') { sq = inp.value.trim(); inp.blur(); $('#sug').innerHTML = ''; if (sq) { addRecentQ(sq); runSearch(); } } };
  inp.oninput = () => { clearTimeout(sugTimer); const v = inp.value.trim(); if (!v) { $('#sug').innerHTML = ''; if (!sq) idleSearch(); return; } sugTimer = setTimeout(async () => { const l = S.ytm ? await safe2(YTM.suggest(v), []) : []; if (inp.value.trim() !== v) return; $('#sug').innerHTML = l.length ? '<div class="sug">' + l.slice(0, 7).map(x => `<div data-a="sug" data-t="${esc(x)}">${ic('search')} ${esc(x)}</div>`).join('') + '</div>' : ''; }, 300); };
  if (sq) runSearch(); else idleSearch();
};
function idleSearch() {
  const rec = RECENTQ();
  $('#res').innerHTML = (rec.length ? '<h3>Recent searches</h3><div class="grid">' + rec.map(m => `<div class="chip" data-a="mood" data-t="${esc(m)}">${esc(m)}</div>`).join('') + '</div><div class="chip" data-a="clearq" style="margin:8px 16px">Clear history</div>' : '') + '<h3>Moods, genres, languages</h3><div class="grid">' + MOODS.map(m => `<div class="chip" data-a="mood" data-t="${esc(m)}">${esc(m)}</div>`).join('') + '</div>';
}
let sSeq = 0, sCache = {};
async function runSearch() {
  if (!sq) return; const my = ++sSeq; const res = $('#res'); res.innerHTML = '<div class="msg">Searching…</div>';
  const r = sCache[sq] || (sCache[sq] = await searchAll(sq)); if (my !== sSeq || !$('#res')) return;
  let extra = null;
  if (stype === 'videos' || stype === 'playlists') {
    extra = sCache['x:' + sq] || (sCache['x:' + sq] = await searchExtra(sq));
    if (my !== sSeq || !$('#res')) return;
  }
  let h = '';
  if (stype === 'all' && r.top) { const t = r.top; h += `<h2>Top result</h2><div class="hero"><img src="${esc(img(t.art))}" style="${t.kind === 'artist' ? 'border-radius:50%' : ''}"><div><b>${esc(t.title)}</b><div style="color:var(--mu);font-size:13px">${esc([t.type, t.sub].filter(Boolean).join(' · '))}</div>` + (t.kind === 'song' ? `<button data-a="play" data-k="${keep([YTM.toTrack(t)])}" data-i="0">Play</button>` : `<button data-a="open" data-kind="${t.kind}" data-id="${esc(t.id)}" data-art="${esc(t.art)}" data-t="${esc(t.title)}">Open</button>`) + '</div></div>'; }
  if (stype === 'all') {
    h += '<h2>Songs</h2>' + songList(r.songs.slice(0, 10));
    h += carousel('Artists', r.artists.slice(0, 10)) + carousel('Albums', r.albums.slice(0, 10)) + carousel('Playlists', r.playlists.slice(0, 10));
    if (r.more.length) h += '<h2>More sources</h2>' + songList(r.more);
  } else if (stype === 'songs') h += songList(r.songs.concat(r.more));
  else if (stype === 'videos') h += songList((extra && extra.videos) || []);
  else if (stype === 'albums') h += carousel('Albums', r.albums);
  else if (stype === 'artists') h += carousel('Artists', r.artists);
  else if (stype === 'playlists') h += carousel('Playlists', (extra && extra.playlists) || []);
  if (!r.songs.length && !r.more.length && !r.albums.length && !r.artists.length && !(extra && (extra.videos.length || extra.playlists.length))) h = '<div class="msg">No results. Check the connection or Settings > Sources.</div>';
  res.innerHTML = h;
  if (stype === 'all' && r.songs.length < 6) {
    searchExtra(sq).then(x => {
      if (my !== sSeq || !$('#res') || !x.more.length) return;
      const box = document.createElement('div');
      box.innerHTML = '<h2>More sources</h2>' + songList(x.more);
      $('#res').appendChild(box);
    });
  }
}
pages.lib = function () {
  const sub = store.get('libtab', 'all');
  const q = (store.get('libq', '') || '').toLowerCase();
  const tabs = [['all', 'All'], ['fav', 'Favorites'], ['dl', 'Downloads'], ['dev', 'On device'], ['pl', 'Playlists'], ['hist', 'History']];
  const uniq = {}; for (const t of [].concat(favs, hist, Object.values(dls).map(d => d.t))) if (t && t.id) uniq[t.id] = t;
  const all = Object.values(uniq);
  const NAME = { YT: 'YouTube', '30s': 'Deezer', API: 'Custom source', Audius: 'Audius', YouTube: 'YouTube' };
  const counts = {}; for (const t of all) { const s = NAME[t.src || 'YouTube'] || (t.src || 'YouTube'); counts[s] = (counts[s] || 0) + 1; }
  const match = t => !q || ((t.title || '') + ' ' + (t.artist || '')).toLowerCase().includes(q);
  let h = '<h1>Library</h1><input class="q" id="libq" placeholder="Search your library" value="' + esc(store.get('libq', '')) + '">';
  h += '<div class="chips">' + tabs.map(([k, n]) => `<div class="chip ${k === sub ? 'on' : ''}" data-a="libtab" data-t="${k}">${n}</div>`).join('') + '</div>';
  if (sub === 'all') {
    const ks = Object.keys(counts);
    h += '<h2>All music</h2>' + (ks.length ? '<div class="grid2">' + ks.map(s => `<div class="scard"><b>${esc(s)}</b><span>${counts[s]}</span></div>`).join('') + '</div>' : '<div class="msg">Nothing saved yet. Play something and it lands here.</div>');
    h += '<h2>Recently played</h2>' + (hist.length ? songList(hist.slice().reverse().filter(match).slice(0, 60)) : '<div class="msg">No plays yet</div>');
  }
  else if (sub === 'fav') h += favs.length ? songList(favs.slice().reverse().filter(match)) : '<div class="msg">No favorites yet</div>';
  else if (sub === 'dl') {
    const l = Object.values(dls).map(d => d.t).filter(match);
    const miss = Object.values(dls).filter(d => d.missing).length;
    h += `<div class="msg">${l.length} song${l.length === 1 ? '' : 's'} · ${(Object.values(dls).reduce((a, d) => a + (d.bytes || 0), 0) / 1048576).toFixed(0)} MB offline</div>`;
    if (miss) h += `<div class="msg">${miss} file${miss === 1 ? ' is' : 's are'} gone from the phone. Open one and tap Download to get it again.</div>`;
    h += songList(l);
  }
  else if (sub === 'dev') {
    if (devTracks === null) loadDev();
    if (devTracks.error) h += '<div class="msg">' + esc(devTracks.error) + '</div><div class="chips"><div class="chip" data-a="askmusic">Allow music access</div></div>';
    else if (!devTracks.length) h += '<div class="msg">No music files on this phone yet. Copy songs onto it and they show up here.</div><div class="chips"><div class="chip" data-a="rescan">Scan again</div></div>';
    else h += '<div class="msg">' + devTracks.length + ' file' + (devTracks.length === 1 ? '' : 's') + ' on this phone</div>' + songList(devTracks.filter(match).slice(0, 300)) + '<div class="chips"><div class="chip" data-a="rescan">Scan again</div></div>';
  }
  else if (sub === 'pl') h += '<div class="chips"><div class="chip" data-a="newpl">+ New playlist</div></div>' + (lists.length ? lists.map((p, i) => `<div class="row" data-a="openpl" data-i="${i}"><img src="${esc(img((p.tracks[0] || {}).art))}"><div class="t"><b>${esc(p.name)}</b><span>${p.tracks.length} songs</span></div></div>`).join('') : '<div class="msg">No playlists yet</div>');
  else h += hist.length ? songList(hist.slice().reverse().filter(match).slice(0, 100)) : '<div class="msg">No plays yet</div>';
  view.innerHTML = h;
  if (sub === 'dev') fillDevArt();
  const qi = $('#libq');
  if (qi) qi.oninput = () => { store.set('libq', qi.value); const s = qi.value.toLowerCase(); for (const r of view.querySelectorAll('.row')) r.style.display = r.textContent.toLowerCase().includes(s) ? '' : 'none'; };
};
let devTracks = null;
// covers for the phone's own songs: the phone hands them over as data, a web view cannot read them itself
function fillDevArt() {
  if (!NAT || !NAT.locArt) return;
  const ims = [].slice.call(view.querySelectorAll('img[data-dev]')).slice(0, 60);
  let i = 0;
  const step = () => {
    if (i >= ims.length) return;
    const im = ims[i++];
    try { const d = NAT.locArt(im.getAttribute('data-dev')); if (d) im.src = d; } catch (e) { }
    setTimeout(step, 12);
  };
  step();
}
function loadDev() {
  devTracks = [];
  if (!NAT || !NAT.locList) { devTracks = { error: 'Reading the phone works inside the Android app' }; return; }
  try {
    const l = JSON.parse(NAT.locList());
    if (l.length && l[0] && l[0].error) devTracks = { error: 'Music access is off, so the songs on this phone cannot be listed. Allow it and scan again.' };
    else devTracks = l;
  } catch (e) { devTracks = { error: 'Could not read the music on this phone' }; }
}
pages.more = function () {
  view.innerHTML = `<h1>More</h1><div class="row" data-a="go" data-p="studio"><div class="t"><b>Studio</b><span>Equalizer, bass, 3D widen, reverb, pan, fade, speed</span></div></div>
  <div class="row" data-a="go" data-p="stats"><div class="t"><b>Stats</b><span>Listening time, top songs and artists</span></div></div>
  <div class="row" data-a="go" data-p="log"><div class="t"><b>Log</b><span>Why a song did not play, step by step</span></div></div>
  <div class="row" data-a="go" data-p="settings"><div class="t"><b>Settings</b><span>Audio Lab, playback, storage, sources, look</span></div></div>`;
};
pages.log = function () {
  const nat = NAT ? NAT.log() : '(not inside the Android app)';
  const web = jl.join('\n');
  const ord = (S.order || ['yt', 'audius', 'deezer']).join(' > ');
  const cl = S.clients || CLIENT_DEFAULT;
  view.innerHTML = topb('Log') + '<div class="chips"><div class="chip" data-a="logref">Refresh</div><div class="chip" data-a="logclr">Clear</div></div>' +
    '<div class="set"><b>Source order</b><small>Providers: ' + esc(ord) + '<br>YouTube clients: ' + esc(cl) + '<br>Deezer gives 30-second previews, never a full song.</small></div><h3>Playback</h3><textarea readonly style="width:100%;height:46vh;background:#141414;color:#cfd0d4;border:0;border-radius:10px;padding:8px;font-size:11px">' + esc(nat || '(empty)') + '</textarea><h3>App</h3><textarea readonly style="width:100%;height:18vh;background:#141414;color:#cfd0d4;border:0;border-radius:10px;padding:8px;font-size:11px">' + esc(web || '(empty)') + '</textarea>';
};
pages.stats = function () {
  const by = Object.values(stats.by); const art = {};
  by.forEach(x => { art[x.t.artist] = (art[x.t.artist] || 0) + x.ms; });
  const topA = Object.entries(art).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topS = by.sort((a, b) => b.ms - a.ms).slice(0, 10).map(x => x.t);
  view.innerHTML = topb('Stats') + `<div class="stat"><div><b>${(stats.ms / 3600000).toFixed(1)}h</b><span>listened</span></div><div><b>${by.length}</b><span>songs</span></div><div><b>${hist.length}</b><span>plays</span></div></div>` +
    '<h2>Top songs</h2>' + songList(topS) + '<h2>Top artists</h2>' + (topA.length ? topA.map(([n, ms]) => `<div class="row"><div class="t"><b>${esc(n)}</b><span>${(ms / 60000).toFixed(0)} min</span></div></div>`).join('') : '<div class="msg">Play some songs first</div>');
};
const row = (t, sub, p, icn) => `<div class="row" data-a="go" data-p="${p}"><div class="t"><b>${esc(t)}</b><span>${esc(sub)}</span></div>${ic('back').replace('<svg', '<svg style="transform:rotate(180deg);opacity:.5;width:22px;height:22px"')}</div>`;
const sw = (id, label, sub, on) => `<label class="row sw"><div class="t"><b>${esc(label)}</b>${sub ? '<span>' + esc(sub) + '</span>' : ''}</div><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
const CLIENT_DEFAULT = 'web,visionos,android_vr,ios,tv_embed';
function pushProviders() {
  if (NAT && NAT.setProviders) NAT.setProviders((S.order || ['yt', 'audius', 'deezer']).join(','), !!S.offline);
  if (NAT && NAT.setClients) NAT.setClients(S.clients || CLIENT_DEFAULT);
}
pages.settings = function () {
  view.innerHTML = topb('Settings') +
    row('Audio Lab', 'Equalizer, bass, 3D widen, reverb, pan, fade, speed', 'studio') +
    row('Playback', 'Source order, offline mode, error handling', 'set_play') +
    row('Now Playing', 'Lyrics, queue and player options', 'set_now') +
    row('Storage', 'Downloads, limits, manage and clear', 'set_store') +
    row('Sources', 'YouTube Music, Audius, Deezer, custom API', 'set_src') +
    row('Customisation', 'Accent, pure black, cover rounding, animations', 'set_look') +
    row('Playback diagnostics', 'Log: why a song did not play, step by step', 'log') +
    row('Stats', 'Listening time, top songs and artists', 'stats');
};
pages.set_play = function () {
  const ord = S.order || ['yt', 'audius', 'deezer']; const nm = { yt: 'YouTube Music', audius: 'Audius', deezer: 'Deezer (30s)' };
  let lim = { songs: 200, mb: 2048 }; try { if (NAT && NAT.dlLimits) lim = JSON.parse(NAT.dlLimits()); } catch (e) { }
  view.innerHTML = topb('Playback') + '<h3>Provider order</h3>' + ord.map((k, i) => `<div class="row"><div class="t"><b>${i + 1}. ${nm[k]}</b></div><button class="ib" data-a="ordup" data-i="${i}" ${i ? '' : 'disabled'} style="transform:rotate(90deg)">${ic('back')}</button></div>`).join('') +
    '<small style="display:block;padding:0 16px 8px;color:var(--mu)">Tap the arrow to move a source up. The player tries them in this order.</small>' +
    sw('p_off', 'Offline mode', 'Only play downloaded songs, no network', S.offline) +
    sw('p_noskip', 'Do not skip on failure', 'Always on: a failed song stops with the error and a retry, it never skips silently', true) +
    sw('p_diag', 'Show where songs play from', 'Small source badge on the player', S.badge) +
    sw('p_auto', 'Save what I play', 'After 20 seconds of a full song it is saved for offline on Wi-Fi, inside your limits of ' + lim.songs + ' songs and ' + lim.mb + ' MB. Change the limits in Storage.', S.autodl) +
    '<div class="set"><b>YouTube clients</b><input type="text" id="cl" value="' + esc(S.clients || CLIENT_DEFAULT) + '"><small>Order tried for every song: web, visionos, android_vr, ios, tv_embed. web needs the BotGuard token. Remove one that stops working, then it is skipped without a new build.</small></div>';
  $('#p_noskip').disabled = true;
  $('#cl').onchange = e => { S.clients = e.target.value.trim() || CLIENT_DEFAULT; saveS(); pushProviders(); toast('Client order saved'); };
  $('#p_off').onchange = e => { S.offline = e.target.checked; saveS(); pushProviders(); };
  $('#p_diag').onchange = e => { S.badge = e.target.checked; saveS(); };
  $('#p_auto').onchange = e => { S.autodl = e.target.checked; saveS(); };
};
pages.set_now = function () {
  view.innerHTML = topb('Now Playing') + sw('n_ly', 'Open lyrics first', 'Show lyrics when the player opens', S.lyrFirst) + sw('n_keep', 'Keep screen awake in player', '', S.awake);
  $('#n_ly').onchange = e => { S.lyrFirst = e.target.checked; saveS(); };
  $('#n_keep').onchange = e => { S.awake = e.target.checked; saveS(); };
};
pages.set_src = function () {
  view.innerHTML = topb('Sources') + sw('sy', 'YouTube Music catalog', 'All languages, albums, artists', S.ytm) + sw('sa', 'Audius', 'Full songs, independent artists', S.audius) + sw('sd', 'Deezer', '30s previews, last resort', S.deezer) +
    '<div class="set"><b>Custom source</b><input type="text" id="sv" placeholder="https://your-api-host" value="' + esc(S.saavn) + '"><small>Optional base URL of a JioSaavn-style API (needs /api/search/songs). Leave empty to turn off.</small></div>';
  const sv = () => { S.ytm = $('#sy').checked; S.audius = $('#sa').checked; S.deezer = $('#sd').checked; S.saavn = $('#sv').value.trim(); saveS(); };
  ['#sy', '#sa', '#sd', '#sv'].forEach(x => $(x).onchange = sv);
};
pages.set_look = function () {
  const accents = ['#6ea8ff', '#b388ff', '#4dd0a1', '#ff7aa2', '#ffb454'];
  view.innerHTML = topb('Customisation') + '<h3>Accent</h3><div class="chips" style="padding:8px 16px">' + accents.map(c => `<div class="chip" data-a="acc" data-c="${c}" style="background:${c};color:#000">${c === S.accent ? '✓' : '•'}</div>`).join('') + '</div>' +
    sw('l_pure', 'Pure black', 'True black background, saves battery on OLED', S.pure) + sw('l_sv', 'Data saver', 'Smaller covers', S.saver) + sw('l_an', 'Reduce animations', '', S.noanim) +
    `<div class="set"><b>Cover rounding: <span id="crv">${S.cr == null ? 12 : S.cr}</span>px</b><input type="range" id="l_cr" min="0" max="32" value="${S.cr == null ? 12 : S.cr}"></div>`;
  $('#l_pure').onchange = e => { S.pure = e.target.checked; saveS(); applyLook(); };
  $('#l_sv').onchange = e => { S.saver = e.target.checked; saveS(); };
  $('#l_an').onchange = e => { S.noanim = e.target.checked; saveS(); applyLook(); };
  $('#l_cr').oninput = e => { S.cr = +e.target.value; $('#crv').textContent = S.cr; saveS(); applyLook(); };
};
function applyLook() { document.body.classList.toggle('pure', !!S.pure); document.body.classList.toggle('noanim', !!S.noanim); document.documentElement.style.setProperty('--cr', (S.cr == null ? 12 : S.cr) + 'px'); }
pages.set_store = function () {
  const lim = NAT ? JSON.parse(NAT.dlLimits()) : { songs: 200, mb: 2048 };
  refreshDls(); const list = Object.values(dls); const used = NAT ? (NAT.dlBytes() / 1048576) : 0;
  const pct = Math.min(100, Math.round(used * 100 / Math.max(1, lim.mb)));
  view.innerHTML = topb('Storage') + `<div class="set"><b>Downloads: ${used.toFixed(0)} MB of ${lim.mb} MB</b><div style="height:10px;background:#ffffff14;border-radius:6px;margin:8px 0"><div style="height:10px;width:${pct}%;background:var(--ac);border-radius:6px"></div></div><small>${list.length} of ${lim.songs} songs. Downloads stop when either limit is reached.</small>
  <input type="number" id="lsg" value="${lim.songs}"><small>Max songs</small><input type="number" id="lmb" value="${lim.mb}"><small>Max storage (MB)</small></div>` +
    '<div class="chips"><div class="chip" data-a="dlclear">Remove all downloads</div></div><h3>Manage downloads</h3><input class="q" id="dlq" placeholder="Search downloads"><div id="dll"></div>';
  const sl = () => { if (NAT) NAT.setDlLimits(Math.max(1, +$('#lsg').value | 0), Math.max(50, +$('#lmb').value | 0)); };
  $('#lsg').onchange = sl; $('#lmb').onchange = sl;
  const draw = () => { const n = $('#dlq').value.toLowerCase(); const l = list.filter(m => !n || (m.title + ' ' + m.artist).toLowerCase().includes(n)); const k = keep(l); $('#dll').innerHTML = l.length ? l.map((t, i) => songRow(t, k, i).replace(/<button class="ib" data-a="menu"[^>]*>.*?<\/button>/, `<button class="ib" data-a="dlrm" data-id="${esc(t.id)}">${ic('more')}</button>`)).join('') : '<div class="msg">No downloads</div>'; };
  $('#dlq').oninput = draw; draw();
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
      view.innerHTML = topb(a.head.title || title) + `<div class="hero"><img src="${esc(img(arts))}"><div><b>${esc(a.head.title || title)}</b><div style="color:var(--mu);font-size:13px">${esc(a.head.sub || a.artist)} · ${tracks.length} song${tracks.length === 1 ? '' : 's'}</div><button data-a="play" data-k="${k}" data-i="0">Play</button> <button data-a="dlall" data-k="${k}" style="background:var(--card2);color:var(--tx)">Download all</button></div></div>` + tracks.map((t, i) => songRow(t, k, i)).join('');
    } catch (e) { view.innerHTML = topb(title || 'Album') + '<div class="msg">Could not load this album</div>'; }
  });
}
async function openArtist(id, title) {
  if (String(id).indexOf('aua') === 0) {
    const name = String(id).slice(3);
    go(async () => {
      view.innerHTML = topb(title || 'Artist') + '<div class="msg">Loading…</div>';
      try {
        const tracks = await srcAudius.artistTracks(name);
        const k = keep(tracks);
        view.innerHTML = topb(name) + `<div class="hero"><img src="${esc(img((tracks[0] && tracks[0].art) || ''))}" style="border-radius:50%"><div><b>${esc(name)}</b><div style="color:var(--mu);font-size:13px">${tracks.length} song${tracks.length === 1 ? '' : 's'} · Audius</div><button data-a="play" data-k="${k}" data-i="0">Play</button></div></div>` + songList(tracks);
      } catch (e) { view.innerHTML = topb(title || 'Artist') + '<div class="msg">Could not load this artist</div>'; }
    });
    return;
  }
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
let q = [], idx = -1, shuffle = false, repeat = 0, curId = '', curArtist = '', lyrics = [], lyrIdx = -1, lyrCands = [], lyrCi = 0, lyrOff = 0, showLyr = false, playing = false, posMs = 0, durMs = 0, srcTag = '';
function play(tracks, i) {
  q = tracks.slice(); idx = i; sendQueue(true); if (NAT) onTrack(q[idx]);
}
function sendQueue(autoplay) {
  if (NAT) { NAT.setQueue(JSON.stringify(q.map(slim)), idx, autoplay); NAT.setShuffle(shuffle); NAT.setRepeat(repeat); }
  else { const t = q[idx]; if (!t.url) { toast('Playback needs the Android app'); return; } A.src = t.url; A.play().catch(() => { }); onTrack(t); }
}
function onTrack(t) {
  curId = t.id; curArtist = t.artist || ''; lyrics = []; lyrIdx = -1; lyrOff = 0; srcTag = '';
  showMini(true);
  $('#mimg').src = img(t.art); $('#mtt').textContent = cleanTitle(t.title, t.artist); $('#mta').textContent = cleanArtist(t.artist);
  $('#art').src = img(t.art); $('#bg').src = img(t.art); $('#bgc').src = img(t.art); $('#fcodec').textContent = t.src || ''; $('#fcodec').style.display = t.src ? '' : 'none'; $('#ftitle span').textContent = cleanTitle(t.title, t.artist); $('#fart').textContent = t.artist; $('#flike').innerHTML = ic(isFav(t) ? 'heart' : 'heart0'); $('#flike').classList.toggle('on', isFav(t));
  hist.push({ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full, ts: Date.now() }); if (hist.length > 500) hist.shift(); store.set('hist', hist);
  const st = stats.by[t.id] || (stats.by[t.id] = { n: 0, ms: 0, t: { id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full } }); st.n++;
  store.set('stats', stats); fetchLyrics(t); updDl();
  document.querySelectorAll('.row.cur').forEach(e => e.classList.remove('cur'));
}
let lastSave = 0, lastErr = '', lastSym = '', lastSub = '';
function applyState(s) {
  playing = s.playing; posMs = s.pos; durMs = s.dur || (q[idx] ? q[idx].dur * 1000 : 0);
  if (playing && posMs > 20000 && q[idx]) autoDl(q[idx]);
  if (s.idx >= 0 && s.idx !== idx && q[s.idx]) { idx = s.idx; onTrack(q[idx]); }
  if (s.src !== srcTag) { srcTag = s.src || ''; $('#fcodec').textContent = srcTag; $('#fcodec').style.display = srcTag ? '' : 'none'; if (srcTag === '30s') toast('Only a 30-second preview is available for this one.', 5000); }
  const subKey = (s.sub || '') + '|' + (s.suba || '');
  if (subKey !== lastSub) {
    lastSub = subKey;
    if (s.sub) {
      const _up = cleanArtist(s.suba || ''), _own = ((q[idx] && q[idx].artist) || curArtist || '');
      let _t = cleanTitle(s.sub, _up);
      if (_t === String(s.sub).trim()) _t = cleanTitle(s.sub, _own);
      const _a = _own || _up;
      // Some uploads title the stream with nothing but the artist name; the app's
      // own track title is the real song name, so use that instead of showing it.
      const _keys = artistKeys(_a);
      if (!_t || _keys.has(titleKey(_t))) { const _own_t = (q[idx] && q[idx].title) || ''; if (_own_t) _t = cleanTitle(_own_t, _a); }
      $('#ftitle span').textContent = _t; $('#mtt').textContent = _t; $('#mta').textContent = 'Another upload by ' + (s.suba || _a || 'this artist');
    }
    else if (q[idx]) { $('#ftitle span').textContent = cleanTitle(q[idx].title, q[idx].artist); $('#mtt').textContent = cleanTitle(q[idx].title, q[idx].artist); $('#mta').textContent = cleanArtist(q[idx].artist); }
  }
  if (s.err && s.err !== lastErr) { lastErr = s.err; toast(s.err, 8000); jlog('Playback: ' + s.err); $('#mta').textContent = s.err; if (idx >= 0 && q[idx] && q[idx].id) failed[q[idx].id] = 1; if (document.querySelector('#full .ft')) document.querySelector('#full .ft').textContent = s.err; }
  if (!s.err) lastErr = '';
  const sym = ic(playing ? 'pause' : 'play'); if (sym !== lastSym) { lastSym = sym; $('#mpp').innerHTML = sym; $('#pp').innerHTML = sym; const _pp2 = $('#ppp'); if (_pp2) _pp2.innerHTML = sym; }
  const hp = $('#hplay');
  if (hp) { const ht = hp.getAttribute('data-tid'), on = !!(playing && q[idx] && ht && q[idx].id === ht); const hh = ic(on ? 'pause' : 'play') + (on ? ' Pause' : ' Play'); if (hp.__s !== hh) { hp.__s = hh; hp.innerHTML = hh; } }
  const d = durMs || 1; $('#mprog i').style.width = (posMs / d * 100) + '%';
  const pk = $('#pkline');
  if (pk) { let line = ''; const nw = posMs / 1000 + lyrOff; if (lyrics.length) { for (let i = 0; i < lyrics.length; i++) { if (lyrics[i].t <= nw) line = lyrics[i].x; else break; } if (!line) line = lyrics[0].x; } pk.textContent = line || 'Lyrics'; }
  if (!seeking) { $('#seek').value = posMs / d * 1000; $('#seek').style.setProperty('--p', (posMs / d * 100) + '%'); $('#cur').textContent = fmt(posMs / 1000); $('#dur').textContent = fmt(d / 1000); const _ps = $('#pseek'); if (_ps) { _ps.value = posMs / d * 1000; _ps.style.setProperty('--p', (posMs / d * 100) + '%'); $('#pcur').textContent = fmt(posMs / 1000); $('#pdur').textContent = fmt(d / 1000); } }
  $('#fart').textContent = s.err ? 'Error: ' + s.err : (q[idx] ? q[idx].artist : (s.suba || '')) + (s.buf ? '  · loading…' : (srcTag ? '  · ' + srcTag : ''));
  $('#fart').style.color = s.err ? '#ff6b6b' : '';
  $('#bslt').textContent = s.sleep ? Math.ceil(s.sleep / 60) + 'm' : 'Sleep';
  if (playing && q[idx]) { stats.ms += 400; const st = stats.by[q[idx].id]; if (st) st.ms += 400; if (Date.now() - lastSave > 10000) { lastSave = Date.now(); store.set('stats', stats); } }
  syncLyr();
}
if (NAT) setInterval(() => { try { applyState(JSON.parse(NAT.state())); } catch (e) { } }, 400);
// The WebView can be recreated while the engine keeps playing (app backgrounded and
// reopened, low memory, rotation). Ask the engine what it is playing and put the queue,
// track, position and mini player back instead of starting from an empty page.
if (NAT) { try {
  const s0 = JSON.parse(NAT.state()), qs = JSON.parse(NAT.queue() || '[]');
  if (qs && qs.length && s0.idx >= 0 && s0.idx < qs.length) {
    q = qs; idx = s0.idx;
    if (typeof s0.shuffle === 'boolean') shuffle = s0.shuffle;
    if (typeof s0.repeat === 'number') repeat = s0.repeat;
    onTrack(q[idx]); playing = !!s0.playing; applyState(s0);
  }
} catch (e) { } }
else { A.ontimeupdate = () => applyState({ playing: !A.paused, pos: A.currentTime * 1000, dur: (A.duration || 0) * 1000, idx, src: '' }); A.onplay = A.onpause = A.ontimeupdate; A.onended = () => { if (idx + 1 < q.length) { idx++; sendQueue(true); } }; }
let seeking = false;
$('#seek').oninput = () => { seeking = true; $('#seek').style.setProperty('--p', ($('#seek').value / 10) + '%'); $('#cur').textContent = fmt($('#seek').value / 1000 * durMs / 1000); };
$('#seek').onchange = () => { const ms = $('#seek').value / 1000 * durMs; if (NAT) NAT.seek(ms | 0); else A.currentTime = ms / 1000; seeking = false; };
const tgl = () => NAT ? (lastErr ? NAT.retry() : NAT.toggle()) : (A.paused ? A.play() : A.pause());
$('#pp').onclick = tgl; $('#mpp').onclick = e => { e.stopPropagation(); tgl(); };
$('#ppp').onclick = tgl; $('#pprev').onclick = () => NAT && NAT.prev(); $('#pnext').onclick = () => NAT && NAT.next();
$('#pseek').oninput = () => { seeking = true; $('#pseek').style.setProperty('--p', ($('#pseek').value / 10) + '%'); $('#pcur').textContent = fmt($('#pseek').value / 1000 * durMs / 1000); };
$('#pseek').onchange = () => { const ms = $('#pseek').value / 1000 * durMs; if (NAT) NAT.seek(ms | 0); else A.currentTime = ms / 1000; seeking = false; };
$('#next').onclick = () => NAT && NAT.next(); $('#mnext').onclick = e => { e.stopPropagation(); NAT && NAT.next(); }; $('#prev').onclick = () => NAT && NAT.prev();
$('#shuf').onclick = () => { shuffle = !shuffle; $('#shuf').style.color = shuffle ? 'var(--ac)' : ''; NAT && NAT.setShuffle(shuffle); };
$('#rep').onclick = () => { repeat = (repeat + 1) % 3; $('#rep').style.color = repeat ? 'var(--ac)' : ''; $('#rep').innerHTML = ic(repeat === 2 ? 'repeat1' : 'repeat'); NAT && NAT.setRepeat(repeat); };
$('#mini').onclick = () => { if (miniDrag.moved) { miniDrag.moved = false; return; } wireSheet(); openPlayer($('#mimg')); };
// swipe the docked mini player down to dismiss it
const miniDrag = { y0: 0, dy: 0, on: false, moved: false };
(() => {
  const m = $('#mini');
  m.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; miniDrag.on = true; miniDrag.y0 = e.clientY; miniDrag.dy = 0; miniDrag.moved = false; m.style.transition = 'none'; });
  m.addEventListener('pointermove', e => {
    if (!miniDrag.on) return;
    miniDrag.dy = Math.max(0, e.clientY - miniDrag.y0);
    if (miniDrag.dy > 8) miniDrag.moved = true;
    m.style.transform = 'translateY(' + miniDrag.dy + 'px)';
    m.style.opacity = String(Math.max(0, 1 - miniDrag.dy / 120));
  });
  const end = () => {
    if (!miniDrag.on) return;
    miniDrag.on = false;
    m.style.transition = '';
    if (miniDrag.dy > 42) { m.style.transform = ''; m.style.opacity = ''; showMini(false); }
    else { m.style.transform = ''; m.style.opacity = ''; }
  };
  m.addEventListener('pointerup', end);
  m.addEventListener('pointercancel', end);
})();
$('#close').onclick = () => { closePlayer(); };
$('#flike').onclick = () => { const t = q[idx]; if (!t) return; toggleFav(t); $('#flike').innerHTML = ic(isFav(t) ? 'heart' : 'heart0'); $('#flike').classList.toggle('on', isFav(t)); };
$('#fmenu').onclick = () => { if (q[idx]) trackMenu(q[idx]); };
$('#blyr').onclick = () => { showLyr = !showLyr; $('#lyr').style.display = showLyr ? 'block' : 'none'; $('#lt').style.display = showLyr ? 'flex' : 'none'; $('#art').style.display = showLyr ? 'none' : 'block'; $('#blyr').classList.toggle('on', showLyr); };
$('#bq').onclick = () => sheet('Queue (' + q.length + ')', q.map((t, i) => `<div class="row ${i === idx ? 'cur' : ''}" data-a="qjump" data-i="${i}"><img src="${esc(img(t.art))}" style="width:40px;height:40px"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div></div>`).join(''));
$('#bsl').onclick = () => sheet('Sleep timer', [0, 10, 20, 30, 45, 60, 90].map(m => `<a class="act" data-a="sleep" data-m="${m}">${m ? m + ' minutes' : 'Off'}</a>`).join(''));
$('#bst').onclick = () => { closePlayer(); go(pages.studio); };
$('#bdl').onclick = () => { if (q[idx]) toggleDl(q[idx]); };
// ---------- favorites, playlists, downloads ----------
function toggleFav(t) { favs = isFav(t) ? favs.filter(x => x.id !== t.id) : favs.concat([{ id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full }]); store.set('favs', favs); }
function refreshDls() { if (!NAT) return; try { const l = JSON.parse(NAT.dlList()); dls = {}; l.forEach(m => { dls[m.id] = m; }); } catch (e) { } }
function toggleDl(t) {
  if (!NAT) { toast('Downloads work inside the Android app'); return; }
  const gone = dls[t.id] && dls[t.id].missing;
  if (dls[t.id] && !gone) { NAT.dlDelete(t.id); refreshDls(); toast('Removed'); updDl(); return; }
  if (gone) { NAT.dlDelete(t.id); refreshDls(); }
  if (t.full === false) { toast('Only a 30s preview is available, not downloading'); return; }
  const meta = Object.assign(slim(t), { bytes: 0 });
  const body = JSON.stringify(Object.assign({}, meta, { t: { id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full } }));
  const onPhone = /^content:\/\//.test(t.url || '');
  const r = onPhone && NAT.dlKeep ? NAT.dlKeep(t.id, t.url || '', body) : NAT.dlStart(t.id, t.url || '', body);
  toast({ ok: onPhone ? 'Keeping it in the app…' : (gone ? 'Getting it again…' : 'Downloading…'), busy: 'Already downloading', have: 'Already downloaded', limit_songs: 'Download limit reached (songs). Change it in Storage.', limit_storage: 'Download limit reached (storage). Change it in Storage.' }[r] || r); updDl();
}
// save what he plays, so the music he listens to is there when the network is not
let autoDlTried = {};
function autoDl(t) {
  if (!NAT || !S.autodl || !t || !t.id || t.full === false) return;
  if (dls[t.id] || dlProg[t.id] != null || autoDlTried[t.id]) return;
  autoDlTried[t.id] = 1;
  try { if (NAT.wifi && !NAT.wifi()) return; } catch (e) { }
  const meta = Object.assign(slim(t), { bytes: 0 });
  const r = NAT.dlStart(t.id, t.url || '', JSON.stringify(Object.assign({}, meta, { t: { id: t.id, title: t.title, artist: t.artist, art: t.art, dur: t.dur, vid: t.vid, url: t.url, src: t.src, full: t.full } })));
  if (r === 'ok') { dlProg[t.id] = 0; toast('Saving for offline'); }
}
function updDl() {
  const t = q[idx]; if (!t) return; const p = dlProg[t.id];
  $('#bdli').innerHTML = p != null && !dls[t.id] ? '<span class="ring" style="--v:' + p + '%"></span>' : ic(dls[t.id] ? 'check' : 'download');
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
  else if (a === 'hplay') { const t = reg[d.k] && reg[d.k][+d.i]; if (t && q[idx] && q[idx].id === t.id) { if (NAT) NAT.toggle(); else if (A.paused) A.play(); else A.pause(); } else { play(reg[d.k], +d.i); } }
  else if (a === 'play') { const l = reg[d.k]; play(l, +d.i); }
  else if (a === 'fav') { e.stopPropagation(); const t = reg[d.k][+d.i]; toggleFav(t); el.innerHTML = ic(isFav(t) ? 'heart' : 'heart0'); el.classList.toggle('on', isFav(t)); }
  else if (a === 'menu') { e.stopPropagation(); trackMenu(reg[d.k][+d.i]); }
  else if (a === 'open') { if (d.kind === 'album') openAlbum(d.id, d.art, d.t); else if (d.kind === 'artist') openArtist(d.id, d.t); else if (d.kind === 'playlist') openPlaylist(d.id, d.t, d.art); }
  else if (a === 'type') { const qi = $('#q'); if (qi && qi.value.trim()) sq = qi.value.trim(); stype = d.t; document.querySelectorAll('#types .chip').forEach(c => c.classList.toggle('on', c.dataset.t === stype)); runSearch(); }
  else if (a === 'mood') { sq = d.t; addRecentQ(sq); pages.search(); }
  else if (a === 'sug') { sq = d.t; addRecentQ(sq); pages.search(); }
  else if (a === 'clearq') { localStorage.removeItem('recentq'); idleSearch(); }
  else if (a === 'libtab') { store.set('libtab', d.t); pages.lib(); }
  else if (a === 'rescan') { devTracks = null; pages.lib(); }
  else if (a === 'askmusic') { if (NAT && NAT.askMusic) NAT.askMusic(); setTimeout(() => { devTracks = null; if (tab === 'lib') pages.lib(); }, 1200); }
  else if (a === 'go') go(pages[d.p]);
  else if (a === 'ordup') { const o = S.order || ['yt', 'audius', 'deezer']; const i = +d.i; if (i > 0) { [o[i - 1], o[i]] = [o[i], o[i - 1]]; S.order = o; saveS(); pushProviders(); pages.set_play(); } }
  else if (a === 'dlclear') { if (NAT && confirm('Remove all downloaded songs?')) { Object.keys(dls).forEach(id => NAT.dlDelete(id)); refreshDls(); pages.set_store(); toast('Removed'); } }
  else if (a === 'dlrm') { if (NAT) { NAT.dlDelete(d.id); refreshDls(); pages.set_store(); toast('Removed'); } }
  else if (a === 'logref') pages.log();
  else if (a === 'logclr') { NAT && NAT.clearLog(); jl.length = 0; pages.log(); }
  else if (a === 'acc') { S.accent = d.c; saveS(); document.documentElement.style.setProperty('--ac', S.accent); pages.set_look(); }
  else if (a === 'trend') { const t = await safe(srcAudius.trending()); go(() => { view.innerHTML = topb('Trending on Audius') + songList(t); }); }
  else if (a === 'gacha') { const seeds = SHELVES.flatMap(s => s.q); const s = seeds[Math.random() * seeds.length | 0]; toast('Rolling… ' + s); const r = await safe(YTM.search(s, 'songs')); const songs = r.filter(x => x.kind === 'song').map(YTM.toTrack); if (songs.length) play([songs[Math.random() * songs.length | 0]], 0); }
  else if (a === 'newpl') { const n = prompt('Playlist name', 'New playlist'); if (n) { lists.push({ name: n.trim() || 'New playlist', tracks: [] }); store.set('lists', lists); pages.lib(); } }
  else if (a === 'openpl') { const p = lists[+d.i]; go(() => { view.innerHTML = topb(p.name) + (p.desc ? '<div class="msg">' + esc(p.desc) + '</div>' : '') + '<div class="chips">' + (p.tracks.length ? `<div class="chip" data-a="plplay" data-i="${d.i}">▶ Play all</div>` : '') + `<div class="chip" data-a="pledit" data-i="${d.i}">Edit order</div><div class="chip" data-a="plren" data-i="${d.i}">Rename</div><div class="chip" data-a="pldesc" data-i="${d.i}">Description</div><div class="chip" data-a="pldel" data-i="${d.i}">Delete</div></div>` + (p.tracks.length ? songList(p.tracks) : '<div class="msg">This playlist is empty. Add songs from any song menu.</div>'); }); }
  else if (a === 'plren') { const i = +d.i; const n = prompt('Playlist name', lists[i].name); if (n && n.trim()) { lists[i].name = n.trim(); store.set('lists', lists); pages.lib(); store.set('libtab', 'pl'); pages.lib(); toast('Renamed'); } }
  else if (a === 'pldesc') { const i = +d.i; const n = prompt('Description for this playlist', lists[i].desc || ''); lists[i].desc = (n || '').trim(); store.set('lists', lists); const p = lists[i]; go(() => { view.innerHTML = topb(p.name) + (p.desc ? '<div class="msg">' + esc(p.desc) + '</div>' : '') + '<div class="chips"><div class="chip" data-a="plplay" data-i="' + i + '">▶ Play all</div><div class="chip" data-a="pledit" data-i="' + i + '">Edit order</div></div>' + songList(p.tracks); }); }
  else if (a === 'pldel') { const i = +d.i; if (confirm('Delete the playlist "' + lists[i].name + '"? The songs stay in your library.')) { lists.splice(i, 1); store.set('lists', lists); store.set('libtab', 'pl'); pages.lib(); toast('Deleted'); } }
  else if (a === 'pledit') { const i = +d.i; const p = lists[i]; go(() => { view.innerHTML = topb('Order of ' + p.name) + (p.tracks.length ? p.tracks.map((t, k) => `<div class="row"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist || '')}</span></div><button class="ib" data-a="plup" data-i="${i}" data-k="${k}" ${k ? '' : 'disabled'} style="transform:rotate(-90deg)">${ic('back')}</button><button class="ib" data-a="pldown" data-i="${i}" data-k="${k}" ${k < p.tracks.length - 1 ? '' : 'disabled'} style="transform:rotate(90deg)">${ic('back')}</button><button class="ib" data-a="plrm" data-i="${i}" data-k="${k}">✕</button></div>`).join('') : '<div class="msg">This playlist is empty.</div>'); }); }
  else if (a === 'plup') { const i = +d.i, k = +d.k, p = lists[i]; if (k > 0) { const x = p.tracks[k - 1]; p.tracks[k - 1] = p.tracks[k]; p.tracks[k] = x; store.set('lists', lists); } const p2 = lists[i]; go(() => { view.innerHTML = topb('Order of ' + p2.name) + p2.tracks.map((t, j) => `<div class="row"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist || '')}</span></div><button class="ib" data-a="plup" data-i="${i}" data-k="${j}" ${j ? '' : 'disabled'} style="transform:rotate(-90deg)">${ic('back')}</button><button class="ib" data-a="pldown" data-i="${i}" data-k="${j}" ${j < p2.tracks.length - 1 ? '' : 'disabled'} style="transform:rotate(90deg)">${ic('back')}</button><button class="ib" data-a="plrm" data-i="${i}" data-k="${j}">✕</button></div>`).join(''); }); }
  else if (a === 'pldown') { const i = +d.i, k = +d.k, p = lists[i]; if (k < p.tracks.length - 1) { const x = p.tracks[k + 1]; p.tracks[k + 1] = p.tracks[k]; p.tracks[k] = x; store.set('lists', lists); } const p2 = lists[i]; go(() => { view.innerHTML = topb('Order of ' + p2.name) + p2.tracks.map((t, j) => `<div class="row"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist || '')}</span></div><button class="ib" data-a="plup" data-i="${i}" data-k="${j}" ${j ? '' : 'disabled'} style="transform:rotate(-90deg)">${ic('back')}</button><button class="ib" data-a="pldown" data-i="${i}" data-k="${j}" ${j < p2.tracks.length - 1 ? '' : 'disabled'} style="transform:rotate(90deg)">${ic('back')}</button><button class="ib" data-a="plrm" data-i="${i}" data-k="${j}">✕</button></div>`).join(''); }); }
  else if (a === 'plrm') { const i = +d.i, k = +d.k, p = lists[i]; p.tracks.splice(k, 1); store.set('lists', lists); const p2 = lists[i]; go(() => { view.innerHTML = topb('Order of ' + p2.name) + (p2.tracks.length ? p2.tracks.map((t, j) => `<div class="row"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist || '')}</span></div><button class="ib" data-a="plup" data-i="${i}" data-k="${j}" ${j ? '' : 'disabled'} style="transform:rotate(-90deg)">${ic('back')}</button><button class="ib" data-a="pldown" data-i="${i}" data-k="${j}" ${j < p2.tracks.length - 1 ? '' : 'disabled'} style="transform:rotate(90deg)">${ic('back')}</button><button class="ib" data-a="plrm" data-i="${i}" data-k="${j}">✕</button></div>`).join('') : '<div class="msg">This playlist is empty.</div>'); }); }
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
  else if (a === 'addpl') { const t = reg[d.k][0]; if (!lists.length) { const n = prompt('New playlist name', 'New playlist'); lists.push({ name: (n || 'New playlist').trim() || 'New playlist', tracks: [] }); } sheet('Add to playlist', lists.map((p, i) => `<a class="act" data-a="pladd" data-i="${i}" data-k="${d.k}">${esc(p.name)}</a>`).join('') + `<a class="act" data-a="plnew" data-k="${d.k}">+ New playlist</a>`); }
  else if (a === 'pladd') { lists[+d.i].tracks.push(reg[d.k][0]); store.set('lists', lists); closeSheet(); toast('Added'); }
  else if (a === 'plnew') { const n = prompt('Playlist name', 'New playlist'); if (n) { lists.push({ name: n.trim() || 'New playlist', tracks: [reg[d.k][0]] }); store.set('lists', lists); closeSheet(); toast('Created'); } }
});
window.hwBack = () => { if ($('#sheet').style.display === 'flex') { closeSheet(); return 1; } if ($('#full').style.display === 'flex') { closePlayer(); return 1; } return back() ? 1 : 0; };
applyLook(); pushProviders();
(function () {
  const set = (sel, n) => { const e = $(sel); if (e) e.innerHTML = ic(n); };
  set('#mpp', 'play'); set('#pp', 'play'); set('#mnext', 'next'); set('#next', 'next'); set('#prev', 'prev'); set('#ppp', 'play'); set('#pprev', 'prev'); set('#pnext', 'next'); set('#shuf', 'shuffle'); set('#rep', 'repeat'); set('#close', 'down'); set('#fmenu', 'more'); set('#flike', 'heart0');
  set('#bli', 'lyrics'); set('#bqi', 'queue'); set('#bdli', 'download'); set('#bsli', 'moon'); set('#bsti', 'tune');
  [['home', 'home'], ['search', 'search'], ['lib', 'lib'], ['more', 'gear']].forEach(([v, n]) => { const e = document.querySelector('#nav [data-v=' + v + '] span'); if (e) e.innerHTML = ic(n); });
  document.querySelectorAll('.chip[data-a=gacha]').forEach(e => { });
})();
setTab('home');
