const { spawn, execSync } = require('child_process');
const http = require('http');
const path = require('path');

// Start Vite dev server
console.log('Starting Vite development server...');
const viteProcess = spawn('npx', ['vite'], {
  shell: true,
  stdio: 'inherit'
});

// Clean up processes on exit
const cleanup = () => {
  console.log('Cleaning up processes...');
  try {
    if (process.platform === 'win32') {
      // On Windows, spawn shell might run Vite as a child, kill the whole process tree if possible
      execSync(`taskkill /pid ${viteProcess.pid} /t /f`);
    } else {
      viteProcess.kill('SIGTERM');
    }
  } catch (e) {
    // Process might already be dead
  }
  process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

// Poll Vite server until it is ready
const checkInterval = 200; // ms
const maxAttempts = 50; // 10 seconds total
let attempts = 0;

const checkViteReady = () => {
  attempts++;
  
  const req = http.get('http://localhost:5173', (res) => {
    // Server is up! Start Electron
    console.log('Vite server is ready. Starting Electron...');
    
    // Spawn Electron
    const electronPath = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const electronArgs = ['electron', '.'];
    
    const electronProcess = spawn(electronPath, electronArgs, {
      shell: true,
      stdio: 'inherit'
    });
    
    electronProcess.on('close', (code) => {
      console.log(`Electron closed with code ${code}`);
      cleanup();
    });
  });
  
  req.on('error', (err) => {
    if (attempts >= maxAttempts) {
      console.error('Vite dev server failed to start within timeout.');
      cleanup();
      return;
    }
    setTimeout(checkViteReady, checkInterval);
  });
  
  req.end();
};

// Start checking after a short delay
setTimeout(checkViteReady, 1000);
