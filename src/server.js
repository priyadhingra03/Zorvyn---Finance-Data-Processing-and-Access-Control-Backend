'use strict';

require('dotenv').config();

const createApp = require('./app');

const PORT = process.env.PORT || 3000;
const app  = createApp();

app.listen(PORT, () => {
  console.log(`✅  Finance API running on http://localhost:${PORT}`);
  console.log(`📋  API docs: see README.md`);
  console.log(`⚙️   Environment: ${process.env.NODE_ENV || 'development'}`);
});
