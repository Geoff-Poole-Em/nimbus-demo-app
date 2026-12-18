require('dotenv').config();
const path = require('path');
const express = require('express');
const requireNimbusAuth = require('./lib/requireNimbusAuth');

const app = express();
const PORT = process.env.PORT || 3001;
const NIMBUS_URL = process.env.NIMBUS_URL || 'http://localhost:3000';

app.use(express.json());

// Lets the frontend know where Nimbus lives without hardcoding it in static HTML/JS.
app.get('/api/config', (req, res) => {
  res.json({ nimbusUrl: NIMBUS_URL });
});

// The one "protected route" in this whole app, to prove the integration works.
// requireNimbusAuth does the entire job of authentication here — this app never
// touches a password, a JWT secret, or a users table.
app.get('/api/me', requireNimbusAuth({ nimbusUrl: NIMBUS_URL }), (req, res) => {
  res.json({ user: req.nimbusUser });
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Demo app running on http://localhost:${PORT}`);
  console.log(`Using Nimbus at ${NIMBUS_URL} as the login engine`);
});
