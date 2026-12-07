import { getRequestListener } from '@hono/node-server';
import app from '../src/app';

// Vercel serverless entry (Node.js runtime) — same Hono app as Bun.serve
export default getRequestListener(app.fetch);
