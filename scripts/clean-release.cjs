const fs = require('fs');
const path = require('path');

const targetDir = '..';

// Files to remove
const files = [
  'MacroPad_Configurator.exe',
  'WebView2Loader.dll'
];

// Remove files
files.forEach(file => {
  const filePath = path.join(targetDir, file);
  
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`✓ Removed ${file}`);
    } else {
      console.log(`⊘ ${file} not found (already clean)`);
    }
  } catch (err) {
    console.error(`✗ Failed to remove ${file}:`, err.message);
  }
});

// Remove resources folder
const resourcesPath = path.join(targetDir, 'resources');

try {
  if (fs.existsSync(resourcesPath)) {
    fs.rmSync(resourcesPath, { recursive: true });
    console.log('✓ Removed resources/ folder');
  } else {
    console.log('⊘ resources/ not found (already clean)');
  }
} catch (err) {
  console.error('✗ Failed to remove resources:', err.message);
}

console.log('\n✅ Release files cleaned from root directory');
