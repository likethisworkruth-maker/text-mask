const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'node_modules', 'kuromoji', 'dict');
const destDir = path.join(__dirname, '..', 'public', 'dict');

console.log('Copying kuromoji dictionary files...');
console.log('Source:', srcDir);
console.log('Destination:', destDir);

try {
  // Ensure destination directory exists
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  // Read source files and copy them
  const files = fs.readdirSync(srcDir);
  let count = 0;
  for (const file of files) {
    if (file.endsWith('.dat.gz')) {
      const srcPath = path.join(srcDir, file);
      const destPath = path.join(destDir, file);
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  console.log(`Successfully copied ${count} dictionary files.`);
} catch (err) {
  console.error('Failed to copy dictionary files:', err);
  process.exit(1);
}
