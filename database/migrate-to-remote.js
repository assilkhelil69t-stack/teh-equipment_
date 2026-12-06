import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const serviceUrl = process.argv[2];
const token = process.env.DATABASE_IMPORT_TOKEN;
const sourcePath = path.resolve(process.env.DB_PATH || 'database/teh_database.db');

if (!serviceUrl || !token || token.length < 32) {
  throw new Error('Provide the Render service URL and set DATABASE_IMPORT_TOKEN in your local environment.');
}

const parsedUrl = new URL(serviceUrl);
if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost' && parsedUrl.hostname !== '127.0.0.1') {
  throw new Error('Database migration requires an HTTPS service URL.');
}

const tempPath = path.join(os.tmpdir(), `teh-db-migration-${randomUUID()}.db`);
const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
let sourceClosed = false;

try {
  await source.backup(tempPath);
  source.close();
  sourceClosed = true;

  const backupDatabase = new Database(tempPath);
  try {
    backupDatabase.pragma('secure_delete = ON');
    const users = backupDatabase.prepare('SELECT id, password FROM users').all();
    const updatePassword = backupDatabase.prepare('UPDATE users SET password = ? WHERE id = ?');
    const hashLegacyPasswords = backupDatabase.transaction(() => {
      for (const user of users) {
        if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(user.password)) {
          updatePassword.run(bcrypt.hashSync(user.password, 12), user.id);
        }
      }
    });
    hashLegacyPasswords();
    backupDatabase.exec('VACUUM');
  } finally {
    backupDatabase.close();
  }

  const backup = await readFile(tempPath);
  const response = await fetch(new URL('/api/admin/import-database', parsedUrl), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.sqlite3'
    },
    body: backup
  });
  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(`Remote database import failed (${response.status}): ${responseText}`);
  }

  console.log(`Database migration completed: ${responseText}`);
} finally {
  if (!sourceClosed) {
    source.close();
  }
  await rm(tempPath, { force: true });
  await rm(`${tempPath}-journal`, { force: true });
  await rm(`${tempPath}-wal`, { force: true });
  await rm(`${tempPath}-shm`, { force: true });
}
