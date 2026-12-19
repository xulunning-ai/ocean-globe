/* 动态海水：多组顶点波浪 + 平流噪声 + 白沫 / Fresnel / 太阳高光 */
(function () {
  'use strict';

  const VERTEX_SHADER = `
    uniform float uTime;
    uniform float uWaveAmp;
    varying vec2 vUv;
    varying vec3 vSpherePos;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying float vWave;

    void main() {
      vUv = uv;
      vec3 p = normalize(position);
      float swell = sin(dot(p, normalize(vec3(1.0, 0.35, 0.7))) * 30.0 + uTime * 0.48);
      float wave1 = sin(dot(p, normalize(vec3(0.9, 0.2, -0.4))) * 72.0 + uTime * 1.08);
      float wave2 = sin(dot(p, normalize(vec3(-0.3, 0.8, 0.6))) * 123.0 - uTime * 0.86);
      float wave3 = sin(dot(p, normalize(vec3(0.55, -0.65, 0.9))) * 196.0 + uTime * 1.52);
      float height = swell * 0.48 + wave1 * 0.27 + wave2 * 0.17 + wave3 * 0.08;
      vec3 displaced = position + normal * height * uWaveAmp;

      vSpherePos = p;
      vWave = height;
      vWorldNormal = normalize(mat3(modelMatrix) * normal);
      vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const FRAGMENT_SHADER = `
    uniform float uTime;
    uniform float uNear;
    uniform float uMaskReady;
    uniform float uLayerAlpha;
    uniform float uWaveAmp;
    uniform sampler2D uWaterMask;
    uniform vec2 uMaskTexel;
    uniform vec3 uSunDir;
    varying vec2 vUv;
    varying vec3 vSpherePos;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying float vWave;

    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float noise3(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z
      );
    }

    float fbm(vec3 p) {
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < 3; i++) {
        value += noise3(p) * amplitude;
        p = p * 2.03 + vec3(17.1, 9.2, 13.7);
        amplitude *= 0.5;
      }
      return value / 0.875;
    }

    vec3 perturbNormal(vec3 N, vec3 pos, float height) {
      vec3 q0 = dFdx(pos);
      vec3 q1 = dFdy(pos);
      vec3 r1 = cross(q1, N);
      vec3 r2 = cross(N, q0);
      float det = dot(q0, r1);
      vec3 grad = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
      return normalize(abs(det) * N - grad * 0.05);
    }

    void main() {
      if (uMaskReady < 0.5) discard;

      float mask = texture2D(uWaterMask, vUv).r;
      mask = min(mask, texture2D(uWaterMask, vUv + vec2(uMaskTexel.x, 0.0)).r);
      mask = min(mask, texture2D(uWaterMask, vUv - vec2(uMaskTexel.x, 0.0)).r);
      mask = min(mask, texture2D(uWaterMask, vUv + vec2(0.0, uMaskTexel.y)).r);
      mask = min(mask, texture2D(uWaterMask, vUv - vec2(0.0, uMaskTexel.y)).r);
      float sea = smoothstep(0.16, 0.72, mask);
      if (sea < 0.015) discard;

      vec3 p = vSpherePos;
      float t = uTime;
      vec3 flowA = vec3(t * 0.032, -t * 0.017, t * 0.012);
      vec3 flowB = vec3(-t * 0.046, t * 0.021, -t * 0.015);
      float broad = fbm(p * 3.4 + flowA);
      vec3 warp = vec3(
        fbm(p * 5.2 + flowA),
        fbm(p * 5.2 + vec3(5.3, 1.7, 8.2) + flowB),
        broad
      );
      float middle = fbm(p * 12.0 + warp * 2.2 + flowB);
      float detail = mix(0.2, 1.0, uNear);
      float fine = noise3(p * mix(110.0, 360.0, uNear) + warp * 5.0 + vec3(t * 0.12, -t * 0.08, t * 0.04));
      float micro = noise3(p * mix(240.0, 1250.0, uNear) - warp * 3.0 + vec3(-t * 0.18, t * 0.11, 0.0));
      float directional = sin(dot(p, normalize(vec3(0.8, 0.25, 0.5))) * mix(160.0, 680.0, uNear) + middle * 8.0 + t * 1.8);
      float crossWave = sin(dot(p, normalize(vec3(-0.35, 0.8, 0.45))) * mix(230.0, 980.0, uNear) - t * 1.3 + warp.x * 5.0);
      float waveHeight = middle * 0.48 + fine * 0.22 * detail + micro * 0.1 * detail
        + directional * 0.13 * detail + crossWave * 0.07 * detail;

      vec3 geoN = normalize(vWorldNormal);
      vec3 N = perturbNormal(geoN, vWorldPos, waveHeight);
      vec3 V = normalize(cameraPosition - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 H = normalize(L + V);
      float diffuse = max(dot(geoN, L), 0.0);
      float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), 3.0);
      float sparkle = pow(max(dot(N, H), 0.0), mix(150.0, 360.0, uNear));
      sparkle *= 0.4 + fine * 0.65;

      vec3 deepColor = vec3(0.022, 0.10, 0.17);
      vec3 midColor = vec3(0.035, 0.24, 0.33);
      vec3 crestColor = vec3(0.06, 0.36, 0.42);
      vec3 water = mix(deepColor, midColor, clamp(0.40 + broad * 0.14 + middle * 0.12, 0.0, 1.0));
      water = mix(water, crestColor, clamp((middle - 0.58) * 0.6, 0.0, 0.18));
      water += vec3(0.0, 0.012, 0.015) * (fine - 0.5) * detail;

      float rim = min(fresnel, 0.55);
      vec3 sky = mix(vec3(0.05, 0.17, 0.24), vec3(0.20, 0.48, 0.60), rim);
      vec3 color = water * (0.86 + diffuse * 0.20);
      color += sky * (0.04 + rim * 0.20);
      color += vec3(1.0, 0.91, 0.76) * sparkle * 0.42;

      float crest = smoothstep(0.52, 0.88, vWave + (middle - 0.5) * 0.25);
      float foamNoise = smoothstep(0.55, 0.8, fine * 0.65 + micro * 0.35);
      float breakingWave = smoothstep(0.76, 0.98, directional * 0.5 + 0.5) * foamNoise * uNear;
      float foam = crest * foamNoise * 0.18 + breakingWave * 0.4;
      color = mix(color, vec3(0.72, 0.91, 0.95), foam);

      float alpha = sea * (0.78 + rim * 0.1) * uLayerAlpha;
      gl_FragColor = vec4(color, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  window.createOceanSurface = function ({ world, R }) {
    const THREE = window.THREE;
    const isMobile = window.matchMedia('(max-width: 720px)').matches;
    const geometry = new THREE.SphereGeometry(R + 0.16, isMobile ? 128 : 256, isMobile ? 64 : 128);
    const uniforms = {
      uTime: { value: 0 },
      uNear: { value: 0 },
      uWaveAmp: { value: 0.09 },
      uMaskReady: { value: 0 },
      uLayerAlpha: { value: 1 },
      uWaterMask: { value: null },
      uMaskTexel: { value: new THREE.Vector2(1 / 2048, 1 / 1024) },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.72, 0.52).normalize() }
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.FrontSide
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.y = -Math.PI / 2;
    mesh.name = 'Animated ocean surface';
    mesh.visible = false;
    world.scene().add(mesh);

    let enabled = true;
    let maskReady = false;
    let viewFade = 1;
    new THREE.TextureLoader().load(
      'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-water.png',
      texture => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.colorSpace = THREE.NoColorSpace;
        const renderer = world.renderer();
        if (renderer) texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        uniforms.uWaterMask.value = texture;
        uniforms.uMaskTexel.value.set(1 / texture.image.width, 1 / texture.image.height);
        uniforms.uMaskReady.value = 1;
        maskReady = true;
        mesh.visible = enabled && viewFade > 0.01;
      },
      undefined,
      () => { mesh.visible = false; }
    );

    let previous = performance.now();
    function animate(now) {
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      if (!document.hidden) {
        const altitude = world.pointOfView().altitude;
        viewFade = Math.max(0, Math.min(1, (altitude - 0.95) / 0.55));
        mesh.visible = enabled && maskReady && viewFade > 0.01;
        uniforms.uLayerAlpha.value = viewFade;
        const near = Math.max(0, Math.min(1, (1.6 - altitude) / 1.0));
        uniforms.uNear.value = near;
        uniforms.uWaveAmp.value = 0.075 + near * 0.065;
        if (mesh.visible) uniforms.uTime.value += delta;
      }
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    return {
      setVisible(value) {
        enabled = value;
        mesh.visible = enabled && maskReady && viewFade > 0.01;
      }
    };
  };
})();
