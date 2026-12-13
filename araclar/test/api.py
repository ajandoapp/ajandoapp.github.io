import os
"""Yerel test için küçük bir Supabase taklidi.

/auth/v1 (kayıt, giriş, oturum), /rest/v1 (tablolar ve rpc, PostgREST'in uygulamanın
kullandığı kadarı), /storage/v1 (fotoğraf) ve sitenin dosyalarını tek portta sunar.
Her istek Postgres'te anon ya da authenticated rolüyle ve RLS açıkken çalışır.
Kullanım: python3 api.py <site klasörü> [port]
"""
import json, os, re, sys, uuid, threading, mimetypes, hashlib
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qsl, unquote
import psycopg2, psycopg2.extras, psycopg2.pool

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8787
DSN = os.environ.get('DSN', 'host=/tmp port=54329 user=postgres dbname=t')
POOL = psycopg2.pool.ThreadedConnectionPool(1, 12, DSN)
FILES = {}  # depolama: yol -> (tür, bayt)
TOKENS = {}  # erişim anahtarı -> kullanıcı id
LOCK = threading.Lock()

OPS = {'eq': '=', 'neq': '<>', 'gt': '>', 'gte': '>=', 'lt': '<', 'lte': '<=', 'like': 'like', 'ilike': 'ilike', 'is': 'is'}
IDENT = re.compile(r'^[a-z_][a-z0-9_]*$')


def ident(s):
    if not IDENT.match(s):
        raise ValueError('bad ident ' + s)
    return '"%s"' % s


def run(uid, fn):
    conn = POOL.getconn()
    try:
        with conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                if uid:
                    cur.execute("select set_config('request.jwt.claim.sub', %s, true), set_config('request.jwt.claim.role', 'authenticated', true)", (uid,))
                    cur.execute('set local role authenticated')
                else:
                    cur.execute('set local role anon')
                return fn(cur)
    finally:
        POOL.putconn(conn)


def where(params, args):
    parts = []
    for k, v in params:
        if k in ('select', 'order', 'limit', 'offset', 'on_conflict'):
            continue
        op, _, val = v.partition('.')
        neg = False
        if op == 'not':
            neg = True
            op, _, val = val.partition('.')
        col = ident(k)
        if op == 'in':
            items = [x.strip().strip('"') for x in val.strip('()').split(',') if x.strip()]
            sql = '%s::text = any(%%s)' % col
            args.append(items)
        elif op == 'is':
            sql = '%s is %s' % (col, {'null': 'null', 'true': 'true', 'false': 'false'}[val])
        elif op in OPS:
            sql = '%s::text %s %%s' % (col, OPS[op]) if op in ('like', 'ilike') else '%s %s %%s' % (col, OPS[op])
            args.append(val.replace('*', '%') if op in ('like', 'ilike') else val)
        else:
            raise ValueError('op ' + op)
        parts.append(('not (%s)' % sql) if neg else sql)
    return (' where ' + ' and '.join(parts)) if parts else ''


def cols(params):
    sel = dict(params).get('select', '*')
    if sel == '*':
        return '*'
    return ', '.join(ident(c.strip()) for c in sel.split(','))


def order(params):
    o = dict(params).get('order')
    if not o:
        return ''
    out = []
    for p in o.split(','):
        bits = p.split('.')
        s = ident(bits[0])
        if 'desc' in bits[1:]:
            s += ' desc'
        if 'nullslast' in bits[1:]:
            s += ' nulls last'
        out.append(s)
    return ' order by ' + ', '.join(out)


def pg_error(e):
    return {'code': e.pgcode or 'XX000', 'message': (e.diag.message_primary if e.diag else str(e)) or str(e),
            'details': e.diag.message_detail if e.diag else None, 'hint': e.diag.message_hint if e.diag else None}


class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def send(self, code, body=None, ctype='application/json'):
        if isinstance(body, (dict, list, bool, int, float)) or body is None and ctype == 'application/json':
            data = json.dumps(body, default=str).encode() if body is not None else b''
        elif isinstance(body, str):
            data = body.encode()
        else:
            data = body or b''
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Methods', '*')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        return self.rfile.read(n) if n else b''

    def uid(self):
        a = self.headers.get('Authorization', '')
        if a.startswith('Bearer '):
            return TOKENS.get(a[7:])
        return None

    def do_OPTIONS(self):
        self.send(204, b'', 'text/plain')

    def do_GET(self): self.route('GET')
    def do_POST(self): self.route('POST')
    def do_PATCH(self): self.route('PATCH')
    def do_PUT(self): self.route('PUT')
    def do_DELETE(self): self.route('DELETE')

    def route(self, m):
        u = urlparse(self.path)
        p = u.path
        params = parse_qsl(u.query, keep_blank_values=True)
        try:
            if p.startswith('/auth/v1/'):
                return self.auth(m, p[9:], dict(params))
            if p.startswith('/rest/v1/rpc/'):
                return self.rpc(m, p[13:], params)
            if p.startswith('/rest/v1/'):
                return self.table(m, p[9:], params)
            if p.startswith('/storage/v1/'):
                return self.storage(m, p[12:])
            if p.startswith('/functions/v1/'):
                return self.send(200, {'sent': 0})
            return self.static(p)
        except psycopg2.Error as e:
            print('HATA', self.path, pg_error(e), flush=True)
            code = 409 if e.pgcode in ('23505', '23P01') else 403 if e.pgcode == '42501' else 400
            return self.send(code, pg_error(e))
        except ValueError as e:
            return self.send(400, {'code': 'PGRST100', 'message': str(e)})

    # ---- auth ----
    def session(self, user):
        tok = 'tok-' + uuid.uuid4().hex
        TOKENS[tok] = str(user['id'])
        u = {'id': str(user['id']), 'email': user['email'], 'role': 'authenticated', 'user_metadata': user.get('raw_user_meta_data') or {}}
        return {'access_token': tok, 'refresh_token': 'r' + tok, 'expires_in': 3600, 'token_type': 'bearer', 'user': u}

    def auth(self, m, what, q):
        b = json.loads(self.body() or b'{}')
        conn = POOL.getconn()
        try:
            with conn, conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                if what == 'signup':
                    if len(b.get('password', '')) < 6:
                        return self.send(422, {'error_code': 'weak_password', 'msg': 'Password should be at least 6 characters.'})
                    cur.execute('select 1 from auth.users where email=%s', (b['email'].lower(),))
                    if cur.fetchone():
                        return self.send(422, {'error_code': 'user_already_exists', 'msg': 'User already registered'})
                    cur.execute('insert into auth.users(email, encrypted_password, raw_user_meta_data) values (%s, %s, %s) returning id, email, raw_user_meta_data',
                                (b['email'].lower(), hashlib.sha256(b['password'].encode()).hexdigest(), json.dumps(b.get('data') or {})))
                    row = cur.fetchone()
                    if os.environ.get('CONFIRM') == '1':
                        return self.send(200, {'id': str(row['id']), 'email': row['email'], 'user_metadata': row['raw_user_meta_data']})
                    return self.send(200, self.session(row))
                if what == 'token':
                    if q.get('grant_type') == 'refresh_token':
                        t = b.get('refresh_token', '')[1:]
                        if t not in TOKENS:
                            return self.send(400, {'error': 'invalid_grant', 'error_description': 'Invalid Refresh Token'})
                        cur.execute('select id, email, raw_user_meta_data from auth.users where id=%s', (TOKENS[t],))
                        return self.send(200, self.session(cur.fetchone()))
                    cur.execute('select id, email, raw_user_meta_data from auth.users where email=%s and encrypted_password=%s',
                                (b.get('email', '').lower(), hashlib.sha256(b.get('password', '').encode()).hexdigest()))
                    r = cur.fetchone()
                    if not r:
                        return self.send(400, {'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'})
                    return self.send(200, self.session(r))
                if what == 'user':
                    uid = self.uid()
                    if not uid:
                        return self.send(401, {'msg': 'JWT expired'})
                    if m == 'PUT' and b.get('password'):
                        cur.execute('update auth.users set encrypted_password=%s where id=%s',
                                    (hashlib.sha256(b['password'].encode()).hexdigest(), uid))
                    cur.execute('select id, email from auth.users where id=%s', (uid,))
                    r = cur.fetchone()
                    return self.send(200, {'id': str(r['id']), 'email': r['email']})
                return self.send(200, {})
        finally:
            POOL.putconn(conn)

    # ---- tablolar ----
    def table(self, m, name, params):
        t = 'public.' + ident(name)
        prefer = self.headers.get('Prefer', '')
        ret = 'return=representation' in prefer
        uid = self.uid()
        if m == 'GET':
            def f(cur):
                args = []
                lim = dict(params).get('limit')
                sql = 'select %s from %s%s%s' % (cols(params), t, where(params, args), order(params))
                if lim:
                    sql += ' limit %d' % int(lim)
                cur.execute(sql, args)
                return cur.fetchall()
            return self.send(200, run(uid, f))
        if m == 'POST':
            rows = json.loads(self.body() or b'[]')
            rows = rows if isinstance(rows, list) else [rows]

            def f(cur):
                out = []
                for r in rows:
                    ks = list(r.keys())
                    vals = [json.dumps(v) if isinstance(v, (dict, list)) and not (isinstance(v, list) and v and not isinstance(v[0], (dict, list))) else v for v in r.values()]
                    sql = 'insert into %s (%s) values (%s)' % (t, ', '.join(ident(k) for k in ks), ', '.join(['%s'] * len(ks)))
                    oc = dict(params).get('on_conflict')
                    if oc and 'merge-duplicates' in prefer:
                        keys = [ident(c) for c in oc.split(',')]
                        upd = [ident(k) for k in ks if ident(k) not in keys]
                        sql += ' on conflict (%s) do %s' % (', '.join(keys), ('update set ' + ', '.join('%s = excluded.%s' % (c, c) for c in upd)) if upd else 'nothing')
                    cur.execute(sql + ' returning *', vals)
                    out.extend(cur.fetchall())
                return out
            res = run(uid, f)
            return self.send(201, res if ret else None)
        if m == 'PATCH':
            b = json.loads(self.body() or b'{}')

            def f(cur):
                args = [json.dumps(v) if isinstance(v, dict) else v for v in b.values()]
                sets = ', '.join('%s = %%s' % ident(k) for k in b.keys())
                sql = 'update %s set %s%s returning *' % (t, sets, where(params, args))
                cur.execute(sql, args)
                return cur.fetchall()
            res = run(uid, f)
            return self.send(200, res if ret else None)
        if m == 'DELETE':
            def f(cur):
                args = []
                cur.execute('delete from %s%s' % (t, where(params, args)), args)
                return []
            run(uid, f)
            return self.send(204, b'', 'text/plain')
        return self.send(405, {})

    # ---- rpc ----
    def rpc(self, m, fn, params):
        b = json.loads(self.body() or b'{}') if m == 'POST' else {k: v for k, v in params if k != 'apikey'}
        uid = self.uid()

        def f(cur):
            cur.execute("""select p.proretset, t.typname, t.typtype, p.proargnames, p.proargmodes,
                          array(select format_type(x, null) from unnest(p.proargtypes) x) as types
                          from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
                          where n.nspname = 'public' and p.proname = %s""", (fn,))
            cands = cur.fetchall()
            if not cands:
                raise psycopg2.ProgrammingError('PGRST202')
            info = cands[0]
            names = [n for n, md in zip(info['proargnames'] or [], info['proargmodes'] or ['i'] * 99) if md in ('i', 'b')]
            types = dict(zip(names, info['types']))
            args, frag = [], []
            for k, v in b.items():
                ty = types.get(k, 'text')
                frag.append('%s => %%s::%s' % (ident(k), ty))
                if isinstance(v, list) and ty.endswith('[]'):
                    args.append(v)
                else:
                    args.append(json.dumps(v) if isinstance(v, (dict, list)) else v)
            call = 'public.%s(%s)' % (ident(fn), ', '.join(frag))
            composite = info['typtype'] == 'c' or info['typname'] == 'record'
            if info['proretset'] or composite:
                cur.execute('select to_jsonb(r) as j from %s r' % call, args)
                rows = [r['j'] for r in cur.fetchall()]
                if not info['proretset']:
                    return rows[0] if rows else None
                return rows
            cur.execute('select %s as v' % call, args)
            v = cur.fetchone()['v']
            return v
        try:
            res = run(uid, f)
        except psycopg2.ProgrammingError as e:
            if str(e) == 'PGRST202':
                return self.send(404, {'code': 'PGRST202', 'message': 'function not found ' + fn})
            raise
        if isinstance(res, str) and fn == 'calendar_feed':
            return self.send(200, res, 'text/calendar')
        return self.send(200, res)

    # ---- depolama ----
    def storage(self, m, rest):
        if m == 'GET' and rest.startswith('object/public/'):
            k = unquote(rest[len('object/public/'):])
            if k in FILES:
                return self.send(200, FILES[k][1], FILES[k][0])
            return self.send(404, {'error': 'not found'})
        if m == 'POST' and rest.startswith('object/'):
            k = unquote(rest[len('object/'):])
            FILES[k] = (self.headers.get('Content-Type', 'image/jpeg'), self.body())
            return self.send(200, {'Key': k})
        if m == 'DELETE':
            b = json.loads(self.body() or b'{}')
            for k in b.get('prefixes', []):
                FILES.pop('shop-photos/' + k, None)
            return self.send(200, [])
        return self.send(404, {})

    # ---- site ----
    def static(self, p):
        p = unquote(p)
        fp = os.path.normpath(os.path.join(SITE, p.lstrip('/')))
        if not fp.startswith(SITE):
            return self.send(403, b'', 'text/plain')
        if os.path.isdir(fp):
            fp = os.path.join(fp, 'index.html')
        if not os.path.isfile(fp):
            return self.send(404, b'yok', 'text/plain')
        ct = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
        if fp.endswith('.webmanifest'):
            ct = 'application/manifest+json'
        with open(fp, 'rb') as fh:
            return self.send(200, fh.read(), ct)


if __name__ == '__main__':
    print('api hazır', PORT, flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
