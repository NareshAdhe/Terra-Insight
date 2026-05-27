# Inventory Ledger API

REST API for inventory tracking. Built with Node.js, Express, and SQLite.

## Install dependencies

```bash
npm install
```

## Run the server

```bash
npm start
```

## Run the tests

```bash
npm test
```

## Assumptions

- `warehouse_id` accepts uppercase A-Z, digits 0-9, and hyphens (2-20 characters).
- `created_at` is auto-set by SQLite to current UTC time on insert.
- Uniqueness constraint `(warehouse_id, category, item_name, week_number)` is enforced at the database level.
