const db = require('../models');

async function addColumnIfMissing(table, name, definition) {
  const columns = await db.sequelize.getQueryInterface().describeTable(table);
  if (columns[name]) return;
  await db.sequelize.getQueryInterface().addColumn(table, name, definition);
  console.log(`Added ${table}.${name}`);
}

async function migrate() {
  if (db.sequelize.getDialect() !== 'postgres') {
    throw new Error('Run this migration against the PostgreSQL database configured for deployment.');
  }

  await addColumnIfMissing('users', 'email_verified', {
    type: db.Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: true
  });
  await addColumnIfMissing('users', 'must_change_password', {
    type: db.Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: false
  });
  console.log('Seller onboarding schema is ready. Existing accounts remain verified and do not require a password change.');
}

migrate()
  .catch((error) => {
    console.error('Seller onboarding migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.sequelize.close();
  });
