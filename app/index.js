const express = require('express');
const { initDatabase } = require('./database');
const { createRouter } = require('./routes/entries');

function createApp(dbPath) {
  const app = express();
  const db = initDatabase(dbPath);

  app.use(express.json());
  app.use('/', createRouter(db));

  app.locals.db = db;
  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
  });
}

module.exports = { createApp };
