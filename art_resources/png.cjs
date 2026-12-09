const assert = require('node:assert/strict');
const { inflateSync } = require('node:zlib');

function paeth(left, above, corner) {
  const prediction = left + above - corner;
  const a = Math.abs(prediction - left);
  const b = Math.abs(prediction - above);
  const c = Math.abs(prediction - corner);
  return a <= b && a <= c ? left : b <= c ? above : corner;
}

function inspectPng(data) {
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(data.toString('ascii', 12, 16), 'IHDR');
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  assert.ok(width > 0 && height > 0);
  const [depth, type, compression, filterMethod, interlace] = data.subarray(24, 29);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  assert.ok(channels && [1, 2, 4, 8, 16].includes(depth) && !compression && !filterMethod && [0, 1].includes(interlace));
  const alpha = { channel: type === 4 || type === 6, fullyTransparent: 0, partiallyTransparent: 0 };
  const compressed = [];
  const chunks = {};
  let transparent;
  let ended = false;
  for (let offset = 8; offset + 12 <= data.length && !ended;) {
    const length = data.readUInt32BE(offset);
    const name = data.toString('ascii', offset + 4, offset + 8);
    const end = offset + 8 + length;
    assert.ok(end + 4 <= data.length, `Truncated PNG ${name}`);
    chunks[name] = (chunks[name] ?? 0) + 1;
    if (name === 'IDAT') compressed.push(data.subarray(offset + 8, end));
    if (name === 'tRNS') transparent = data.subarray(offset + 8, end);
    offset = end + 4;
    if (name === 'IEND') ended = offset === data.length;
  }
  assert.ok(ended && compressed.length, 'Missing PNG data or incomplete container');
  if (!alpha.channel && !transparent) return { width, height, alpha, chunks, colorType: type, bitDepth: depth };

  // Undo the filter independently on each Adam7 pass, or the whole image for a sequential PNG.
  const passes = interlace ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4],
    [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] : [[0, 0, 1, 1]];
  const bytesPerPixel = Math.ceil(channels * depth / 8);
  const decoded = inflateSync(Buffer.concat(compressed), { maxOutputLength: Math.ceil(width * height * bytesPerPixel + height * 8) });
  const maxSample = 2 ** depth - 1;
  let offset = 0;
  for (const [left, top, dx, dy] of passes) {
    const count = Math.ceil((width - left) / dx);
    const rows = Math.ceil((height - top) / dy);
    if (count < 1 || rows < 1) continue;
    const stride = Math.ceil(count * channels * depth / 8);
    let previous = Buffer.alloc(stride);
    let current = Buffer.alloc(stride);
    for (let y = 0; y < rows; y++) {
      const filter = decoded[offset++];
      assert.ok(filter >= 0 && filter <= 4 && offset + stride <= decoded.length, 'Invalid PNG row');
      for (let i = 0; i < stride; i++) {
        const a = i < bytesPerPixel ? 0 : current[i - bytesPerPixel];
        const b = previous[i];
        const c = i < bytesPerPixel ? 0 : previous[i - bytesPerPixel];
        const predict = [0, a, b, (a + b) >> 1];
        current[i] = decoded[offset++] + (filter === 4 ? paeth(a, b, c) : predict[filter]);
      }
      function sample(index) {
        if (depth === 16) return current.readUInt16BE(index * 2);
        if (depth === 8) return current[index];
        const bit = index * depth;
        return (current[bit >> 3] >> (8 - depth - bit % 8)) & maxSample;
      }
      for (let x = 0; x < count; x++) {
        const start = x * channels;
        let opacity = maxSample;
        if (alpha.channel) opacity = sample(start + channels - 1);
        else if (type === 3) opacity = (transparent[sample(start)] ?? 255) * maxSample / 255;
        else if (sample(start) === transparent.readUInt16BE(0) && (type === 0 ||
          sample(start + 1) === transparent.readUInt16BE(2) && sample(start + 2) === transparent.readUInt16BE(4))) opacity = 0;
        if (opacity === 0) alpha.fullyTransparent++;
        else if (opacity < maxSample) alpha.partiallyTransparent++;
      }
      [current, previous] = [previous, current];
    }
  }
  assert.equal(offset, decoded.length, 'Unexpected PNG image data');
  return { width, height, alpha, chunks, colorType: type, bitDepth: depth };
}

module.exports = { inspectPng };
