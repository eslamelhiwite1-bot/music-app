// BotGuard poToken minter, loaded by the app page (see native/BotGuard.java)

/* BotGuard client used by DJ Hwaity to mint YouTube poTokens.
   Written for this app: loads the interpreter YouTube hands out with the challenge,
   runs the program, takes a snapshot, and mints a token bound to a visitor id. */
var djVm = null, djFns = null, djSig = null, djMinter = null;

function djBridge() {
  try { if (typeof Native !== 'undefined' && Native) return Native; } catch (e) { }
  try { if (typeof DJBridge !== 'undefined' && DJBridge) return DJBridge; } catch (e) { }
  return null;
}
function djSend(kind, payload) {
  var b = djBridge();
  if (!b) return;
  try { if (kind === 'log' && b.bgLog) b.bgLog(String(payload)); else if (b[kind]) b[kind](payload); } catch (e) { }
}
function djLog(m) { djSend('log', m); }
window.onerror = function (m, u, l) { djLog('js error: ' + m + ' @' + l); };
try { djLog('page ready ' + (typeof DJBridge)); } catch (e) { }

function djLoadScript(url) {
  return new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = url;
    s.onload = function () { res(1); };
    s.onerror = function () { rej(new Error('interpreter did not load')); };
    document.head.appendChild(s);
  });
}

function djB64ToBytes(b64) {
  var bin = atob(b64), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function djBytesToB64u(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function djRunCore(challengeB64, visitorData) {
  djLog('run start');
  var ch = JSON.parse(new TextDecoder().decode(djB64ToBytes(challengeB64)));
  djLog('challenge parsed');
  var bg = ch.bgChallenge || ch.challenge || ch;
  var inline = bg.interpreterJavascript && bg.interpreterJavascript.privateDoNotAccessOrElseSafeScriptWrappedValue;
  if (inline) {
    new Function(inline)();
  } else {
    var raw = bg.interpreterUrl && (bg.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue || bg.interpreterUrl);
    if (!raw) throw new Error('challenge has no interpreter');
    var u = String(raw);
    if (u.indexOf('//') === 0) u = 'https:' + u;
    djLog('loading interpreter');
    await djLoadScript(u);
    djLog('interpreter loaded');
  }
  djVm = window[bg.globalName];
  if (!djVm || typeof djVm.a !== 'function') throw new Error('botguard vm missing');
  djLog('vm ready');
  djFns = null;
  djVm.a(bg.program, function (a) { djFns = a; }, true, undefined, function () { }, [[], []]);
  var t0 = Date.now();
  while (!djFns && Date.now() - t0 < 20000) await new Promise(function (r) { setTimeout(r, 50); });
  if (!djFns) throw new Error('snapshot function never arrived');
  djLog('snapshot fn ready');
  var sig = [];
  var resp = await new Promise(function (res, rej) {
    try { djFns(res, [visitorData, null, sig, false]); } catch (e) { rej(e); }
  });
  djLog('snapshot done len ' + String(resp).length);
  var ts = Date.now();
  while ((!sig.length || typeof sig[0] !== 'function') && Date.now() - ts < 4000) {
    await new Promise(function (r) { setTimeout(r, 100); });
  }
  djLog('minter slots ' + sig.length);
  if (!sig.length || typeof sig[0] !== 'function') throw new Error('no minter factory');
  djSig = sig[0];
  djMinter = null;
  return { response: resp, requestKey: bg.interpreterHash || '' };
}

async function djMintCore(integrityToken, identifier) {
  djLog('mint start');
  if (!djSig) throw new Error('run first');
  if (!djMinter) {
    var m = djSig(djB64ToBytes(integrityToken));
    djMinter = (m && typeof m.then === 'function') ? await m : m;
  }
  if (typeof djMinter !== 'function') throw new Error('minter not created');
  var tok = djMinter(new TextEncoder().encode(identifier));
  if (tok && typeof tok.then === 'function') tok = await tok;
  if (!tok || !tok.length) throw new Error('empty token');
  return djBytesToB64u(tok);
}

window.djRun = function (challengeB64, visitorData) {
  djRunCore(challengeB64, visitorData).then(function (r) {
    djSend('bgReady', JSON.stringify({ ok: 1, response: r.response, requestKey: r.requestKey }));
  }).catch(function (e) {
    djSend('bgReady', JSON.stringify({ ok: 0, err: String(e && e.message || e) }));
  });
  return 1;
};

window.djMint = function (integrityToken, identifier) {
  djMintCore(integrityToken, identifier).then(function (t) {
    djSend('potReady', JSON.stringify({ ok: 1, token: t }));
  }).catch(function (e) {
    djSend('potReady', JSON.stringify({ ok: 0, err: String(e && e.message || e) }));
  });
  return 1;
};
