/* 海洋科普站 · 3D 交互主逻辑
 * data/*.js 与 ocean-surface.js 由 index.html 先加载；此处复用同版本 three 模块。
 */
import * as THREE from 'three';
import Globe from 'https://esm.sh/globe.gl@2.46.2?external=three';

window.THREE = THREE;

(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  // ---------- 颜色工具 ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)]; }
  function mix(c1, c2, t) { const a = hex2rgb(c1), b = hex2rgb(c2); return `rgb(${Math.round(lerp(a[0],b[0],t))},${Math.round(lerp(a[1],b[1],t))},${Math.round(lerp(a[2],b[2],t))})`; }

  const METRIC = {
    depth:    { label:'平均深度', unit:'m',    lo:0,     hi:11000, from:'#9fe0ff', to:'#051a36' },
    salinity: { label:'盐度',     unit:'‰',    lo:30,    hi:40,    from:'#bfeaff', to:'#0a4d8c' },
    density:  { label:'密度',     unit:'g/cm³',lo:1.005, hi:1.030, from:'#dff2ff', to:'#083a66' }
  };
  const metricColor = (key, val) => { const m = METRIC[key]; return mix(m.from, m.to, clamp((val - m.lo) / (m.hi - m.lo), 0, 1)); };
  const metricValue = (data, key) => key === 'depth' ? data.avgDepth : data[key];

  // ---------- 初始化地球 ----------
  const R = 100; // three-globe / globe.gl 球体半径
  const MIN_ALT = 0.0006; // 街区级最近缩放：加载真实地图建筑轮廓
  const MAX_ALT = 2.7;  // 最远缩放：完整地球 + 太空
  const world = Globe()($('#globeViz'))
    // Esri 高清卫星瓦片：缩放时自动提高陆地与海岸线清晰度，原贴图作为加载前回退。
    .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg')
    .globeTileEngineUrl((x, y, level) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${level}/${y}/${x}`)
    .bumpImageUrl('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png')
    .showAtmosphere(true)
    .atmosphereColor('#7fd6ff')
    .atmosphereAltitude(0.22)
    .backgroundColor('rgba(2,6,13,1)')
    .showGraticules(false)
    .pointOfView({ lat: 20, lng: 10, altitude: 2.2 });

  let oceanSurface = null;
  let worldLife = null;
  let cityTourTimer = null;
  let cityTourActive = false;
  let ctrl = null;
  world.onGlobeReady(() => {
    ctrl = world.controls();
    world.camera().near = 0.001;
    world.camera().updateProjectionMatrix();
    if (ctrl) {
      ctrl.minDistance = R * (1 + MIN_ALT);
      ctrl.maxDistance = R * (1 + MAX_ALT);
      ctrl.enablePan = false;
      ctrl.zoomSpeed = 0.9;
      ctrl.rotateSpeed = 0.8;
      ctrl.enableDamping = true;
      ctrl.dampingFactor = 0.08;
      ctrl.autoRotate = false;
      ctrl.autoRotateSpeed = 0.35;
      ctrl.addEventListener('start', () => { interacting = true; pauseRotate(); });
      ctrl.addEventListener('end',   () => { interacting = false; scheduleResume(); });
    }
    addStarfield();
    oceanSurface = window.createOceanSurface({ world, R });
    worldLife = window.createWorldLife({ world, R });
    loadPlates();
    loadMapContext();
    buildFlowLayer();
    applyAnimalFilter();
    updateLegend();
    $('#loader').style.display = 'none';
    setStatus(true);
  });

  // ---------- 星空背景 ----------
  function addStarfield() {
    const THREE = window.THREE;
    if (!THREE) return;
    const scene = world.scene();
    const geo = new THREE.BufferGeometry();
    const N = 2800, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = 900 + Math.random() * 450;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(ph) * Math.sin(th);
      pos[i*3+2] = r * Math.cos(ph);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.9 });
    scene.add(new THREE.Points(geo, mat));
  }

  // ---------- 板块、国界与地名（PB2002 / Natural Earth） ----------
  let platesData = null, platesVisible = true;
  let countriesData = [], citiesData = [], mapContextVisible = true, labelBand = '';
  const MAP_NAME_FIELDS = {
    ZH: 'NAME_ZH', EN: 'NAME_EN', RU: 'NAME_RU', FR: 'NAME_FR',
    DE: 'NAME_DE', ES: 'NAME_ES', AR: 'NAME_AR', PT: 'NAME_PT',
    JA: 'NAME_JA', KO: 'NAME_KO', IT: 'NAME_IT', TR: 'NAME_TR'
  };
  const browserLanguage = (navigator.language || 'zh').split('-')[0].toUpperCase();
  let mapLanguage = MAP_NAME_FIELDS[browserLanguage] ? browserLanguage : 'ZH';
  try {
    const savedLanguage = localStorage.getItem('oceanMapLanguage');
    if (MAP_NAME_FIELDS[savedLanguage]) mapLanguage = savedLanguage;
  } catch (_) {}
  function loadPlates() {
    fetch('https://cdn.jsdelivr.net/gh/fraxen/tectonicplates@master/GeoJSON/PB2002_plates.json')
      .then(r => r.json())
      .then(geo => { platesData = geo.features.filter(f => f.geometry); drawGeoLines(); })
      .catch(() => { setStatus(false); });
  }
  function loadMapContext() {
    const base = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/';
    fetch(base + 'ne_110m_admin_0_countries.geojson')
      .then(r => r.json())
      .then(geo => { countriesData = geo.features; drawGeoLines(); updateMapLabels(); })
      .catch(() => {});
    fetch(base + 'ne_110m_populated_places_simple.geojson')
      .then(r => r.json())
      .then(geo => { citiesData = geo.features.filter(f => f.geometry && f.geometry.type === 'Point'); updateMapLabels(); })
      .catch(() => {});
  }
  function drawGeoLines() {
    const data = [];
    if (platesVisible && platesData) platesData.forEach(f => data.push({ ...f, __kind: 'plate' }));
    if (mapContextVisible) countriesData.forEach(f => data.push({ ...f, __kind: 'country' }));
    world.polygonsData(data)
      .polygonGeoJsonGeometry(d => d.geometry)
      .polygonAltitude(d => d.__kind === 'country' ? 0.009 : 0.006)
      .polygonCapColor(() => 'rgba(0,0,0,0)')
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(d => d.__kind === 'country' ? 'rgba(255,255,255,0.38)' : 'rgba(150,220,255,0.55)')
      .polygonLabel(d => d.__kind === 'country'
        ? (d.properties.NAME_ZH || d.properties.NAME)
        : ((d.properties && (d.properties.PlateName || d.properties.Code)) || '板块'))
      .polygonsTransitionDuration(0);
  }
  function setPlates(on) { platesVisible = on; drawGeoLines(); }
  function setMapContext(on) { mapContextVisible = on; drawGeoLines(); updateMapLabels(); }
  function mapLabelBand(altitude) { return altitude > 1.05 ? 'country' : altitude > 0.38 ? 'capital' : 'city'; }
  function updateMapLabels() {
    labelBand = mapLabelBand(world.pointOfView().altitude);
    applyAnimalFilter();
  }
  function mapLabelList() {
    if (!mapContextVisible) return [];
    if (labelBand === 'country') {
      return countriesData.filter(f => {
        const p = f.properties;
        return Number.isFinite(p.LABEL_X) && Number.isFinite(p.LABEL_Y) && (p.LABELRANK <= 3 || p.POP_EST >= 50000000);
      }).map(f => ({
        type: 'mapLabel', kind: 'country', lat: f.properties.LABEL_Y, lng: f.properties.LABEL_X,
        text: f.properties[MAP_NAME_FIELDS[mapLanguage]] || f.properties.NAME_EN || f.properties.NAME,
        detail: f.properties.NAME_EN || f.properties.NAME
      }));
    }
    const cities = labelBand === 'capital' ? citiesData.filter(f => f.properties.adm0cap === 1 || f.properties.megacity === 1) : citiesData;
    return cities.map(f => ({
      type: 'mapLabel', kind: 'city', lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0],
      text: f.properties.name, detail: `${f.properties.name} · ${f.properties.adm0name}`
    }));
  }

  // ---------- 海洋参数层（深度 / 盐度 / 密度，仅显示毛玻璃标签） ----------
  let oceanMetric = 'depth', oceanVisible = true;

  // ---------- 洋流 & 温盐环流（paths 虚线流动动画） ----------
  let currentVisible = true, conveyorVisible = true;
  const FLOW_COLOR = { warm:'#ff8a5c', cold:'#5cc8ff', surface:'#ffb347', deep:'#8a9bff' };

  function flowList() {
    const list = [];
    if (currentVisible) CURRENTS.forEach(c => list.push({ kind:'current', ...c }));
    if (conveyorVisible) CONVEYOR.branches.forEach(b => list.push({ kind:'conveyor', ...b }));
    return list;
  }
  function buildFlowLayer() {
    world.pathsData(flowList())
      .pathPoints('points')
      .pathPointLat(p => p[0]).pathPointLng(p => p[1])
      .pathPointAlt(0.018)
      .pathColor(d => FLOW_COLOR[d.kind === 'conveyor' ? d.type : d.type])
      .pathStroke(d => d.kind === 'conveyor' ? 1.1 : 0.7)
      .pathDashLength(0.09)
      .pathDashGap(d => d.kind === 'conveyor' ? 0.05 : 0.035)
      .pathDashInitialGap(() => Math.random() * 0.1)
      // 流速映射动画时长：流速越快动画越快；深层流缓慢
      .pathDashAnimateTime(d => d.kind === 'conveyor'
        ? (d.type === 'deep' ? 14000 : 8000)
        : Math.round(9000 / (d.speed + 0.35)))
      .pathLabel(d => d.name)
      .pathTransitionDuration(0);
  }
  world.onPathClick(d => openFlow(d));

  function openFlow(d) {
    const isConv = d.kind === 'conveyor';
    const col = FLOW_COLOR[d.type];
    const typeLabel = isConv ? (d.type === 'deep' ? '深层分支' : '表层分支') : (d.type === 'warm' ? '暖流' : '寒流');
    const icon = isConv ? (d.type === 'deep' ? '🧊' : '🔥') : (d.type === 'warm' ? '🔥' : '🧊');
    const mid = d.points[Math.floor(d.points.length / 2)];
    panel.innerHTML = `
      <button class="close" aria-label="关闭">✕</button>
      <div class="hero"><div class="emoji">${icon}</div><div><div class="t">${d.name}</div><div class="e">${d.nameEn}</div></div></div>
      <div><span class="badge" style="background:${col}22;color:${col};border:1px solid ${col}88">${typeLabel}</span>
        <span class="badge b-NT">${isConv ? '温盐环流' : '表层洋流'}</span></div>
      <p class="desc">${d.desc}</p>
      <div class="kv">
        ${d.region ? `<div class="k">所在海区</div><div class="v">${d.region}</div>` : ''}
        ${d.depth ? `<div class="k">所处深度</div><div class="v">${d.depth}</div>` : ''}
        ${d.speed ? `<div class="k">典型流速</div><div class="v">${d.speed} m/s</div>` : ''}
        <div class="k">路径点数</div><div class="v">${d.points.length} 个</div>
      </div>
      <div class="travel" data-lat="${mid[0]}" data-lng="${mid[1]}">⌖ 飞向此处 →</div>`;
    panel.classList.add('open');
    panel.querySelector('.close').onclick = () => panel.classList.remove('open');
    panel.querySelector('.travel').onclick = () => flyTo(mid[0], mid[1], 1.2);
    flyTo(mid[0], mid[1], 1.6, 1200);
  }

  // ---------- 标记层：动物分布 + 海区标签 + 特征点 + 温盐环节点 ----------
  let activeCategory = null, animalsVisible = true, featureVisible = true;
  let interacting = false;

  function markerList() {
    const list = mapLabelList();
    if (animalsVisible) {
      const set = activeCategory ? ANIMALS.filter(a => a.category === activeCategory) : ANIMALS;
      set.forEach(a => a.points.forEach((p, i) => list.push({ type: 'animal', lat: p[0], lng: p[1], animal: a, idx: i })));
    }
    if (oceanVisible) OCEAN_DATA.regions.forEach(r => list.push({ type: 'ocean', lat: r.center[0], lng: r.center[1], data: r }));
    if (featureVisible) OCEAN_DATA.features.forEach(f => list.push({ type: 'feature', lat: f.lat, lng: f.lng, data: f }));
    if (conveyorVisible) CONVEYOR.nodes.forEach(n => list.push({ type: 'convnode', lat: n.lat, lng: n.lng, data: n }));
    return list;
  }
  function applyAnimalFilter() {
    world.htmlElementsData(markerList())
      .htmlLat(d => d.lat).htmlLng(d => d.lng)
      .htmlAltitude(d => d.type === 'mapLabel' ? 0.028 : d.type === 'animal' ? 0.012 : 0.02)
      .htmlElement(d => makeMarker(d))
      .htmlTransitionDuration(0);
    updateStats();
  }
  function makeMarker(d) {
    const el = document.createElement('div');
    if (d.type === 'mapLabel') {
      el.className = `map-label ${d.kind}`;
      el.dir = 'auto';
      el.textContent = d.text;
      el.title = d.detail;
    } else if (d.type === 'animal') {
      el.className = 'marker animal-marker';
      el.innerHTML = `<span class="em">${d.animal.emoji}</span>`;
      el.title = `${d.animal.name} · ${d.animal.nameEn}`;
      el.addEventListener('click', e => { e.stopPropagation(); openAnimal(d.animal, d.lat, d.lng); });
    } else if (d.type === 'ocean') {
      const r = d.data, value = metricValue(r, oceanMetric), col = metricColor(oceanMetric, value);
      el.className = 'marker ocean-marker glass';
      el.innerHTML = `<div class="o-name">${r.name}</div>
        <div class="o-val" style="color:${col}">${METRIC[oceanMetric].label} ${fmtVal(value)} ${METRIC[oceanMetric].unit}</div>`;
      el.addEventListener('click', e => { e.stopPropagation(); openOcean(r); });
    } else if (d.type === 'convnode') {
      const n = d.data;
      el.className = 'marker conv-node ' + (n.kind === 'sink' ? 'sink' : 'rise');
      el.innerHTML = `<span class="cn-ico">${n.kind === 'sink' ? '⬇' : '⬆'}</span><span class="cn-t">${n.kind === 'sink' ? '下沉' : '上升'}</span>`;
      el.title = n.name;
      el.addEventListener('click', e => { e.stopPropagation(); openConvNode(n); });
    } else {
      const f = d.data;
      el.className = 'marker feature-marker';
      el.innerHTML = `<span class="dot"></span><span class="ft">${f.name}</span>`;
      el.title = f.desc;
      el.addEventListener('click', e => { e.stopPropagation(); openFeature(f); });
    }
    return el;
  }
  function fmtVal(v) {
    if (oceanMetric === 'density') return v.toFixed(3);
    if (oceanMetric === 'salinity') return v.toFixed(1);
    return Math.round(v).toLocaleString();
  }

  // ---------- 详情面板 ----------
  const panel = $('#panel-detail');
  function openAnimal(a, lat, lng) {
    const conserv = window.CONSERVATION_LABELS[a.conservation] || a.conservation;
    panel.innerHTML = `
      <button class="close" aria-label="关闭">✕</button>
      <div class="hero"><div class="emoji">${a.emoji}</div><div><div class="t">${a.name}</div><div class="e">${a.nameEn}</div></div></div>
      <div><span class="badge b-${a.conservation}">${conserv}</span><span class="badge b-LC">${a.category}</span><span class="badge b-NT">${a.zone}</span></div>
      <p class="desc">${a.desc}</p>
      <div class="kv">
        <div class="k">食性</div><div class="v">${a.diet}</div>
        <div class="k">分布深度</div><div class="v">${a.minDepth}–${a.maxDepth} m</div>
        <div class="k">最大体长</div><div class="v">${a.length} m</div>
        <div class="k">最大体重</div><div class="v">${a.weight >= 1000 ? (a.weight/1000)+' 吨' : a.weight+' kg'}</div>
        <div class="k">分布记录</div><div class="v">${a.points.length} 处栖息地</div>
      </div>
      <div class="travel" data-lat="${lat}" data-lng="${lng}">⌖ 飞向此处 →</div>`;
    panel.classList.add('open');
    panel.querySelector('.close').onclick = () => panel.classList.remove('open');
    panel.querySelector('.travel').onclick = () => flyTo(lat, lng, 0.7);
    flyTo(lat, lng, 0.9, 1200);
  }
  function openOcean(r) {
    panel.innerHTML = `
      <button class="close" aria-label="关闭">✕</button>
      <div class="hero"><div class="emoji">🌊</div><div><div class="t">${r.name}</div><div class="e">${r.nameEn}</div></div></div>
      <p class="desc">${r.desc}</p>
      <div class="kv">
        <div class="k">类型</div><div class="v">${r.type === 'ocean' ? '大洋' : '海域'}</div>
        <div class="k">面积</div><div class="v">${r.area} 百万 km²</div>
        <div class="k">平均深度</div><div class="v">${r.avgDepth.toLocaleString()} m</div>
        <div class="k">最大深度</div><div class="v">${r.maxDepth.toLocaleString()} m</div>
        <div class="k">平均盐度</div><div class="v">${r.salinity} ‰</div>
        <div class="k">平均密度</div><div class="v">${r.density} g/cm³</div>
      </div>
      <div class="travel" data-lat="${r.center[0]}" data-lng="${r.center[1]}">⌖ 飞向此处 →</div>`;
    panel.classList.add('open');
    panel.querySelector('.close').onclick = () => panel.classList.remove('open');
    panel.querySelector('.travel').onclick = () => flyTo(r.center[0], r.center[1], 1.1);
    flyTo(r.center[0], r.center[1], 1.3, 1200);
  }
  function openFeature(f) {
    const icon = f.type === 'trench' ? '🕳️' : f.type === 'reef' ? '🪸' : f.type === 'ridge' ? '⛰️' : '🌐';
    const tmap = { trench: '海沟', ridge: '海岭', reef: '珊瑚礁', feature: '海洋现象' };
    panel.innerHTML = `
      <button class="close" aria-label="关闭">✕</button>
      <div class="hero"><div class="emoji">${icon}</div><div><div class="t">${f.name}</div><div class="e">${f.nameEn}</div></div></div>
      <p class="desc">${f.desc}</p>
      <div class="kv">
        <div class="k">类型</div><div class="v">${tmap[f.type]}</div>
        <div class="k">坐标</div><div class="v">${f.lat.toFixed(1)}°, ${f.lng.toFixed(1)}°</div>
        ${f.depth ? `<div class="k">深度/高程</div><div class="v">${f.depth.toLocaleString()} m</div>` : ''}
      </div>
      <div class="travel" data-lat="${f.lat}" data-lng="${f.lng}">⌖ 飞向此处 →</div>`;
    panel.classList.add('open');
    panel.querySelector('.close').onclick = () => panel.classList.remove('open');
    panel.querySelector('.travel').onclick = () => flyTo(f.lat, f.lng, 0.8);
    flyTo(f.lat, f.lng, 1.0, 1200);
  }
  function flyTo(lat, lng, alt, ms = 1000) {
    pauseRotate();
    world.pointOfView({ lat, lng, altitude: alt }, ms);
  }

  function openConvNode(n) {
    const col = n.kind === 'sink' ? '#8a9bff' : '#ffb347';
    panel.innerHTML = `
      <button class="close" aria-label="关闭">✕</button>
      <div class="hero"><div class="emoji">${n.kind === 'sink' ? '🧊' : '♨️'}</div><div><div class="t">${n.name}</div><div class="e">${n.nameEn}</div></div></div>
      <div><span class="badge" style="background:${col}22;color:${col};border:1px solid ${col}88">${n.kind === 'sink' ? '深层水形成（下沉）' : '深层水上升'}</span>
        <span class="badge b-NT">温盐环流关键节点</span></div>
      <p class="desc">${n.desc}</p>
      <div class="kv"><div class="k">坐标</div><div class="v">${n.lat.toFixed(1)}°, ${n.lng.toFixed(1)}°</div></div>
      <div class="travel" data-lat="${n.lat}" data-lng="${n.lng}">⌖ 飞向此处 →</div>`;
    panel.classList.add('open');
    panel.querySelector('.close').onclick = () => panel.classList.remove('open');
    panel.querySelector('.travel').onclick = () => flyTo(n.lat, n.lng, 0.9);
    flyTo(n.lat, n.lng, 1.2, 1200);
  }

  // ---------- 自动旋转 ----------
  let resumeTimer = null;
  function pauseRotate() { if (ctrl) ctrl.autoRotate = false; }
  function scheduleResume() { clearTimeout(resumeTimer); resumeTimer = setTimeout(() => { if (ctrl && $('#rotateToggle').checked) ctrl.autoRotate = true; }, 6000); }
  world.onGlobeClick(() => panel.classList.remove('open'));

  // ---------- UI 控件 ----------
  $('#zoomIn').onclick = () => zoomBy(0.7);
  $('#zoomOut').onclick = () => zoomBy(1.4);
  function cancelCityTour() {
    if (!cityTourActive) return;
    cityTourActive = false;
    clearTimeout(cityTourTimer);
    world.pointOfView(world.pointOfView(), 0);
  }
  let smoothTargetAlt = null;
  let smoothZoomFrame = 0;
  function stopSmoothZoom() {
    smoothTargetAlt = null;
    cancelAnimationFrame(smoothZoomFrame);
    smoothZoomFrame = 0;
  }
  function runSmoothZoom() {
    smoothZoomFrame = 0;
    if (smoothTargetAlt === null) return;
    const pov = world.pointOfView();
    const remaining = smoothTargetAlt - pov.altitude;
    const tolerance = Math.max(0.000005, smoothTargetAlt * 0.0005);
    const altitude = Math.abs(remaining) <= tolerance ? smoothTargetAlt : pov.altitude + remaining * 0.18;
    world.pointOfView({ lat: pov.lat, lng: pov.lng, altitude }, 0);
    if (altitude === smoothTargetAlt) {
      smoothTargetAlt = null;
      scheduleResume();
    } else {
      smoothZoomFrame = requestAnimationFrame(runSmoothZoom);
    }
  }
  function queueSmoothZoom(target) {
    smoothTargetAlt = clamp(target, MIN_ALT, MAX_ALT);
    if (!smoothZoomFrame) smoothZoomFrame = requestAnimationFrame(runSmoothZoom);
  }
  function handleSmoothWheel(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    cancelCityTour();
    pauseRotate();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    const delta = e.deltaY * unit;
    const base = smoothTargetAlt ?? world.pointOfView().altitude;
    queueSmoothZoom(base * Math.exp(delta * 0.00055));
  }
  function zoomBy(f) {
    stopSmoothZoom();
    cancelCityTour();
    const pov = world.pointOfView();
    world.pointOfView({ lat: pov.lat, lng: pov.lng, altitude: clamp(pov.altitude * f, MIN_ALT, MAX_ALT) }, 600);
  }
  $('#globeViz').addEventListener('wheel', handleSmoothWheel, { passive: false, capture: true });
  $('#globeViz').addEventListener('pointerdown', () => { stopSmoothZoom(); cancelCityTour(); });
  $('#layerPlates').addEventListener('change', e => setPlates(e.target.checked));
  $('#layerMap').addEventListener('change', e => setMapContext(e.target.checked));
  $('#mapLang').value = mapLanguage;
  $('#mapLang').addEventListener('change', e => {
    mapLanguage = e.target.value;
    try { localStorage.setItem('oceanMapLanguage', mapLanguage); } catch (_) {}
    applyAnimalFilter();
  });
  $('#layerSea').addEventListener('change', e => { if (oceanSurface) oceanSurface.setVisible(e.target.checked); });
  $('#layerCities').addEventListener('change', e => {
    if (worldLife) worldLife.setVisible('cities', e.target.checked);
  });
  $('#cityFly').addEventListener('change', e => {
    if (!e.target.value) return;
    const [lat, lng] = e.target.value.split(',').map(Number);
    $('#rotateToggle').checked = false;
    if (ctrl) { ctrl.autoRotate = false; ctrl.update(); }
    clearTimeout(cityTourTimer);
    stopSmoothZoom();
    cityTourActive = true;
    world.pointOfView({ lat, lng, altitude: 0.08 }, 650);
    cityTourTimer = setTimeout(() => {
      world.pointOfView({ lat, lng, altitude: 0.0006 }, 1250);
      cityTourTimer = setTimeout(() => { cityTourActive = false; }, 1300);
    }, 700);
  });
  $('#layerShips').addEventListener('change', e => { if (worldLife) worldLife.setVisible('ships', e.target.checked); });
  $('#layerClouds').addEventListener('change', e => { if (worldLife) worldLife.setVisible('clouds', e.target.checked); });
  $('#layerCurrent').addEventListener('change', e => { currentVisible = e.target.checked; buildFlowLayer(); });
  $('#layerConveyor').addEventListener('change', e => { conveyorVisible = e.target.checked; buildFlowLayer(); applyAnimalFilter(); });
  $('#layerOcean').addEventListener('change', e => { oceanVisible = e.target.checked; applyAnimalFilter(); });
  $('#layerFeature').addEventListener('change', e => { featureVisible = e.target.checked; applyAnimalFilter(); });
  $('#layerAnimal').addEventListener('change', e => { animalsVisible = e.target.checked; applyAnimalFilter(); });
  $('#rotateToggle').addEventListener('change', e => { if (ctrl) ctrl.autoRotate = e.target.checked; });

  $$('input[name="metric"]').forEach(el => el.addEventListener('change', e => {
    oceanMetric = e.target.value;
    applyAnimalFilter(); updateLegend();
  }));

  // 分类筛选
  const catBar = $('#catBar');
  const cats = Array.from(new Set(ANIMALS.map(a => a.category)));
  catBar.innerHTML = `<span class="cat-chip active" data-cat="">全部</span>` +
    cats.map(c => `<span class="cat-chip" data-cat="${c}">${c}</span>`).join('');
  catBar.addEventListener('click', e => {
    const chip = e.target.closest('.cat-chip'); if (!chip) return;
    $$('#catBar .cat-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeCategory = chip.dataset.cat || null;
    applyAnimalFilter();
  });

  // 统计
  function updateStats() {
    const visible = activeCategory ? ANIMALS.filter(a => a.category === activeCategory) : ANIMALS;
    $('#statSpecies').textContent = visible.length;
    $('#statCats').textContent = new Set(visible.map(a => a.category)).size;
    $('#statPoints').textContent = visible.reduce((s, a) => s + a.points.length, 0);
    $('#statOcean').textContent = OCEAN_DATA.regions.length;
  }
  // 图例
  function updateLegend() {
    const m = METRIC[oceanMetric];
    const grad = `linear-gradient(90deg, ${m.from}, ${m.to})`;
    $('#legendBar').style.background = grad;
    $('#legendLo').textContent = `${m.lo} ${m.unit}`;
    $('#legendHi').textContent = `${m.hi} ${m.unit}`;
    $('#legendTitle').textContent = `${m.label}（${m.unit}）`;
  }

  // 缩放级别显示
  (function loop() {
    const pov = world.pointOfView();
    const alt = pov.altitude;
    const z = Math.round(8 - Math.log2(Math.max(alt, 0.001)) * 1.3);
    $('#zoomval').textContent = `Zoom ${clamp(z, 2, 22)}`;
    $('#globeViz').classList.toggle('street-view', alt < 0.024);
    if (mapLabelBand(alt) !== labelBand) updateMapLabels();
    if (worldLife) worldLife.update(alt);
    requestAnimationFrame(loop);
  })();

  function setStatus(on) { const s = $('#netStatus'); s.textContent = on ? '● 公开数据已连接' : '● 板块数据离线'; s.classList.toggle('off', !on); }

  window.addEventListener('resize', () => { world.width(innerWidth).height(innerHeight); });
})();
