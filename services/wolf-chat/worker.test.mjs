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

test('routes the Nine Gates NPC separately and derives examples from the selected round', async () => {
  const sun = {lang:'zh', stopId:'center', resident:'sun123zxy', turns:dialogue.turns};
  for (const [roundId, draw, expectedRanks] of [
    ['classic', 5, [1,2,3,4,5,6,7,8,9]], ['swap', 9, [1,4,5]],
  ]) {
    for (const lang of ['zh','en']) {
      const payload = {...sun, lang, board:{roundId,draw}};
      const result = await handleChat(post(payload), environment, async (_url, opts) => {
        const {messages} = JSON.parse(opts.body);
        const prompt = messages[0].content;
        assert.match(prompt, /sun123zxy/);
        assert.doesNotMatch(prompt, /狼二夏|Lang Erxia/);
        assert.match(prompt, lang === 'zh' ? /最近验证的摸牌是/ : /last tested draw/);
        assert.deepEqual([...prompt.matchAll(/^(\d) → /gm)].map(match => Number(match[1])), expectedRanks);
        assert.deepEqual(messages.slice(1), sun.turns);
        return Response.json({choices:[{finish_reason:'stop',message:{content:'OK'}}]});
      });
      assert.deepEqual(await result.json(), {resident:'sun123zxy', reply:'OK'});
    }
  }
  for (const extra of [{resident:'other'}, {stopId:'trail'}, {sharedGrill:true},
    {board:{roundId:'unknown',draw:null}}, {board:{roundId:'classic',draw:'5'}}]) {
    const answer = await handleChat(post({...sun, ...extra}), environment, () => assert.fail('Unexpected provider call'));
    assert.equal(answer.status, 400);
  }
});

function tableChat(lang, roundId, draw, question, history = []) {
  return post({resident:'sun123zxy', stopId:'center', lang, board:{roundId, draw},
    turns:[...history, {role:'user', content:question}]});
}

test('current draw and decomposition come from the live hand even after discussing a different hand', async () => {
  const history = [{role:'user',content:'你怎样用 Lean 检验经典九莲？'},
    {role:'assistant',content:'经典九莲即 1112345678999。'}];
  const noUpstream = () => assert.fail('Round facts must come from the game');
  const examples = [
    ['zh', 'swap', 5, '我在这一局刚摸到了几万？从牌桌上读出手牌，最好给出这一摸的一种合法拆法。',
      [/1112344678999/, /刚摸了 5 万/, /将牌是 99/, /111、234、456、789/]],
    ['en', 'swap', 5, 'Read me my starting hand and show me one legal decomposition of the fourteen.',
      [/1112344678999/, /Drawing 5 wins/, /pair is 99/, /111, 234, 456, 789/, /11123445678999/]],
    ['zh', 'swap', 6, '这张能和吗，实际听哪些？', [/摸 6 万不能和/, /听 1、4、5 万/]],
    ['en', 'swap', 5, 'What about a six?', [/Drawing 6 does not win/]],
    ['zh', 'swap', 6, '那五呢？', [/摸 5 万可以和/]],
    ['zh', 'swap', null, '本局我刚刚摸了哪张？', [/还没摸牌/]],
    ['en', 'classic', null, 'Which tiles am I waiting for?', [/1, 2, 3, 4, 5, 6, 7, 8, 9/]],
    ['zh', 'classic', 5, '我刚摸牌了，这手怎么拆？', [/摸 5 万可以和/, /将牌是 55/]],
  ];
  for (const [lang, roundId, draw, question, patterns] of examples) {
    const response = await handleChat(tableChat(lang, roundId, draw, question, history), environment, noUpstream);
    const {resident,reply} = await response.json();
    assert.equal(resident,'sun123zxy',question);
    for (const pattern of patterns) assert.match(reply,pattern);
    if (roundId === 'swap') assert.doesNotMatch(reply,/1112345678999/);
  }
  const handOnly = await handleChat(tableChat('zh', 'swap', 5, '只读一下起手的十三张'), environment, noUpstream);
  assert.equal((await handOnly.json()).reply, '桌上的十三张起手牌是 1112344678999。');
  const hint = await handleChat(tableChat('zh', 'swap', null, '这局给我一个提示'), environment, noUpstream);
  assert.doesNotMatch((await hint.json()).reply, /1、4、5/);
});

test('preserves free conversation at the table and checks unsolicited numerical board claims', async () => {
  for (const [lang,question,modelReply,expected] of [
    ['zh','你喜欢怎么学代数？','我喜欢先算一个具体的模。','我喜欢先算一个具体的模。'],
    ['zh','你研究的经典九莲与 Lean 有什么关系？','经典手牌 1112345678999 是一个例子。','经典手牌 1112345678999 是一个例子。'],
    ['zh','你觉得这张地图怎么样？当前你在做什么？','我挺喜欢北湖，在这儿坐着很安静。','我挺喜欢北湖，在这儿坐着很安静。'],
    ['en','Can you draw a duck?','I would start with an oval and a little beak.','I would start with an oval and a little beak.'],
    ['zh','你再说一遍？','是这样的，当前手牌 １１１２３４５６７８９９９。', /1112344678999/],
  ]) {
    let calls = 0;
    const result = await handleChat(tableChat(lang,'swap',5,question),environment,() => {
      calls++;
      return Response.json({choices:[{finish_reason:'stop',message:{content:modelReply}}]});
    });
    assert.equal(calls,1);
    const {reply} = await result.json();
    if (expected instanceof RegExp) {
      assert.match(reply,expected);
      assert.doesNotMatch(reply.normalize('NFKC'),/1112345678999/);
    } else assert.equal(reply,expected);
  }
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
