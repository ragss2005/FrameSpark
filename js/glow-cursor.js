/**
 * GlowCursor - Native WebGL implementation of React Bits <GlowCursor />
 * Full shader parity with React Bits (OGL shader translated to robust vanilla WebGL).
 */
(function(global) {
  'use strict';

  var MAX_POINTS = 64;

  var VERTEX_SHADER = [
    'attribute vec2 position;',
    'attribute vec2 uv;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAGMENT_SHADER = [
    'precision highp float;',
    '#define MAX_POINTS 64',
    'uniform vec2 uResolution;',
    'uniform vec2 uPoints[MAX_POINTS];',
    'uniform float uPointCount;',
    'uniform vec3 uColor;',
    'uniform vec3 uSecondaryColor;',
    'uniform float uTrailWidth;',
    'uniform float uTaper;',
    'uniform float uGlowIntensity;',
    'uniform float uGlowSpread;',
    'uniform float uHotspot;',
    'uniform float uBrightness;',
    'uniform float uOpacity;',
    'uniform float uPulseSpeed;',
    'uniform float uNoiseStrength;',
    'uniform float uNormalBlend;',
    'uniform float uTime;',
    'uniform float uFade;',
    'varying vec2 vUv;',
    'float sRGB(float x) {',
    '  if (x <= 0.00031308) return 12.92 * x;',
    '  return 1.055 * pow(x, 1.0 / 2.4) - 0.055;',
    '}',
    'float hash(vec2 p) {',
    '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);',
    '}',
    'float filmGrain(vec2 p, float time) {',
    '  float frame = time * 18.0;',
    '  float frameIndex = mod(floor(frame), 256.0);',
    '  float nextFrameIndex = mod(frameIndex + 1.0, 256.0);',
    '  float blend = fract(frame);',
    '  blend = blend * blend * (3.0 - 2.0 * blend);',
    '  vec2 pixel = floor(p);',
    '  float current = hash(pixel + vec2(frameIndex * 17.0, frameIndex * 31.0));',
    '  float next = hash(pixel + vec2(nextFrameIndex * 17.0, nextFrameIndex * 31.0));',
    '  return mix(current, next, blend) * 2.0 - 1.0;',
    '}',
    'void main() {',
    '  vec2 pixel = vUv * uResolution;',
    '  float denominator = max(uPointCount - 1.0, 1.0);',
    '  float strongest = 0.0;',
    '  float strongestCore = 0.0;',
    '  float colorWeight = 0.0;',
    '  vec3 colorSum = vec3(0.0);',
    '  vec2 start = uPoints[0];',
    '  for (int i = 1; i < MAX_POINTS; i++) {',
    '    float index = float(i - 1);',
    '    float active = 1.0 - step(uPointCount - 1.0, index);',
    '    vec2 end = uPoints[i];',
    '    vec2 toPixel = pixel - start;',
    '    vec2 segment = end - start;',
    '    float along = clamp(dot(toPixel, segment) / max(dot(segment, segment), 0.0001), 0.0, 1.0);',
    '    float progress = clamp((index + along) / denominator, 0.0, 1.0);',
    '    float life = pow(max(1.0 - progress, 0.0), mix(0.55, 1.25, uTaper));',
    '    float width = uTrailWidth * mix(1.0, 0.25, pow(progress, mix(0.55, 1.6, uTaper)));',
    '    float distanceToTrail = length(toPixel - segment * along);',
    '    float falloff = max(width * (0.8 + uGlowSpread * 1.4), 0.5);',
    '    float maxDist = falloff * 2.4;',
    '    float distFade = clamp(1.0 - distanceToTrail / maxDist, 0.0, 1.0);',
    '    float smoothFade = distFade * distFade * (3.0 - 2.0 * distFade);',
    '    float beam = exp(-pow(distanceToTrail / max(falloff * 0.65, 0.5), 1.8) * 1.8) * smoothFade;',
    '    float core = exp(-pow(distanceToTrail / max(width, 0.5), 2.0) * 2.5);',
    '    float pulseAmount = min(abs(uPulseSpeed), 1.0);',
    '    float pulse = 1.0 + sin(uTime * uPulseSpeed * 3.0 - progress * 11.0) * 0.16 * pulseAmount;',
    '    float intensity = (core + beam * uGlowIntensity * 0.55) * life * pulse * active;',
    '    vec3 segmentColor = mix(uColor, uSecondaryColor, progress);',
    '    strongest = max(strongest, intensity);',
    '    strongestCore = max(strongestCore, core * life * active);',
    '    colorSum += segmentColor * intensity;',
    '    colorWeight += intensity;',
    '    start = end;',
    '  }',
    '  float grain = filmGrain(pixel, uTime);',
    '  float noiseAmount = (1.0 - exp(-uNoiseStrength * 2.2)) * 0.4;',
    '  float alpha = clamp(strongest * uOpacity * uFade, 0.0, 1.0);',
    '  if (alpha < 0.0005) discard;',
    '  vec3 color = colorSum / max(colorWeight, 0.0001);',
    '  color = mix(color, vec3(1.0), smoothstep(0.25, 0.95, strongestCore) * uHotspot);',
    '  float luminance = sRGB(clamp(strongest * uBrightness, 0.0, 1.0));',
    '  luminance *= 1.0 + grain * noiseAmount;',
    '  vec3 additiveColor = color * luminance;',
    '  float normalAlpha = clamp(strongest * uBrightness * uOpacity * uFade, 0.0, 1.0);',
    '  vec3 normalColor = mix(color, vec3(1.0), smoothstep(0.45, 1.0, strongestCore) * uHotspot * 0.35);',
    '  gl_FragColor = vec4(mix(additiveColor, normalColor, uNormalBlend), mix(alpha, normalAlpha, uNormalBlend));',
    '}'
  ].join('\n');

  function hexToRgb(hex) {
    var value = (hex || '').replace('#', '').trim();
    if (value.length === 3) {
      value = value.split('').map(function(c) { return c + c; }).join('');
    }
    var parsed = parseInt(value || '000000', 16);
    return [
      ((parsed >> 16) & 255) / 255,
      ((parsed >> 8) & 255) / 255,
      (parsed & 255) / 255
    ];
  }

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function createShader(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      var info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      console.error('[GlowCursor] Shader compile error:', info);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    var vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    var fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      var info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      console.error('[GlowCursor] Program link error:', info);
      return null;
    }
    return prog;
  }

  function GlowCursor(options) {
    var config = Object.assign({
      canvas: null,
      container: document.body,
      color: '#67E8F9',
      secondaryColor: '#A78BFA',
      trailLength: 30,
      trailWidth: 4.5,
      trailTaper: 0.85,
      followSpeed: 0.18,
      glowIntensity: 0.5,
      glowSpread: 0.45,
      hotspot: 0.2,
      brightness: 0.9,
      opacity: 0.85,
      pulseSpeed: 0.6,
      noiseStrength: 0.015,
      idleFade: true,
      idleTimeout: 350,
      fadeDuration: 350,
      blendMode: 'screen',
      maxDevicePixelRatio: 1.5,
      enabled: true
    }, options || {});

    var canvas = config.canvas;
    var isFullscreen = false;
    if (!canvas) {
      canvas = document.getElementById('glowCursorCanvas');
    }
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'glowCursorCanvas';
      config.container.appendChild(canvas);
      isFullscreen = (config.container === document.body);
    } else {
      isFullscreen = canvas.classList.contains('glow-cursor--fullscreen') || (config.container === document.body);
    }

    // Apply guaranteed styling
    if (isFullscreen) {
      canvas.className = 'glow-cursor__canvas glow-cursor--fullscreen';
      canvas.style.position = 'fixed';
      canvas.style.inset = '0';
      canvas.style.width = '100vw';
      canvas.style.height = '100vh';
      canvas.style.zIndex = '9998';
      canvas.style.pointerEvents = 'none';
      canvas.style.display = 'block';
    } else {
      canvas.className = 'glow-cursor__canvas';
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.display = 'block';
    }
    canvas.style.mixBlendMode = config.blendMode;
    canvas.setAttribute('aria-hidden', 'true');

    var gl = canvas.getContext('webgl2', { alpha: true, depth: false, antialias: false, preserveDrawingBuffer: false }) ||
             canvas.getContext('webgl', { alpha: true, depth: false, antialias: false, preserveDrawingBuffer: false }) ||
             canvas.getContext('experimental-webgl', { alpha: true, depth: false, antialias: false });

    if (!gl) {
      console.warn('[GlowCursor] WebGL not supported on this device.');
      return null;
    }

    var program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    if (!program) return null;

    // Full-screen triangle covering [-1, -1] to [3, 3]
    var posData = new Float32Array([-1, -1, 3, -1, -1, 3]);
    var uvData = new Float32Array([0, 0, 2, 0, 0, 2]);

    var posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, posData, gl.STATIC_DRAW);

    var uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvData, gl.STATIC_DRAW);

    var aPos = gl.getAttribLocation(program, 'position');
    var aUv = gl.getAttribLocation(program, 'uv');

    // Uniform locations
    var uResolutionLoc = gl.getUniformLocation(program, 'uResolution');
    var uPointsLoc = gl.getUniformLocation(program, 'uPoints[0]') || gl.getUniformLocation(program, 'uPoints');
    var uPointCountLoc = gl.getUniformLocation(program, 'uPointCount');
    var uColorLoc = gl.getUniformLocation(program, 'uColor');
    var uSecondaryColorLoc = gl.getUniformLocation(program, 'uSecondaryColor');
    var uTrailWidthLoc = gl.getUniformLocation(program, 'uTrailWidth');
    var uTaperLoc = gl.getUniformLocation(program, 'uTaper');
    var uGlowIntensityLoc = gl.getUniformLocation(program, 'uGlowIntensity');
    var uGlowSpreadLoc = gl.getUniformLocation(program, 'uGlowSpread');
    var uHotspotLoc = gl.getUniformLocation(program, 'uHotspot');
    var uBrightnessLoc = gl.getUniformLocation(program, 'uBrightness');
    var uOpacityLoc = gl.getUniformLocation(program, 'uOpacity');
    var uPulseSpeedLoc = gl.getUniformLocation(program, 'uPulseSpeed');
    var uNoiseStrengthLoc = gl.getUniformLocation(program, 'uNoiseStrength');
    var uNormalBlendLoc = gl.getUniformLocation(program, 'uNormalBlend');
    var uTimeLoc = gl.getUniformLocation(program, 'uTime');
    var uFadeLoc = gl.getUniformLocation(program, 'uFade');

    var pointData = new Float32Array(MAX_POINTS * 2);
    var points = [];
    var initialX = window.innerWidth / 2;
    var initialY = window.innerHeight / 2;
    for (var i = 0; i < MAX_POINTS; i++) {
      points.push({ x: initialX, y: initialY });
      pointData[i * 2] = initialX;
      pointData[i * 2 + 1] = initialY;
    }
    var target = { x: initialX, y: initialY };
    var head = { x: initialX, y: initialY };

    var width = 1;
    var height = 1;
    var initialized = true;
    var pointerInside = true;
    var fade = 1.0;
    var lastInputTime = performance.now();
    var lastFrameTime = performance.now();
    var raf = 0;
    var destroyed = false;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, config.maxDevicePixelRatio);
      if (isFullscreen) {
        width = Math.max(window.innerWidth, 1);
        height = Math.max(window.innerHeight, 1);
      } else {
        var rect = config.container.getBoundingClientRect();
        width = Math.max(rect.width || config.container.clientWidth || 1, 1);
        height = Math.max(rect.height || config.container.clientHeight || 1, 1);
      }

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function initializeTrail(x, y) {
      target.x = x;
      target.y = y;
      head.x = x;
      head.y = y;
      for (var p = 0; p < MAX_POINTS; p++) {
        points[p].x = x;
        points[p].y = y;
      }
      fade = 1.0;
    }

    function updatePointer(e) {
      var rect;
      if (isFullscreen) {
        rect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      } else {
        rect = config.container.getBoundingClientRect();
      }

      var clientX = (e.clientX !== undefined) ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
      var clientY = (e.clientY !== undefined) ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);

      var x = clamp(clientX - rect.left, 0, rect.width);
      var y = clamp(rect.height - (clientY - rect.top), 0, rect.height);

      target.x = x;
      target.y = y;
      pointerInside = true;
      lastInputTime = performance.now();
    }

    function onPointerLeave() {
      pointerInside = false;
      lastInputTime = performance.now();
    }

    function render(now) {
      if (destroyed) return;
      var delta = Math.min((now - lastFrameTime) / 16.667, 3);
      lastFrameTime = now;

      var headEase = 1 - Math.pow(1 - clamp(config.followSpeed, 0.01, 0.99), delta);
      var chainBase = clamp(0.28 + config.followSpeed * 0.35, 0.08, 0.92);
      var chainEase = 1 - Math.pow(1 - chainBase, delta);
      head.x += (target.x - head.x) * headEase;
      head.y += (target.y - head.y) * headEase;
      points[0].x = head.x;
      points[0].y = head.y;

      for (var j = 1; j < MAX_POINTS; j++) {
        points[j].x += (points[j - 1].x - points[j].x) * chainEase;
        points[j].y += (points[j - 1].y - points[j].y) * chainEase;
      }

      for (var k = 0; k < MAX_POINTS; k++) {
        pointData[k * 2] = points[k].x;
        pointData[k * 2 + 1] = points[k].y;
      }

      var idleFor = now - lastInputTime;
      var shouldFade = config.idleFade && (!pointerInside || idleFor > config.idleTimeout);
      var fadeStep = (16.667 * delta) / Math.max(config.fadeDuration, 16);
      var fadeTarget = config.enabled && !shouldFade ? 1.0 : 0.0;
      fade += (fadeTarget - fade) * Math.min(1, fadeStep * 6);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (fade > 0.001) {
        gl.useProgram(program);

        // Position buffer
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
        if (aPos !== -1) {
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        }

        // UV buffer
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
        if (aUv !== -1) {
          gl.enableVertexAttribArray(aUv);
          gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
        }

        var rgbHead = hexToRgb(config.color);
        var rgbTail = hexToRgb(config.secondaryColor);

        if (uResolutionLoc) gl.uniform2f(uResolutionLoc, width, height);
        if (uPointsLoc) gl.uniform2fv(uPointsLoc, pointData);
        if (uPointCountLoc) gl.uniform1f(uPointCountLoc, clamp(Math.round(config.trailLength), 2, MAX_POINTS));
        if (uColorLoc) gl.uniform3f(uColorLoc, rgbHead[0], rgbHead[1], rgbHead[2]);
        if (uSecondaryColorLoc) gl.uniform3f(uSecondaryColorLoc, rgbTail[0], rgbTail[1], rgbTail[2]);
        if (uTrailWidthLoc) gl.uniform1f(uTrailWidthLoc, Math.max(config.trailWidth, 0.1));
        if (uTaperLoc) gl.uniform1f(uTaperLoc, clamp(config.trailTaper, 0, 1));
        if (uGlowIntensityLoc) gl.uniform1f(uGlowIntensityLoc, Math.max(config.glowIntensity, 0));
        if (uGlowSpreadLoc) gl.uniform1f(uGlowSpreadLoc, Math.max(config.glowSpread, 0));
        if (uHotspotLoc) gl.uniform1f(uHotspotLoc, clamp(config.hotspot, 0, 1));
        if (uBrightnessLoc) gl.uniform1f(uBrightnessLoc, Math.max(config.brightness, 0));
        if (uOpacityLoc) gl.uniform1f(uOpacityLoc, clamp(config.opacity, 0, 1));
        if (uPulseSpeedLoc) gl.uniform1f(uPulseSpeedLoc, config.pulseSpeed);
        if (uNoiseStrengthLoc) gl.uniform1f(uNoiseStrengthLoc, clamp(config.noiseStrength, 0, 1));
        if (uNormalBlendLoc) gl.uniform1f(uNormalBlendLoc, config.blendMode === 'normal' ? 1.0 : 0.0);
        if (uTimeLoc) gl.uniform1f(uTimeLoc, now * 0.001);
        if (uFadeLoc) gl.uniform1f(uFadeLoc, fade);

        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      if (!destroyed) raf = requestAnimationFrame(render);
    }

    var targetElement = isFullscreen ? window : config.container;
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', updatePointer, { passive: true });
    window.addEventListener('mousemove', updatePointer, { passive: true });
    targetElement.addEventListener('pointerenter', updatePointer, { passive: true });
    targetElement.addEventListener('pointerleave', onPointerLeave, { passive: true });

    resize();
    raf = requestAnimationFrame(render);

    var api = {
      canvas: canvas,
      config: config,
      trigger: function(clientX, clientY) {
        updatePointer({ clientX: clientX, clientY: clientY });
      },
      destroy: function() {
        destroyed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', updatePointer);
        window.removeEventListener('mousemove', updatePointer);
        targetElement.removeEventListener('pointerenter', updatePointer);
        targetElement.removeEventListener('pointerleave', onPointerLeave);
        if (posBuffer) gl.deleteBuffer(posBuffer);
        if (uvBuffer) gl.deleteBuffer(uvBuffer);
        if (program) gl.deleteProgram(program);
      },
      updateConfig: function(newOptions) {
        Object.assign(config, newOptions || {});
        canvas.style.mixBlendMode = config.blendMode;
      }
    };

    console.log('[FrameSpark] GlowCursor initialized successfully (WebGL)');
    return api;
  }

  global.GlowCursor = GlowCursor;

  // Auto-initialize full-screen instance for FrameSpark 2.0
  function startDefault() {
    if (global.glowCursorInstance) return;
    var glowInstance = GlowCursor({
      color: '#67E8F9',         // Neon cyan
      secondaryColor: '#A78BFA',// Soft purple/violet
      trailLength: 30,
      trailWidth: 4.5,
      trailTaper: 0.85,
      followSpeed: 0.18,
      glowIntensity: 0.5,
      glowSpread: 0.45,
      hotspot: 0.2,
      brightness: 0.9,
      opacity: 0.85,
      pulseSpeed: 0.6,
      noiseStrength: 0.015,
      idleFade: true,
      idleTimeout: 350,
      fadeDuration: 350,
      blendMode: 'screen'
    });
    global.glowCursorInstance = glowInstance;
    global.FrameSparkGlowCursor = glowInstance;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startDefault);
    } else {
      startDefault();
    }
  }
})(typeof window !== 'undefined' ? window : this);
