/**
 * Tests of the running API: login, permissions and the archive.
 * They need a database, so they only run when TEST_DATABASE_URL is set:
 *
 *   TEST_DATABASE_URL="postgresql://..." npm test
 *
 * Use an empty test database. The tests remove what they create.
 */
const url = process.env.TEST_DATABASE_URL;
const test = require('node:test');
const assert = require('node:assert/strict');

test('API', { skip: url ? false : 'TEST_DATABASE_URL is not set' }, async (t) => {
  process.env.DATABASE_URL = url;
  process.env.SESSION_SECRET ||= 'only-for-the-automated-tests-0123456789';

  const bcrypt = require('bcryptjs');
  const prisma = require('../src/lib/db');
  const app = require('../src/app');

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const stamp = `t${Date.now()}`;
  const password = 'correct-horse-battery';
  const hash = await bcrypt.hash(password, 4);
  const userIds = [];

  const addUser = async (name, role, permissions = []) => {
    const user = await prisma.user.create({
      data: { username: `${stamp}-${name}`, password: hash, role, permissions: { create: permissions } }
    });
    userIds.push(user.id);
    return user;
  };
  const all = { canCreate: true, canRead: true, canUpdate: true, canDelete: false };

  await addUser('admin', 'ADMIN');
  await addUser('analyst', 'USER', ['ASSET', 'RISK', 'CONTROL', 'COMPLIANCE'].map((entity) => ({ entity, ...all })));
  await addUser('assets-only', 'USER', [{ entity: 'ASSET', ...all }]);
  const leaver = await addUser('leaver', 'USER', [{ entity: 'RISK', ...all }]);

  const call = async (cookie, method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: res.status, headers: res.headers, body: await res.json() };
  };
  const login = async (name, cookie) => {
    const res = await call(cookie, 'POST', '/api/auth/login', { username: `${stamp}-${name}`, password });
    assert.equal(res.status, 200);
    return res.headers.get('set-cookie');
  };
  const cookieOf = (header) => header.split(';')[0];

  const admin = cookieOf(await login('admin'));
  let analyst = cookieOf(await login('analyst'));
  const assetsOnly = cookieOf(await login('assets-only'));

  const newRisk = {
    name: `${stamp} risk`, description: 'If this happens, then that follows.',
    inherentLikelihood: 'HIGH', inherentImpact: 'HIGH',
    residualLikelihood: 'MODERATE', residualImpact: 'HIGH'
  };

  t.after(async () => {
    const mine = { name: { startsWith: stamp } };
    await prisma.risk.deleteMany({ where: mine });
    await prisma.asset.deleteMany({ where: mine });
    await prisma.securityControl.deleteMany({ where: mine });
    await prisma.archive.deleteMany({ where: { changedBy: { startsWith: stamp } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    server.close();
    await prisma.$disconnect();
  });

  await t.test('no session, no data', async () => {
    for (const path of ['assets', 'risks', 'controls', 'compliance', 'users', 'archives', 'dashboard/stats']) {
      assert.equal((await call(null, 'GET', `/api/${path}`)).status, 401, path);
    }
  });

  await t.test('the session cookie is protected and changes at login', async () => {
    const header = await login('analyst', analyst);
    assert.match(header, /HttpOnly/);
    assert.match(header, /SameSite=Lax/);
    assert.notEqual(cookieOf(header), analyst);
    // The old session is gone, so a stolen or planted id stops working.
    assert.equal((await call(analyst, 'GET', '/api/risks')).status, 401);
    analyst = cookieOf(header);
  });

  await t.test('other websites get no access, and scripts are limited', async () => {
    const res = await fetch(`${base}/api/auth/me`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  await t.test('the server calculates the risk level and ignores extra fields', async () => {
    const { status, body } = await call(analyst, 'POST', '/api/risks',
      { ...newRisk, id: 999999, ref: 'R-999999', inherentRisk: 'VERY_LOW', residualRisk: 'VERY_LOW', isHidden: true });
    assert.equal(status, 201);
    assert.equal(body.inherentRisk, 'HIGH');
    assert.equal(body.residualRisk, 'MODERATE');
    assert.equal(body.isHidden, false);
    assert.notEqual(body.id, 999999);
    assert.notEqual(body.ref, 'R-999999');
  });

  await t.test('the risk rules apply to the API too', async () => {
    const high = { ...newRisk, residualLikelihood: 'HIGH' };
    const noOwner = await call(analyst, 'POST', '/api/risks', high);
    assert.equal(noOwner.status, 400);
    assert.match(noOwner.body.error, /needs an owner/);

    const accept = { ...high, owner: 'CISO', dueDate: '2030-01-01', treatment: 'ACCEPT', treatmentPlan: 'Within tolerance' };
    assert.match((await call(analyst, 'POST', '/api/risks', accept)).body.error, /Only an administrator/);
    assert.equal((await call(admin, 'POST', '/api/risks', accept)).status, 201);
  });

  await t.test('a user without delete permission cannot delete', async () => {
    const { body } = await call(analyst, 'POST', '/api/risks', newRisk);
    assert.equal((await call(analyst, 'DELETE', `/api/risks/${body.id}`)).status, 403);
  });

  await t.test('hidden records stay hidden, also through links and counts', async () => {
    const before = (await call(analyst, 'GET', '/api/dashboard/stats')).body.counts.risks;
    const hidden = (await call(admin, 'POST', '/api/risks', { ...newRisk, isHidden: true })).body;
    const asset = (await call(admin, 'POST', '/api/assets',
      { name: `${stamp} asset`, description: 'x', riskIds: [hidden.id] })).body;

    assert.equal((await call(analyst, 'GET', `/api/risks/${hidden.id}`)).status, 404);
    assert.equal((await call(analyst, 'PUT', `/api/risks/${hidden.id}`, { name: 'x' })).status, 400);
    assert.deepEqual((await call(analyst, 'GET', `/api/assets/${asset.id}`)).body.risks, []);
    assert.equal((await call(analyst, 'GET', '/api/dashboard/stats')).body.counts.risks, before);

    // The analyst cannot see the link, so saving must not delete it.
    assert.equal((await call(analyst, 'PUT', `/api/assets/${asset.id}`, { description: 'y', riskIds: [] })).status, 200);
    assert.equal((await call(admin, 'GET', `/api/assets/${asset.id}`)).body.risks.length, 1);
  });

  await t.test('links and dashboard follow the read permissions', async () => {
    const risk = (await call(admin, 'POST', '/api/risks', newRisk)).body;
    const asset = (await call(admin, 'POST', '/api/assets',
      { name: `${stamp} linked`, description: 'x', riskIds: [risk.id] })).body;

    assert.equal((await call(assetsOnly, 'GET', '/api/risks')).status, 403);
    assert.deepEqual((await call(assetsOnly, 'GET', `/api/assets/${asset.id}`)).body.risks, []);
    await call(assetsOnly, 'PUT', `/api/assets/${asset.id}`, { description: 'y', riskIds: [] });
    assert.equal((await call(admin, 'GET', `/api/assets/${asset.id}`)).body.risks.length, 1);

    const stats = (await call(assetsOnly, 'GET', '/api/dashboard/stats')).body;
    assert.deepEqual(Object.keys(stats), ['counts']);
    assert.deepEqual(Object.keys(stats.counts), ['assets']);
  });

  await t.test('only administrators reach users and the archive', async () => {
    assert.equal((await call(analyst, 'GET', '/api/users')).status, 403);
    assert.equal((await call(analyst, 'GET', '/api/archives')).status, 403);
    const users = (await call(admin, 'GET', '/api/users')).body;
    assert.ok(users.every((u) => !('password' in u)));
  });

  await t.test('a change can be restored from the archive', async () => {
    const risk = (await call(admin, 'POST', '/api/risks', newRisk)).body;
    await call(admin, 'PUT', `/api/risks/${risk.id}`, { name: `${stamp} renamed`, residualLikelihood: 'LOW' });
    const find = async (action) => (await call(admin, 'GET', '/api/archives')).body
      .find((a) => a.entityType === 'RISK' && a.entityId === risk.id && a.action === action);

    assert.equal((await call(admin, 'POST', `/api/archives/${(await find('UPDATE')).id}/restore`)).status, 200);
    let now = (await call(admin, 'GET', `/api/risks/${risk.id}`)).body;
    assert.equal(now.name, risk.name);
    assert.equal(now.residualRisk, 'MODERATE');

    await call(admin, 'DELETE', `/api/risks/${risk.id}`);
    assert.equal((await call(admin, 'GET', `/api/risks/${risk.id}`)).status, 404);
    const deleted = await find('DELETE');
    assert.equal(deleted.changedBy, `${stamp}-admin`);
    assert.equal((await call(admin, 'POST', `/api/archives/${deleted.id}/restore`)).status, 200);
    now = (await call(admin, 'GET', `/api/risks/${risk.id}`)).body;
    assert.equal(now.ref, risk.ref);
  });

  await t.test('a deleted user is out at once', async () => {
    const cookie = cookieOf(await login('leaver'));
    assert.equal((await call(cookie, 'GET', '/api/risks')).status, 200);
    await call(admin, 'DELETE', `/api/users/${leaver.id}`);
    assert.equal((await call(cookie, 'GET', '/api/risks')).status, 401);
  });

  await t.test('short passwords are refused', async () => {
    const res = await call(admin, 'POST', '/api/users', { username: `${stamp}-short`, password: 'admin' });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /at least 12/);
  });

  await t.test('a broken request gives a clean error', async () => {
    const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(res.status, 400);
    assert.doesNotMatch(await res.text(), /node_modules/);
    assert.equal((await call(null, 'POST', '/api/auth/login', { username: { a: 1 }, password: [] })).status, 400);
  });

  // Last, because it blocks this address.
  await t.test('repeated failed logins are blocked', async () => {
    const attempt = () => call(null, 'POST', '/api/auth/login', { username: `${stamp}-admin`, password: 'wrong' });
    const results = [];
    for (let i = 0; i < 12; i += 1) results.push((await attempt()).status);
    assert.equal(results[0], 401);
    assert.equal(results.at(-1), 429);
  });
});
