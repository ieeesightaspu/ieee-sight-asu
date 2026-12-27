(() => {
  const QR_M_SPECS = [
    null,
    { dataCodewords: 16, blockCount: 1, eccCodewords: 10 },
    { dataCodewords: 28, blockCount: 1, eccCodewords: 16 },
    { dataCodewords: 44, blockCount: 1, eccCodewords: 26 },
    { dataCodewords: 64, blockCount: 2, eccCodewords: 18 },
    { dataCodewords: 86, blockCount: 2, eccCodewords: 24 },
    { dataCodewords: 108, blockCount: 4, eccCodewords: 16 },
    { dataCodewords: 124, blockCount: 4, eccCodewords: 18 },
    { dataCodewords: 154, blockCount: 4, eccCodewords: 22 },
    { dataCodewords: 182, blockCount: 5, eccCodewords: 22 },
    { dataCodewords: 216, blockCount: 5, eccCodewords: 26 }
  ];
  const QR_ALIGNMENT_CENTERS = {
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };
  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Int16Array(256);
  QR_GF_LOG.fill(-1);

  let gfValue = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = gfValue;
    QR_GF_LOG[gfValue] = i;
    gfValue <<= 1;
    if (gfValue & 0x100) gfValue ^= 0x11d;
  }
  for (let i = 255; i < QR_GF_EXP.length; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];

  function qrMultiply(a, b) {
    if (a === 0 || b === 0) return 0;
    return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function qrBchRemainder(value, polynomial) {
    let remainder = value;
    const degree = 31 - Math.clz32(polynomial);
    while (remainder !== 0) {
      const remainderDegree = 31 - Math.clz32(remainder);
      if (remainderDegree < degree) break;
      remainder ^= polynomial << (remainderDegree - degree);
    }
    return remainder;
  }

  function qrAppendBits(bits, value, count) {
    for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  }

  function qrMakeDataCodewords(bytes, version, dataCodewordCount) {
    const bits = [];
    qrAppendBits(bits, 0x4, 4);
    qrAppendBits(bits, bytes.length, version < 10 ? 8 : 16);
    bytes.forEach(byte => qrAppendBits(bits, byte, 8));

    const capacity = dataCodewordCount * 8;
    if (bits.length > capacity) throw new RangeError('The profile URL is too long to encode as a QR code.');

    for (let i = 0; i < Math.min(4, capacity - bits.length); i++) bits.push(0);
    while (bits.length % 8) bits.push(0);

    const words = [];
    for (let i = 0; i < bits.length; i += 8) {
      let word = 0;
      for (let j = 0; j < 8; j++) word = (word << 1) | bits[i + j];
      words.push(word);
    }
    for (let pad = 0xec; words.length < dataCodewordCount; pad ^= 0xec ^ 0x11) words.push(pad);
    return words;
  }

  function qrReedSolomon(data, eccLength) {
    let generator = [1];
    let root = 1;
    for (let i = 0; i < eccLength; i++) {
      const next = new Array(generator.length + 1).fill(0);
      for (let j = 0; j < generator.length; j++) {
        next[j] ^= generator[j];
        next[j + 1] ^= qrMultiply(generator[j], root);
      }
      generator = next;
      root = qrMultiply(root, 2);
    }

    const remainder = data.concat(new Array(eccLength).fill(0));
    for (let i = 0; i < data.length; i++) {
      const factor = remainder[i];
      if (factor === 0) continue;
      for (let j = 0; j < generator.length; j++) {
        remainder[i + j] ^= qrMultiply(generator[j], factor);
      }
    }
    return remainder.slice(data.length);
  }

  function qrInterleave(data, spec) {
    const shortLength = Math.floor(spec.dataCodewords / spec.blockCount);
    const longBlockCount = spec.dataCodewords % spec.blockCount;
    const blocks = [];
    let offset = 0;

    for (let i = 0; i < spec.blockCount; i++) {
      const length = shortLength + (i >= spec.blockCount - longBlockCount ? 1 : 0);
      const words = data.slice(offset, offset + length);
      offset += length;
      blocks.push({ words, ecc: qrReedSolomon(words, spec.eccCodewords) });
    }

    const result = [];
    const longestBlock = shortLength + (longBlockCount ? 1 : 0);
    for (let i = 0; i < longestBlock; i++) {
      blocks.forEach(block => {
        if (i < block.words.length) result.push(block.words[i]);
      });
    }
    for (let i = 0; i < spec.eccCodewords; i++) {
      blocks.forEach(block => result.push(block.ecc[i]));
    }
    return result;
  }

  function qrMaskApplies(mask, x, y) {
    const product = x * y;
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return product % 2 + product % 3 === 0;
      case 6: return (product % 2 + product % 3) % 2 === 0;
      case 7: return ((x + y) % 2 + product % 3) % 2 === 0;
      default: return false;
    }
  }

  function qrDrawFormatInfo(modules, isFunction, mask) {
    const size = modules.length;
    const data = mask;
    const format = ((data << 10) | qrBchRemainder(data << 10, 0x537)) ^ 0x5412;
    const bit = i => ((format >>> i) & 1) !== 0;
    const set = (x, y, value) => {
      modules[y][x] = value;
      isFunction[y][x] = true;
    };

    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));

    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  }

  function qrDrawVersionInfo(modules, isFunction, version) {
    if (version < 7) return;
    const size = modules.length;
    const versionBits = (version << 12) | qrBchRemainder(version << 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const value = ((versionBits >>> i) & 1) !== 0;
      const x = size - 11 + i % 3;
      const y = Math.floor(i / 3);
      modules[y][x] = value;
      modules[x][y] = value;
      isFunction[y][x] = true;
      isFunction[x][y] = true;
    }
  }

  function qrPenaltyScore(modules) {
    const size = modules.length;
    let score = 0;

    function scoreLine(line) {
      let lineScore = 0;
      let runColor = line[0];
      let runLength = 1;
      for (let i = 1; i <= line.length; i++) {
        if (i < line.length && line[i] === runColor) {
          runLength++;
        } else {
          if (runLength >= 5) lineScore += runLength - 2;
          if (i < line.length) {
            runColor = line[i];
            runLength = 1;
          }
        }
      }

      const text = line.map(dark => dark ? '1' : '0').join('');
      for (let i = 0; i <= text.length - 11; i++) {
        const pattern = text.slice(i, i + 11);
        if (pattern === '10111010000' || pattern === '00001011101') lineScore += 40;
      }
      return lineScore;
    }

    for (let y = 0; y < size; y++) {
      score += scoreLine(modules[y]);
      score += scoreLine(modules.map(row => row[y]));
    }

    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const color = modules[y][x];
        if (modules[y][x + 1] === color && modules[y + 1][x] === color && modules[y + 1][x + 1] === color) {
          score += 3;
        }
      }
    }

    let darkCount = 0;
    modules.forEach(row => row.forEach(dark => { if (dark) darkCount++; }));
    score += Math.floor(Math.abs(darkCount * 100 / (size * size) - 50) / 5) * 10;
    return score;
  }

  function qrCreateMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let version = 1;
    while (version < QR_M_SPECS.length) {
      const countBits = version < 10 ? 8 : 16;
      const bitLength = 4 + countBits + bytes.length * 8;
      if (bitLength <= QR_M_SPECS[version].dataCodewords * 8) break;
      version++;
    }
    if (version >= QR_M_SPECS.length) throw new RangeError('The profile URL is too long to encode as a QR code.');

    const spec = QR_M_SPECS[version];
    const data = qrMakeDataCodewords(bytes, version, spec.dataCodewords);
    const codewords = qrInterleave(data, spec);
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFunction = (x, y, dark) => {
      modules[y][x] = dark;
      isFunction[y][x] = true;
    };

    function drawFinder(cx, cy) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const distance = Math.max(Math.abs(dx), Math.abs(dy));
          setFunction(x, y, distance !== 2 && distance !== 4);
        }
      }
    }

    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    for (let i = 8; i < size - 8; i++) {
      setFunction(6, i, i % 2 === 0);
      setFunction(i, 6, i % 2 === 0);
    }

    const centers = QR_ALIGNMENT_CENTERS[version] || [];
    centers.forEach(cy => centers.forEach(cx => {
      if (
        (cx === 6 && cy === 6) ||
        (cx === 6 && cy === size - 7) ||
        (cx === size - 7 && cy === 6)
      ) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const distance = Math.max(Math.abs(dx), Math.abs(dy));
          setFunction(cx + dx, cy + dy, distance !== 1);
        }
      }
    }));

    qrDrawFormatInfo(modules, isFunction, 0);
    qrDrawVersionInfo(modules, isFunction, version);

    let bitIndex = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vertical = 0; vertical < size; vertical++) {
        const y = ((right + 1) & 2) === 0 ? size - 1 - vertical : vertical;
        for (let offset = 0; offset < 2; offset++) {
          const x = right - offset;
          if (isFunction[y][x]) continue;
          const byte = codewords[Math.floor(bitIndex / 8)] || 0;
          modules[y][x] = ((byte >>> (7 - bitIndex % 8)) & 1) !== 0;
          bitIndex++;
        }
      }
    }

    let bestModules;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = modules.map(row => row.slice());
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (!isFunction[y][x] && qrMaskApplies(mask, x, y)) candidate[y][x] = !candidate[y][x];
        }
      }
      qrDrawFormatInfo(candidate, isFunction, mask);
      const score = qrPenaltyScore(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestModules = candidate;
      }
    }
    return bestModules;
  }

  window.renderSightQrCode = (container, text) => {
    const modules = qrCreateMatrix(text);
    const quietZone = 4;
    const pixelScale = 4;
    const moduleCount = modules.length + quietZone * 2;
    const canvas = document.createElement('canvas');
    canvas.width = moduleCount * pixelScale;
    canvas.height = moduleCount * pixelScale;
    canvas.setAttribute('aria-hidden', 'true');

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#042149';
    modules.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) {
        context.fillRect(
          (x + quietZone) * pixelScale,
          (y + quietZone) * pixelScale,
          pixelScale,
          pixelScale
        );
      }
    }));

    container.replaceChildren(canvas);
  };
})();
