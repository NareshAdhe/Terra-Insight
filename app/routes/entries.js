const express = require('express');
const { validateStockEntry } = require('../validators');

function createRouter(db) {
  const router = express.Router();

  router.post('/entries', (req, res) => {
    const errors = validateStockEntry(req.body);
    if (errors.length > 0) {
      return res.status(422).json({ error: 'validation_error', detail: errors });
    }

    const { warehouse_id, category, item_name, week_number, quantity, unit, recorded_by } = req.body;

    try {
      const result = db.prepare(
        'INSERT INTO stock_entries (warehouse_id, category, item_name, week_number, quantity, unit, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(warehouse_id, category, item_name, week_number, quantity, unit, recorded_by);

      const entry = db.prepare('SELECT * FROM stock_entries WHERE id = ?').get(result.lastInsertRowid);
      return res.status(201).json(entry);
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({
          error: 'duplicate_entry',
          message: `An entry for this item in week ${week_number} already exists.`,
        });
      }
      throw err;
    }
  });

  router.get('/entries', (req, res) => {
    let sql = 'SELECT * FROM stock_entries WHERE 1=1';
    const params = [];

    if (req.query.warehouse_id) { sql += ' AND warehouse_id = ?'; params.push(req.query.warehouse_id); }
    if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
    if (req.query.week_number) { sql += ' AND week_number = ?'; params.push(Number(req.query.week_number)); }
    if (req.query.min_quantity) { sql += ' AND quantity >= ?'; params.push(Number(req.query.min_quantity)); }

    const entries = db.prepare(sql).all(...params);
    return res.status(200).json({ count: entries.length, entries });
  });

  router.get('/summary', (req, res) => {
    let sql = 'SELECT category, week_number, SUM(quantity) AS total_quantity, COUNT(*) AS entry_count FROM stock_entries WHERE 1=1';
    const params = [];

    if (req.query.warehouse_id) { sql += ' AND warehouse_id = ?'; params.push(req.query.warehouse_id); }
    if (req.query.week_number) { sql += ' AND week_number = ?'; params.push(Number(req.query.week_number)); }

    sql += ' GROUP BY category, week_number ORDER BY week_number ASC, category ASC';

    const summary = db.prepare(sql).all(...params);
    return res.status(200).json({ summary });
  });

  router.delete('/entries/:id', (req, res) => {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM stock_entries WHERE id = ?').run(id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'not_found', message: `Entry with id ${id} does not exist.` });
    }

    return res.status(200).json({ deleted: true, id });
  });

  return router;
}

module.exports = { createRouter };
