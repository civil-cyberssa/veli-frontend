// Local-only synthetic backend for browser tests. No production account or gateway.
import { createServer } from 'node:http';
const server = createServer(async (request, response) => {
  const origin = 'http://127.0.0.1:3200';
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Content-Type', 'application/json');
  const send = (status, body) => { response.writeHead(status); response.end(JSON.stringify(body)); };
  if (request.method === 'OPTIONS') return send(204, null);
  if (request.url === '/health') return send(200, { ready: true });
  if (request.url === '/student-portal/auth/login/' && request.method === 'POST') {
    let raw = '';
    for await (const chunk of request) raw += chunk;
    const body = JSON.parse(raw);
    if (body.email !== 'learner@example.test' || body.password !== 'test-only-password') return send(401, { detail: 'Invalid test login' });
    return send(200, { id: 1, student_full_name: 'Aluno de teste', completed_profile: true, access: 'synthetic-test-access', token: 'synthetic-test-access', email: body.email });
  }
  if (request.url?.includes('/analytics/')) return send(204, null);
  if (request.headers.authorization !== 'Bearer synthetic-test-access') return send(401, { detail: 'Authentication required' });
  const path = request.url?.split('?')[0];
  if (['/student-portal/subscriptions/', '/student-portal/current-contracted-offer/', '/student-portal/pending-payments/'].includes(path)) return send(200, []);
  return send(404, { detail: `Unexpected fixture endpoint: ${path}` });
});
server.listen(4200, '127.0.0.1');
