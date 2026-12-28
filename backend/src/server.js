require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const client = require('prom-client');

const { checkDbConnection } = require('./config/db');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');

const app = express();
const PORT = process.env.PORT || 5000;
app.set('trust proxy', 1);
const corsOrigin = process.env.CORS_ORIGIN;
const corsOptions =
  !corsOrigin || corsOrigin.toLowerCase() === 'false'
    ? { origin: false }
    : corsOrigin === '*'
      ? { origin: true }
      : { origin: corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean) };

// --- Prometheus metrics ---
const register = new client.Registry();
client.collectDefaultMetrics({ register });
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
});
register.registerMetric(httpRequestDuration);

app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.path, status: res.statusCode });
  });
  next();
});

// --- Middleware ---
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('combined'));
app.use(
  '/api',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false })
);

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// Kubernetes liveness probe
app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok' }));

// Kubernetes readiness probe - verifies DB connectivity
app.get('/readyz', async (_req, res) => {
  try {
    await checkDbConnection();
    res.status(200).json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'not-ready' });
  }
});

// Prometheus scrape endpoint
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

if (require.main === module) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set before starting the API');
  }
  if (!process.env.DB_PASSWORD) {
    throw new Error('DB_PASSWORD must be set before starting the API');
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blog API listening on port ${PORT}`);
  });
}

module.exports = app;
