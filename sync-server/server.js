import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const port = Number(process.env.PORT || 8787);
const state = {
  score: 0,
  level: 1,
  lives: 3,
  coins: 0,
  elapsedSeconds: 0,
  completedLevels: [],
  powerups: 0
};

const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.url === '/health' && request.method === 'GET') {
    sendJson(response, 200, { status: 'ok', service: 'rustybros-sync', clients: sockets.clients.size });
    return;
  }

  if (request.url === '/api/state' && request.method === 'GET') {
    sendJson(response, 200, state);
    return;
  }

  if (request.url === '/api/state' && request.method === 'POST') {
    try {
      const body = await readJson(request);
      updateState(body);
      broadcast({ type: 'state', data: state });
      sendJson(response, 200, state);
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }

  sendJson(response, 404, { error: 'Ruta no encontrada' });
});

const sockets = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  if (request.url !== '/sync') {
    socket.destroy();
    return;
  }
  sockets.handleUpgrade(request, socket, head, (websocket) => {
    sockets.emit('connection', websocket, request);
  });
});

sockets.on('connection', (websocket) => {
  websocket.send(JSON.stringify({ type: 'state', data: state }));
});

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 64 * 1024) {
        reject(new Error('El cuerpo de la solicitud supera el límite permitido'));
        request.destroy();
      }
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('El JSON enviado no es válido'));
      }
    });
    request.on('error', reject);
  });
}

function updateState(incoming) {
  const numericFields = ['score', 'level', 'lives', 'coins', 'elapsedSeconds', 'powerups'];
  for (const field of numericFields) {
    if (incoming[field] !== undefined) {
      const value = Number(incoming[field]);
      if (!Number.isFinite(value) || value < 0) throw new Error(`El campo ${field} no es válido`);
      state[field] = Math.floor(value);
    }
  }
  if (incoming.completedLevels !== undefined) {
    if (!Array.isArray(incoming.completedLevels)) throw new Error('completedLevels debe ser una lista');
    state.completedLevels = [...new Set(incoming.completedLevels.map(Number).filter((value) => value >= 1 && value <= 3))];
  }
}

function broadcast(payload) {
  const message = JSON.stringify(payload);
  for (const client of sockets.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(message);
  }
}

server.listen(port, '0.0.0.0', () => {
  process.stdout.write(`RustyBros Sync activo en el puerto ${port}\n`);
});
