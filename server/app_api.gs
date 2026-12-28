/* ===================== Compass phone app: the API door =====================
 * The phone app (hosted on GitHub Pages) sends POST requests here.
 * Same users, same passwords, same sheets as the Compass web page.
 * Only the functions listed in APP_API_ALLOW can be called from the app.
 */
var APP_API_ALLOW = ['whoami', 'logout', 'changePassword',
  'getMyTasks', 'setTaskDone', 'getSchoolTasks',
  'getSignoff', 'saveSignoff',
  'passAccess', 'getPassStudents', 'savePassCheckin', 'getPassCounsellor',
  'getBriefs', 'getMyProfile', 'getTimetable', 'getMyGrowth',
  'getWeather', 'getAqaSchedules', 'saveAqaSchedDone'];
var APP_DEVICE_DAYS = 120;

function doPost(e) {
  var out;
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    out = { ok: true, res: appRoute_(b) };
  } catch (err) {
    out = { ok: false, err: String((err && err.message) || err).replace(/^(Exception|Error):\s*/, '') };
  }
  return ContentService.createTextOutput(JSON.stringify(out, appJson_)).setMimeType(ContentService.MimeType.JSON);
}

function appJson_(k, v) {
  if (typeof v === 'number' && !isFinite(v)) return null;
  if (this[k] instanceof Date) return Utilities.formatDate(this[k], 'Asia/Dubai', "yyyy-MM-dd'T'HH:mm:ss");
  return v;
}

function appRoute_(b) {
  if (b.fn === 'appLogin') return appLogin_(b.email, b.password);
  if (b.fn === 'appResume') return appResume_(b.key);
  if (b.fn === 'appForget') return appForget_(b.key);
  if (b.fn === 'appPing') return { ok: true, at: new Date() };
  if (APP_API_ALLOW.indexOf(b.fn) < 0) throw new Error('This is not available in the app yet.');
  var g = (function () { return this; })() || globalThis;
  var f = g[b.fn];
  if (typeof f !== 'function') throw new Error('Unknown action.');
  return f.apply(null, [b.token].concat(b.args || []));
}

function appHash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8));
}

/** Sign in once on a phone: normal Compass login, plus a long-lived device key. */
function appLogin_(email, password) {
  var r = login(email, password);
  var f = findUser_(r.user.email);
  var key = Utilities.getUuid() + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('dev:' + appHash_(key), JSON.stringify({
    e: r.user.email, p: String(f.u['Password hash']).slice(0, 16), x: Date.now() + APP_DEVICE_DAYS * 864e5 }));
  log_(r.user.email, 'App sign-in', r.user.email);
  return { token: r.token, user: r.user, key: key };
}

/** Open the app again: the device key gives a fresh session, until the password changes or 120 days pass. */
function appResume_(key) {
  if (!key) throw new Error('SESSION');
  var P = PropertiesService.getScriptProperties(), id = 'dev:' + appHash_(key), raw = P.getProperty(id);
  if (!raw) throw new Error('SESSION');
  var d = JSON.parse(raw), f = findUser_(d.e);
  if (!f || !bool_(f.u.Active) || Date.now() > d.x || String(f.u['Password hash']).slice(0, 16) !== d.p) { P.deleteProperty(id); throw new Error('SESSION'); }
  d.x = Date.now() + APP_DEVICE_DAYS * 864e5;
  P.setProperty(id, JSON.stringify(d));
  return { token: newSession_(d.e), user: publicUser_(f.u) };
}

function appForget_(key) {
  if (key) PropertiesService.getScriptProperties().deleteProperty('dev:' + appHash_(key));
  return true;
}
