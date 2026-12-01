// YouTube Music catalog (search, albums, artists, playlists) through the public web endpoints. No login.
const YTM = (() => {
  const CLIENT = { clientName: 'WEB_REMIX', clientVersion: '1.20241127.01.00', hl: 'en', gl: 'EG' };
  const FILTER = {
    songs: 'EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D',
    albums: 'EgWKAQIYAWoKEAkQChAFEAMQBA%3D%3D',
    artists: 'EgWKAQIgAWoMEA4QChADEAQQCRAF',
    playlists: 'EgeKAQQoAEABagwQDhAKEAMQBBAJEAU%3D',
    videos: 'EgWKAQIQAWoKEAkQChAFEAMQBA%3D%3D'
  };
  let postFn = null;
  const setPost = f => { postFn = f; };
  async function call(ep, body) {
    const txt = await postFn('https://music.youtube.com/youtubei/v1/' + ep + '?prettyPrint=false', JSON.stringify(Object.assign({ context: { client: CLIENT } }, body)));
    return JSON.parse(txt);
  }
  const walk = (o, fn) => {
    if (Array.isArray(o)) { for (const x of o) walk(x, fn); }
    else if (o && typeof o === 'object') { for (const k in o) { fn(k, o[k]); walk(o[k], fn); } }
  };
  const runs = r => ((r && r.runs) || []).map(x => x.text).join('');
  const thumb = o => {
    let url = '';
    walk(o, (k, v) => { if (k === 'thumbnails' && Array.isArray(v) && v.length) url = v[v.length - 1].url; });
    return url.replace(/=w\d+-h\d+[^"]*$/, '=w544-h544-l90-rj').replace(/=s\d+[^"]*$/, '=s544');
  };
  const secs = t => { const p = t.split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
  const isDur = s => /^\d+:\d\d(:\d\d)?$/.test(s);
  const TYPE_WORDS = ['Song', 'Video', 'Album', 'Single', 'EP', 'Artist', 'Playlist', 'Podcast', 'Profile'];
  function kindOf(id, vid) {
    if (vid) return 'song';
    if (!id) return 'other';
    if (id.startsWith('MPRE')) return 'album';
    if (id.startsWith('UC') || id.startsWith('MPLA')) return 'artist';
    if (id.startsWith('VL') || id.startsWith('PL') || id.startsWith('RDCLAK')) return 'playlist';
    return 'other';
  }
  function findKey(o, key) {
    let r = null;
    (function f(x) {
      if (r) return;
      if (Array.isArray(x)) { for (const y of x) f(y); }
      else if (x && typeof x === 'object') { if (key in x) { r = x[key]; return; } for (const k in x) f(x[k]); }
    })(o);
    return r;
  }
  function parseListItem(r) {
    const cols = r.flexColumns || [];
    const title = runs(cols[0] && cols[0].musicResponsiveListItemFlexColumnRenderer.text);
    const subRuns = cols[1] ? ((cols[1].musicResponsiveListItemFlexColumnRenderer.text || {}).runs || []) : [];
    let parts = [], curp = '';
    for (const x of subRuns) { if (x.text === ' \u2022 ') { parts.push(curp); curp = ''; } else curp += x.text; }
    if (curp) parts.push(curp);
    let vid = (r.playlistItemData && r.playlistItemData.videoId) || '';
    if (!vid) { const we = findKey(r.overlay || {}, 'watchEndpoint'); if (we) vid = we.videoId; }
    const be = r.navigationEndpoint && r.navigationEndpoint.browseEndpoint;
    const id = be ? be.browseId : '';
    let dur = 0;
    if (parts.length && isDur(parts[parts.length - 1])) dur = secs(parts.pop());
    if (!dur && r.fixedColumns) { const t = runs((r.fixedColumns[0].musicResponsiveListItemFixedColumnRenderer || {}).text); if (isDur(t)) dur = secs(t); }
    let type = '';
    if (parts.length && TYPE_WORDS.includes(parts[0])) type = parts.shift();
    const kind = kindOf(id, vid);
    return { kind, id: kind === 'song' ? 'yt' + vid : id, vid, title, sub: parts.join(' \u2022 '), artist: parts[0] || '', album: parts[1] || '', art: thumb(r), dur, type };
  }
  function parseTwoRow(r) {
    const title = runs(r.title);
    const sub = runs(r.subtitle);
    const be = r.navigationEndpoint && r.navigationEndpoint.browseEndpoint;
    const we = r.navigationEndpoint && r.navigationEndpoint.watchEndpoint;
    const vid = we ? we.videoId : '';
    let id = be ? be.browseId : '';
    if (!id && r.navigationEndpoint && r.navigationEndpoint.watchPlaylistEndpoint) id = 'VL' + r.navigationEndpoint.watchPlaylistEndpoint.playlistId;
    const kind = kindOf(id, vid);
    const parts = sub.split(' \u2022 ').map(s => s.trim()).filter(Boolean);
    let type = '';
    if (parts.length && TYPE_WORDS.includes(parts[0])) type = parts.shift();
    return { kind, id: kind === 'song' ? 'yt' + vid : id, vid, title, sub: parts.join(' \u2022 '), artist: parts[0] || '', album: '', art: thumb(r), dur: 0, type };
  }
  // all entities in a response, flat
  function items(resp) {
    const out = [];
    walk(resp, (k, v) => {
      if (k === 'musicResponsiveListItemRenderer') out.push(parseListItem(v));
      else if (k === 'musicTwoRowItemRenderer') out.push(parseTwoRow(v));
    });
    return out.filter(x => x.kind !== 'other' && x.title);
  }
  // shelves (title + items) for artist pages and home
  function shelves(resp) {
    const out = [];
    walk(resp, (k, v) => {
      if (k === 'musicCarouselShelfRenderer' || k === 'musicShelfRenderer') {
        let title = '';
        if (k === 'musicShelfRenderer') title = runs(v.title);
        else { const h = findKey(v.header || {}, 'title'); title = runs(h); }
        const its = [];
        for (const c of (v.contents || [])) {
          if (c.musicResponsiveListItemRenderer) its.push(parseListItem(c.musicResponsiveListItemRenderer));
          else if (c.musicTwoRowItemRenderer) its.push(parseTwoRow(c.musicTwoRowItemRenderer));
        }
        const f = its.filter(x => x.kind !== 'other' && x.title);
        if (f.length) out.push({ title: title || 'More', items: f });
      }
    });
    return out;
  }
  function header(resp) {
    const h = findKey(resp, 'musicResponsiveHeaderRenderer') || findKey(resp, 'musicImmersiveHeaderRenderer') || findKey(resp, 'musicDetailHeaderRenderer') || findKey(resp, 'musicVisualHeaderRenderer') || {};
    return { title: runs(h.title), sub: runs(h.straplineTextOne) || runs(h.subtitle), art: thumb(h), desc: runs(findKey(h, 'description') || {}) };
  }
  const search = async (q, type) => items(await call('search', Object.assign({ query: q }, type ? { params: FILTER[type] } : {})));
  // Mochy-style pages straight from YouTube Music
  const home = async () => shelves(await call('browse', { browseId: 'FEmusic_home' }));
  const moods = async () => {
    const r = await call('browse', { browseId: 'FEmusic_moods_and_genres' });
    const out = [];
    walk(r, (k, v) => { if (k === 'musicNavigationButtonRenderer') { const be = (v.clickCommand || {}).browseEndpoint; if (be) out.push({ title: runs(v.buttonText), browseId: be.browseId, params: be.params }); } });
    return out;
  };
  const moodPage = async (m) => shelves(await call('browse', { browseId: m.browseId, params: m.params }));
  const suggest = async (q) => {
    const r = await call('music/get_search_suggestions', { input: q });
    const out = [];
    walk(r, (k, v) => { if (k === 'searchSuggestionRenderer') out.push(runs(v.suggestion)); });
    return out;
  };
  const searchAllShelves = async (q) => {
    const r = await call('search', { query: q });
    const sh = shelves(r);
    const top = [];
    walk(r, (k, v) => { if (k === 'musicCardShelfRenderer') { const be = (v.title && v.title.runs && v.title.runs[0] && v.title.runs[0].navigationEndpoint) || {}; const b = be.browseEndpoint, w = be.watchEndpoint; const id = b ? b.browseId : ''; const vid = w ? w.videoId : ''; const kind = kindOf(id, vid); if (kind !== 'other') { const sub = runs(v.subtitle); const parts = sub.split(' \u2022 ').map(x => x.trim()); let type = ''; if (parts.length && TYPE_WORDS.includes(parts[0])) type = parts.shift(); top.push({ kind, id: kind === 'song' ? 'yt' + vid : id, vid, title: runs(v.title), sub: parts.join(' \u2022 '), artist: parts[0] || '', album: '', art: thumb(v), dur: 0, type }); } } });
    return { top: top[0] || null, shelves: sh };
  };
  const toTrack = x => ({ id: x.id, vid: x.vid, title: x.title, artist: x.artist || x.sub, art: x.art, dur: x.dur, src: 'YT', full: true });
  async function album(id) {
    const r = await call('browse', { browseId: id });
    const h = header(r);
    const artist = (h.sub.split(' \u2022 ')[1] || h.sub.split(' \u2022 ')[0] || '').trim();
    const tracks = [];
    walk(r, (k, v) => { if (k === 'musicShelfRenderer') for (const c of (v.contents || [])) if (c.musicResponsiveListItemRenderer) tracks.push(parseListItem(c.musicResponsiveListItemRenderer)); });
    return { head: h, artist, tracks: tracks.filter(t => t.kind === 'song').map(t => Object.assign(toTrack(t), { art: t.art || h.art, artist: t.artist && !/^\d/.test(t.artist) ? t.artist : artist, album: h.title })) };
  }
  async function artist(id) {
    const r = await call('browse', { browseId: id });
    return { head: header(r), shelves: shelves(r) };
  }
  async function playlist(id) {
    const r = await call('browse', { browseId: id });
    const h = header(r);
    const tracks = [];
    walk(r, (k, v) => { if (k === 'musicShelfRenderer' || k === 'musicPlaylistShelfRenderer') for (const c of (v.contents || [])) if (c.musicResponsiveListItemRenderer) tracks.push(parseListItem(c.musicResponsiveListItemRenderer)); });
    return { head: h, tracks: tracks.filter(t => t.kind === 'song').map(toTrack) };
  }
  return { setPost, home, moods, moodPage, suggest, searchAllShelves, search, album, artist, playlist, items, shelves, header, toTrack, FILTER };
})();
if (typeof module !== 'undefined') module.exports = YTM;
