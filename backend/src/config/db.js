const mysql = require('mysql2/promise');
const fs = require('node:fs');
const crypto = require('node:crypto');

const options = {
  host: process.env.DB_HOST || 'mysql-service',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'bloguser',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'blogdb',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true,
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
};

if (process.env.DB_SSL_CA || process.env.DB_SSL_CERT) {
  if (!process.env.DB_SSL_CA || !process.env.DB_SSL_CERT) {
    throw new Error('DB_SSL_CA and DB_SSL_CERT must be configured together.');
  }

  const trustedServer = new crypto.X509Certificate(fs.readFileSync(process.env.DB_SSL_CERT));
  const trustedFingerprint = trustedServer.fingerprint256.replace(/:/g, '').toLowerCase();
  options.ssl = {
    ca: fs.readFileSync(process.env.DB_SSL_CA),
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2',
    checkServerIdentity: (_hostname, certificate) => {
      const fingerprint = crypto.createHash('sha256').update(certificate.raw).digest('hex');
      return fingerprint === trustedFingerprint
        ? undefined
        : new Error('MySQL server certificate does not match the configured certificate.');
    },
  };
}

const pool = mysql.createPool(options);

async function checkDbConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

module.exports = { pool, checkDbConnection };
