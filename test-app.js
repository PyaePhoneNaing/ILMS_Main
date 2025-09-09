const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Testing Vehicle Receiver Electron App...');

// Test if the main process file exists
const mainPath = path.join(__dirname, 'dist-electron', 'main.js');

if (!fs.existsSync(mainPath)) {
  console.error('❌ Main process file not found. Please run: npm run build:electron');
  process.exit(1);
}

console.log('✅ Main process file found');

// Test if the preload script exists
const preloadPath = path.join(__dirname, 'dist-electron', 'preload.js');

if (!fs.existsSync(preloadPath)) {
  console.error('❌ Preload script not found. Please run: npm run build:electron');
  process.exit(1);
}

console.log('✅ Preload script found');

// Test if the React build exists
const distPath = path.join(__dirname, 'dist');
if (!fs.existsSync(distPath)) {
  console.log('⚠️  React build not found. Please run: npm run build');
  console.log('   This is normal for development mode');
} else {
  console.log('✅ React build found');
}

console.log('\n🎉 All tests passed!');
console.log('\nTo start the application:');
console.log('  npm run electron:dev  (development mode)');
console.log('  npm run electron       (production mode)');
console.log('\nTo build for distribution:');
console.log('  npm run electron:dist'); 