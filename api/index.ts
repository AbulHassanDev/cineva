import type { IncomingMessage, ServerResponse } from 'node:http';
import handler from '../server/vercelHandler.js';

export default function vercelHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return handler(req, res);
}
