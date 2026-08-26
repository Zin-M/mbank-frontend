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
  };

  return config.socketUrl ? io(config.socketUrl, options) : io(options);
};
