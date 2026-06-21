const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const srcDir = path.join(__dirname, '../dist-desktop/テキストマスク-win32-x64');
const destZip = path.join(__dirname, '../dist-desktop/release.zip');

if (!fs.existsSync(srcDir)) {
  console.error(`Error: Source directory not found at "${srcDir}". Please run "npm run electron:build" first.`);
  process.exit(1);
}

// Remove existing zip if it exists to avoid adding files to an existing archive
if (fs.existsSync(destZip)) {
  console.log(`Removing existing zip file: ${destZip}`);
  try {
    fs.unlinkSync(destZip);
  } catch (err) {
    console.error(`Failed to remove existing zip file: ${err.message}`);
  }
}

console.log(`Zipping contents from "${srcDir}" to "${destZip}"...`);

try {
  // Use PowerShell to compress the folder
  // Note: Path contains Japanese characters, so we wrap it inside single quotes for PowerShell
  const cmd = `powershell -Command "Compress-Archive -Path '${srcDir}\\*' -DestinationPath '${destZip}' -Force"`;
  execSync(cmd, { stdio: 'inherit' });
  console.log('Zip file created successfully at:', destZip);
} catch (err) {
  console.error('Failed to create zip file:', err.message);
  process.exit(1);
}
