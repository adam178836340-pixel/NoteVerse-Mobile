const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const assetsDir = path.resolve(__dirname, '../assets');

console.log('Starting image optimization...');

if (!fs.existsSync(assetsDir)) {
  console.error('Assets directory not found:', assetsDir);
  process.exit(1);
}

fs.readdir(assetsDir, (err, files) => {
  if (err) {
    console.error('Could not list the directory.', err);
    process.exit(1);
  }

  let count = 0;
  files.forEach((file) => {
    if (file.match(/\.(png|jpg|jpeg|webp)$/i)) {
      const filePath = path.join(assetsDir, file);
      const tempPath = path.join(assetsDir, `temp_${file}`);

      // Skip already optimized or temp files if any
      if (file.startsWith('temp_')) return;

      count++;
      console.log(`Optimizing ${file}...`);

      sharp(filePath)
        .png({ quality: 80, compressionLevel: 9, adaptiveFiltering: true, force: false })
        .jpeg({ quality: 80, mozjpeg: true, force: false })
        .webp({ quality: 80, force: false })
        .toFile(tempPath)
        .then(() => {
            // Check if file size actually decreased
            const originalStats = fs.statSync(filePath);
            const newStats = fs.statSync(tempPath);

            if (newStats.size < originalStats.size) {
                fs.unlinkSync(filePath);
                fs.renameSync(tempPath, filePath);
                console.log(`✅ Optimized ${file}: ${(originalStats.size / 1024).toFixed(2)}KB -> ${(newStats.size / 1024).toFixed(2)}KB`);
            } else {
                fs.unlinkSync(tempPath);
                console.log(`ℹ️  Skipped ${file} (already optimized)`);
            }
        })
        .catch(err => {
            console.error(`❌ Error optimizing ${file}`, err);
            if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        });
    }
  });

  if (count === 0) {
      console.log('No image files found to optimize.');
  }
});
