import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { handleChat } from './worker.mjs';

const port = Number(process.env.WOLF_CHAT_PORT || 4331);
const address = 'http://127.0.0.1:' + port;
const env = {
  MINIMAX_API_KEY: process.env.MINIMAX_API_KEY,
  MINIMAX_REGION: process.env.MINIMAX_REGION || 'cn',
  MINIMAX_MODEL: process.env.MINIMAX_MODEL,
};

const server = createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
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
