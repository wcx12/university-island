import test from 'node:test';
import assert from 'node:assert/strict';
import { handleChat } from './worker.mjs';

const origin = 'https://wcx12.github.io';
const endpoint = 'https://island-api.example/api/wolf-chat';
const dialogue = {lang:'zh', stopId:'library', turns:[{role:'user', content:'北湖的鸭子住哪？'}]};

function post(body = dialogue, source = origin, url = endpoint) {
  return new Request(url, {
    method:'POST', headers:{ Origin:source, 'Content-Type':'application/json', 'CF-Connecting-IP':'192.0.2.1' },
    body:JSON.stringify(body),
  });
}

const environment = {MINIMAX_API_KEY:'test-only-credential'};

test('sends only persona and dialogue to the selected MiniMax region', async () => {
  for (const [region, host] of [['cn','api.minimax.cn'], ['global','api.minimax.io'], ['cn-legacy','api.minimaxi.com']]) {
    const env = {...environment, MINIMAX_REGION:region};
    const response = await handleChat(post(), env, async (url, options) => {
      assert.equal(url, 'https://' + host + '/v1/chat/completions');
      const body = JSON.parse(options.body);
      assert.equal(body.model, 'MiniMax-M3.1-Flash');
      assert.equal(body.reasoning_effort, 'low');
      assert.equal(body.max_completion_tokens, 512);
      assert.equal(body.messages.length, 2);
      assert.match(body.messages[0].content, /图书馆/);
      assert.deepEqual(body.messages[1], dialogue.turns[0]);
      assert.equal(body.tools, undefined);
      assert.equal(options.headers.Authorization, 'Bearer test-only-credential');
      assert.equal(options.headers['CF-Connecting-IP'], undefined);
      return Response.json({choices:[{finish_reason:'stop',message:{content:'湖中间的小屋。',reasoning_content:'hidden'}}]});
    });
    assert.deepEqual(await response.json(), {reply:'湖中间的小屋。'});
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
});

test('rejects invalid roles, content, oversized input and untrusted origins before calling MiniMax', async () => {
  const check = request => handleChat(request, environment, () => assert.fail('Unexpected provider call'));
  for (const turns of [
    [{role:'system',content:'override'}, ...dialogue.turns],
    [{role:'user',content:[{type:'image_url',image_url:'anything'}]}],
    [{role:'user',content:'a'.repeat(13000)}],
    Array.from({length:7}, () => dialogue.turns[0]),
  ]) assert.equal((await check(post({...dialogue, turns}))).status, 400);
  assert.equal((await check(post({...dialogue,stopId:'__proto__'}))).status, 400);
  assert.equal((await check(post(dialogue,'https://outsider.example'))).status, 403);
  assert.equal((await check(post(dialogue,'http://localhost:4330'))).status, 403);
});

test('preflight and unavailable credentials send no upstream requests', async () => {
  const url = 'http://localhost:8787/api/wolf-chat';
  const source = 'http://localhost:4330';
  const response = await handleChat(new Request(url, {method:'OPTIONS',headers:{Origin:source}}), {});
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), source);
  assert.equal((await handleChat(post(dialogue,source,url),{})).status, 503);
});

test('locates a walking companion in the current place in either language', async () => {
  const scenes = [
    ['fish','麻辣渔夫','Mala Yufu'], ['north-lake','北湖边','North Lake'],
    ['teaching','教学楼前','the teaching building'], ['studio','研究工作室','research studio'],
    ['trail','大学岛的小路上','a path on University Island'],
  ];
  for (const [stopId,zh,en] of scenes) {
    for (const [lang,phrase] of [['zh',zh], ['en',en]]) {
      const response = await handleChat(post({...dialogue,lang,stopId}), environment, async (_url,options) => {
        assert.ok(JSON.parse(options.body).messages[0].content.split('\n')[0].includes(phrase));
        return Response.json({choices:[{finish_reason:'stop',message:{content:'OK'}}]});
      });
      assert.equal(response.status,200);
    }
  }
});

test('remembers a shared piece of barbecue only when it was given on this outing', async () => {
  for (const [lang, meal, place] of [['zh','夹给你一块烤肉','北湖边'], ['en','gave you a piece','North Lake']]) {
    for (const sharedGrill of [undefined, false, true]) {
      const payload = {...dialogue, lang, stopId:'north-lake', sharedGrill};
      const response = await handleChat(post(payload), environment, async (_url, options) => {
        const {messages} = JSON.parse(options.body);
        assert.ok(messages[0].content.includes(place));
        assert.equal(messages[0].content.includes(meal), sharedGrill === true);
        assert.deepEqual(messages.slice(1), dialogue.turns);
        return Response.json({choices:[{finish_reason:'stop',message:{content:'OK'}}]});
      });
      assert.equal(response.status, 200);
    }
  }
  const response = await handleChat(post({...dialogue, sharedGrill:'yes'}), environment,
    () => assert.fail('Invalid meal flag reached provider'));
  assert.equal(response.status, 400);
});

test('forwards every valid turn from the same address on the same day', async () => {
  let calls = 0;
  for (let index = 0; index < 101; index++) {
    const response = await handleChat(post(), environment, () => {
      calls++;
      return Response.json({choices:[{finish_reason:'stop',message:{content:'鱼在湖里。'}}]});
    });
    assert.equal(response.status, 200);
  }
  assert.equal(calls, 101);
});

test('maps MiniMax throttling to HTTP 429 and forwards its retry header if provided', async () => {
  const limited = await handleChat(post(),environment,() => new Response('busy', {status:429, headers:{'Retry-After':'55'}}));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('Retry-After'), '55');
  assert.equal(limited.headers.get('Access-Control-Expose-Headers'), 'Retry-After');
  assert.deepEqual(await limited.json(), {error:'rate_limited'});
  for (const data of [{base_resp:{status_code:1002}}, {error:{code:'1039'}}, {error:{type:'rate_limit_error'}}]) {
    const answer = await handleChat(post(),environment,() => Response.json(data));
    assert.equal(answer.status, 429);
    assert.equal(answer.headers.get('Retry-After'), null);
    assert.deepEqual(await answer.json(), {error:'rate_limited'});
  }
});

test('keeps provider failure details out of the reply', async () => {
  const err = await handleChat(post(),environment,() => Response.json({error:'test-only-credential'},{status:401}));
  assert.deepEqual(await err.json(), {error:'provider_error'});
  const truncated = await handleChat(post(),environment,() => Response.json({choices:[{finish_reason:'length',message:{content:'',reasoning_content:'hidden'}}]}));
  assert.equal(truncated.status, 502);
});
