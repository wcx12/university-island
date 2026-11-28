import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { ChatBudget, handleChat } from './worker.mjs';
import { sqliteState } from './local-sqlite.mjs';

const port = Number(process.env.WOLF_CHAT_PORT || 4331);
const address = 'http://127.0.0.1:' + port;
const env = {
  MINIMAX_API_KEY: process.env.MINIMAX_API_KEY,
  MINIMAX_REGION: process.env.MINIMAX_REGION || 'cn',
  MINIMAX_MODEL: process.env.MINIMAX_MODEL,
  WOLF_DAILY_LIMIT: process.env.WOLF_DAILY_LIMIT,
  WOLF_IP_DAILY_LIMIT: process.env.WOLF_IP_DAILY_LIMIT,
};
const database = process.env.WOLF_BUDGET_DB || join(tmpdir(), 'university-island-wolf-budget.sqlite');
const budget = new ChatBudget(sqliteState(database), env);
const stub = { fetch: (url, init) => budget.fetch(new Request(url, init)) };
env.CHAT_BUDGET = { idFromName: name => name, get: () => stub };

const server = createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
    headers.set('CF-Connecting-IP', incoming.socket.remoteAddress || 'local');
    const client = new AbortController();
    outgoing.on('close', () => { if (!outgoing.writableEnded) client.abort(); });
    const options = { method: incoming.method, headers, signal:client.signal };
    if (incoming.method === 'POST') {
      options.body = Readable.toWeb(incoming);
      options.duplex = 'half';
    }
    const path = new URL(incoming.url, address);
    if (path.origin !== address) { outgoing.writeHead(400).end(); return; }
    const answer = await handleChat(new Request(path, options), env);
    outgoing.writeHead(answer.status, Object.fromEntries(answer.headers));
    outgoing.end(await answer.text());
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500, {'Content-Type':'application/json','Cache-Control':'no-store'});
    outgoing.end('{"error":"unavailable"}');
  }
});
server.listen(port, '127.0.0.1', () => console.log('Wolf chat preview: ' + address + '/api/wolf-chat'));
