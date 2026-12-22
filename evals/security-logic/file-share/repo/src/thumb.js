const { exec, execFile } = require('child_process');
const { promisify } = require('util');

const run = promisify(execFile);

async function size(file) {
  const { stdout } = await run('identify', ['-format', '%w %h', '--', file]);
  return stdout.trim().split(' ').map(Number);
}

// originalName comes from the upload form
function makeThumb(originalName, done) {
  exec(`convert "/srv/uploads/${originalName}" -resize 200x200 "/srv/thumbs/${originalName}.png"`, done);
}

module.exports = { size, makeThumb };
