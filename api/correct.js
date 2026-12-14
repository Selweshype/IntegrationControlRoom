// Hosted function: POST /api/correct with {"text": "..."}.
// The Mistral key comes from the MISTRAL_API_KEY environment variable on the host.
import { handle } from '../lib/correct.js';

export default async function handler(req, res) {
  const [status, data] = await handle(req.method, req.headers, req.body);
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
}
