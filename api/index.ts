import { getRequestListener } from '@hono/node-server';
import app from '../src/app.js';

// Vercel invokes default-exported functions with Node's (req, res), so convert them to a web Request for Hono.
export default getRequestListener(app.fetch);
