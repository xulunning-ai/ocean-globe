(function () {
  'use strict';

  window.createWorldLife = function ({ world, R }) {
    const THREE = window.THREE;
    if (!THREE) throw new Error('Three.js is required');

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mobile = matchMedia('(max-width: 700px)').matches;
    const enabled = { cities: true, ships: true, clouds: true };
    const cityRoot = new THREE.Group();
    const shipRoot = new THREE.Group();
    const cloudRoot = new THREE.Group();
    const planeRoot = new THREE.Group();
    cityRoot.name = 'Representative cities';
    shipRoot.name = 'Illustrative shipping traffic';
    cloudRoot.name = 'Layered procedural clouds';
    planeRoot.name = 'Occasional aircraft';
    world.scene().add(cityRoot, shipRoot, cloudRoot, planeRoot);

    function randomFactory(seed) {
      return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    const random = randomFactory(20261126);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitPlane = new THREE.PlaneGeometry(1, 1);
    unitPlane.rotateX(-Math.PI / 2);

    function latLng(lat, lng, radius = 1) {
      const point = world.getCoords(lat, lng, 0);
      return new THREE.Vector3(point.x, point.y, point.z).normalize().multiplyScalar(radius);
    }
    function surfaceQuaternion(normal) {
      return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    }
    function orientAlong(group, normal, next, matrix, right, forward) {
      forward.copy(next).sub(normal).normalize();
      right.copy(normal).cross(forward).normalize();
      forward.copy(right).cross(normal).normalize();
      matrix.makeBasis(right, normal, forward);
      group.quaternion.setFromRotationMatrix(matrix);
    }
    function slerp(a, b, t, target) {
      const angle = Math.acos(clamp(a.dot(b), -1, 1));
      if (angle < 0.00001) return target.copy(a).lerp(b, t).normalize();
      const sin = Math.sin(angle);
      return target.copy(a).multiplyScalar(Math.sin((1 - t) * angle) / sin)
        .addScaledVector(b, Math.sin(t * angle) / sin).normalize();
    }

    // ---------- 代表城市：实例化楼群 + 风格化地标 ----------
    const cities = [
      { name: '上海', lat: 31.2304, lng: 121.4737, type: 'pearl', color: 0x62c7e8 },
      { name: '巴黎', lat: 48.8566, lng: 2.3522, type: 'eiffel', color: 0xe5c39a },
      { name: '纽约', lat: 40.7128, lng: -74.006, type: 'spire', color: 0x7ea6c9 },
      { name: '迪拜', lat: 25.2048, lng: 55.2708, type: 'burj', color: 0xd8bd86 },
      { name: '东京', lat: 35.6762, lng: 139.6503, type: 'tower', color: 0xe78963 },
      { name: '伦敦', lat: 51.5074, lng: -0.1278, type: 'eye', color: 0x8eb2c9 },
      { name: '悉尼', lat: -33.8688, lng: 151.2093, type: 'sails', color: 0xe7f0f2 }
    ];
    const landmarkMaterials = {
      glass: new THREE.MeshStandardMaterial({ color: 0x86cbe5, roughness: 0.25, metalness: 0.65 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x6f5848, roughness: 0.65, metalness: 0.5, wireframe: true }),
      pink: new THREE.MeshStandardMaterial({ color: 0xd9799d, roughness: 0.45, metalness: 0.3 }),
      orange: new THREE.MeshStandardMaterial({ color: 0xe77945, roughness: 0.55, metalness: 0.35, wireframe: true }),
      white: new THREE.MeshStandardMaterial({ color: 0xe8f2f4, roughness: 0.45, metalness: 0.2 })
    };
    function mesh(geometry, material, x, y, z) {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x || 0, y || 0, z || 0);
      return m;
    }
    function createLandmark(type) {
      const g = new THREE.Group();
      if (type === 'pearl') {
        g.add(mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.17, 8), landmarkMaterials.white, 0, 0.085, 0));
        g.add(mesh(new THREE.SphereGeometry(0.028, 12, 8), landmarkMaterials.pink, 0, 0.075, 0));
        g.add(mesh(new THREE.SphereGeometry(0.021, 12, 8), landmarkMaterials.pink, 0, 0.15, 0));
        g.add(mesh(new THREE.CylinderGeometry(0.002, 0.005, 0.09, 6), landmarkMaterials.glass, 0, 0.225, 0));
      } else if (type === 'eiffel' || type === 'tower') {
        const material = type === 'eiffel' ? landmarkMaterials.metal : landmarkMaterials.orange;
        const cone = mesh(new THREE.ConeGeometry(0.058, 0.18, 4, 1, true), material, 0, 0.09, 0);
        cone.rotation.y = Math.PI / 4;
        g.add(cone);
        g.add(mesh(new THREE.CylinderGeometry(0.002, 0.005, 0.07, 6), landmarkMaterials.white, 0, 0.21, 0));
      } else if (type === 'burj') {
        for (let i = 0; i < 4; i++) {
          g.add(mesh(new THREE.CylinderGeometry(0.026 - i * 0.005, 0.035 - i * 0.006, 0.055, 8), landmarkMaterials.glass, 0, 0.028 + i * 0.052, 0));
        }
        g.add(mesh(new THREE.CylinderGeometry(0.001, 0.004, 0.09, 6), landmarkMaterials.white, 0, 0.245, 0));
      } else if (type === 'eye') {
        g.add(mesh(new THREE.TorusGeometry(0.07, 0.005, 6, 32), landmarkMaterials.white, 0, 0.075, 0));
        g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), landmarkMaterials.metal, 0, 0.075, 0));
      } else if (type === 'sails') {
        for (let i = 0; i < 3; i++) {
          const sail = mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI, 0, Math.PI / 2), landmarkMaterials.white, (i - 1) * 0.035, 0.02, 0);
          sail.scale.set(0.65, 1 + i * 0.2, 1);
          sail.rotation.z = -0.35;
          g.add(sail);
        }
      } else {
        g.add(mesh(new THREE.BoxGeometry(0.065, 0.18, 0.065), landmarkMaterials.glass, 0, 0.09, 0));
        g.add(mesh(new THREE.CylinderGeometry(0.002, 0.004, 0.08, 6), landmarkMaterials.white, 0, 0.22, 0));
      }
      return g;
    }
    cities.forEach((city, cityIndex) => {
      const rand = randomFactory(800 + cityIndex);
      const normal = latLng(city.lat, city.lng);
      const group = new THREE.Group();
      group.position.copy(normal).multiplyScalar(R + 0.23);
      group.quaternion.copy(surfaceQuaternion(normal));
      group.name = city.name;
      const base = mesh(new THREE.CircleGeometry(0.19, 40), new THREE.MeshBasicMaterial({
        color: city.color, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false
      }));
      base.rotation.x = -Math.PI / 2;
      group.add(base);

      const count = mobile ? 14 : 24;
      const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.28 });
      const buildings = new THREE.InstancedMesh(unitBox, material, count);
      const dummy = new THREE.Object3D();
      const lights = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const angle = rand() * Math.PI * 2;
        const radius = 0.045 + Math.sqrt(rand()) * 0.125;
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
        const h = 0.025 + rand() * 0.075 + (1 - radius / 0.19) * 0.035;
        dummy.position.set(x, h / 2, z);
        dummy.scale.set(0.018 + rand() * 0.024, h, 0.018 + rand() * 0.024);
        dummy.rotation.y = rand() * Math.PI;
        dummy.updateMatrix();
        buildings.setMatrixAt(i, dummy.matrix);
        buildings.setColorAt(i, new THREE.Color().setHSL(0.52 + rand() * 0.09, 0.18 + rand() * 0.2, 0.43 + rand() * 0.28));
        lights[i * 3] = x; lights[i * 3 + 1] = h + 0.005; lights[i * 3 + 2] = z;
      }
      buildings.instanceMatrix.needsUpdate = true;
      if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
      buildings.computeBoundingSphere();
      group.add(buildings);
      const lightGeo = new THREE.BufferGeometry();
      lightGeo.setAttribute('position', new THREE.BufferAttribute(lights, 3));
      group.add(new THREE.Points(lightGeo, new THREE.PointsMaterial({
        color: 0xffd68a, size: 0.008, transparent: true, opacity: 0.8, depthWrite: false
      })));
      group.add(createLandmark(city.type));
      cityRoot.add(group);
    });
    cityRoot.visible = false;

    // ---------- 船舶：典型航线上的科普模拟，不代表实时 AIS ----------
    const routeCoords = [
      [[31,121],[18,114],[4,104],[6,97],[7,80],[14,62],[12,45],[22,37],[30,32.5],[34,24],[36,-5.5],[36.5,-9.5],[43,-10],[47,-6],[49,-2],[51,3]],
      [[35,140],[43,165],[48,175],[47,-160],[42,-140],[34,-120]],
      [[40,-74],[43,-55],[48,-35],[50,-18],[49,-4]],
      [[1,104],[-6,79],[-18,58],[-30,42],[-35,20],[-20,0],[-5,-18],[20,-30],[36,-6]],
      [[-34,151],[-39,165],[-32,178],[-20,-170],[-5,-150],[8,-125]],
      [[31,121],[25,125],[15,119],[5,110],[-5,107],[-20,115],[-34,151]]
    ];
    function makeRoute(coords) {
      const points = coords.map(c => latLng(c[0], c[1]));
      const angles = [], lengths = [];
      let total = 0;
      for (let i = 0; i < points.length - 1; i++) {
        const angle = Math.acos(clamp(points[i].dot(points[i + 1]), -1, 1));
        angles.push(angle); lengths.push(total); total += angle;
      }
      return { points, angles, lengths, total };
    }
    const routes = routeCoords.map(makeRoute);
    function sampleRoute(route, distance, target) {
      let d = ((distance % route.total) + route.total) % route.total;
      let i = 0;
      while (i < route.angles.length - 1 && d > route.lengths[i] + route.angles[i]) i++;
      const f = clamp((d - route.lengths[i]) / Math.max(route.angles[i], 0.00001), 0, 1);
      return slerp(route.points[i], route.points[i + 1], f, target);
    }
    const shipMaterials = {
      dark: new THREE.MeshStandardMaterial({ color: 0x263b4a, roughness: 0.65, metalness: 0.25 }),
      red: new THREE.MeshStandardMaterial({ color: 0x9c493d, roughness: 0.7, metalness: 0.15 }),
      white: new THREE.MeshStandardMaterial({ color: 0xe6f0f2, roughness: 0.55, metalness: 0.1 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x2f6e94, roughness: 0.6, metalness: 0.2 }),
      cargo: new THREE.MeshStandardMaterial({ color: 0xc58b45, roughness: 0.75 }),
      wake: new THREE.MeshBasicMaterial({ color: 0xd5f7ff, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
    };
    function createShip(type) {
      const g = new THREE.Group();
      const hull = mesh(unitBox, type === 'tanker' ? shipMaterials.red : type === 'cruise' ? shipMaterials.white : shipMaterials.dark, 0, 0.025, 0);
      hull.scale.set(0.075, 0.035, type === 'cruise' ? 0.3 : 0.27);
      g.add(hull);
      const bridge = mesh(unitBox, shipMaterials.white, 0, 0.065, -0.09);
      bridge.scale.set(0.055, 0.05, 0.045);
      g.add(bridge);
      if (type === 'container' || type === 'bulk') {
        for (let i = 0; i < 3; i++) {
          const cargo = mesh(unitBox, type === 'bulk' ? shipMaterials.cargo : i % 2 ? shipMaterials.red : shipMaterials.blue, 0, 0.06, -0.025 + i * 0.06);
          cargo.scale.set(0.06, 0.035 + (i % 2) * 0.015, 0.045);
          g.add(cargo);
        }
      } else if (type === 'tanker') {
        for (let i = 0; i < 3; i++) {
          const tank = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.055, 8), shipMaterials.dark, 0, 0.06, -0.02 + i * 0.06);
          tank.rotation.x = Math.PI / 2;
          g.add(tank);
        }
      } else {
        const deck = mesh(unitBox, shipMaterials.white, 0, 0.065, 0.025);
        deck.scale.set(0.064, 0.035, 0.19);
        g.add(deck);
        const glass = mesh(unitBox, shipMaterials.blue, 0, 0.088, 0.02);
        glass.scale.set(0.058, 0.015, 0.17);
        g.add(glass);
      }
      const wake = mesh(unitPlane, shipMaterials.wake, 0, 0.005, -0.29);
      wake.scale.set(0.1, 1, 0.4);
      g.add(wake);
      return g;
    }
    const ships = [];
    const shipCount = mobile ? 10 : 18;
    const shipTypes = ['container', 'tanker', 'bulk', 'cruise'];
    for (let i = 0; i < shipCount; i++) {
      const group = new THREE.Group();
      group.add(createShip(shipTypes[i % shipTypes.length]));
      shipRoot.add(group);
      ships.push({
        group, route: routes[i % routes.length], offset: random() * routes[i % routes.length].total,
        speed: 0.0014 + random() * 0.0014, scale: 0.8 + random() * 0.5,
        position: new THREE.Vector3(), next: new THREE.Vector3(), right: new THREE.Vector3(),
        forward: new THREE.Vector3(), matrix: new THREE.Matrix4()
      });
    }
    shipRoot.visible = false;

    // ---------- 两层程序云系 ----------
    const cloudVertex = `
      varying vec3 vP; varying vec3 vN;
      void main(){ vP=normalize(position); vN=normalize(normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }
    `;
    const cloudFragment = `
      precision highp float;
      varying vec3 vP; varying vec3 vN;
      uniform float uTime, uScale, uOpacity, uCoverage;
      float hash(vec3 p){ p=fract(p*0.3183099+vec3(0.1,0.2,0.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float noise(vec3 p){
        vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec3(5.2,1.3,2.8);a*=0.5;}return v; }
      void main(){
        vec3 p=vP*uScale+vec3(uTime*0.018,uTime*0.005,-uTime*0.012);
        float n=fbm(p+vec3(fbm(p*1.7))*1.8);
        float cloud=smoothstep(uCoverage,uCoverage+0.2,n);
        float light=0.72+0.28*max(dot(vN,normalize(vec3(-0.4,0.75,0.45))),0.0);
        gl_FragColor=vec4(vec3(0.88,0.95,1.0)*light,cloud*uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `;
    function createCloudLayer(altitude, scale, coverage, opacity, wind) {
      const material = new THREE.ShaderMaterial({
        vertexShader: cloudVertex, fragmentShader: cloudFragment, transparent: true,
        depthWrite: false, side: THREE.FrontSide,
        uniforms: { uTime: { value: 0 }, uScale: { value: scale }, uOpacity: { value: opacity }, uCoverage: { value: coverage } }
      });
      const layer = new THREE.Mesh(new THREE.SphereGeometry(R + altitude, mobile ? 64 : 96, mobile ? 32 : 48), material);
      layer.renderOrder = 4;
      cloudRoot.add(layer);
      return { mesh: layer, material, altitude, opacity, wind };
    }
    const clouds = [
      createCloudLayer(1.6, 5.2, 0.57, 0.4, 0.0015),
      createCloudLayer(0.55, 10.5, 0.55, 0.3, -0.0025)
    ];

    // ---------- 随机飞机：典型城市对之间的示意飞行 ----------
    const airportCoords = [[31,121],[35,140],[25,55],[1,104],[49,2],[51,0],[40,-74],[34,-118],[-34,151]];
    const airports = airportCoords.map(c => latLng(c[0], c[1]));
    const planeMaterial = new THREE.MeshStandardMaterial({ color: 0xf0f4f6, roughness: 0.35, metalness: 0.5 });
    const planeGlass = new THREE.MeshStandardMaterial({ color: 0x4583aa, roughness: 0.3, metalness: 0.4 });
    function createPlane() {
      const g = new THREE.Group();
      const body = mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.36, 8), planeMaterial);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      const wings = mesh(unitBox, planeMaterial, 0, 0, 0.025); wings.scale.set(0.36, 0.014, 0.1); g.add(wings);
      const tail = mesh(unitBox, planeMaterial, 0, 0, -0.14); tail.scale.set(0.15, 0.012, 0.055); g.add(tail);
      const fin = mesh(unitBox, planeGlass, 0, 0.045, -0.14); fin.scale.set(0.014, 0.09, 0.065); g.add(fin);
      const trail = mesh(unitPlane, shipMaterials.wake, 0, 0, -0.55); trail.scale.set(0.055, 1, 0.85); g.add(trail);
      g.scale.setScalar(1.25);
      planeRoot.add(g);
      g.visible = false;
      return { group: g, active: false, start: 0, duration: 36, from: new THREE.Vector3(), to: new THREE.Vector3(),
        position: new THREE.Vector3(), next: new THREE.Vector3(), right: new THREE.Vector3(), forward: new THREE.Vector3(), matrix: new THREE.Matrix4() };
    }
    const planes = Array.from({ length: mobile ? 1 : 2 }, createPlane);
    let nextPlaneAt = 4;

    let time = 0, last = performance.now();
    function update(altitude) {
      const now = performance.now();
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (document.hidden) return;
      time += delta;

      cityRoot.visible = enabled.cities && altitude < 0.5 && altitude >= 0.024;
      if (cityRoot.visible) {
        const grow = 0.2 + 0.8 * clamp((0.5 - altitude) / 0.22, 0, 1);
        const scale = 1.65 * clamp((altitude - 0.024) / 0.02, 0, 1);
        cityRoot.children.forEach(city => { city.scale.set(scale, grow * scale, scale); });
      }

      shipRoot.visible = enabled.ships && altitude < 0.85;
      if (shipRoot.visible) {
        const near = clamp((0.85 - altitude) / 0.6, 0, 1);
        ships.forEach(ship => {
          const distance = ship.offset + time * ship.speed;
          sampleRoute(ship.route, distance, ship.position);
          sampleRoute(ship.route, distance + 0.001, ship.next);
          ship.group.position.copy(ship.position).multiplyScalar(R + 0.27);
          orientAlong(ship.group, ship.position, ship.next, ship.matrix, ship.right, ship.forward);
          ship.group.scale.setScalar(ship.scale * 1.35 * (0.85 + near * 0.35));
          ship.group.children[0].position.y = Math.sin(time * 2 + ship.offset) * 0.005;
        });
      }

      clouds.forEach(cloud => {
        const visibility = enabled.clouds ? clamp((altitude - cloud.altitude) / 0.2, 0, 1) : 0;
        cloud.mesh.visible = visibility > 0.01;
        if (cloud.mesh.visible) {
          cloud.material.uniforms.uTime.value = time;
          cloud.material.uniforms.uOpacity.value = cloud.opacity * visibility;
          cloud.mesh.rotation.y = time * cloud.wind;
        }
      });

      if (enabled.clouds && time >= nextPlaneAt) {
        const plane = planes.find(p => !p.active);
        if (plane) {
          let from = Math.floor(random() * airports.length), to = Math.floor(random() * airports.length);
          if (to === from) to = (to + 1) % airports.length;
          plane.from.copy(airports[from]); plane.to.copy(airports[to]);
          plane.start = time; plane.duration = 32 + random() * 18; plane.active = true;
        }
        nextPlaneAt = time + 22 + random() * 22;
      }
      planes.forEach(plane => {
        if (!plane.active) { plane.group.visible = false; return; }
        const f = (time - plane.start) / plane.duration;
        if (f >= 1 || !enabled.clouds) { plane.active = false; plane.group.visible = false; return; }
        slerp(plane.from, plane.to, f, plane.position);
        slerp(plane.from, plane.to, Math.min(f + 0.001, 1), plane.next);
        const radius = R + 0.9 + Math.sin(f * Math.PI) * 0.55;
        plane.group.position.copy(plane.position).multiplyScalar(radius);
        orientAlong(plane.group, plane.position, plane.next, plane.matrix, plane.right, plane.forward);
        plane.group.visible = altitude > 0.35 && altitude < 2.6;
      });
    }

    function setVisible(kind, value) {
      if (!(kind in enabled)) return;
      enabled[kind] = value;
      if (!value) {
        if (kind === 'cities') cityRoot.visible = false;
        if (kind === 'ships') shipRoot.visible = false;
        if (kind === 'clouds') { cloudRoot.visible = false; planeRoot.visible = false; }
      } else if (kind === 'clouds') {
        cloudRoot.visible = true; planeRoot.visible = true;
      }
    }

    return { update, setVisible };
  };
})();
