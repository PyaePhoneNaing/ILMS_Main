const { build } = require('esbuild');
const { copy } = require('fs-extra');
const { join } = require('path');

async function buildElectron() {
  try {
    // Build the main process
    await build({
      entryPoints: ['electron/main.js'],
      bundle: true,
      platform: 'node',
      target: 'node18',
      outfile: 'dist-electron/main.js',
      external: ['electron'],
      format: 'cjs',
    });

    // Build the preload script
    await build({
      entryPoints: ['electron/preload.js'],
      bundle: true,
      platform: 'node',
      target: 'node18',
      outfile: 'dist-electron/preload.js',
      external: ['electron'],
      format: 'cjs',
    });

    console.log('✅ Electron build completed');
  } catch (error) {
    console.error('❌ Electron build failed:', error);
    process.exit(1);
  }
}

buildElectron(); 