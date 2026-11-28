const dayLength = 86_400_000;

function dailyLimit(value, fallback) {
  if (value == null || !/^\d+$/.test(String(value))) return fallback;
  return Math.min(Number(value), 10_000);
}

// All reservations use one named Durable Object, including requests from different regions.
// The bucket is a per-day HMAC prepared by the caller. No messages or addresses reach storage.
export class ChatBudget {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.totalLimit = dailyLimit(env.WOLF_DAILY_LIMIT, 100);
    this.visitorLimit = dailyLimit(env.WOLF_IP_DAILY_LIMIT, 15);
    this.sql.exec('CREATE TABLE IF NOT EXISTS counters (bucket TEXT PRIMARY KEY, day INTEGER NOT NULL, used INTEGER NOT NULL)');
  }

  async fetch(request) {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/reserve') {
      return new Response(null, {status: 404});
    }
    const bucket = await request.text();
    if (!/^[a-f0-9]{64}$/.test(bucket)) return new Response(null, {status: 400});

    const now = Date.now();
    const today = Math.floor(now / dayLength);
    const allowed = this.storage.transactionSync(() => {
      const total = this.sql.exec("SELECT day, used FROM counters WHERE bucket = 'global'").toArray()[0];
      if (total && total.day !== today) this.sql.exec('DELETE FROM counters');
      if ((total?.day === today ? total.used : 0) >= this.totalLimit) return false;

      const visitor = this.sql.exec('SELECT used FROM counters WHERE bucket = ?', bucket).toArray()[0];
      if ((visitor?.used ?? 0) >= this.visitorLimit) return false;

      this.sql.exec(`INSERT INTO counters (bucket, day, used) VALUES ('global', ?, 1), (?, ?, 1)
        ON CONFLICT(bucket) DO UPDATE SET used = used + 1`, today, bucket, today);
      return true;
    });
    if (allowed) return new Response(null, {status: 204});
    const delay = Math.ceil(((today + 1) * dayLength - now) / 1000);
    return new Response(null, {status: 429, headers: {'Retry-After': String(delay)}});
  }
}
