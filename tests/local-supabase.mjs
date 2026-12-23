// `npm run dev:local`: runs the whole ERP on this computer with a throwaway
// database, so changes can be tried without touching real records. It imitates
// only the parts of Supabase this app uses. Everything is lost when it stops.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'vite';
import { createDb, runAs } from './db.mjs';

const PORT = 54329;
const APP_PORT = 3100;
const BASE = `http://127.0.0.1:${PORT}`;
const PUBLIC = 'local-public-key';
const SECRET = 'local-secret-key';
// Local test login only; it does not exist in the real system.
const PRINCIPAL = { email: 'principal@local.test', password: 'local-principal-pass' };

const db = await createDb();
const one = async (sql, params) => (await db.query(sql, params)).rows[0];

const boss = await one('insert into auth.users (email, password) values ($1, $2) returning id', [
  PRINCIPAL.email,
  PRINCIPAL.password,
]);
await db.query(
  `insert into profiles (id, code, name, email, role, title, department, must_change_password)
   values ($1, 'LOCAL-ADM-001', 'Local Principal', $2, 'principal', 'Principal', 'Administration', false)`,
  [boss.id, PRINCIPAL.email]
);

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const fail = (status, message) => Object.assign(new Error(message), { status });

function name(text) {
  if (!/^[a-z0-9_]+$/.test(text)) throw fail(400, `bad name ${text}`);
  return `"${text}"`;
}

function userJson(u) {
  return {
    id: u.id, email: u.email, aud: 'authenticated', role: 'authenticated',
    app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString(),
  };
}

function session(u) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const claims = { sub: u.id, email: u.email, role: 'authenticated', exp };
  return {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.${encode('local')}`,
    token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: u.id, user: userJson(u),
  };
}

function signedInId(req) {
  try {
    const payload = req.headers.authorization.split('.')[1];
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).sub;
  } catch {
    return null;
  }
}

async function auth(route, method, query, body, req) {
  if (route === 'token') {
    const u =
      query.get('grant_type') === 'refresh_token'
        ? await one('select * from auth.users where id = $1 and not banned', [body.refresh_token])
        : await one('select * from auth.users where email = $1 and password = $2 and not banned', [body.email, body.password]);
    if (!u) throw fail(400, 'Invalid login credentials');
    return session(u);
  }
  if (route === 'logout') return null;
  if (route === 'user') {
    const u = await one('select * from auth.users where id = $1', [signedInId(req)]);
    if (!u) throw fail(401, 'invalid token');
    if (method === 'PUT') await db.query('update auth.users set password = $2 where id = $1', [u.id, body.password]);
    return userJson(u);
  }
  if (route.startsWith('admin/users')) {
    if (req.headers.apikey !== SECRET) throw fail(401, 'secret key required');
    const id = route.split('/')[2];
    if (method === 'POST') {
      return userJson(
        await one('insert into auth.users (email, password) values ($1, $2) returning *', [body.email, body.password])
      );
    }
    if (method === 'PUT') {
      return userJson(
        await one(
          `update auth.users set password = coalesce($2, password),
             banned = case when $3::text is null then banned else $3::text <> 'none' end
           where id = $1 returning *`,
          [id, body.password ?? null, body.ban_duration ?? null]
        )
      );
    }
  }
  throw fail(404, 'not supported by the local stand-in');
}

async function rest(route, method, query, body, req) {
  const uid = signedInId(req);
  const role = req.headers.apikey === SECRET ? 'service_role' : uid ? 'authenticated' : 'anon';
  const run = (sql, params) => runAs(db, role, uid, sql, params);

  if (route.startsWith('rpc/')) {
    await run(`select public.${name(route.slice(4))}()`);
    return null;
  }

  const table = `public.${name(route)}`;
  const params = [];
  const conditions = [];
  for (const [column, value] of query) {
    if (!value.startsWith('eq.')) continue;
    params.push(value.slice(3));
    conditions.push(`target.${name(column)}::text = $${params.length}`);
  }
  const filter = conditions.length ? ` where ${conditions.join(' and ')}` : '';

  if (method === 'GET') {
    const order = (query.get('order') ?? '').split(',').filter(Boolean).map((part) => {
      const [column, direction] = part.split('.');
      return `target.${name(column)} ${direction === 'desc' ? 'desc' : 'asc'}`;
    });
    const sorted = order.length ? ` order by ${order.join(', ')}` : '';
    const page = query.has('limit')
      ? ` limit ${Number(query.get('limit'))} offset ${Number(query.get('offset') ?? 0)}`
      : '';
    const result = await run(
      `select coalesce(json_agg(t), '[]') as data from (select target.* from ${table} target${filter}${sorted}${page}) t`,
      params
    );
    return result.rows[0].data;
  }

  if (method === 'DELETE') {
    await run(`delete from ${table} target${filter}`, params);
    return null;
  }

  const list = Array.isArray(body) ? body : [body];
  const columns = Object.keys(list[0]).map(name);
  params.push(JSON.stringify(list));
  const source = `select ${columns.join(', ')} from json_populate_recordset(null::${table}, $${params.length}::json)`;

  if (method === 'PATCH') {
    const assignments = columns.map((c) => `${c} = source.${c}`).join(', ');
    await run(`update ${table} target set ${assignments} from (${source}) source${filter}`, params);
    return null;
  }

  let upsert = '';
  if (query.has('on_conflict')) {
    const keys = query.get('on_conflict').split(',').map(name).join(', ');
    upsert = ` on conflict (${keys}) do update set ${columns.map((c) => `${c} = excluded.${c}`).join(', ')}`;
  }
  await run(`insert into ${table} (${columns.join(', ')}) ${source}${upsert}`, params);
  return null;
}

const server = http.createServer(async (req, res) => {
  const headers = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
    'content-type': 'application/json',
  };
  if (req.method === 'OPTIONS') {
    res.writeHead(204, headers).end();
    return;
  }
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString();
    const url = new URL(req.url, BASE);
    const [, service, , ...route] = url.pathname.split('/');
    const handle = service === 'auth' ? auth : rest;
    const data = await handle(route.join('/'), req.method, url.searchParams, text ? JSON.parse(text) : {}, req);
    res.writeHead(200, headers).end(JSON.stringify(data));
  } catch (e) {
    res.writeHead(e.status ?? 400, headers).end(JSON.stringify({ message: e.message, msg: e.message, code: e.code }));
  }
});
server.listen(PORT, '127.0.0.1');

// Build the app against this stand-in and serve it with the account function,
// the same way Vercel does.
const settings = {
  NEXT_PUBLIC_SUPABASE_URL: BASE,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLIC,
  SUPABASE_URL: BASE,
  SUPABASE_SECRET_KEY: SECRET,
};
Object.assign(process.env, settings);
const outDir = path.resolve('node_modules/.cache/erp-local');
await build({ build: { outDir, emptyOutDir: true }, logLevel: 'warn' });
const { POST } = await import('../api/users.ts');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const app = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/users' && req.method === 'POST') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const reply = await POST(
      new Request('http://localhost/api/users', {
        method: 'POST',
        headers: { authorization: req.headers.authorization ?? '' },
        body: Buffer.concat(chunks),
      })
    );
    res.writeHead(reply.status, { 'content-type': 'application/json' }).end(await reply.text());
    return;
  }
  const file = path.join(outDir, pathname === '/' ? 'index.html' : pathname);
  if (!file.startsWith(outDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
app.listen(APP_PORT, '127.0.0.1', () => console.log(`Local ERP ready: http://127.0.0.1:${APP_PORT}`));
