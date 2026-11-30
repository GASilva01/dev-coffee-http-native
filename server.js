const http = require('node:http');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT) || 3000;
const VALID_STATUSES = new Set(['pendente', 'pronto', 'cancelado']);

// Os pedidos ficam em memória e são perdidos quando o servidor é reiniciado.
const orders = [];
let nextId = 1;

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(payload));
}

function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    // O corpo é lido diretamente dos eventos de stream do módulo HTTP nativo.
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        if (rawBody.length === 0) {
          reject(new Error('O corpo da requisição não pode estar vazio.'));
          return;
        }
        resolve(JSON.parse(rawBody));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseOrderId(idText) {
  if (!/^\d+$/.test(idText)) return null;
  const id = Number(idText);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function handleRequest(req, res) {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    sendJson(res, 400, { error: 'URL inválida.' });
    return;
  }

  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/orders') {
    const statusFilter = url.searchParams.get('status');
    const result = statusFilter === null
      ? orders
      : orders.filter((order) => order.status === statusFilter);
    sendJson(res, 200, result);
    return;
  }

  if (req.method === 'POST' && pathname === '/orders') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'Corpo JSON inválido ou vazio.' });
      return;
    }

    if (
      !isPlainObject(body) ||
      typeof body.client !== 'string' || body.client.trim() === '' ||
      typeof body.item !== 'string' || body.item.trim() === ''
    ) {
      sendJson(res, 400, {
        error: 'Informe os campos obrigatórios "client" e "item" como textos não vazios.',
      });
      return;
    }

    const order = {
      id: nextId++,
      client: body.client.trim(),
      item: body.item.trim(),
      status: 'pendente',
    };
    orders.push(order);
    sendJson(res, 201, order);
    return;
  }

  const statusMatch = pathname.match(/^\/orders\/(\d+)\/status$/);
  if (req.method === 'PATCH' && statusMatch) {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'Corpo JSON inválido ou vazio.' });
      return;
    }

    if (!isPlainObject(body) || typeof body.status !== 'string' || !VALID_STATUSES.has(body.status)) {
      sendJson(res, 400, {
        error: 'O campo "status" deve ser "pendente", "pronto" ou "cancelado".',
      });
      return;
    }

    const id = parseOrderId(statusMatch[1]);
    const order = id === null ? undefined : orders.find((entry) => entry.id === id);
    if (!order) {
      sendJson(res, 404, { error: 'Pedido não encontrado.' });
      return;
    }

    order.status = body.status;
    sendJson(res, 200, order);
    return;
  }

  const orderMatch = pathname.match(/^\/orders\/(\d+)$/);
  if (orderMatch && req.method === 'GET') {
    const id = parseOrderId(orderMatch[1]);
    const order = id === null ? undefined : orders.find((entry) => entry.id === id);
    if (!order) {
      sendJson(res, 404, { error: 'Pedido não encontrado.' });
      return;
    }
    sendJson(res, 200, order);
    return;
  }

  if (orderMatch && req.method === 'DELETE') {
    const id = parseOrderId(orderMatch[1]);
    const orderIndex = id === null ? -1 : orders.findIndex((entry) => entry.id === id);
    if (orderIndex === -1) {
      sendJson(res, 404, { error: 'Pedido não encontrado.' });
      return;
    }
    orders.splice(orderIndex, 1);
    sendNoContent(res);
    return;
  }

  sendJson(res, 404, { error: `Rota ou método não encontrado: ${req.method} ${pathname}` });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(() => {
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Erro interno do servidor.' });
    } else {
      res.destroy();
    }
  });
});

server.listen(PORT, () => {
  console.log(`Dev Coffee API disponível em http://localhost:${PORT}`);
});
