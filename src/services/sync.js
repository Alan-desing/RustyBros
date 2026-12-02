export function connectSyncServer(baseUrl, onState, onStatus) {
  if (!baseUrl) {
    onStatus?.('local');
    return () => {};
  }

  const socketUrl = baseUrl.replace(/^http/, 'ws').replace(/\/$/, '') + '/sync';
  const socket = new WebSocket(socketUrl);

  socket.addEventListener('open', () => onStatus?.('connected'));
  socket.addEventListener('close', () => onStatus?.('disconnected'));
  socket.addEventListener('error', () => onStatus?.('disconnected'));
  socket.addEventListener('message', (event) => {
    try {
      const message = JSON.parse(event.data);
      if (message.type === 'state' && message.data) onState?.(message.data);
    } catch {
      onStatus?.('disconnected');
    }
  });

  return () => socket.close();
}

export async function publishSharedState(baseUrl, state) {
  if (!baseUrl) return;
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/state`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state)
  });
  if (!response.ok) throw new Error(`El servidor de sincronización respondió ${response.status}`);
}
