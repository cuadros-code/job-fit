import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [major] = process.versions.node.split('.').map(Number);
if (major < 22) {
  console.error(`JobFit needs Node.js 22 or later. You have ${process.version}. Get it at https://nodejs.org`);
  process.exit(1);
}

const { createApp } = await import('./lib/app.js');
const port = Number(process.env.PORT) || 4747;
const dataDir = process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url));
const url = `http://localhost:${port}`;

// Opens the app in the default browser with --open. If that fails, the URL is still printed.
function openBrowser() {
  if (!process.argv.includes('--open')) return;
  const [cmd, args] =
    process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : ['xdg-open', [url]];
  execFile(cmd, args, () => {});
}

createApp({ dataDir })
  .on('error', (error) => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.error(`Port ${port} is already in use. If JobFit is already running, open ${url}. Or pick another port: PORT=4848 npm start`);
    process.exitCode = 1;
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`JobFit is running at ${url}  (press Ctrl+C to stop)`);
    openBrowser();
  });
