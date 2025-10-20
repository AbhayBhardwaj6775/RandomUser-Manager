import { Router } from 'express';
import axios from 'axios';
import { pool } from '../lib/db.js';

const router = Router();

function mapUser(u) {
  return {
    uuid: u.login?.uuid,
    name: `${u.name?.first ?? ''} ${u.name?.last ?? ''}`.trim(),
    email: u.email ?? '',
    city: u.location?.city ?? '',
  };
}

router.post('/fetch', async (req, res) => {
  try {
    const targetCount = 1000;
    let inserted = 0;
    let page = 1;

    while (inserted < targetCount) {
      const url = `https://randomuser.me/api/?results=20&page=${page}`;
      const { data } = await axios.get(url);
      const results = Array.isArray(data?.results) ? data.results : [];
      if (results.length === 0) break;

      const users = results.map(mapUser).filter(u => u.uuid && u.email && u.name && u.city);
      if (users.length === 0) {
        page += 1;
        continue;
      }

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        for (const u of users) {
          await conn.query(
            `INSERT INTO users (uuid, name, email, city)
             VALUES (:uuid, :name, :email, :city)
             ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email), city = VALUES(city)`,
            u
          );
        }
        await conn.commit();
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }

      inserted += users.length;
      page += 1;
      if (page > 2000) break; // safety guard
    }

    res.json({ inserted });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch and insert users' });
  }
});

router.get('/', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || '25', 10), 1), 100);
    const name = (req.query.name || '').toString().trim();
    const email = (req.query.email || '').toString().trim();
    const city = (req.query.city || '').toString().trim();

    const where = [];
    const params = {};
    if (name) { where.push('name LIKE :name'); params.name = `%${name}%`; }
    if (email) { where.push('email LIKE :email'); params.email = `%${email}%`; }
    if (city) { where.push('city LIKE :city'); params.city = `%${city}%`; }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ count }]] = await pool.query(`SELECT COUNT(*) as count FROM users ${whereClause}`, params);

    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT uuid, name, email, city, created_at, updated_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT :limit OFFSET :offset`,
      { ...params, limit: pageSize, offset }
    );

    res.json({
      page,
      pageSize,
      total: count,
      data: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

router.put('/:uuid', async (req, res) => {
  try {
    const { uuid } = req.params;
    const { name, email, city } = req.body || {};

    if (!uuid) return res.status(400).json({ error: 'uuid is required' });
    if (!name || !email || !city) {
      return res.status(400).json({ error: 'name, email, city are required' });
    }

    const [result] = await pool.query(
      `UPDATE users SET name = :name, email = :email, city = :city WHERE uuid = :uuid`,
      { uuid, name, email, city }
    );

    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found' });

    res.json({ uuid, name, email, city });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

export default router;
