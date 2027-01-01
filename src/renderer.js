'use strict';

(function (VC) {
  const { mat4, clamp, lerp } = VC.math;
  const { CHUNK_SIZE, CHUNK_HEIGHT, BLOCK_DEFS, TILE, isBlock } = VC;

  const TERRAIN_VS = `#version 300 es
  precision highp float;
  precision highp int;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec2 aUV;
  layout(location = 2) in float aTile;
  layout(location = 3) in float aShade;
  layout(location = 4) in float aSky;
  layout(location = 5) in float aBlock;

  uniform mat4 uVP;
  uniform vec3 uCamPos;
  uniform float uTime;
  uniform int uIsWater;

  out vec2 vUV;
  out float vTile;
  out float vShade;
  out float vSky;
  out float vBlock;
  out float vDist;
  out vec3 vWorldPos;

  void main() {
    vec3 pos = aPos;
    // Only ripple actual WATER fluid vertices — keep GLASS panes & windows completely rigid!
    if (uIsWater == 1 && abs(aTile - ${TILE.WATER}.0) < 0.5) {
      pos.y += sin(pos.x * 1.4 + uTime * 2.2) * 0.032 + cos(pos.z * 1.4 + uTime * 1.9) * 0.032;
    }
    gl_Position = uVP * vec4(pos, 1.0);
    vUV = aUV;
    vTile = aTile;
    vShade = aShade;
    vSky = aSky;
    vBlock = aBlock;
    vDist = length(pos - uCamPos);
    vWorldPos = pos;
  }`;

  const TERRAIN_FS = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;

  in vec2 vUV;
  in float vTile;
  in float vShade;
  in float vSky;
  in float vBlock;
  in float vDist;
  in vec3 vWorldPos;

  uniform sampler2DArray uTex;
  uniform vec3 uCamPos;
  uniform vec3 uCamDir;
  uniform float uSunBright;
  uniform float uAmbientMin;
  uniform float uFlashlight;
  uniform float uGridPower;
  uniform float uRedAlert;
  uniform float uHorrorGrade;
  uniform vec3 uGradeTint;
  uniform vec3 uFogColor;
  uniform float uFogStart;
  uniform float uFogEnd;
  uniform float uTime;
  uniform int uIsWater;
  uniform int uUnderwater;

  out vec4 fragColor;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Smooth C1 value noise — prevents razor-sharp grid seams & integer-plane floating-point wall shimmer!
  float smoothNoise21(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    float tileId = floor(vTile + 0.5);
    bool isWaterTile = (uIsWater == 1) && (abs(tileId - ${TILE.WATER}.0) < 0.5);
    vec2 uv = vUV;
    if (isWaterTile) {
      uv.x += uTime * 0.065;
      uv.y += uTime * 0.032;
    }
    vec4 tex = texture(uTex, vec3(uv, tileId));
    if (tex.a < 0.08) discard;

    // Smooth spatial flickering fluorescent zones in horror/liminal spaces (no sharp wall cuts!)
    float sectorFlicker = 1.0;
    if (uHorrorGrade > 0.1 && vBlock > 0.05) {
      float ch = smoothNoise21(vWorldPos.xz * 0.095 + vec2(0.37, 0.71));
      if (ch > 0.66) {
        float strength = smoothstep(0.66, 0.84, ch);
        float pulse = sin(uTime * (13.0 + ch * 22.0) + ch * 45.0) * sin(uTime * 3.9 + ch * 17.0);
        float dip = pulse < -0.50 ? 0.22 : (pulse < -0.22 ? 0.68 : 1.0);
        sectorFlicker = mix(1.0, dip, strength);
      }
    }

    // Battery-backed emergency fixtures (EXIT signs, Emergency Red Beacons, CRT screens) stay eerie & lit even during blackouts!
    bool isEmergencyFixture = (abs(tileId - ${TILE.EXIT_SIGN}.0) < 0.5) ||
                              (abs(tileId - ${TILE.EMERGENCY_RED}.0) < 0.5) ||
                              (abs(tileId - ${TILE.CRT_SCREEN}.0) < 0.5);
    float effGrid = isEmergencyFixture ? max(uGridPower, 0.88) : uGridPower;

    // Combine skylight (scaled by time of day) and smooth interpolated blocklight
    float skyI = vSky * mix(0.06, 1.0, uSunBright);
    vec3 skyCol = mix(vec3(0.32, 0.42, 0.68), vec3(1.0, 0.99, 0.95), uSunBright) * skyI;

    vec3 baseWarm = mix(vec3(1.02, 0.95, 0.82), vec3(1.18, 0.18, 0.14), uRedAlert);
    if (abs(tileId - ${TILE.EMERGENCY_RED}.0) < 0.5) {
      baseWarm = vec3(1.25, 0.22, 0.18);
    }
    vec3 blkCol = baseWarm * pow(max(vBlock, 0.0), 1.35) * effGrid * sectorFlicker;
    vec3 lighting = max(skyCol, blkCol);
    lighting = max(lighting, vec3(uAmbientMin, uAmbientMin * 1.01, uAmbientMin * 1.04));

    // Directional handheld flashlight cone with surface-normal relief & realistic lens corona ring
    if (uFlashlight > 0.01) {
      vec3 toFrag = vWorldPos - uCamPos;
      float d = max(0.05, length(toFrag));
      vec3 rayDir = toFrag / d;
      vec3 surfN = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
      float ndotl = mix(0.52, 1.12, abs(dot(surfN, rayDir)));

      float cone = dot(rayDir, uCamDir);
      float innerSpot = smoothstep(0.915, 0.988, cone);
      float lensRing = smoothstep(0.835, 0.875, cone) * (1.0 - smoothstep(0.885, 0.925, cone)) * 0.22;
      float outerSpot = smoothstep(0.73, 0.93, cone) * 0.40;
      float nearSpill = exp(-d * 0.48) * 0.26;
      float atten = 1.0 / (1.0 + 0.042 * d + 0.0055 * d * d);
      float beam = (innerSpot * 1.62 + lensRing + outerSpot + nearSpill) * atten * ndotl * uFlashlight;
      lighting += vec3(1.0, 0.95, 0.85) * beam;
    }

    vec3 col = tex.rgb * lighting * vShade;

    // Cinematic horror color grading (crushed shadows, eerie desaturation & subtle tint)
    if (uHorrorGrade > 0.01) {
      col = pow(max(col, vec3(0.0)), vec3(1.0 + uHorrorGrade * 0.24));
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(luma), uHorrorGrade * 0.32 * (1.0 - uRedAlert * 0.5));
      col *= mix(vec3(1.0), uGradeTint, uHorrorGrade * 0.85);
    }

    // Long-vista atmospheric horror fog (bright emissive fixtures faintly pierce distant corridor haze!)
    float fogFactor = clamp((vDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0);
    fogFactor = fogFactor * fogFactor * (3.0 - 2.0 * fogFactor);
    if (vBlock > 0.86 || isEmergencyFixture) {
      fogFactor *= mix(1.0, 0.72, smoothstep(0.85, 0.99, vBlock) * effGrid);
    }
    if (uUnderwater == 1) {
      fogFactor = clamp(1.0 - exp(-vDist * 0.085), 0.0, 0.92);
    }
    col = mix(col, uFogColor, fogFactor);

    // Subtle analog film grain in horror lighting
    if (uHorrorGrade > 0.1) {
      float grain = (hash21(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.044 * uHorrorGrade;
      col += vec3(grain);
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
  }`;

  // Fullscreen procedural sky dome (gradient, sun, moon, sunset glow, twinkling stars)
  const SKY_VS = `#version 300 es
  precision highp float;
  out vec2 vNDC;
  void main() {
    vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vNDC = p;
    gl_Position = vec4(p, 0.9999, 1.0);
  }`;

  const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 vNDC;

  uniform mat4 uInvVP;
  uniform vec3 uSunDir;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform float uStarVis;
  uniform float uSunsetGlow;

  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec4 farP = uInvVP * vec4(vNDC, 1.0, 1.0);
    vec4 nearP = uInvVP * vec4(vNDC, -1.0, 1.0);
    vec3 dir = normalize(farP.xyz / farP.w - nearP.xyz / nearP.w);

    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.55));
    if (dir.y < 0.0) {
      col = mix(uHorizonColor, uHorizonColor * 0.55, clamp(-dir.y * 3.0, 0.0, 1.0));
    }

    // Sunrise / sunset warm horizon glow toward sun
    float sunDot = dot(dir, uSunDir);
    if (uSunsetGlow > 0.01) {
      float glow = pow(max(0.0, sunDot), 3.0) * (1.0 - abs(dir.y)) * uSunsetGlow;
      col += vec3(0.95, 0.42, 0.16) * glow * 0.75;
    }

    // Crisp Minecraft-style square-ish Sun & Moon
    if (sunDot > 0.9965) {
      col = vec3(1.0, 0.96, 0.76);
    } else if (sunDot > 0.988) {
      col += vec3(1.0, 0.88, 0.55) * smoothstep(0.988, 0.9965, sunDot) * 0.45;
    }

    float moonDot = dot(dir, -uSunDir);
    if (moonDot > 0.9974) {
      col = vec3(0.88, 0.92, 1.0);
    }

    // Starfield at night
    if (uStarVis > 0.01 && dir.y > 0.02) {
      vec3 cell = floor(dir * 140.0);
      float r = hash31(cell);
      if (r > 0.9935) {
        float bright = (r - 0.9935) / 0.0065;
        col += vec3(0.85, 0.92, 1.0) * bright * uStarVis * smoothstep(0.02, 0.25, dir.y);
      }
    }

    fragColor = vec4(col, 1.0);
  }`;

  // Colored shaded box shader (clouds, mobs, watcher entity, particles, hand/tool viewmodel)
  const BOX_VS = `#version 300 es
  precision highp float;
  precision highp int;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec3 aNorm;

  uniform mat4 uMVP;
  uniform mat4 uModel;
  uniform vec3 uCamPos;

  out vec3 vNorm;
  out float vDist;
  out vec3 vWorldPos;

  void main() {
    vec4 worldPos = uModel * vec4(aPos, 1.0);
    gl_Position = uMVP * vec4(aPos, 1.0);
    vNorm = mat3(uModel) * aNorm;
    vDist = length(worldPos.xyz - uCamPos);
    vWorldPos = worldPos.xyz;
  }`;

  const BOX_FS = `#version 300 es
  precision highp float;
  precision highp int;
  in vec3 vNorm;
  in float vDist;
  in vec3 vWorldPos;

  uniform vec4 uColor;
  uniform float uLight;
  uniform float uFlashlight;
  uniform vec3 uCamPos;
  uniform vec3 uCamDir;
  uniform int uEmissive;
  uniform vec3 uFogColor;
  uniform float uFogStart;
  uniform float uFogEnd;
  uniform int uUseFog;

  out vec4 fragColor;

  void main() {
    if (uEmissive == 1) {
      // Glowing Watcher eyes pierce through darkness and fog!
      float f = uUseFog == 1 ? clamp((vDist - uFogStart) / max(1.0, (uFogEnd * 1.4) - uFogStart), 0.0, 0.45) : 0.0;
      fragColor = vec4(mix(uColor.rgb, uFogColor, f), uColor.a);
      return;
    }
    vec3 n = normalize(vNorm);
    float faceShade = n.y > 0.5 ? 1.0 : n.y < -0.5 ? 0.62 : abs(n.x) > 0.5 ? 0.78 : 0.88;
    float lit = uLight;
    if (uFlashlight > 0.01) {
      vec3 toFrag = vWorldPos - uCamPos;
      float d = max(0.05, length(toFrag));
      float cone = dot(toFrag / d, uCamDir);
      float beam = smoothstep(0.75, 0.96, cone) / (1.0 + 0.055 * d + 0.01 * d * d);
      lit += beam * 1.45 * uFlashlight;
    }
    vec3 col = uColor.rgb * faceShade * lit;
    if (uUseFog == 1) {
      float f = clamp((vDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0);
      col = mix(col, uFogColor, f * f);
    }
    fragColor = vec4(col, uColor.a);
  }`;

  // Simple wireframe line shader (targeted block outline)
  const LINE_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  uniform mat4 uMVP;
  void main() {
    gl_Position = uMVP * vec4(aPos, 1.0);
  }`;

  const LINE_FS = `#version 300 es
  precision highp float;
  uniform vec4 uColor;
  out vec4 fragColor;
  void main() {
    fragColor = uColor;
  }`;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const err = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile failed: ' + err);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(p));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return p;
  }

  function invertMat4(out, a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return out;
    det = 1.0 / det;

    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }

  class Renderer {
    constructor(canvas, tiles) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!gl) {
        throw new Error('WebGL2 is required to play VoxelCraft.');
      }
      this.gl = gl;

      this.texArray = VC.textures.createTextureArray(gl, tiles);

      // Compile programs
      this.terrainProg = createProgram(gl, TERRAIN_VS, TERRAIN_FS);
      this.skyProg = createProgram(gl, SKY_VS, SKY_FS);
      this.boxProg = createProgram(gl, BOX_VS, BOX_FS);
      this.lineProg = createProgram(gl, LINE_VS, LINE_FS);

      this._cacheUniforms();
      this._initGeometry();
      this._initClouds();

      this.proj = mat4.create();
      this.view = mat4.create();
      this.vp = mat4.create();
      this.invVP = mat4.create();
      this.model = mat4.create();
      this.mvp = mat4.create();

      this.drawnChunks = 0;
      this.resize();
    }

    _cacheUniforms() {
      const gl = this.gl;
      const u = (prog, names) => {
        const obj = {};
        for (const n of names) obj[n] = gl.getUniformLocation(prog, n);
        return obj;
      };
      this.uTerrain = u(this.terrainProg, [
        'uVP', 'uCamPos', 'uCamDir', 'uTime', 'uIsWater', 'uTex',
        'uSunBright', 'uAmbientMin', 'uFlashlight', 'uGridPower', 'uRedAlert',
        'uHorrorGrade', 'uGradeTint', 'uFogColor', 'uFogStart', 'uFogEnd', 'uUnderwater',
      ]);
      this.uSky = u(this.skyProg, ['uInvVP', 'uSunDir', 'uZenithColor', 'uHorizonColor', 'uStarVis', 'uSunsetGlow']);
      this.uBox = u(this.boxProg, ['uMVP', 'uModel', 'uCamPos', 'uCamDir', 'uColor', 'uLight', 'uFlashlight', 'uEmissive', 'uFogColor', 'uFogStart', 'uFogEnd', 'uUseFog']);
      this.uLine = u(this.lineProg, ['uMVP', 'uColor']);
    }

    _initGeometry() {
      const gl = this.gl;

      // Empty VAO for fullscreen sky triangle
      this.skyVao = gl.createVertexArray();

      // Unit centered cube with normals for clouds, mobs, particles, hand/tool
      const boxData = new Float32Array([
        // +Y
        -0.5, 0.5, 0.5, 0, 1, 0,  0.5, 0.5, 0.5, 0, 1, 0,  0.5, 0.5, -0.5, 0, 1, 0,
        -0.5, 0.5, 0.5, 0, 1, 0,  0.5, 0.5, -0.5, 0, 1, 0, -0.5, 0.5, -0.5, 0, 1, 0,
        // -Y
        -0.5, -0.5, -0.5, 0, -1, 0,  0.5, -0.5, -0.5, 0, -1, 0,  0.5, -0.5, 0.5, 0, -1, 0,
        -0.5, -0.5, -0.5, 0, -1, 0,  0.5, -0.5, 0.5, 0, -1, 0, -0.5, -0.5, 0.5, 0, -1, 0,
        // +Z
        -0.5, -0.5, 0.5, 0, 0, 1,  0.5, -0.5, 0.5, 0, 0, 1,  0.5, 0.5, 0.5, 0, 0, 1,
        -0.5, -0.5, 0.5, 0, 0, 1,  0.5, 0.5, 0.5, 0, 0, 1, -0.5, 0.5, 0.5, 0, 0, 1,
        // -Z
        0.5, -0.5, -0.5, 0, 0, -1, -0.5, -0.5, -0.5, 0, 0, -1, -0.5, 0.5, -0.5, 0, 0, -1,
        0.5, -0.5, -0.5, 0, 0, -1, -0.5, 0.5, -0.5, 0, 0, -1,  0.5, 0.5, -0.5, 0, 0, -1,
        // +X
        0.5, -0.5, 0.5, 1, 0, 0,  0.5, -0.5, -0.5, 1, 0, 0,  0.5, 0.5, -0.5, 1, 0, 0,
        0.5, -0.5, 0.5, 1, 0, 0,  0.5, 0.5, -0.5, 1, 0, 0,  0.5, 0.5, 0.5, 1, 0, 0,
        // -X
        -0.5, -0.5, -0.5, -1, 0, 0, -0.5, -0.5, 0.5, -1, 0, 0, -0.5, 0.5, 0.5, -1, 0, 0,
        -0.5, -0.5, -0.5, -1, 0, 0, -0.5, 0.5, 0.5, -1, 0, 0, -0.5, 0.5, -0.5, -1, 0, 0,
      ]);
      this.boxVao = gl.createVertexArray();
      this.boxVbo = gl.createBuffer();
      gl.bindVertexArray(this.boxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boxVbo);
      gl.bufferData(gl.ARRAY_BUFFER, boxData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

      // Wireframe selection box (0..1 slightly inflated)
      const e = 0.004;
      const a = -e, b = 1 + e;
      const lineVerts = new Float32Array([
        a, a, a, b, a, a,  b, a, a, b, a, b,  b, a, b, a, a, b,  a, a, b, a, a, a,
        a, b, a, b, b, a,  b, b, a, b, b, b,  b, b, b, a, b, b,  a, b, b, a, b, a,
        a, a, a, a, b, a,  b, a, a, b, b, a,  b, a, b, b, b, b,  a, a, b, a, b, b,
      ]);
      this.lineVao = gl.createVertexArray();
      this.lineVbo = gl.createBuffer();
      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVbo);
      gl.bufferData(gl.ARRAY_BUFFER, lineVerts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);

      // Dynamic VAO/VBO for crack overlay & held block viewmodel
      this.dynVao = gl.createVertexArray();
      this.dynVbo = gl.createBuffer();
      gl.bindVertexArray(this.dynVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynVbo);
      this._setupTerrainAttribs();
      gl.bindVertexArray(null);
    }

    _setupTerrainAttribs() {
      const gl = this.gl;
      const stride = VC.mesher.STRIDE * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 20);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 28);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 1, gl.FLOAT, false, stride, 32);
    }

    _initClouds() {
      // Deterministic blocky Minecraft cloud layer
      this.clouds = [];
      const rand = VC.math.mulberry32(424242);
      for (let i = 0; i < 42; i++) {
        this.clouds.push({
          ox: (rand() - 0.5) * 280,
          oz: (rand() - 0.5) * 280,
          sx: 8 + Math.floor(rand() * 14),
          sz: 6 + Math.floor(rand() * 10),
        });
      }
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
    }

    _uploadBuffer(existing, floatData) {
      const gl = this.gl;
      if (!floatData || floatData.length === 0) {
        if (existing) {
          gl.deleteBuffer(existing.vbo);
          gl.deleteVertexArray(existing.vao);
        }
        return null;
      }
      let vao, vbo;
      if (existing) {
        vao = existing.vao;
        vbo = existing.vbo;
      } else {
        vao = gl.createVertexArray();
        vbo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        this._setupTerrainAttribs();
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, floatData, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, vbo, count: floatData.length / VC.mesher.STRIDE };
    }

    uploadChunkMesh(chunk, meshData) {
      chunk.opaqueMesh = this._uploadBuffer(chunk.opaqueMesh, meshData.opaque);
      chunk.waterMesh = this._uploadBuffer(chunk.waterMesh, meshData.water);
    }

    deleteChunkMeshes(chunk) {
      const gl = this.gl;
      if (chunk.opaqueMesh) {
        gl.deleteBuffer(chunk.opaqueMesh.vbo);
        gl.deleteVertexArray(chunk.opaqueMesh.vao);
        chunk.opaqueMesh = null;
      }
      if (chunk.waterMesh) {
        gl.deleteBuffer(chunk.waterMesh.vbo);
        gl.deleteVertexArray(chunk.waterMesh.vao);
        chunk.waterMesh = null;
      }
    }

    computeAtmosphere(timeOfDay) {
      const angle = timeOfDay * Math.PI * 2;
      const sunX = Math.cos(angle);
      const sunY = Math.sin(angle);
      const sunZ = 0.28;
      const len = Math.hypot(sunX, sunY, sunZ);
      const sunDir = [sunX / len, sunY / len, sunZ / len];

      const dayFactor = clamp((sunY + 0.15) / 0.5, 0, 1);
      const sunsetGlow = clamp(1.0 - Math.abs(sunY) * 4.5, 0, 1);
      const starVis = clamp((-sunY - 0.05) * 3.0, 0, 1);

      // Day/Sunset/Night sky colors
      let zR = lerp(0.03, 0.24, dayFactor);
      let zG = lerp(0.05, 0.52, dayFactor);
      let zB = lerp(0.12, 0.92, dayFactor);

      let hR = lerp(0.07, 0.65, dayFactor);
      let hG = lerp(0.10, 0.82, dayFactor);
      let hB = lerp(0.20, 0.98, dayFactor);

      if (sunsetGlow > 0.01) {
        hR = lerp(hR, 0.92, sunsetGlow * 0.65);
        hG = lerp(hG, 0.48, sunsetGlow * 0.65);
        hB = lerp(hB, 0.34, sunsetGlow * 0.65);
      }

      return {
        sunDir,
        sunHeight: sunY,
        sunBright: dayFactor,
        sunsetGlow,
        starVis,
        zenith: [zR, zG, zB],
        horizon: [hR, hG, hB],
      };
    }

    _buildCubeVerts(x0, y0, z0, x1, y1, z1, faces, sky = 1, blk = 0) {
      const out = [];
      const pushQ = (a, b, c, d, tile, shade) => {
        const v0 = [...a, 0, 1, tile, shade, sky, blk];
        const v1 = [...b, 1, 1, tile, shade, sky, blk];
        const v2 = [...c, 1, 0, tile, shade, sky, blk];
        const v3 = [...d, 0, 0, tile, shade, sky, blk];
        out.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
      };
      pushQ([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], faces.top, 1.0);
      pushQ([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], faces.bottom, 0.58);
      pushQ([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], faces.north, 0.86);
      pushQ([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], faces.south, 0.86);
      pushQ([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], faces.east, 0.74);
      pushQ([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], faces.west, 0.74);
      return new Float32Array(out);
    }

    render(state) {
      const gl = this.gl;
      const {
        world, camX, camY, camZ, yaw, pitch, fovDeg,
        renderDist, timeSec, timeOfDay, underwater,
        selectedTarget, breakProgress, mobs, particles, horrorBoxes,
        heldItemId, swingAnim, walkBob, showViewmodel,
        flashlight = 0, gridPower = 1.0, redAlert = 0.0,
      } = state;

      this.resize();
      const aspect = this.canvas.width / this.canvas.height;
      mat4.perspective(this.proj, (fovDeg * Math.PI) / 180, aspect, 0.08, renderDist * CHUNK_SIZE + 128);

      const cosP = Math.cos(pitch);
      const lookX = Math.sin(yaw) * cosP;
      const lookY = Math.sin(pitch);
      const lookZ = -Math.cos(yaw) * cosP;
      mat4.lookAt(this.view, camX, camY, camZ, camX + lookX, camY + lookY, camZ + lookZ, 0, 1, 0);
      mat4.multiply(this.vp, this.proj, this.view);
      invertMat4(this.invVP, this.vp);

      const frustum = mat4.extractFrustumPlanes(this.vp);
      const atm = this.computeAtmosphere(timeOfDay);
      const realm = world.realm || null;
      const customAtm = realm && realm.atmosphere ? realm.atmosphere : null;

      if (customAtm) {
        atm.sunBright = customAtm.sunBright;
        atm.zenith = customAtm.zenith;
        atm.horizon = customAtm.horizon;
        atm.starVis = customAtm.starVis;
        atm.sunsetGlow = customAtm.sunsetGlow;
      }

      const horrorGrade = customAtm && typeof customAtm.horrorGrade === 'number' ? customAtm.horrorGrade : 0.0;
      const gradeTint = customAtm && customAtm.gradeTint ? customAtm.gradeTint : [1.0, 1.0, 1.0];
      const fogColor = underwater
        ? [0.08 * atm.sunBright + 0.03, 0.28 * atm.sunBright + 0.08, 0.52 * atm.sunBright + 0.14]
        : (customAtm ? customAtm.fogColor : atm.horizon);

      // Scale atmospheric fog cleanly with view distance so long haunting corridors & megastructures stretch far ahead!
      const distScale = Math.max(0.75, renderDist / 10);
      const worldMaxFog = renderDist * CHUNK_SIZE * 0.96;
      const fogStart = customAtm
        ? Math.min(customAtm.fogStart * distScale, worldMaxFog * 0.45)
        : Math.max(22, (renderDist - 2.5) * CHUNK_SIZE);
      const fogEnd = customAtm
        ? Math.min(Math.max(customAtm.fogEnd * distScale, 42), worldMaxFog)
        : worldMaxFog;
      const ambientMin = customAtm && typeof customAtm.ambientMin === 'number'
        ? customAtm.ambientMin
        : 0.085;

      // Darken fog during power outages & tint slightly crimson during emergency red-alert surges
      const effFogColor = [
        fogColor[0] * (0.35 + 0.65 * gridPower) + redAlert * 0.035,
        fogColor[1] * (0.35 + 0.65 * gridPower) * (1.0 - redAlert * 0.35),
        fogColor[2] * (0.35 + 0.65 * gridPower) * (1.0 - redAlert * 0.35),
      ];

      gl.clearColor(effFogColor[0], effFogColor[1], effFogColor[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Sky Dome Pass
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.useProgram(this.skyProg);
      gl.uniformMatrix4fv(this.uSky.uInvVP, false, this.invVP);
      gl.uniform3fv(this.uSky.uSunDir, atm.sunDir);
      gl.uniform3fv(this.uSky.uZenithColor, atm.zenith);
      gl.uniform3fv(this.uSky.uHorizonColor, atm.horizon);
      gl.uniform1f(this.uSky.uStarVis, atm.starVis);
      gl.uniform1f(this.uSky.uSunsetGlow, atm.sunsetGlow);
      gl.bindVertexArray(this.skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. Visible Chunk Frustum Culling
      const visibleChunks = [];
      for (const chunk of world.chunks.values()) {
        const minX = chunk.cx * CHUNK_SIZE;
        const minZ = chunk.cz * CHUNK_SIZE;
        if (mat4.aabbInFrustum(frustum, minX, 0, minZ, minX + CHUNK_SIZE, CHUNK_HEIGHT, minZ + CHUNK_SIZE)) {
          visibleChunks.push(chunk);
        }
      }
      this.drawnChunks = visibleChunks.length;

      // 3. Opaque + Cutout + Sub-Voxel Detail Pass
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.disable(gl.BLEND);

      gl.useProgram(this.terrainProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texArray);
      gl.uniform1i(this.uTerrain.uTex, 0);
      gl.uniformMatrix4fv(this.uTerrain.uVP, false, this.vp);
      gl.uniform3f(this.uTerrain.uCamPos, camX, camY, camZ);
      gl.uniform3f(this.uTerrain.uCamDir, lookX, lookY, lookZ);
      gl.uniform1f(this.uTerrain.uTime, timeSec);
      gl.uniform1i(this.uTerrain.uIsWater, 0);
      gl.uniform1f(this.uTerrain.uSunBright, atm.sunBright);
      gl.uniform1f(this.uTerrain.uAmbientMin, ambientMin);
      gl.uniform1f(this.uTerrain.uFlashlight, flashlight);
      gl.uniform1f(this.uTerrain.uGridPower, gridPower);
      gl.uniform1f(this.uTerrain.uRedAlert, redAlert);
      gl.uniform1f(this.uTerrain.uHorrorGrade, horrorGrade);
      gl.uniform3fv(this.uTerrain.uGradeTint, gradeTint);
      gl.uniform3fv(this.uTerrain.uFogColor, effFogColor);
      gl.uniform1f(this.uTerrain.uFogStart, fogStart);
      gl.uniform1f(this.uTerrain.uFogEnd, fogEnd);
      gl.uniform1i(this.uTerrain.uUnderwater, underwater ? 1 : 0);

      for (let i = 0; i < visibleChunks.length; i++) {
        const m = visibleChunks[i].opaqueMesh;
        if (!m) continue;
        gl.bindVertexArray(m.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
      }

      // 4. Clouds, Mobs, Shadow Watcher & Particles Pass (Colored Box Shader)
      gl.useProgram(this.boxProg);
      gl.bindVertexArray(this.boxVao);
      gl.uniform3f(this.uBox.uCamPos, camX, camY, camZ);
      gl.uniform3f(this.uBox.uCamDir, lookX, lookY, lookZ);
      gl.uniform1f(this.uBox.uFlashlight, flashlight);
      gl.uniform1i(this.uBox.uEmissive, 0);
      gl.uniform3fv(this.uBox.uFogColor, effFogColor);
      gl.uniform1f(this.uBox.uFogStart, fogStart);
      gl.uniform1f(this.uBox.uFogEnd, fogEnd);
      gl.uniform1i(this.uBox.uUseFog, 1);

      const entityLight = Math.max(ambientMin + 0.08, atm.sunBright * 0.9 * gridPower + 0.06);
      gl.uniform1f(this.uBox.uLight, entityLight);

      const drawBoxes = (list, alpha = 1.0) => {
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          mat4.identity(this.model);
          mat4.translate(this.model, this.model, b.x, b.y, b.z);
          if (b.yaw) mat4.rotateY(this.model, this.model, b.yaw);
          if (b.pitch) mat4.rotateX(this.model, this.model, b.pitch);
          if (b.roll) mat4.rotateZ(this.model, this.model, b.roll);
          mat4.scale(this.model, this.model, b.sx, b.sy, b.sz);
          mat4.multiply(this.mvp, this.vp, this.model);
          gl.uniformMatrix4fv(this.uBox.uMVP, false, this.mvp);
          gl.uniformMatrix4fv(this.uBox.uModel, false, this.model);
          gl.uniform1i(this.uBox.uEmissive, b.emissive ? 1 : 0);
          gl.uniform4f(this.uBox.uColor, b.color[0], b.color[1], b.color[2], b.alpha !== undefined ? b.alpha : alpha);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        }
        gl.uniform1i(this.uBox.uEmissive, 0);
      };

      if (mobs) drawBoxes(mobs.collectBoxes(), 1.0);
      if (horrorBoxes && horrorBoxes.length > 0) drawBoxes(horrorBoxes, 1.0);
      if (particles) drawBoxes(particles.collectBoxes(), 1.0);

      // Drifting Blocky Clouds at y=98 (only in open-sky realms)
      const showClouds = !underwater && (!realm || realm.clouds !== false);
      if (showClouds) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        const cloudBright = lerp(0.18, 0.96, atm.sunBright);
        gl.uniform1f(this.uBox.uLight, 1.0);
        gl.uniform1f(this.uBox.uFlashlight, 0.0);
        gl.uniform1f(this.uBox.uFogStart, 95);
        gl.uniform1f(this.uBox.uFogEnd, 240);
        const drift = (timeSec * 1.1) % 320;
        const baseX = Math.floor(camX / 320) * 320;
        const baseZ = Math.floor(camZ / 320) * 320;
        for (let i = 0; i < this.clouds.length; i++) {
          const c = this.clouds[i];
          let cx = baseX + c.ox + drift;
          if (cx - camX > 160) cx -= 320;
          if (cx - camX < -160) cx += 320;
          let cz = baseZ + c.oz;
          if (cz - camZ > 160) cz -= 320;
          if (cz - camZ < -160) cz += 320;
          mat4.identity(this.model);
          mat4.translate(this.model, this.model, cx, 98, cz);
          mat4.scale(this.model, this.model, c.sx, 2.6, c.sz);
          mat4.multiply(this.mvp, this.vp, this.model);
          gl.uniformMatrix4fv(this.uBox.uMVP, false, this.mvp);
          gl.uniformMatrix4fv(this.uBox.uModel, false, this.model);
          gl.uniform4f(this.uBox.uColor, cloudBright, cloudBright, Math.min(1, cloudBright + 0.02), 0.82);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        }
      }

      // 5. Translucent Water & Rigid Glass Pass (backface culled — water top has explicit underside quad in mesher!)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      gl.useProgram(this.terrainProg);
      gl.uniform1i(this.uTerrain.uIsWater, 1);
      for (let i = 0; i < visibleChunks.length; i++) {
        const m = visibleChunks[i].waterMesh;
        if (!m) continue;
        gl.bindVertexArray(m.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
      }

      // 6. Block Breaking Crack Overlay (hugs sub-voxel bounds cleanly)
      if (selectedTarget && breakProgress > 0.02) {
        const stage = clamp(Math.floor(breakProgress * 10), 0, 9);
        const tile = TILE.CRACK_0 + stage;
        const { x, y, z, blockId } = selectedTarget;
        const tDef = BLOCK_DEFS[blockId];
        const bd = tDef && tDef.bounds ? tDef.bounds : [0, 0, 0, 1, 1, 1];
        const e = 0.005;
        const crackFaces = { top: tile, bottom: tile, north: tile, south: tile, east: tile, west: tile };
        const verts = this._buildCubeVerts(
          x + bd[0] - e, y + bd[1] - e, z + bd[2] - e,
          x + bd[3] + e, y + bd[4] + e, z + bd[5] + e,
          crackFaces, 1, 1
        );
        gl.uniform1i(this.uTerrain.uIsWater, 0);
        gl.bindVertexArray(this.dynVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 36);
      }

      // 7. Targeted Block Selection Wireframe Outline (hugs sub-voxel bounds cleanly)
      if (selectedTarget) {
        const tDef = BLOCK_DEFS[selectedTarget.blockId];
        const bd = tDef && tDef.bounds ? tDef.bounds : [0, 0, 0, 1, 1, 1];
        gl.depthMask(true);
        gl.useProgram(this.lineProg);
        mat4.identity(this.model);
        mat4.translate(this.model, this.model, selectedTarget.x + bd[0], selectedTarget.y + bd[1], selectedTarget.z + bd[2]);
        mat4.scale(this.model, this.model, bd[3] - bd[0], bd[4] - bd[1], bd[5] - bd[2]);
        mat4.multiply(this.mvp, this.vp, this.model);
        gl.uniformMatrix4fv(this.uLine.uMVP, false, this.mvp);
        gl.uniform4f(this.uLine.uColor, 0.05, 0.05, 0.05, 0.84);
        gl.bindVertexArray(this.lineVao);
        gl.drawArrays(gl.LINES, 0, 24);
      }

      // 8. First-Person Held Block / Hand Viewmodel
      if (showViewmodel) {
        this._renderViewmodel(heldItemId, swingAnim, walkBob, aspect, atm.sunBright, flashlight);
      }

      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      return atm;
    }

    _renderViewmodel(heldItemId, swingAnim, walkBob, aspect, sunBright, flashlight = 0) {
      const gl = this.gl;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);

      const vmProj = mat4.create();
      mat4.perspective(vmProj, (65 * Math.PI) / 180, aspect, 0.05, 10);

      const bobX = Math.cos(walkBob) * 0.04;
      const bobY = Math.abs(Math.sin(walkBob)) * 0.045;
      const swing = Math.sin(swingAnim * Math.PI);

      const vmModel = mat4.create();
      mat4.translate(vmModel, vmModel, 0.62 + bobX - swing * 0.22, -0.52 - bobY + swing * 0.14, -1.05 - swing * 0.18);
      mat4.rotateY(vmModel, vmModel, -0.42 - swing * 0.55);
      mat4.rotateX(vmModel, vmModel, 0.18 - swing * 0.65);

      const vmMVP = mat4.create();
      const light = Math.max(0.24, sunBright * 0.78 + flashlight * 0.35 + 0.12);

      if (heldItemId && isBlock(heldItemId)) {
        const def = BLOCK_DEFS[heldItemId];
        const bd = def.bounds || [0, 0, 0, 1, 1, 1];
        mat4.scale(vmModel, vmModel, 0.44, 0.44, 0.44);
        mat4.multiply(vmMVP, vmProj, vmModel);

        const verts = this._buildCubeVerts(
          bd[0] - 0.5, bd[1] - 0.5, bd[2] - 0.5,
          bd[3] - 0.5, bd[4] - 0.5, bd[5] - 0.5,
          def.faces, 1, def.light / 15
        );
        gl.useProgram(this.terrainProg);
        gl.uniformMatrix4fv(this.uTerrain.uVP, false, vmMVP);
        gl.uniform3f(this.uTerrain.uCamPos, 0, 0, 0);
        gl.uniform3f(this.uTerrain.uCamDir, 0, 0, -1);
        gl.uniform1i(this.uTerrain.uIsWater, 0);
        gl.uniform1i(this.uTerrain.uUnderwater, 0);
        gl.uniform1f(this.uTerrain.uSunBright, Math.max(0.32, sunBright + flashlight * 0.35));
        gl.uniform1f(this.uTerrain.uAmbientMin, 0.22);
        gl.uniform1f(this.uTerrain.uFlashlight, 0.0);
        gl.uniform1f(this.uTerrain.uGridPower, 1.0);
        gl.uniform1f(this.uTerrain.uRedAlert, 0.0);
        gl.uniform1f(this.uTerrain.uHorrorGrade, 0.0);
        gl.uniform1f(this.uTerrain.uFogStart, 50);
        gl.uniform1f(this.uTerrain.uFogEnd, 100);
        gl.bindVertexArray(this.dynVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.dynVbo);
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 36);
      } else {
        // Render blocky player arm or held tool stick + head
        gl.useProgram(this.boxProg);
        gl.bindVertexArray(this.boxVao);
        gl.uniform1i(this.uBox.uUseFog, 0);
        gl.uniform1i(this.uBox.uEmissive, 0);
        gl.uniform1f(this.uBox.uFlashlight, 0.0);
        gl.uniform1f(this.uBox.uLight, light);

        const itemDef = heldItemId ? VC.ITEM_DEFS[heldItemId] : null;
        if (itemDef && itemDef.toolType) {
          const tierCol = {
            wood: [0.68, 0.50, 0.30],
            stone: [0.58, 0.58, 0.58],
            iron: [0.85, 0.88, 0.90],
            diamond: [0.28, 0.88, 0.92],
          }[itemDef.tier] || [0.7, 0.7, 0.7];

          // Wooden handle
          const hMat = mat4.create();
          mat4.rotateZ(hMat, vmModel, 0.35);
          mat4.scale(hMat, hMat, 0.08, 0.52, 0.08);
          mat4.multiply(vmMVP, vmProj, hMat);
          gl.uniformMatrix4fv(this.uBox.uMVP, false, vmMVP);
          gl.uniformMatrix4fv(this.uBox.uModel, false, hMat);
          gl.uniform4f(this.uBox.uColor, 0.48, 0.33, 0.18, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 36);

          // Tool head
          const tMat = mat4.create();
          mat4.rotateZ(tMat, vmModel, 0.35);
          if (itemDef.toolType === 'sword') {
            mat4.translate(tMat, tMat, 0, 0.34, 0);
            mat4.scale(tMat, tMat, 0.12, 0.55, 0.06);
          } else if (itemDef.toolType === 'pickaxe') {
            mat4.translate(tMat, tMat, 0, 0.24, 0);
            mat4.scale(tMat, tMat, 0.46, 0.11, 0.1);
          } else {
            mat4.translate(tMat, tMat, 0.06, 0.22, 0);
            mat4.scale(tMat, tMat, 0.24, 0.22, 0.1);
          }
          mat4.multiply(vmMVP, vmProj, tMat);
          gl.uniformMatrix4fv(this.uBox.uMVP, false, vmMVP);
          gl.uniformMatrix4fv(this.uBox.uModel, false, tMat);
          gl.uniform4f(this.uBox.uColor, tierCol[0], tierCol[1], tierCol[2], 1);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        } else {
          // Empty blocky Minecraft arm
          mat4.rotateZ(vmModel, vmModel, 0.22);
          mat4.scale(vmModel, vmModel, 0.22, 0.22, 0.65);
          mat4.multiply(vmMVP, vmProj, vmModel);
          gl.uniformMatrix4fv(this.uBox.uMVP, false, vmMVP);
          gl.uniformMatrix4fv(this.uBox.uModel, false, vmModel);
          gl.uniform4f(this.uBox.uColor, 0.78, 0.58, 0.45, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        }
      }
    }
  }

  VC.Renderer = Renderer;
})(window.VC || (window.VC = {}));
