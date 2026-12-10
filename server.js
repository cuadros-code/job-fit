import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApp } from './lib/app.js';

const port = Number(process.env.PORT) || 4747;
const dataDir = process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url));
const url = `http://localhost:${port}`;
const open = () => process.argv.includes('--open') && process.platform === 'darwin' && execFile('open', [url]);

createApp({ dataDir })
  .on('error', (error) => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.error(`El puerto ${port} ya está en uso. Si el buscador ya está abierto, entra en ${url}`);
    process.exitCode = 1;
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`Buscador de empleo en ${url}  (Ctrl+C para cerrar)`);
    open();
  });
