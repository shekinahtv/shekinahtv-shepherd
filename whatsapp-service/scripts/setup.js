#!/usr/bin/env node

/**
 * SHEKINAHTV WhatsApp Service - Setup Script
 * 
 * This script helps set up the initial configuration
 * and creates necessary directories.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

console.log('🙏 SHEKINAHTV WhatsApp Service Setup\n');
console.log('="Feel the Presence of God"\n');

// Directories to create
const directories = [
  'session-data',
  'media',
  'logs',
  'uploads',
  'templates/en',
  'templates/ta'
];

console.log('📁 Creating directories...');
directories.forEach(dir => {
  const fullPath = path.join(rootDir, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`   ✓ Created: ${dir}`);
  } else {
    console.log(`   - Exists: ${dir}`);
  }
});

// Check for .env file
const envPath = path.join(rootDir, '.env');
const envExamplePath = path.join(rootDir, '.env.example');

console.log('\n📄 Checking configuration...');
if (!fs.existsSync(envPath)) {
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('   ✓ Created .env from .env.example');
    console.log('   ⚠️  Please edit .env with your settings');
  } else {
    console.log('   ⚠️  No .env file found. Please create one.');
  }
} else {
  console.log('   ✓ .env file exists');
}

console.log('\n✅ Setup complete!\n');
console.log('Next steps:');
console.log('  1. Install dependencies: npm install');
console.log('  2. Start MongoDB: docker-compose up -d mongodb');
console.log('  3. Run the service: npm start');
console.log('  4. Scan QR code with WhatsApp\n');
console.log('📖 See README.md for more details.\n');
console.log('God bless your ministry! 🙏');
