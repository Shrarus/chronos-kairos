/* Ein nachgebautes GitHub im Speicher: ein Konto, ein Repository, beliebig viele Schlüssel. Für die Angabe „netz“ von tests/lib.js:
   const gh=new GitHub(); T.auf({netz:gh.netz,lager:{'kairos2-zugang':ZU}}) */
const crypto = require('crypto');
const KOPF = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, if-none-match, content-type, x-github-api-version', 'access-control-allow-methods': 'GET,PUT,POST', 'access-control-expose-headers': 'ETag, Retry-After, X-RateLimit-Remaining, X-RateLimit-Reset' };
/* Neue Repositories benennen Dateien mit SHA-256, ältere mit SHA-1. Ohne Angabe gilt SHA-256, mit SHA1=1 davor das alte Verfahren. */
const ART = process.env.SHA1 ? 'sha1' : 'sha256';
const sha = b => crypto.createHash(ART).update(`blob ${b.length}\0`).update(b).digest('hex');
const KEY = 'github_pat_TEST0000000000000000000000', ZU = { owner: 'mara-test', repo: 'kairos-daten', key: KEY, keep: true };

class GitHub {
  constructor(o = {}) {
    this.schluessel = { [KEY]: { login: 'mara-test', repos: ['kairos-daten'], schreiben: true } };
    this.repo = { name: 'kairos-daten', private: true, datei: null, commits: [], leer: true, ...o };
    this.log = []; this.aus = false; this.vor = null;
  }
  get plan() { return this.repo.datei ? JSON.parse(this.repo.datei.toString()) : null; }
  leg(plan) { const b = Buffer.from(typeof plan === 'string' ? plan : JSON.stringify({ v: 2, cap: 13, x: {}, ...plan })); this.commit(b); }
  commit(b) { this.repo.leer = false; this.repo.datei = b; this.repo.commits.unshift({ sha: crypto.randomBytes(ART === 'sha1' ? 20 : 32).toString('hex'), b, commit: { committer: { date: new Date().toISOString() } } }); }
  antwort(m, u, kopf, body) {
    const s = this.schluessel[(kopf.authorization || '').replace('Bearer ', '')], R = this.repo, J = (st, o, h = {}) => [st, o, h];
    if (!s || s.abgelaufen) return J(401, { message: 'Bad credentials' });
    if (s.grenze) return J(403, { message: 'You have exceeded a secondary rate limit.' }, { 'retry-after': '60' });
    if (u.pathname === '/user') return J(200, { login: s.login });
    if (u.pathname === '/user/repos') return J(200, s.repos.map(name => ({ name, private: true })));
    const [, , owner, name, ...rest] = u.pathname.split('/'), p = rest.join('/');
    if (owner.toLowerCase() !== 'mara-test' || name !== R.name || R.private && !s.repos.includes(name)) return J(404, { message: 'Not Found' });
    if (!p) return J(200, { private: R.private, archived: !!R.archived });
    if (m !== 'GET' && !s.schreiben) return J(403, { message: 'Resource not accessible by personal access token' });
    if (p === 'contents/plan.json' && m === 'GET') {
      const ref = u.searchParams.get('ref'), b = ref ? R.commits.find(c => c.sha === ref)?.b : this.alt || R.datei;
      if (!b) return J(404, { message: 'Not Found' });
      const id = sha(b), tag = `W/"${id}"`;
      if (kopf['if-none-match'] === tag) return J(304, null, { etag: tag });
      return J(200, { sha: id, size: b.length, content: b.length > 1e6 ? '' : b.toString('base64').replace(/(.{60})/g, '$1\n') }, { etag: tag });
    }
    if (p === 'contents/plan.json') {
      const d = JSON.parse(body), jetzt = R.datei ? sha(R.datei) : '';
      if (jetzt && !d.sha) return J(422, { message: '"sha" wasn\'t supplied.' });
      if (jetzt !== (d.sha || '')) return J(409, { message: 'plan.json does not match' });
      this.commit(Buffer.from(d.content, 'base64')); return J(200, { content: { sha: sha(R.datei) } });
    }
    if (p === 'git/blobs') return R.leer ? J(409, { message: 'Git Repository is empty.' }) : J(201, { sha: '0' });
    if (p.startsWith('git/blobs/')) { const c = R.commits.find(c => sha(c.b) === p.slice(10)); return c ? J(200, { content: c.b.toString('base64') }) : J(404, { message: 'Not Found' }); }
    if (p === 'commits') return R.leer ? J(409, { message: 'Git Repository is empty.' }) : J(200, R.commits.map(({ sha, commit }) => ({ sha, commit })));
    return J(404, { message: 'Not Found' });
  }
  /* Für die Angabe „netz“ von tests/lib.js */
  get netz() {
    return async (route, u) => {
      const q = route.request(), m = q.method();
      if (u.host !== 'api.github.com') return route.abort();
      if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: KOPF });
      if (this.aus) return route.abort('internetdisconnected');
      this.log.push(m + ' ' + u.pathname);
      let a = this.vor?.(m, u); if (typeof a === 'function') a = a(); if (!a) a = this.antwort(m, u, await q.allHeaders(), q.postData());
      const [status, o, h] = a;
      return route.fulfill({ status, headers: { ...KOPF, 'content-type': 'application/json', ...h }, body: o ? JSON.stringify(o) : '' });
    };
  }
  zahl(was) { return this.log.filter(z => z.startsWith(was)).length; }
}
module.exports = { GitHub, KEY, ZU };
