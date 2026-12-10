
/* ===== 2026-12-10 照片球 → 金苹果（保留照片贴图、点击命中与原金球金边/光晕） ===== */
(function () {
  var EDGE_TEX = null;
  var HALO_TEX = null;

  function appleShape(T) {
    var s = new T.Shape();
    s.moveTo(0, 0.60);
    s.bezierCurveTo(0.16, 0.84, 0.52, 0.90, 0.76, 0.70);
    s.bezierCurveTo(1.00, 0.49, 1.00, 0.06, 0.85, -0.30);
    s.bezierCurveTo(0.71, -0.64, 0.47, -0.90, 0.22, -0.88);
    s.bezierCurveTo(0.10, -0.87, 0.05, -0.80, 0, -0.80);
    s.bezierCurveTo(-0.05, -0.80, -0.10, -0.87, -0.22, -0.88);
    s.bezierCurveTo(-0.47, -0.90, -0.71, -0.64, -0.85, -0.30);
    s.bezierCurveTo(-1.00, 0.06, -1.00, 0.49, -0.76, 0.70);
    s.bezierCurveTo(-0.52, 0.90, -0.16, 0.84, 0, 0.60);
    return s;
  }

  // 苹果轮廓的金色描边贴图：暖金填充 + 亮金描边 + 外发光（还原原照片球的金边闪光）
  function goldEdgeTexture(T) {
    if (EDGE_TEX) return EDGE_TEX;
    var s = 256, c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var K = 116, CX = 128, CY = 130;
    function P(px, py) { return [CX + px * K, CY - py * K]; }
    function trace() {
      var p0 = P(0, 0.60);
      x.beginPath();
      x.moveTo(p0[0], p0[1]);
      var a = P(0.16, 0.84), b = P(0.52, 0.90), e = P(0.76, 0.70);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(1.00, 0.49); b = P(1.00, 0.06); e = P(0.85, -0.30);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(0.71, -0.64); b = P(0.47, -0.90); e = P(0.22, -0.88);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(0.10, -0.87); b = P(0.05, -0.80); e = P(0, -0.80);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(-0.05, -0.80); b = P(-0.10, -0.87); e = P(-0.22, -0.88);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(-0.47, -0.90); b = P(-0.71, -0.64); e = P(-0.85, -0.30);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(-1.00, 0.06); b = P(-1.00, 0.49); e = P(-0.76, 0.70);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      a = P(-0.52, 0.90); b = P(-0.16, 0.84); e = P(0, 0.60);
      x.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
      x.closePath();
    }

    // 极淡暖金填充（照片之外的边框区域由金色金属底 mesh 承担，这里只做氛围）
    trace();
    var fg = x.createRadialGradient(104, 86, 10, 128, 142, 182);
    fg.addColorStop(0, 'rgba(255,238,196,0.10)');
    fg.addColorStop(0.55, 'rgba(232,180,92,0.05)');
    fg.addColorStop(1, 'rgba(214,150,50,0.16)');
    x.fillStyle = fg;
    x.fill();

    // 外层金色辉光
    x.save();
    trace();
    x.lineJoin = 'round';
    x.strokeStyle = 'rgba(255,205,120,0.55)';
    x.lineWidth = 16;
    x.shadowColor = 'rgba(255,196,96,0.95)';
    x.shadowBlur = 26;
    x.stroke();
    x.restore();

    // 主亮金描边
    x.save();
    trace();
    var rg = x.createLinearGradient(58, 40, 202, 222);
    rg.addColorStop(0, 'rgba(255,248,224,0.98)');
    rg.addColorStop(0.32, 'rgba(246,212,136,0.95)');
    rg.addColorStop(0.68, 'rgba(224,169,74,0.92)');
    rg.addColorStop(1, 'rgba(255,233,184,0.98)');
    x.strokeStyle = rg;
    x.lineWidth = 8;
    x.lineJoin = 'round';
    x.shadowColor = 'rgba(255,214,130,0.9)';
    x.shadowBlur = 12;
    x.stroke();
    x.restore();

    // 内侧细亮边
    trace();
    x.lineWidth = 2;
    x.strokeStyle = 'rgba(255,246,220,0.55)';
    x.shadowBlur = 0;
    x.stroke();

    // 左上金属高光（裁剪在苹果内）
    x.save();
    trace();
    x.clip();
    var hg = x.createRadialGradient(84, 74, 2, 84, 74, 56);
    hg.addColorStop(0, 'rgba(255,255,255,0.34)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = hg;
    x.beginPath();
    x.ellipse(84, 74, 15, 38, -0.5, 0, Math.PI * 2);
    x.fill();
    x.restore();

    var tex = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    EDGE_TEX = tex;
    return tex;
  }

  // 苹果后方的暖金圆形光晕（还原原照片球的外发光/闪光）
  function haloTexture(T) {
    if (HALO_TEX) return HALO_TEX;
    var s = 256, c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,222,150,0.60)');
    g.addColorStop(0.42, 'rgba(244,188,96,0.26)');
    g.addColorStop(0.72, 'rgba(224,158,64,0.10)');
    g.addColorStop(1, 'rgba(224,158,64,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, s, s);
    var tex = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    HALO_TEX = tex;
    return tex;
  }

  function normalizeUV(geo) {
    geo.computeBoundingBox();
    var bb = geo.boundingBox;
    var w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
    var pos = geo.attributes.position, uv = geo.attributes.uv;
    for (var i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / w, (pos.getY(i) - bb.min.y) / h);
    }
    uv.needsUpdate = true;
    geo.userData.bbox = { w: w, h: h };
  }

  function coverUV(geo, aspect) {
    var bb = geo.userData.bbox;
    if (!bb) return;
    var aw = bb.w / bb.h;
    var us = 1, vs = 1;
    if (aw > aspect) vs = aspect / aw;
    else us = aw / aspect;
    var uv = geo.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      var u = uv.getX(i), v = uv.getY(i);
      uv.setXY(i, (u - 0.5) * us + 0.5, (v - 0.5) * vs + 0.5);
    }
    uv.needsUpdate = true;
  }

  function buildApple(T, circle) {
    var group = circle.parent;
    if (!group || group.userData.__apple) return;

    var sphere = null, torus = null;
    group.children.forEach(function (c) {
      if (c === circle) return;
      if (c.geometry && c.geometry.type === 'SphereGeometry') sphere = c;
      if (c.geometry && c.geometry.type === 'TorusGeometry') torus = c;
    });

    // 原金球/金环隐藏（保留在场景中以兼容射线与动画），金色由苹果金属底+描边+光晕承接
    if (sphere) sphere.visible = false;
    if (torus) torus.visible = false;

    var shape = appleShape(T);

    // 外层暖金光晕
    var halo = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: haloTexture(T), transparent: true, opacity: 0.85,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
      })
    );
    halo.scale.setScalar(0.46);
    halo.position.z = 0.294;
    halo.renderOrder = 0;
    halo.raycast = function () {};
    halo.userData.__appleDecor = true;
    group.add(halo);

    // 金色苹果金属底（照片之外露出一圈金边，材质对齐原金球 #dbb76d + 金环自发光）
    var bodyGeo = new T.ShapeGeometry(shape, 40);
    var body = new T.Mesh(bodyGeo, new T.MeshStandardMaterial({
      color: 0xdbb76d,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0xc68e37,
      emissiveIntensity: 0.5,
      side: T.DoubleSide
    }));
    body.scale.setScalar(0.294);
    body.position.z = 0.300;
    body.renderOrder = 1;
    body.raycast = function () {};
    body.userData.__appleDecor = true;
    group.add(body);

    // 苹果形照片（克隆材质，避免隐藏原圆时影响贴图；同步 map/透明度）
    var srcMat = circle.material;
    var photoMat = srcMat.clone();
    var img = srcMat.map && srcMat.map.image;
    var aspect = (img && img.width && img.height) ? img.width / img.height : 0.8;

    var photoGeo = new T.ShapeGeometry(shape, 40);
    normalizeUV(photoGeo);
    coverUV(photoGeo, aspect);

    var photo = new T.Mesh(photoGeo, photoMat);
    photo.scale.setScalar(0.24);
    photo.position.z = 0.302;
    photo.renderOrder = 2;
    photo.raycast = function () {};
    photo.userData.__appleDecor = true;
    group.add(photo);

    // 金色描边外壳（盖在照片前方，只留轮廓辉光与高光）
    var frameGeo = new T.ShapeGeometry(shape, 40);
    normalizeUV(frameGeo);
    var frame = new T.Mesh(frameGeo, new T.MeshBasicMaterial({
      map: goldEdgeTexture(T),
      transparent: true,
      opacity: 1,
      side: T.DoubleSide,
      depthWrite: false
    }));
    frame.scale.setScalar(0.30);
    frame.position.z = 0.312;
    frame.renderOrder = 3;
    frame.raycast = function () {};
    frame.userData.__appleDecor = true;
    group.add(frame);

    // 果柄（柔和的橄榄绿）
    var curve = new T.QuadraticBezierCurve3(
      new T.Vector3(0, 0.165, 0.315),
      new T.Vector3(0.012, 0.245, 0.322),
      new T.Vector3(0.05, 0.305, 0.328)
    );
    var stem = new T.Mesh(
      new T.TubeGeometry(curve, 12, 0.011, 6, false),
      new T.MeshBasicMaterial({ color: 0x9aa86b, transparent: true, opacity: 0.92 })
    );
    stem.raycast = function () {};
    stem.userData.__appleDecor = true;
    group.add(stem);

    // 叶子（淡绿、半透明）
    var ls = new T.Shape();
    ls.moveTo(0, 0);
    ls.bezierCurveTo(0.03, 0.045, 0.09, 0.05, 0.135, 0.012);
    ls.bezierCurveTo(0.09, -0.032, 0.03, -0.035, 0, 0);
    var leaf = new T.Mesh(
      new T.ShapeGeometry(ls, 16),
      new T.MeshBasicMaterial({ color: 0x8fc98a, transparent: true, opacity: 0.85, side: T.DoubleSide })
    );
    leaf.position.set(0.052, 0.285, 0.328);
    leaf.rotation.z = -0.55;
    leaf.scale.setScalar(0.95);
    leaf.raycast = function () {};
    leaf.userData.__appleDecor = true;
    group.add(leaf);

    // 原圆形照片不渲染（保留 visible 与射线命中，兼容应用自身的可见性过滤）
    srcMat.colorWrite = false;
    srcMat.depthWrite = false;

    group.userData.__apple = {
      photo: photo, photoMat: photoMat, srcMat: srcMat,
      lastAspect: aspect, sphere: sphere, torus: torus,
      halo: halo, body: body, frame: frame
    };
  }

  function scan(T, app) {
    if (!app.scene) return;
    app.scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry || o.geometry.type !== 'CircleGeometry') return;
      var m = o.material;
      if (!m || !m.map) return;
      var g = o.parent;
      if (!g) return;

      if (g.userData.__apple) {
        var st = g.userData.__apple;
        if (st.sphere) st.sphere.visible = false;
        if (st.torus) st.torus.visible = false;
        m.colorWrite = false;
        m.depthWrite = false;
        // 同步贴图更换 / 透明度 / 颜色
        if (m.map !== st.photoMat.map) {
          st.photoMat.map = m.map;
          st.photoMat.needsUpdate = true;
        }
        st.photoMat.opacity = m.opacity;
        st.photoMat.transparent = m.transparent;
        st.photoMat.color.copy(m.color);
        var im = m.map.image;
        if (im && im.width && im.height) {
          var a = im.width / im.height;
          if (Math.abs(a - st.lastAspect) > 0.01) {
            normalizeUV(st.photo.geometry);
            coverUV(st.photo.geometry, a);
            st.lastAspect = a;
          }
        }
        return;
      }

      var hasS = false, hasT = false;
      g.children.forEach(function (c) {
        if (c.geometry) {
          if (c.geometry.type === 'SphereGeometry') hasS = true;
          if (c.geometry.type === 'TorusGeometry') hasT = true;
        }
      });
      if (hasS && hasT) buildApple(T, o);
    });
  }

  function boot() {
    var T = window.__xmasTHREE;
    var app = window.__xmasApp;
    if (!T || !app || !app.scene) return false;
    scan(T, app);
    setInterval(function () { scan(T, app); }, 600);
    return true;
  }

  var tries = 0;
  var iv = setInterval(function () {
    if (boot() || ++tries > 50) clearInterval(iv);
  }, 300);
})();
