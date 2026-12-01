/**
 * Grants or removes admin access from the command line. This is how the first
 * admin gets created, since the API never lets anyone promote themselves.
 *
 *   Local:      npm --prefix server run set-role -- you@example.com admin
 *   Container:  node dist/scripts/set-role.js you@example.com admin
 */
import { ROLES, type Role } from '../auth.js';
import { loadConfig } from '../config.js';
import { createPgDb, createPgliteDb } from '../db.js';
import { migrate } from '../migrate.js';

const [email, role] = process.argv.slice(2);
if (!email || !ROLES.includes(role as Role)) {
  console.error(`Usage: set-role <email> <${ROLES.join('|')}>`);
  process.exit(2);
}

const config = loadConfig();
const db = config.databaseUrl
  ? createPgDb(config.databaseUrl, config.databaseSslCa)
  : await createPgliteDb(config.pgliteDir);

try {
  await migrate(db);
  const { rows } = await db.query<{ email: string; role: Role }>(
    'UPDATE users SET role = $2 WHERE email = $1 RETURNING email, role',
    [email.trim().toLowerCase(), role],
  );
  if (!rows[0]) {
    console.error(`No account with email ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`${rows[0].email} is now ${rows[0].role}`);
  }
} finally {
  await db.close();
}
