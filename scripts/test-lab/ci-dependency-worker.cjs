const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const { once } = require('node:events');
const http = require('node:http');
const { context, emit } = require('./events.cjs');

const root = path.resolve(__dirname, '../..');
const shared = createRequire(path.join(root, 'packages/shared/package.json'));
const api = createRequire(path.join(root, 'apps/api/package.json'));
const web = createRequire(path.join(root, 'apps/web/package.json'));
const runId = process.argv[3];
assert.match(runId || '', /^[a-f0-9]{12}$/);
const resources = new Set();
let failed = false;

async function test(id, title, input, expected, run) {
  await context.run(id, async () => {
    emit({ type: 'case-start', id, title, input, expected });
    let actual;
    let error;
    try {
      actual = await run();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', status: 'PASS', input, expected, actual });
    } catch (e) {
      failed = true;
      error = e;
      emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}

async function htmlCompatibility() {
  const { load } = shared('cheerio');
  const html =
    '<!doctype html><html><head><title>Sương Spa &amp; dưỡng da</title><meta name="description" content="Tư vấn dịch vụ"></head><body><main><h1>Dịch vụ chân mày</h1><section class="service"><p>Giá từ <b>900.000đ</b>.</p><a href="/tu-van">Tư vấn</a><img src="/anh.png"></section><table><tr><td>Gói A</td><td>900.000đ</td></tr></table></main></body></html>';
  const $ = load(html);
  const xml = load(
    '<rss><channel><title>Bản tin Spa</title><item><title>Chăm sóc</title><link>https://spa.example/a</link></item></channel></rss>',
    { xmlMode: true },
  );
  const { ragWebsiteMarkdown } = shared('./dist/rag-website-markdown.js');
  const { sourceProductModel, sourceDescriptionMarkdown } = shared(
    './dist/sales-product-source.js',
  );
  return {
    title: $('title').text(),
    description: $('meta[name="description"]').attr('content'),
    selected: $('main,.service').find('p').text(),
    link: $('a').attr('href'),
    tableRows: $('table > tbody > tr').length,
    rssTitle: xml('channel > item > title').text(),
    model: sourceProductModel({ description: '<p>Mã máy: SPA-01</p>' }),
    descriptionMarkdown: sourceDescriptionMarkdown(
      '<h1>Chăm sóc</h1><p>Nội dung <strong>đã xác nhận</strong>.</p>',
    ),
    rag: ragWebsiteMarkdown(
      '<body><nav>MENU</nav><main><h1>Dịch vụ</h1><p>Tư vấn kỹ trước khi chọn.</p><a href="/tu-van">Liên hệ</a><img src="/a.png"></main></body>',
      'https://spa.example/',
    ),
  };
}

async function socketCompatibility() {
  const socketRequire = createRequire(api.resolve('socket.io'));
  const engineRequire = createRequire(socketRequire.resolve('engine.io'));
  const WebSocket = engineRequire('ws');
  const wss = new WebSocket.WebSocketServer({
    host: '127.0.0.1',
    port: 0,
    perMessageDeflate: true,
  });
  resources.add(wss);
  let client;
  let io;
  let sio;
  let server;
  let timer;
  try {
    await once(wss, 'listening');
    wss.on('connection', (s) => s.on('message', (data, binary) => s.send(data, { binary })));
    client = new WebSocket(`ws://127.0.0.1:${wss.address().port}`);
    await once(client, 'open');
    const received = [];
    const complete = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('WebSocket fixture timeout')), 5000);
      client.on('message', (data, binary) => {
        received.push(binary ? data.toString('base64') : data.toString());
        if (received.length === 3) resolve();
      });
      client.once('error', reject);
    });
    client.send('Xin chào Sương Spa');
    client.send('Nội dung đã xác nhận');
    client.send(Buffer.from([0, 1, 2, 3, 4]));
    await complete;
    clearTimeout(timer);
    const compressed = client.extensions.includes('permessage-deflate');
    const closed = once(client, 'close');
    client.close();
    await closed;
    await new Promise((resolve) => wss.close(resolve));
    resources.delete(wss);

    server = http.createServer();
    resources.add(server);
    io = new (api('socket.io').Server)(server, {
      transports: ['websocket'],
      perMessageDeflate: true,
    });
    io.on('connection', (s) => s.on('fixture-echo', (message, ack) => ack(message)));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    sio = web('socket.io-client').io(`http://127.0.0.1:${server.address().port}`, {
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
      autoConnect: false,
      timeout: 5000,
    });
    const connected = new Promise((resolve, reject) => {
      sio.once('connect', resolve);
      sio.once('connect_error', reject);
    });
    sio.connect();
    await connected;
    const acknowledgements = [];
    for (const message of ['Tư vấn Sương Spa', 'Lịch hẹn đã nhận', 'Hoàn tất']) {
      acknowledgements.push(await sio.timeout(5000).emitWithAck('fixture-echo', message));
    }
    sio.disconnect();
    await new Promise((resolve) => io.close(resolve));
    resources.delete(server);
    return {
      received,
      compressed,
      acknowledgements,
      serversClosed: !server.listening && wss.address() === null,
    };
  } finally {
    clearTimeout(timer);
    if (client && client.readyState !== WebSocket.CLOSED) client.terminate();
    for (const s of wss.clients) s.terminate();
    if (resources.has(wss)) await new Promise((resolve) => wss.close(resolve));
    resources.delete(wss);
    sio?.disconnect();
    if (io && server?.listening) await new Promise((resolve) => io.close(resolve));
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    if (server) resources.delete(server);
  }
}

(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false },
    actual: {
      websiteWrites: false,
      network: 'Loopback fixtures only; no provider or application bootstrap',
    },
  });
  await test(
    'DEP-03',
    'HTML/RSS và app source consumers dùng dependency đã vá',
    {
      encoding: 'Vietnamese + entities',
      parser: 'HTML5 + XML',
      appFunctions: ['ragWebsiteMarkdown', 'sourceProductModel', 'sourceDescriptionMarkdown'],
    },
    {
      title: 'Sương Spa & dưỡng da',
      description: 'Tư vấn dịch vụ',
      selected: 'Giá từ 900.000đ.',
      link: '/tu-van',
      tableRows: 1,
      rssTitle: 'Chăm sóc',
      model: 'SPA-01',
      descriptionMarkdown: '# Chăm sóc\n\nNội dung **đã xác nhận**.',
      rag: '### Dịch vụ\n\nTư vấn kỹ trước khi chọn.\n\n[Liên hệ](https://spa.example/tu-van)',
    },
    htmlCompatibility,
  );
  await test(
    'DEP-04',
    'WebSocket/Socket.IO echo và teardown',
    {
      wsMessages: ['Xin chào Sương Spa', 'Nội dung đã xác nhận', [0, 1, 2, 3, 4]],
      socketMessages: ['Tư vấn Sương Spa', 'Lịch hẹn đã nhận', 'Hoàn tất'],
      transport: 'websocket, compression negotiation',
    },
    {
      received: ['Xin chào Sương Spa', 'Nội dung đã xác nhận', 'AAECAwQ='],
      compressed: true,
      acknowledgements: ['Tư vấn Sương Spa', 'Lịch hẹn đã nhận', 'Hoàn tất'],
      serversClosed: true,
    },
    socketCompatibility,
  );
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(() => {
    emit({
      type: 'cleanup',
      status: resources.size ? 'FAILED' : 'PASS',
      expected: { openServers: 0, websiteWrites: false },
      actual: { openServers: resources.size, websiteWrites: false },
    });
    process.exitCode = failed || resources.size ? 1 : 0;
  });
