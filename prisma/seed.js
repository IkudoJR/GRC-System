/**
 * Fills the database with demo data. IT DELETES EVERYTHING FIRST, so it asks
 * for "npm run seed -- --yes" when the database already has records.
 */
require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../src/lib/db');
const { withRatings, validateRisk } = require('../src/lib/riskRules');
const { checkPassword } = require('../src/lib/passwordPolicy');
const demo = require('./demo-data');

const DAY = 24 * 60 * 60 * 1000;

/** Uses the password from .env if there is one. Otherwise it makes a random one. */
function passwordFor(name) {
  const password = process.env[`SEED_${name.toUpperCase()}_PASSWORD`] || crypto.randomBytes(12).toString('base64url');
  checkPassword(password);
  return password;
}

async function createUsers() {
  const adminPassword = passwordFor('admin');
  const analystPassword = passwordFor('analyst');
  const canEdit = { canCreate: true, canRead: true, canUpdate: true, canDelete: false };

  await prisma.user.create({
    data: { username: 'admin', password: await bcrypt.hash(adminPassword, 12), role: 'ADMIN' }
  });
  await prisma.user.create({
    data: {
      username: 'analyst',
      password: await bcrypt.hash(analystPassword, 12),
      role: 'USER',
      permissions: {
        create: [
          { entity: 'ASSET', ...canEdit },
          { entity: 'RISK', ...canEdit },
          { entity: 'CONTROL', ...canEdit },
          { entity: 'COMPLIANCE', canCreate: false, canRead: true, canUpdate: false, canDelete: false }
        ]
      }
    }
  });
  return { admin: adminPassword, analyst: analystPassword };
}

/** Creates one record per entry and returns { key: id }, so that others can link to it. */
async function createAll(entries, create) {
  const ids = {};
  for (const [key, values] of Object.entries(entries)) ids[key] = (await create(...values)).id;
  return ids;
}

/** Fails loudly on a typing mistake in the demo data instead of dropping a link. */
function idsOf(keys, ids) {
  return keys.map((key) => {
    if (!ids[key]) throw new Error(`Unknown key in the demo data: ${key}`);
    return ids[key];
  });
}

async function main() {
  const existing = await prisma.user.count();
  if (existing && !process.argv.includes('--yes')) {
    console.log('\n  The database already has data, and this would delete all of it.');
    console.log('  To continue, run:  npm run seed -- --yes\n');
    process.exitCode = 1;
    return;
  }

  for (const model of ['passwordChangeRequest', 'controlCompliance', 'riskControl', 'assetRisk', 'permission',
    'user', 'compliance', 'framework', 'securityControl', 'risk', 'archive', 'asset']) {
    await prisma[model].deleteMany();
  }

  const passwords = await createUsers();

  const assetIds = await createAll(demo.assets, (name, description, classification) =>
    prisma.asset.create({ data: { name, description, classification } }));

  const controlIds = await createAll(demo.controls, (name, description, riskFactor, status) =>
    prisma.securityControl.create({ data: { name, description, riskFactor, status } }));

  const frameworkIds = await createAll(demo.frameworks, (name, version) =>
    prisma.framework.create({ data: { name, version } }));

  const today = new Date(new Date().toISOString().slice(0, 10));
  for (const { inherent, residual, due, assets, controls, ...fields } of demo.risks) {
    const risk = {
      treatment: 'MITIGATE',
      status: 'OPEN',
      ...fields,
      inherentLikelihood: inherent[0],
      inherentImpact: inherent[1],
      residualLikelihood: residual[0],
      residualImpact: residual[1],
      dueDate: new Date(today.getTime() + due * DAY)
    };
    validateRisk(risk); // the demo data follows the same rules as the app
    await prisma.risk.create({
      data: {
        ...withRatings(risk),
        assets: { create: idsOf(assets, assetIds).map((assetId) => ({ assetId })) },
        controls: { create: idsOf(controls, controlIds).map((controlId) => ({ controlId })) }
      }
    });
  }

  for (const [framework, reference, requirement, description, status, controls, justification] of demo.requirements) {
    await prisma.compliance.create({
      data: {
        frameworkId: frameworkIds[framework], reference, requirement, description, status, justification,
        controls: { create: idsOf(controls, controlIds).map((controlId) => ({ controlId })) }
      }
    });
  }

  console.log(`\n  Loaded ${demo.risks.length} risks, ${Object.keys(controlIds).length} controls and ${demo.requirements.length} requirements.`);
  console.log('\n  Accounts (the passwords are shown only once):');
  for (const [username, password] of Object.entries(passwords)) console.log(`    ${username.padEnd(8)} ${password}`);
  console.log('');
}

main()
  .catch((error) => { console.error('\n  Seeding failed:', error.message, '\n'); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
