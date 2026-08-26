import { io, type Socket } from 'socket.io-client';
import { config } from '../config/env';

/**
 * Opens an authenticated Socket.IO connection to the configured server.
 *
 * With no `socketUrl` the connection is same-origin, so `/socket.io` is
 * forwarded by the Vite dev-server proxy in development, or by the host's own
 * rewrite once deployed. `socketTransports` narrows the transport list when
 * that proxy cannot carry a WebSocket upgrade; see `config/env.ts`.
 */
export const createSocket = (accessToken: string): Socket => {
  const options = {
    auth: { token: accessToken },
    ...(config.socketTransports ? { transports: config.socketTransports } : {}),
    ...(config.socketPath ? { path: config.socketPath } : {}),
  };

  const socket = config.socketUrl ? io(config.socketUrl, options) : io(options);

  // Every caller renders the failure as a bare "Connection error" badge, which
  // says nothing about the cause. Log what actually failed, and against which
  // target, so a broken proxy is distinguishable from a rejected token.
  socket.on('connect_error', (error) => {
    console.error(
      `[socket] connect failed: ${error.message} ` +
        `(target: ${config.socketUrl ?? 'same-origin'}, ` +
        `path: ${config.socketPath ?? '/socket.io'}, ` +
        `transports: ${config.socketTransports?.join(', ') ?? 'default'})`,
      error,
    );
  });

  return socket;
};
