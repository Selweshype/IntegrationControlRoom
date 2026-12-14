// Vercel function: POST /api/unlock with { code }. Sets the access cookie when the code is right.
import { unlock } from '../lib/access.js';

export default async function handler(req, res) {
  const [status, data, cookie] = await unlock(req.method, req.headers, req.body);
  res.setHeader('Cache-Control', 'no-store');
  if (cookie) res.setHeader('Set-Cookie', cookie);
  res.status(status).json(data);
}
