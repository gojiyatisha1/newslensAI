import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('===============================================================');
console.log('🌟 Launching NewsLens AI — AI-Powered Indian News Intelligence');
console.log('   Tagline: Analyze. Compare. Understand.');
console.log('===============================================================');

// Start backend
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

console.log('[1/2] Launching Backend Server on http://localhost:5000...');
const backendProcess = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: true,
});

console.log('[2/2] Launching Vite Frontend on http://localhost:5173...');
const frontendProcess = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(__dirname, 'frontend'),
  stdio: 'inherit',
  shell: true,
});

process.on('SIGINT', () => {
  console.log('\nShutting down NewsLens AI services gracefully...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit(0);
});
