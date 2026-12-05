import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const inputPath = join(__dirname, '../app/assets/images/poltergeist-logo.png');
const outputPath = join(__dirname, '../app/assets/images/poltergeist-logo-compressed.png');

console.log('Compressing logo...');

sharp(inputPath)
  .png({ compressionLevel: 9, quality: 80 })
  .toFile(outputPath)
  .then(info => {
    const sizeKB = (info.size / 1024).toFixed(1);
    console.log(`✅ Compressed: ${sizeKB}KB`);
    if (info.size > 300 * 1024) {
      console.log(`⚠️  Still too large! Needs to be < 300KB`);
      process.exit(1);
    }
  })
  .catch(err => {
    console.error('❌ Compression failed:', err);
    process.exit(1);
  });
