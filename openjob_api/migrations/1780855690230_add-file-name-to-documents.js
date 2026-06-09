/* eslint-disable camelcase */
exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.addColumn('documents', {
    file_name: { type: 'VARCHAR(255)' }
  });
};

exports.down = (pgm) => {
  pgm.dropColumn('documents', 'file_name');
};
