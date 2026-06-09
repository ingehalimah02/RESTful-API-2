#!/usr/bin/env node
// ============================================================
// FILE: generate-migrations.js
// FUNGSI: Membuat ulang semua file migration dengan timestamp
//         unix yang benar (sesuai requirement Dicoding)
// CARA PAKAI: node generate-migrations.js
// ============================================================

const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, 'migrations');

// Hapus semua migration lama
if (fs.existsSync(migrationsDir)) {
  const files = fs.readdirSync(migrationsDir);
  files.forEach(f => fs.unlinkSync(path.join(migrationsDir, f)));
  console.log('✅ Migration lama dihapus');
}

// Fungsi buat file migration dengan timestamp unix sekarang (milidetik - 13 digit)
let baseTimestamp = Date.now() - 10000;

const createMigration = (name, content) => {
  baseTimestamp += 1000; // increment 1 detik agar urut
  const filename = `${baseTimestamp}_${name}.js`;
  const filepath = path.join(migrationsDir, filename);
  fs.writeFileSync(filepath, content);
  console.log(`✅ Dibuat: ${filename}`);
  return filename;
};

// ─── 1. USERS ─────────────────────────────────────────────────
createMigration('create-users', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('users', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    name: { type: 'VARCHAR(100)', notNull: true },
    email: { type: 'VARCHAR(100)', notNull: true, unique: true },
    password: { type: 'TEXT', notNull: true },
    role: { type: 'VARCHAR(20)', notNull: true, default: 'jobseeker' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('users');
};
`);

// ─── 2. AUTHENTICATIONS ───────────────────────────────────────
createMigration('create-authentications', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('authentications', {
    token: { type: 'TEXT', notNull: true },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('authentications');
};
`);

// ─── 3. COMPANIES ─────────────────────────────────────────────
createMigration('create-companies', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('companies', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: { type: 'VARCHAR(50)', notNull: true, references: '"users"', onDelete: 'CASCADE' },
    name: { type: 'VARCHAR(150)', notNull: true },
    description: { type: 'TEXT' },
    address: { type: 'TEXT' },
    logo_url: { type: 'TEXT' },
    website: { type: 'VARCHAR(255)' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('companies');
};
`);

// ─── 4. CATEGORIES ────────────────────────────────────────────
createMigration('create-categories', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('categories', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    name: { type: 'VARCHAR(100)', notNull: true, unique: true },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('categories');
};
`);

// ─── 5. JOBS ──────────────────────────────────────────────────
createMigration('create-jobs', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('jobs', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    company_id: { type: 'VARCHAR(50)', notNull: true, references: '"companies"', onDelete: 'CASCADE' },
    category_id: { type: 'VARCHAR(50)', notNull: true, references: '"categories"', onDelete: 'SET NULL' },
    title: { type: 'VARCHAR(150)', notNull: true },
    description: { type: 'TEXT' },
    location: { type: 'VARCHAR(150)' },
    salary_min: { type: 'INTEGER' },
    salary_max: { type: 'INTEGER' },
    job_type: { type: 'VARCHAR(50)' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('jobs');
};
`);

// ─── 6. APPLICATIONS ──────────────────────────────────────────
createMigration('create-applications', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('applications', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: { type: 'VARCHAR(50)', notNull: true, references: '"users"', onDelete: 'CASCADE' },
    job_id: { type: 'VARCHAR(50)', notNull: true, references: '"jobs"', onDelete: 'CASCADE' },
    status: { type: 'VARCHAR(30)', notNull: true, default: 'pending' },
    cover_letter: { type: 'TEXT' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('applications');
};
`);

// ─── 7. BOOKMARKS ─────────────────────────────────────────────
createMigration('create-bookmarks', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('bookmarks', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: { type: 'VARCHAR(50)', notNull: true, references: '"users"', onDelete: 'CASCADE' },
    job_id: { type: 'VARCHAR(50)', notNull: true, references: '"jobs"', onDelete: 'CASCADE' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('bookmarks');
};
`);

// ─── 8. DOCUMENTS ─────────────────────────────────────────────
createMigration('create-documents', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('documents', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: { type: 'VARCHAR(50)', notNull: true, references: '"users"', onDelete: 'CASCADE' },
    title: { type: 'VARCHAR(150)', notNull: true },
    file_url: { type: 'TEXT', notNull: true },
    form_data: { type: 'JSONB' },
    created_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
    updated_at: { type: 'TIMESTAMP', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('documents');
};
`);

// ─── 9. ADD FILE NAME TO DOCUMENTS ────────────────────────────
createMigration('add-file-name-to-documents', `/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.addColumn('documents', {
    file_name: { type: 'VARCHAR(255)' }
  });
};

exports.down = (pgm) => {
  pgm.dropColumn('documents', 'file_name');
};
`);

console.log('\n🎉 Semua migration berhasil dibuat dengan unix timestamp!');
console.log('👉 Sekarang jalankan: npm run migrate');
