const mysql = require('mysql2/promise');
const connection = require('./connection');

const pool = mysql.createPool({ ...connection, waitForConnections: true, connectionLimit: 10, queueLimit: 0 });

// Runs every query in `work` as one unit: all of them are saved, or none
pool.withTransaction = async (work) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = pool;
