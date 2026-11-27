export function d1(db) {
  return { prepare(sql) {
    const make = (args) => ({
      bind: (...values) => make(values),
      async first() { return db.prepare(sql).get(...args) ?? null; },
      async all() { return { results: db.prepare(sql).all(...args), success: true }; },
      async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
    });
    return make([]);
  } };
}
