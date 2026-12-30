const { isProduction, sessionSecret } = require('./lib/config');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');

const authRoutes = require('./routes/auth.routes');
const assetRoutes = require('./routes/asset.routes');
const riskRoutes = require('./routes/risk.routes');
const controlRoutes = require('./routes/control.routes');
const complianceRoutes = require('./routes/compliance.routes');
const userRoutes = require('./routes/user.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const archiveRoutes = require('./routes/archive.routes');
const passwordChangeRoutes = require('./routes/passwordChange.routes');

const app = express();

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      // The pages use onclick="" attributes. <script> tags are still blocked.
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null
    }
  }
}));

// There is no CORS setup on purpose. The pages and the API share one origin,
// so no other website needs to read the API.

app.use(express.json({ limit: '100kb' }));

app.use(session({
  name: 'grc.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,       // JavaScript cannot read it
    sameSite: 'lax',      // other sites cannot send it with their requests
    secure: isProduction, // HTTPS only in production
    maxAge: 8 * 60 * 60 * 1000
  }
}));

// ─── Static Files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/risks', riskRoutes);
app.use('/api/controls', controlRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/archives', archiveRoutes);
app.use('/api/password-change', passwordChangeRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// ─── SPA Fallback ─────────────────────────────────────────────────────────────
app.get('{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  // Details of a server error stay in the log.
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
});

module.exports = app;
