import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['style.css', 'text/css; charset=utf-8'],
  ['mark.svg', 'image/svg+xml'],
  ['app.mjs', 'text/javascript; charset=utf-8'],
  ['i18n.mjs', 'text/javascript; charset=utf-8'],
  ['workflow.mjs', 'text/javascript; charset=utf-8'],
  ['assistant.mjs', 'text/javascript; charset=utf-8'],
  ['icons.mjs', 'text/javascript; charset=utf-8'],
  ['fonts/kannada.woff2', 'font/woff2'],
  ['fonts/latin.woff2', 'font/woff2'],
  ['fonts/OFL.txt', 'text/plain; charset=utf-8'],
]);

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const route = (request.url ?? '/').split('?')[0];
  const file = route === '/' ? 'index.html' : route.slice(1);
  if (!types.has(file)) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const content = await readFile(new URL('./docs/' + file, import.meta.url));
    response.writeHead(200, { 'Content-Type': types.get(file), 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(500).end('Unable to read asset');
  }
});

server.listen(Number(process.env.PORT ?? 4173), '127.0.0.1', () => {
  console.log('Nāḍakārya is ready at http://127.0.0.1:' + server.address().port);
});
