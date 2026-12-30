require('dotenv').config();

module.exports = {
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'reflectai',
  charset:  'utf8mb4',
  // Cloud databases only accept encrypted connections. Leave DB_SSL empty for local MySQL.
  ...(process.env.DB_SSL === 'true' && { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
};
