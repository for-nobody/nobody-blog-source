const delayFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const width = 296;
const height = 150;

function sourceCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eef8fb';
  ctx.fillRect(0, 0, width, height);
  for (let x = 0; x < width; x += 12) {
    ctx.fillStyle = x % 36 ? '#9cbac9' : '#386982';
    ctx.fillRect(x, 0, 2, height);
  }
  ctx.fillStyle = '#edaa62';
  ctx.fillRect(0, 71, width, 4);
  return canvas;
}

function paintCanvas(ctx, source, angle) {
  for (let y = 0; y < height; y += 5) {
    const offset = Math.round(angle * Math.sin(y / height * Math.PI));
    ctx.fillStyle = '#eef8fb';
    ctx.fillRect(0, y, width, 5);
    ctx.drawImage(source, 0, y, width, 5, offset, y, width, 5);
  }
}

const vertexSource = `attribute vec2 point;
  varying vec2 uv;
  void main() { uv = point * 0.5 + 0.5; gl_Position = vec4(point, 0.0, 1.0); }`;
const fragmentSource = `precision mediump float;
  varying vec2 uv;
  uniform sampler2D scene;
  uniform float shift;
  void main() { gl_FragColor = texture2D(scene,
    vec2(uv.x - shift * sin(uv.y * 3.14159), 1.0 - uv.y)); }`;

function prepareWebGL(canvas, source) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  const uniform = gl.getUniformLocation(program, 'shift');
  const pixel = new Uint8Array(4);
  return {
    gl, shaderBytes: vertexSource.length + fragmentSource.length,
    draw(shift) {
      gl.uniform1f(uniform, shift / width);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.readPixels(width / 2, height / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return [...pixel];
    }
  };
}

export async function compareLocalRendering() {
  const source = sourceCanvas();
  const deck = document.createElement('section');
  deck.id = 'renderer-comparison';
  deck.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;margin:14px 0';
  document.querySelector('.instrument').before(deck);
  function item(label, element) {
    const figure = document.createElement('figure');
    figure.style.cssText = 'margin:0;max-width:100%';
    const caption = document.createElement('figcaption');
    caption.textContent = label;
    figure.append(element, caption);
    deck.append(figure);
  }
  function tile() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.style.maxWidth = '100%';
    return canvas;
  }
  const svgTile = document.createElement('div');
  svgTile.innerHTML = `<svg width="296" height="150" viewBox="0 0 296 150" aria-label="CSS SVG 局部近似">
    <defs><filter id="local-offset"><feTurbulence baseFrequency=".010 .023" numOctaves="1" seed="7" result="flow"/>
    <feDisplacementMap in="SourceGraphic" in2="flow" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
    <image width="296" height="150" filter="url(#local-offset)"/>
    </svg>`;
  svgTile.querySelector('image').setAttribute('href', source.toDataURL());
  const filter = svgTile.querySelector('feDisplacementMap');
  item('CSS / SVG 位移', svgTile);
  const canvas = tile();
  const painter = canvas.getContext('2d');
  item('Canvas 2D 采样', canvas);
  const gpuTile = tile();
  const gpu = prepareWebGL(gpuTile, source);
  if (gpu) item('WebGL 局部片元', gpuTile);
  const baked = tile();
  const blend = baked.getContext('2d');
  const states = [0, 24].map(shift => {
    const state = tile();
    paintCanvas(state.getContext('2d'), source, shift);
    return state;
  });
  item('双状态预渲染混合', baked);

  const passes = {
    svg: shift => filter.setAttribute('scale', shift),
    canvas: shift => paintCanvas(painter, source, shift),
    baked: shift => {
      blend.drawImage(states[0], 0, 0);
      blend.globalAlpha = shift / 24;
      blend.drawImage(states[1], 0, 0);
      blend.globalAlpha = 1;
    }
  };
  if (gpu) passes.webgl = shift => gpu.draw(shift);
  const measure = {};
  for (const [name, paint] of Object.entries(passes)) {
    const samples = [];
    let previous = await delayFrame();
    for (let iteration = 0; iteration < 28; iteration++) {
      const start = performance.now();
      paint(12 + Math.sin(iteration / 4) * 10);
      const submission = performance.now() - start;
      const next = await delayFrame();
      samples.push({ submission, frameInterval: next - previous });
      previous = next;
    }
    paint(12);
    measure[name] = samples;
  }
  const target = painter.getImageData(0, 0, width, height).data;
  const mixed = blend.getImageData(0, 0, width, height).data;
  const absoluteError = target.reduce((sum, value, index) => sum + Math.abs(value - mixed[index]), 0) / target.length;
  const gpuStatus = { supported: Boolean(gpu), shaderBytes: gpu?.shaderBytes ?? 0, loss: false, return: false };
  if (gpu) {
    const extension = gpu.gl.getExtension('WEBGL_lose_context');
    if (extension) {
      gpuTile.addEventListener('webglcontextlost', event => { gpuStatus.loss = true; event.preventDefault(); }, { once: true });
      gpuTile.addEventListener('webglcontextrestored', () => { gpuStatus.return = true; }, { once: true });
      extension.loseContext();
      await new Promise(resolve => setTimeout(resolve, 80));
      extension.restoreContext();
      const deadline = performance.now() + 3500;
      while (!gpuStatus.return && performance.now() < deadline) await delayFrame();
      if (gpuStatus.return) prepareWebGL(gpuTile, source).draw(12);
    }
  }
  return { width, height, measure, gpuStatus, absoluteError,
    bakedPngBytes: states.map(state => Math.ceil(state.toDataURL().split(',')[1].length * .75)) };
}
