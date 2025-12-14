import express from 'express';
import Database from 'better-sqlite3';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// --- Banco de Dados (Node 18+) ---
const db = new Database('armory.db');
db.pragma('journal_mode = WAL');

// Inicializa Tabelas
db.prepare(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customerName TEXT,
    items TEXT,
    totalAmount REAL,
    status TEXT,
    createdAt TEXT,
    materials TEXT
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actionName TEXT,
    amountRaised REAL,
    createdAt TEXT
  )
`).run();

// --- Rotas da API ---
app.get('/api/orders', (req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY createdAt DESC').all();
  const orders = rows.map(order => ({
    ...order,
    id: order.id.toString(),
    items: JSON.parse(order.items || '[]'),
    materials: JSON.parse(order.materials || '{}')
  }));
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const { customerName, items, totalAmount, status, createdAt, materials } = req.body;
  const stmt = db.prepare(`
    INSERT INTO orders (customerName, items, totalAmount, status, createdAt, materials)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(customerName, JSON.stringify(items), totalAmount, status, createdAt, JSON.stringify(materials));
  res.json({ id: info.lastInsertRowid.toString() });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  res.json({ success: true });
});

app.delete('/api/orders/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  res.json({ success: true });
});

app.get('/api/actions', (req, res) => {
  const rows = db.prepare('SELECT * FROM actions ORDER BY createdAt DESC').all();
  const actions = rows.map(a => ({ ...a, id: a.id.toString() }));
  res.json(actions);
});

app.post('/api/actions', (req, res) => {
  const { actionName, amountRaised, createdAt } = req.body;
  const stmt = db.prepare('INSERT INTO actions (actionName, amountRaised, createdAt) VALUES (?, ?, ?)');
  const info = stmt.run(actionName, amountRaised, createdAt);
  res.json({ id: info.lastInsertRowid.toString() });
});

app.delete('/api/actions/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM actions WHERE id = ?').run(id);
  res.json({ success: true });
});

// --- Servir Frontend (PASTA DIST) ---
// Como estamos usando TYPE=site com BUILD, a pasta será 'dist'
app.use(express.static(path.join(__dirname, 'dist')));

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});