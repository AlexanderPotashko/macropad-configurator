const fs = require('fs');
const path = require('path');

const releaseDir = 'src-tauri/target/release';
const targetDir = '..';

// Files to copy
const files = [
  { src: 'MacroPad Configurator.exe', dest: 'MacroPad_Configurator.exe' },
  { src: 'WebView2Loader.dll', dest: 'WebView2Loader.dll' }
];

// Copy files
files.forEach(file => {
  const srcPath = path.join(releaseDir, file.src);
  const destPath = path.join(targetDir, file.dest);
  
  try {
    fs.copyFileSync(srcPath, destPath);
    console.log(`✓ Copied ${file.src} → ${file.dest}`);
  } catch (err) {
    console.error(`✗ Failed to copy ${file.src}:`, err.message);
  }
});

// Copy resources folder
const resourcesSrc = path.join(releaseDir, 'resources');
const resourcesDest = path.join(targetDir, 'resources');

try {
  if (fs.existsSync(resourcesDest)) {
    fs.rmSync(resourcesDest, { recursive: true });
  }
  fs.cpSync(resourcesSrc, resourcesDest, { recursive: true });
  console.log('✓ Copied resources/ folder');
} catch (err) {
  console.error('✗ Failed to copy resources:', err.message);
}

console.log('\n✅ Release files copied to root directory');
