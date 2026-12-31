// 첫 화면의 3D 김부각. 저장 기능(app.js)과는 상관없는 장식입니다.
(async () => {
  const canvas = document.getElementById('scene');
  let T, renderer;
  try {
    T = await import('https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js');
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (e) { return; } // 3D가 안 되는 컴퓨터에서는 글자만 보인다
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.z = 13;

  // 사진 스튜디오처럼 어두운 방에 부드러운 조명 판 세 개
  const room = new T.Scene();
  room.background = new T.Color('#050a08');
  const panel = (color, power, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel('#fff3dc', 7, -4, 7, 2, 6, 3);
  panel('#ffd9a0', 9, 8, 1, -4, 2, 8);
  panel('#bfe0d0', 2, -8, -2, 2, 3, 6);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.05).texture;

  const key = new T.DirectionalLight('#fff1d8', 3.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  const rim = new T.DirectionalLight('#ffc983', 3); rim.position.set(6, 2, -6);
  scene.add(key, key.target, rim);

  // 매번 같은 모양이 나오는 난수
  const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  // 김의 결: 가는 섬유가 엉킨 무늬
  function fiberTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'), r = rng(5);
    g.fillStyle = '#777'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5200; i++) {
      const x = r() * 1024, y = r() * 1024, a = r() * 6.28, l = 8 + r() * 46, v = r() > 0.5 ? 255 : 0;
      g.strokeStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.7) * l * 1.6, y + Math.sin(a + 0.7) * l * 1.6); g.stroke();
    }
    return new T.CanvasTexture(c);
  }
  const fiber = fiberTexture();
  const gimMat = new T.MeshPhysicalMaterial({ color: '#1f4229', roughness: 0.42, bumpMap: fiber, bumpScale: 2.2, roughnessMap: fiber, clearcoat: 0.55, clearcoatRoughness: 0.35, side: T.DoubleSide });
  const riceMat = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: '#ffe2b0' });

  // 튀겨져 부푼 찹쌀 한 알
  function grainShape(seed) {
    const r = rng(seed), g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position, k = [r() * 9, r() * 9, r() * 9];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + 0.13 * Math.sin(x * 2.6 + k[0]) * Math.cos(y * 3 + k[1]) + 0.07 * Math.sin(z * 5 + x * 4 + k[2]);
      p.setXYZ(i, x * n, y * n, z * n);
    }
    // 이음매가 보이지 않게 위치로 법선을 다시 만든다
    g.computeVertexNormals();
    const nn = g.attributes.normal, map = new Map();
    for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const a = map.get(id) || [0, 0, 0]; a[0] += nn.getX(i); a[1] += nn.getY(i); a[2] += nn.getZ(i); map.set(id, a); }
    for (let i = 0; i < p.count; i++) { const a = map.get([p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join()); const l = Math.hypot(...a) || 1; nn.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
    return g;
  }
  const shapes = [grainShape(3), grainShape(17), grainShape(41)];

  function makeBugak(seed, w, h, amount) {
    const r = rng(seed), group = new T.Group(), a = r() * 6, b = r() * 6, o = new T.Object3D(), c = new T.Color();
    // 튀기면서 말리고 휜 모양
    const bend = (x, y) => 0.3 * Math.sin(x * 1.15 + a) + 0.2 * Math.cos(y * 1.35 + b) + 0.1 * Math.sin(x * 2.7 - y * 2.2 + a) + 0.045 * Math.sin(x * 6 + b) * Math.cos(y * 5.4 + a) + 0.05 * (x * x * 0.5 - y * y * 0.4);
    const edge = (t, k) => 0.035 * Math.sin(t * 2.3 + k) + 0.014 * Math.sin(t * 6.1 + k * 2) + 0.005 * Math.sin(t * 15 + k * 3);
    const geo = new T.PlaneGeometry(w, h, 260, Math.round(260 * h / w)), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
      const x = (w / 2) * u * (1 + edge(v * h, a + Math.sign(u)) * Math.abs(u)), y = (h / 2) * v * (1 + edge(u * w, b + Math.sign(v)) * Math.abs(v));
      p.setXYZ(i, x, y, bend(x, y));
    }
    geo.computeVertexNormals();
    const sheet = new T.Mesh(geo, gimMat); sheet.castShadow = sheet.receiveShadow = true; group.add(sheet);

    // 찹쌀: 군데군데 뭉쳐서 붙는다
    const spots = Array.from({ length: Math.round(w * h * 1.5) }, () => [(r() - 0.5) * w, (r() - 0.5) * h, 0.25 + r() * 0.45]);
    const per = Math.round(amount / 3), normal = new T.Vector3(), up = new T.Vector3(0, 0, 1);
    const white = new T.Color('#f6e3bb'), gold = new T.Color('#b9742a');
    for (const shape of shapes) {
      const m = new T.InstancedMesh(shape, riceMat, per);
      for (let i = 0; i < per; i++) {
        let x, y;
        if (r() < 0.62) { const s = spots[Math.floor(r() * spots.length)], d = Math.sqrt(-2 * Math.log(r() + 1e-6)) * s[2] * 0.6, t = r() * 6.28; x = s[0] + Math.cos(t) * d; y = s[1] + Math.sin(t) * d; }
        else { x = (r() - 0.5) * w; y = (r() - 0.5) * h; }
        x = Math.max(-w * 0.475, Math.min(w * 0.475, x)); y = Math.max(-h * 0.475, Math.min(h * 0.475, y));
        const side = r() > 0.32 ? 1 : -1, s = 0.022 + r() ** 2.4 * 0.062, e = 0.01;
        normal.set(bend(x - e, y) - bend(x + e, y), bend(x, y - e) - bend(x, y + e), 2 * e).normalize().multiplyScalar(side);
        o.position.set(x, y, bend(x, y)).addScaledVector(normal, s * 0.45);
        o.quaternion.setFromUnitVectors(up, normal); o.rotateZ(r() * 6.28);
        o.scale.set(s * (1.35 + r() * 0.6), s * (0.85 + r() * 0.3), s * (0.75 + r() * 0.3));
        o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(white).lerp(gold, r() ** 1.7 * 0.8));
      }
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    }
    return group;
  }

  const main = makeBugak(29, 4.1, 3.3, 1250); scene.add(main);
  const wideNow = innerWidth > innerHeight;
  const bits = [[71, -1.2, 2.5, -4.5, 0.32], [113, 5.0, -2.5, 1.2, 0.26], [57, 0.4, -2.5, -2, 0.2]].map(([seed, x, y, z, s]) => {
    const g = makeBugak(seed, 2.6, 2.2, 330); g.scale.setScalar(s); g.position.set(x, y, z); g.userData = { x, y, k: seed % 7 }; g.visible = wideNow; scene.add(g); return g;
  });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = { x: 0, y: 0 }, now = { x: 0, y: 0, scroll: 0, spin: 0 };
  let spin = 0, wide = true, start = 0;

  function draw(ms) {
    if (!start) start = ms;
    const t = ms / 1000, k = still ? 1 : 0.055, intro = still ? 1 : 1 - (1 - Math.min(1, (ms - start) / 2200)) ** 3;
    const goal = Math.min(1, scrollY / innerHeight);
    now.x += (mouse.x - now.x) * k; now.y += (mouse.y - now.y) * k;
    now.scroll += (goal - now.scroll) * (still ? 1 : 0.075); now.spin += (spin - now.spin) * (still ? 1 : 0.04);
    const s = now.scroll, close = Math.sin(s * Math.PI); // 스크롤 중간에 가까이 다가간다
    // 마우스를 따라 조명이 움직인다
    key.position.set(-3.4 + now.x * 7, 5 - now.y * 5, 6);
    renderer.toneMappingExposure = 0.12 + intro * 1.05;
    main.position.set(wide ? 1.75 + s * 0.35 : 0.25, (wide ? 0.25 : 0.95) + (still ? 0 : Math.sin(t * 0.55) * 0.06) - (1 - intro) * 0.5 + (wide ? 0 : s * 0.75), close * 4.2);
    main.scale.setScalar(wide ? 1.08 - s * 0.3 : 0.62 - s * 0.24);
    main.rotation.set(-0.5 + now.y * 0.25 + s * 0.35, -0.42 + now.x * 0.35 + (still ? 0 : Math.sin(t * 0.3) * 0.12) + s * Math.PI * 2 + now.spin + (1 - intro) * -0.8, 0.3 - s * 0.2);
    bits.forEach((g, i) => {
      const u = g.userData; g.visible = wide;
      g.position.x = u.x - now.x * (0.4 + i * 0.35); g.position.y = u.y + (still ? 0 : Math.sin(t * 0.5 + u.k) * 0.12) + s * (3 + i * 1.5);
      g.rotation.set((still ? 0 : t * 0.14) + u.k, (still ? 0 : t * 0.18) + u.k * 2 + s * 2, u.k);
    });
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; wide = camera.aspect > 1; camera.updateProjectionMatrix();
    if (still) draw(0);
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });
  if (still) addEventListener('scroll', () => draw(0));

  // 저장되면 한 바퀴 돈다
  const message = document.getElementById('message');
  new MutationObserver(() => { if (message.textContent === '저장했습니다') spin += Math.PI * 2; }).observe(message, { childList: true });

  resize();
  if (!still) renderer.setAnimationLoop((ms) => { if (scrollY < innerHeight * 2.1) draw(ms); });
  document.documentElement.dataset.ready = '1';
})();
