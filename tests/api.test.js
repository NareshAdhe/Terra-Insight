const request = require('supertest');
const { createApp } = require('../app/index');

let app;

beforeEach(() => {
  app = createApp(':memory:');
});

afterEach(() => {
  app.locals.db.close();
});

function validEntry(overrides = {}) {
  return {
    warehouse_id: 'WH-NORTH',
    category: 'Electronics',
    item_name: 'Resistor Pack',
    week_number: 10,
    quantity: 500,
    unit: 'units',
    recorded_by: 'Alice',
    ...overrides,
  };
}

test('T1: POST valid entry returns 201 with correct shape', async () => {
  const res = await request(app).post('/entries').send(validEntry());
  expect(res.status).toBe(201);
  expect(typeof res.body.id).toBe('number');
  expect(res.body.warehouse_id).toBe('WH-NORTH');
  expect(res.body.category).toBe('Electronics');
  expect(res.body.item_name).toBe('Resistor Pack');
  expect(res.body.week_number).toBe(10);
  expect(res.body.quantity).toBe(500);
  expect(res.body.unit).toBe('units');
  expect(res.body.recorded_by).toBe('Alice');
  expect(typeof res.body.created_at).toBe('string');
});

test('T2: POST with missing category returns 422', async () => {
  const { category, ...body } = validEntry();
  const res = await request(app).post('/entries').send(body);
  expect(res.status).toBe(422);
  expect(res.body.error).toBe('validation_error');
  expect(res.body.detail.find(d => d.field === 'category')).toBeDefined();
});

test('T3: POST with invalid category returns 422', async () => {
  const res = await request(app).post('/entries').send(validEntry({ category: 'Weapons' }));
  expect(res.status).toBe(422);
  expect(res.body.detail.find(d => d.field === 'category')).toBeDefined();
});

test('T4: POST with week_number=0 returns 422', async () => {
  const res = await request(app).post('/entries').send(validEntry({ week_number: 0 }));
  expect(res.status).toBe(422);
  expect(res.body.detail.find(d => d.field === 'week_number')).toBeDefined();
});

test('T4: POST with week_number=53 returns 422', async () => {
  const res = await request(app).post('/entries').send(validEntry({ week_number: 53 }));
  expect(res.status).toBe(422);
  expect(res.body.detail.find(d => d.field === 'week_number')).toBeDefined();
});

test('T5: POST with quantity=-1 returns 422', async () => {
  const res = await request(app).post('/entries').send(validEntry({ quantity: -1 }));
  expect(res.status).toBe(422);
  expect(res.body.detail.find(d => d.field === 'quantity')).toBeDefined();
});

test('T6: POST duplicate entry returns 409', async () => {
  await request(app).post('/entries').send(validEntry());
  const res = await request(app).post('/entries').send(validEntry());
  expect(res.status).toBe(409);
  expect(res.body.error).toBe('duplicate_entry');
  expect(res.body.message).toContain('already exists');
});

test('T7: GET /entries returns all inserted entries', async () => {
  await request(app).post('/entries').send(validEntry({ item_name: 'A', week_number: 1 }));
  await request(app).post('/entries').send(validEntry({ item_name: 'B', week_number: 2 }));
  await request(app).post('/entries').send(validEntry({ item_name: 'C', week_number: 3 }));

  const res = await request(app).get('/entries');
  expect(res.status).toBe(200);
  expect(res.body.count).toBe(3);
  expect(res.body.entries.length).toBe(3);
});

test('T8: GET /entries?category filters correctly', async () => {
  await request(app).post('/entries').send(validEntry({ category: 'Electronics', item_name: 'A' }));
  await request(app).post('/entries').send(validEntry({ category: 'Textiles', item_name: 'B' }));

  const res = await request(app).get('/entries?category=Electronics');
  expect(res.status).toBe(200);
  expect(res.body.count).toBe(1);
  expect(res.body.entries[0].category).toBe('Electronics');
});

test('T9: GET /entries?min_quantity filters correctly', async () => {
  await request(app).post('/entries').send(validEntry({ quantity: 100, item_name: 'A' }));
  await request(app).post('/entries').send(validEntry({ quantity: 500, item_name: 'B' }));
  await request(app).post('/entries').send(validEntry({ quantity: 1000, item_name: 'C' }));

  const res = await request(app).get('/entries?min_quantity=500');
  expect(res.status).toBe(200);
  expect(res.body.count).toBe(2);
  expect(res.body.entries.every(e => e.quantity >= 500)).toBe(true);
});

test('T10: GET /summary returns correct aggregation', async () => {
  await request(app).post('/entries').send(validEntry({ category: 'Electronics', item_name: 'A', week_number: 1, quantity: 100 }));
  await request(app).post('/entries').send(validEntry({ category: 'Electronics', item_name: 'B', week_number: 1, quantity: 200 }));
  await request(app).post('/entries').send(validEntry({ category: 'Textiles', item_name: 'C', week_number: 1, quantity: 50 }));

  const res = await request(app).get('/summary');
  expect(res.status).toBe(200);
  expect(res.body.summary.length).toBe(2);

  const elec = res.body.summary.find(s => s.category === 'Electronics');
  expect(elec.total_quantity).toBe(300);
  expect(elec.entry_count).toBe(2);
});

test('T11: DELETE existing entry returns 200 and removes it', async () => {
  const createRes = await request(app).post('/entries').send(validEntry());
  const id = createRes.body.id;

  const deleteRes = await request(app).delete(`/entries/${id}`);
  expect(deleteRes.status).toBe(200);
  expect(deleteRes.body.deleted).toBe(true);
  expect(deleteRes.body.id).toBe(id);

  const getRes = await request(app).get('/entries');
  expect(getRes.body.entries.find(e => e.id === id)).toBeUndefined();
});

test('T12: DELETE non-existent entry returns 404', async () => {
  const res = await request(app).delete('/entries/99999');
  expect(res.status).toBe(404);
  expect(res.body.error).toBe('not_found');
  expect(res.body.message).toContain('99999');
});
