import { DatabaseSync } from 'node:sqlite';

// The local preview uses the same quota object and transactions as the public Worker.
export function sqliteState(path = ':memory:') {
  const db = new DatabaseSync(path);
  return {
    storage: {
      sql: {
        exec(query, ...values) {
          const rows = db.prepare(query).all(...values);
          return { toArray: () => rows };
        },
      },
      transactionSync(fn) {
        db.exec('BEGIN IMMEDIATE');
        try {
          const result = fn();
          db.exec('COMMIT');
          return result;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
    },
  };
}
