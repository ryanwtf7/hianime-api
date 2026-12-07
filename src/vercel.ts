import { getRequestListener } from '@hono/node-server';
import app from './app';

// Vercel serverless entry (Node.js runtime) — same Hono app as Bun.serve.
// `npm run vercel-build` bundles this into api/index.js, which is the file
// Vercel deploys as the function; keep api/ free of TypeScript sources so the
// platform does not transpile an unbundled entry instead.
export default getRequestListener(app.fetch);
