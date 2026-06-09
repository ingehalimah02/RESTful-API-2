/* eslint-disable camelcase */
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
