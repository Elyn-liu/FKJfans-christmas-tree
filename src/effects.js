/* 参考图定制 v12：青金散景光海地面 + 圆点粒子 + 金色烟花星/烟花 */
(function () {
  const VERSION = 12;
  if (window.__fxVersion === VERSION) return;
  window.__fxVersion = VERSION;

  function waitFor(cb) {
    const app = window.__xmasApp;
    const T = window.__xmasTHREE;
    if (app && app.scene && T) cb(app, T);
    else setTimeout(() => waitFor(cb), 160);
  }

  waitFor(function (app, T) {
    const scene = app.scene;
    const OLD = scene.getObjectByName('fx-world');
    if (OLD) scene.remove(OLD);
    const gen = (window.__fxGen = (window.__fxGen || 0) + 1);
    if (window.__fxRaf) cancelAnimationFrame(window.__fxRaf);

    // 夜空压到近黑
    try {
      if (scene.background && scene.background.isColor) scene.background.set(0x02030a);
      if (app.renderer && app.renderer.setClearColor) app.renderer.setClearColor(0x02030a, 1);
    } catch (e) {}

    const world = new T.Group();
    world.name = 'fx-world';
    scene.add(world);

    const GY = -2.85;

    function radialTexture(size, stops) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(s => g.addColorStop(s[0], s[1]));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    }
    // 锐利一点的圆点（火花/粒子）
    const dot = radialTexture(64, [
      [0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,0.95)'],
      [0.45, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']
    ]);
    window.__fxDot = dot;
    // 柔和大光斑（散景）
    const bokehTex = radialTexture(128, [
      [0, 'rgba(255,255,255,0.9)'], [0.4, 'rgba(255,255,255,0.35)'],
      [0.75, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']
    ]);

    // ===== 把应用自带的 X/十字/方形粒子统一替换成柔圆（含切换形态后重建的材质） =====
    function patchDotTextures() {
      scene.traverse(o => {
        if (!o.isPoints || !o.material) return;
        const m = o.material;
        if (m.map !== dot) {
          m.map = dot;
          m.alphaTest = 0.01;
          m.needsUpdate = true;
        }
      });
    }
    patchDotTextures();
    setInterval(patchDotTextures, 1200);

    // ===== 把实例化细针/方块粒子（散开时呈 X）逐帧转成柔圆光点 =====
    const instVert = [
      'attribute vec3 color;',
      'attribute float aSize;',
      'varying vec3 vColor;',
      'uniform float uScale;',
      'void main(){',
      '  vColor = color;',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_PointSize = aSize * uScale / max(0.1, -mv.z);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n');
    const instFrag = [
      'uniform sampler2D uMap;',
      'uniform float uOpacity;',
      'varying vec3 vColor;',
      'void main(){',
      '  vec4 t = texture2D(uMap, gl_PointCoord);',
      '  if(t.a < 0.01) discard;',
      '  gl_FragColor = vec4(vColor, t.a * uOpacity);',
      '}'
    ].join('\n');
    const instMap = new Map();
    function isParticleInst(o) {
      return o.isInstancedMesh && o.geometry && o.geometry.type === 'ShapeGeometry' &&
        o.count >= 100 && o.material && o.material.isMeshBasicMaterial;
    }
    function baseColorOf(o) {
      const g = o.geometry;
      if (g && g.attributes && g.attributes.color) {
        const c = g.attributes.color;
        let r = 0, gg = 0, b = 0, n = c.count;
        for (let i = 0; i < n; i++) { r += c.getX(i); gg += c.getY(i); b += c.getZ(i); }
        return new T.Color(r / n, gg / n, b / n);
      }
      if (o.material && o.material.color) return o.material.color.clone();
      return new T.Color(1, 1, 1);
    }
    // 2026-12-10 圣诞树配色：冷白/蓝/粉 -> 薄荷青绿树体；暖金/奶油 -> 保留金色螺旋
    function gradeTreeColor(r, g, b) {
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const warm = (r - b) > 0.12 * Math.max(L, 0.2) && r >= g * 0.95;
      if (warm) {
        // 香槟奶油金（螺旋光带）
        return [L * 1.05, L * 0.90, L * 0.62];
      }
      // 薄荷青绿到亮白；极亮星点向白色混合，避免整体发暗
      const k = Math.min(1, Math.max(0, (L - 1.55) / 1.7));
      const tr = 0.38 * (1 - k) + 1.0 * k;
      const tg = 0.92 * (1 - k) + 1.0 * k;
      const tb = 0.76 * (1 - k) + 1.0 * k;
      return [L * 1.10 * tr, L * 1.10 * tg, L * 1.10 * tb];
    }
    function makeInstPoints(o) {
      const n = o.count;
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const siz = new Float32Array(n);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new T.BufferAttribute(siz, 1));
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 30);
      const mat = new T.ShaderMaterial({
        uniforms: { uMap: { value: dot }, uOpacity: { value: 0.95 }, uScale: { value: 300 } },
        vertexShader: instVert, fragmentShader: instFrag,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending
      });
      const pts = new T.Points(geo, mat);
      pts.frustumCulled = false;
      pts.matrixAutoUpdate = false;
      o.parent.add(pts);
      // 克隆原材质并关闭写入，让细针方块不绘制（保留 visible 逻辑与共享材质安全）
      if (o.material) {
        const hm = o.material.clone();
        hm.colorWrite = false;
        hm.depthWrite = false;
        o.material = hm;
      }
      const rec = {
        pts, geo, mat,
        posAttr: geo.attributes.position, colAttr: geo.attributes.color, sizeAttr: geo.attributes.aSize,
        pos, col, siz, hasColor: false, baseCol: baseColorOf(o)
      };
      instMap.set(o, rec);
      return rec;
    }
    function syncInstanced(cam, height) {
      const uScale = height / (2 * Math.tan(T.MathUtils.degToRad(cam.fov) / 2));
      scene.traverse(o => {
        if (!o.isInstancedMesh) return;
        if (!isParticleInst(o)) return;
        let rec = instMap.get(o);
        if (!rec) rec = makeInstPoints(o);
        if (!o.parent) {
          if (rec.pts.parent) rec.pts.parent.remove(rec.pts);
          instMap.delete(o);
          return;
        }
        // 若应用替换了材质，再次关闭写入
        if (o.material && o.material.colorWrite !== false) {
          const hm = o.material.clone();
          hm.colorWrite = false;
          hm.depthWrite = false;
          o.material = hm;
        }
        rec.pts.visible = o.visible;
        o.updateMatrix();
        rec.pts.matrix.copy(o.matrix);
        const e = o.instanceMatrix.array;
        const pa = rec.pos, sa = rec.siz;
        for (let i = 0; i < o.count; i++) {
          const k = i * 16, j = i * 3;
          pa[j] = e[k + 12]; pa[j + 1] = e[k + 13]; pa[j + 2] = e[k + 14];
          const sx = Math.hypot(e[k], e[k + 1], e[k + 2]);
          const sy = Math.hypot(e[k + 4], e[k + 5], e[k + 6]);
          const sz = Math.hypot(e[k + 8], e[k + 9], e[k + 10]);
          sa[i] = Math.max(sx, sy, sz) * 1.15;
        }
        rec.posAttr.needsUpdate = true;
        rec.sizeAttr.needsUpdate = true;
        if (o.instanceColor) {
          const ca = o.instanceColor.array;
          for (let i = 0; i < o.count * 3; i++) rec.col[i] = ca[i];
          rec.colAttr.needsUpdate = true;
          rec.hasColor = true;
        } else if (!rec.hasColor) {
          const c = rec.baseCol;
          for (let i = 0; i < o.count; i++) {
            rec.col[i * 3] = c.r; rec.col[i * 3 + 1] = c.g; rec.col[i * 3 + 2] = c.b;
          }
          rec.colAttr.needsUpdate = true;
        }
        // 青绿树体 + 暖金螺旋（每帧在颜色拷贝/填充后统一映射）
        for (let i = 0; i < o.count; i++) {
          const j = i * 3;
          const gc = gradeTreeColor(rec.col[j], rec.col[j + 1], rec.col[j + 2]);
          rec.col[j] = gc[0]; rec.col[j + 1] = gc[1]; rec.col[j + 2] = gc[2];
        }
        rec.colAttr.needsUpdate = true;
        rec.mat.uniforms.uScale.value = uScale;
      });
    }

    // ================= 青金散景光海地面 =================
    const ground = new T.Group();
    ground.position.y = GY;
    world.add(ground);

    function groundColor(out) {
      const r = Math.random();
      if (r < 0.42) out.setHSL(0.48 + Math.random() * 0.06, 0.85, 0.62 + Math.random() * 0.18); // 青/薄荷
      else if (r < 0.78) out.setHSL(0.10 + Math.random() * 0.04, 0.9, 0.72 + Math.random() * 0.15); // 暖金
      else if (r < 0.90) out.setHSL(0.88 + Math.random() * 0.05, 0.8, 0.72); // 粉
      else out.setHSL(0.62, 0.8, 0.72); // 蓝紫
      return out;
    }

    // 细密闪光颗粒
    const N = 11000;
    const gPos = new Float32Array(N * 3);
    const gCol = new Float32Array(N * 3);
    const tmpC = new T.Color();
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 19;
      const z = -5 + Math.pow(Math.random(), 0.8) * 12.5;
      const y = (Math.random() - 0.5) * 0.32;
      gPos[i * 3] = x; gPos[i * 3 + 1] = y; gPos[i * 3 + 2] = z;
      groundColor(tmpC);
      const b = 0.6 + Math.random() * 0.5;
      gCol[i * 3] = tmpC.r * b; gCol[i * 3 + 1] = tmpC.g * b; gCol[i * 3 + 2] = tmpC.b * b;
    }
    const gGeo = new T.BufferGeometry();
    gGeo.setAttribute('position', new T.BufferAttribute(gPos, 3));
    gGeo.setAttribute('color', new T.BufferAttribute(gCol, 3));
    const glitter = new T.Points(gGeo, new T.PointsMaterial({
      size: 0.085, map: dot, vertexColors: true, transparent: true,
      opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true
    }));
    ground.add(glitter);

    // 较大的散景圆点（中景）
    const B = 260;
    const bPos = new Float32Array(B * 3);
    const bCol = new Float32Array(B * 3);
    for (let i = 0; i < B; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 18;
      bPos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      bPos[i * 3 + 2] = -1 + Math.random() * 8;
      groundColor(tmpC);
      bCol[i * 3] = tmpC.r; bCol[i * 3 + 1] = tmpC.g; bCol[i * 3 + 2] = tmpC.b;
    }
    const bGeo = new T.BufferGeometry();
    bGeo.setAttribute('position', new T.BufferAttribute(bPos, 3));
    bGeo.setAttribute('color', new T.BufferAttribute(bCol, 3));
    const bokeh = new T.Points(bGeo, new T.PointsMaterial({
      size: 0.42, map: bokehTex, vertexColors: true, transparent: true,
      opacity: 0.30, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true
    }));
    ground.add(bokeh);

    // 前景虚化大光斑（屏幕底部）
    const fgColors = [0x4fe3d6, 0x6fb7ff, 0xffd9a0, 0xc98bff, 0x8ff0ff];
    for (let i = 0; i < 26; i++) {
      const mat = new T.SpriteMaterial({
        map: bokehTex, color: fgColors[(Math.random() * fgColors.length) | 0],
        transparent: true, opacity: 0.14 + Math.random() * 0.16,
        depthWrite: false, blending: T.AdditiveBlending
      });
      const sp = new T.Sprite(mat);
      const s = 0.4 + Math.random() * 0.9;
      sp.scale.set(s, s, 1);
      sp.position.set((Math.random() - 0.5) * 17, -0.55 + Math.random() * 0.7, 4.2 + Math.random() * 4.2);
      ground.add(sp);
    }

    // 树底水平亮带（青白光）
    function glowSprite(rgba, sx, sy, opacity) {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, rgba);
      g.addColorStop(0.55, rgba.replace(/[\d.]+\)$/, '0.16)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      const sp = new T.Sprite(new T.SpriteMaterial({
        map: tex, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending
      }));
      sp.scale.set(sx, sy, 1);
      return sp;
    }
    const horizon = glowSprite('rgba(90,220,235,0.5)', 16, 3.4, 0.5);
    horizon.position.set(0, -0.15, -1.2);
    ground.add(horizon);
    const baseGlow = glowSprite('rgba(225,255,250,0.95)', 8.5, 2.0, 0.85);
    baseGlow.position.set(0, 0.05, 0.4);
    ground.add(baseGlow);

    // ================= 树顶金色烟花星 =================
    function starTexture() {
      const s = 256, c = document.createElement('canvas');
      c.width = c.height = s;
      const ctx = c.getContext('2d');
      ctx.translate(s / 2, s / 2);
      ctx.globalCompositeOperation = 'lighter';

      // 十字星芒（细而清晰，不做大面积圆盘）
      function ray(angle, len, w, alpha) {
        const g = ctx.createLinearGradient(0, 0, Math.cos(angle) * len, Math.sin(angle) * len);
        g.addColorStop(0, 'rgba(226,240,255,' + alpha + ')');
        g.addColorStop(0.4, 'rgba(170,210,255,' + (alpha * 0.45) + ')');
        g.addColorStop(1, 'rgba(150,200,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
        ctx.stroke();
      }
      ray(0, 116, 3.2, 0.95);
      ray(Math.PI / 2, 116, 3.2, 0.95);
      ray(Math.PI / 4, 66, 1.6, 0.5);
      ray(3 * Math.PI / 4, 66, 1.6, 0.5);

      // 星周颗粒，模拟参考图的粒子星
      for (let i = 0; i < 72; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 16 + Math.random() * 54;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const rr = 0.5 + Math.random() * 1.7;
        const blue = 225 + (Math.random() * 30 | 0);
        ctx.fillStyle = 'rgba(' + blue + ',238,255,' + (0.3 + Math.random() * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 紧凑辉光（仅包住星星，不是背后大圆盘）
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 44);
      rg.addColorStop(0, 'rgba(255,255,255,0.95)');
      rg.addColorStop(0.45, 'rgba(200,228,255,0.32)');
      rg.addColorStop(1, 'rgba(160,205,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();

      // 五角星本体
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? 15 : 34;
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, -34, 0, 34);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.55, '#eaf4ff');
      sg.addColorStop(1, '#b9d8ff');
      ctx.fillStyle = sg;
      ctx.shadowColor = 'rgba(180,220,255,0.95)';
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();

      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    }
    const starTex = starTexture();
    const starGlow = new T.Sprite(new T.SpriteMaterial({
      map: starTex, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, opacity: 0.95
    }));
    starGlow.scale.set(1.32, 1.32, 1);
    starGlow.position.set(0, 4.86, 0);
    world.add(starGlow);

    // ================= 烟花（远景 + 近景） =================
    const flashes = [];
    for (let i = 0; i < 24; i++) {
      const m = new T.SpriteMaterial({
        map: dot, color: 0xffe6b0, transparent: true, opacity: 0,
        depthWrite: false, blending: T.AdditiveBlending
      });
      const sp = new T.Sprite(m);
      sp.visible = false;
      world.add(sp);
      flashes.push({ sp, life: 0, max: 0.34 });
    }
    let fCursor = 0;
    function flash(x, y, z, size) {
      const f = flashes[fCursor]; fCursor = (fCursor + 1) % flashes.length;
      f.sp.position.set(x, y, z);
      f.sp.userData.s = size || 1;
      f.sp.scale.setScalar(size || 1);
      f.life = f.max = 0.34;
      f.sp.visible = true;
    }

    function createSystem(opt) {
      const { max, size, gravity, drag, speedMin, speedMax, lifeMin, lifeMax, countMin, countMax, flashSize } = opt;
      const pos = new Float32Array(max * 3);
      const col = new Float32Array(max * 3);
      const vel = new Float32Array(max * 3);
      const life = new Float32Array(max);
      const maxLife = new Float32Array(max);
      const base = new Float32Array(max * 3);
      for (let i = 0; i < max; i++) pos[i * 3 + 1] = -9999;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 16);
      const mat = new T.PointsMaterial({
        size, map: dot, vertexColors: true, transparent: true, opacity: 1,
        depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true
      });
      const points = new T.Points(geo, mat);
      world.add(points);
      let cursor = 0;
      const golds = [0xffd98a, 0xfff3d6, 0xffb86b, 0xffe9c4];
      const colors = [0xff5a6e, 0x6fb7ff, 0x7dffb0, 0xc78bff, 0xff9d5c];
      function burst(cx, cy, cz) {
        flash(cx, cy, cz, flashSize);
        const n = countMin + Math.floor(Math.random() * (countMax - countMin));
        const colorful = Math.random() < 0.16;
        const bc = new T.Color(colorful ? colors[(Math.random() * colors.length) | 0]
          : golds[(Math.random() * golds.length) | 0]);
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        for (let k = 0; k < n; k++) {
          const i = cursor; cursor = (cursor + 1) % max;
          const u = Math.random() * 2 - 1;
          const th = Math.random() * Math.PI * 2;
          const s = Math.sqrt(1 - u * u);
          const sp = speed * (0.55 + Math.random() * 0.55);
          vel[i * 3] = Math.cos(th) * s * sp;
          vel[i * 3 + 1] = u * sp;
          vel[i * 3 + 2] = Math.sin(th) * s * sp;
          pos[i * 3] = cx; pos[i * 3 + 1] = cy; pos[i * 3 + 2] = cz;
          life[i] = maxLife[i] = lifeMin + Math.random() * (lifeMax - lifeMin);
          const j = 0.95 + Math.random() * 0.4;
          base[i * 3] = bc.r * j; base[i * 3 + 1] = bc.g * j; base[i * 3 + 2] = bc.b * j;
        }
      }
      function update(dt) {
        const d = Math.pow(drag, dt * 60);
        for (let i = 0; i < max; i++) {
          if (life[i] <= 0) continue;
          life[i] -= dt;
          if (life[i] <= 0) {
            pos[i * 3 + 1] = -9999;
            col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0;
            continue;
          }
          vel[i * 3 + 1] -= gravity * dt;
          vel[i * 3] *= d; vel[i * 3 + 1] *= d; vel[i * 3 + 2] *= d;
          pos[i * 3] += vel[i * 3] * dt;
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          const f = life[i] / maxLife[i];
          const fade = f * f;
          col[i * 3] = base[i * 3] * fade;
          col[i * 3 + 1] = base[i * 3 + 1] * fade;
          col[i * 3 + 2] = base[i * 3 + 2] * fade;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
      }
      return { burst, update };
    }

    const bgFx = createSystem({
      max: 2600, size: 0.15, gravity: 0.8, drag: 0.985,
      speedMin: 2.0, speedMax: 3.2, lifeMin: 1.0, lifeMax: 1.6,
      countMin: 90, countMax: 140, flashSize: 0.4
    });
    const fgFx = createSystem({
      max: 900, size: 0.24, gravity: 0.6, drag: 0.985,
      speedMin: 2.4, speedMax: 3.6, lifeMin: 1.2, lifeMax: 1.8,
      countMin: 110, countMax: 160, flashSize: 0.55
    });
    window.__fxBurst = bgFx.burst;
    window.__fxBurstFG = fgFx.burst;

    const clock = new T.Clock();
    let nextBg = 0.5, nextFg = 1.6, fgSide = 1;
    let raf = 0;
    function tick() {
      if (window.__fxGen !== gen) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);

      try {
        syncInstanced(app.camera, app.renderer.domElement.height || window.innerHeight);
        window.__fxSyncCount = (window.__fxSyncCount || 0) + 1;
        window.__fxInstMap = instMap;
      } catch (e) { window.__fxSyncErr = String(e && e.stack || e); }

      glitter.material.opacity = 0.8 + Math.sin(performance.now() * 0.002) * 0.12;
      baseGlow.material.opacity = 0.78 + Math.sin(performance.now() * 0.002) * 0.1;
      starGlow.material.rotation += dt * 0.06;
      const pulse = 1 + Math.sin(performance.now() * 0.003) * 0.04;
      starGlow.scale.set(1.32 * pulse, 1.32 * pulse, 1);

      for (const f of flashes) {
        if (f.life <= 0) continue;
        f.life -= dt;
        const k = 1 - Math.max(0, f.life) / f.max;
        f.sp.scale.setScalar((f.sp.userData.s || 1) * (0.6 + k * 1.7));
        f.sp.material.opacity = (1 - k) * 0.35;
        if (f.life <= 0) f.sp.visible = false;
      }

      nextBg -= dt;
      if (nextBg <= 0) {
        const top = Math.random() < 0.62;
        let x, y, z;
        if (top) { x = (Math.random() - 0.5) * 3.6; y = 4.3 + Math.random() * 1.3; z = -1 + Math.random() * 2.6; }
        else { x = (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 1.2); y = 3.0 + Math.random() * 1.8; z = -1.6 + Math.random() * 2.6; }
        bgFx.burst(x, y, z);
        if (Math.random() < 0.3) setTimeout(() => bgFx.burst(x + (Math.random() - 0.5) * 1.2, y + 0.4, z), 240);
        nextBg = 0.55 + Math.random() * 0.65;
      }

      nextFg -= dt;
      if (nextFg <= 0) {
        fgSide *= -1;
        const x = fgSide * (5.2 + Math.random() * 1.8);
        const y = 1.2 + Math.random() * 1.4;
        const z = 2.8 + Math.random() * 1.0;
        fgFx.burst(x, y, z);
        nextFg = 2.2 + Math.random() * 1.4;
      }

      bgFx.update(dt);
      fgFx.update(dt);
    }
    tick();

    window.__fxRaf = raf;
    window.__fxWorld = world;
    console.log('[fx] v12 ready');
  });
})();

/* ===== 花体灯牌标题：Canvas 沿笔画采样灯泡 ===== */
(function () {
  return; // 2026-12-10 应要求还原普通文字样式，停用灯牌 Canvas
  const LINES = ['Merry', 'Christmas'];
  function render() {
    const host = document.querySelector('.greeting-en');
    if (!host) return;
    const fs0 = window.innerWidth < 760 ? Math.min(56, window.innerWidth * 0.14) : Math.min(96, window.innerWidth * 0.072);
    const avail = window.innerWidth < 760 ? window.innerWidth * 0.88 : Math.min(window.innerWidth * 0.48, 620);
    const measure = document.createElement('canvas').getContext('2d');
    measure.font = '700 ' + fs0 + 'px "Dancing Script", cursive';
    let fs = fs0;
    const widest = Math.max.apply(null, LINES.map(l => measure.measureText(l).width));
    if (widest > avail) fs *= avail / widest;

    const pad = fs * 0.30, lh = fs * 1.04;
    const w = Math.ceil(Math.max.apply(null, LINES.map(l => measure.measureText(l).width)) + pad * 2);
    const h = Math.ceil(lh * LINES.length + pad * 1.1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const canvas = document.createElement('canvas');
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.className = 'bulb-canvas';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // 灯泡光斑精灵
    const S = 64, sprite = document.createElement('canvas');
    sprite.width = sprite.height = S;
    const sx = sprite.getContext('2d');
    const g = sx.createRadialGradient(S/2, S/2, 0, S/2, S/2, S/2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.22, 'rgba(255,250,235,1)');
    g.addColorStop(.42, 'rgba(255,222,158,.95)');
    g.addColorStop(.62, 'rgba(255,196,104,.32)');
    g.addColorStop(.8, 'rgba(255,180,80,.08)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    sx.fillStyle = g; sx.fillRect(0, 0, S, S);

    // 文字蒙版
    const mask = document.createElement('canvas');
    mask.width = w; mask.height = h;
    const mc = mask.getContext('2d');
    mc.font = '700 ' + fs + 'px "Dancing Script", cursive';
    mc.textBaseline = 'alphabetic'; mc.fillStyle = '#fff';
    const ys = LINES.map((l, i) => pad + fs * 0.82 + i * lh);
    LINES.forEach((l, i) => mc.fillText(l, pad, ys[i]));
    const data = mc.getImageData(0, 0, w, h).data;

    // 底层暖光晕
    ctx.save();
    ctx.font = '700 ' + fs + 'px "Dancing Script", cursive';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(255,190,90,.9)';
    ctx.shadowBlur = fs * 0.05;
    ctx.fillStyle = 'rgba(255,214,140,.12)';
    LINES.forEach((l, i) => ctx.fillText(l, pad, ys[i]));
    ctx.restore();

    // 沿网格采样灯泡
    const step = fs * 0.098;
    for (let y = 0; y < h; y += step) {
      const row = Math.round(y / step);
      const off = (row % 2) ? step * 0.5 : 0;
      for (let x = 0; x < w; x += step) {
        const px = Math.min(w - 1, Math.floor(x + off));
        const py = Math.min(h - 1, Math.floor(y));
        if (data[(py * w + px) * 4 + 3] > 120) {
          const jitter = 0.86 + Math.random() * 0.22;
          const size = step * 1.95 * jitter;
          ctx.globalAlpha = 0.9 + Math.random() * 0.1;
          ctx.drawImage(sprite, x + off - size / 2, y - size / 2, size, size);
        }
      }
    }
    ctx.globalAlpha = 1;

    host.textContent = '';
    host.appendChild(canvas);
  }

  let timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(render, 180); }
  function start() {
    if (!document.querySelector('.greeting-en')) return;
    const go = () => { try { render(); } catch (e) {} };
    if (document.fonts && document.fonts.load) {
      document.fonts.load('700 80px "Dancing Script"').then(go).catch(go);
      document.fonts.ready.then(go);
    } else go();
    window.addEventListener('resize', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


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

/* ===== 2026-12-10 背景雪花统一为白色（只处理宽范围环境/飘落雪，不动地面光海与树粒子） ===== */
(function () {
  function apply() {
    try {
      var app = window.__xmasApp;
      var T = window.__xmasTHREE;
      if (!app || !T || !app.scene) return;
      app.scene.traverse(function (o) {
        if (!o.isPoints || !o.material || o.material.type !== 'PointsMaterial') return;
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position) return;
        g.computeBoundingBox();
        var bb = g.boundingBox;
        if (!bb) return;
        var sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
        // 地面光海：扁平且位于 y≈-2.85，跳过；树本体：范围小且为 ShaderMaterial（这里本就不匹配）
        var isFlatGround = sy < 1.6 && o.getWorldPosition(new T.Vector3()).y < -1.5;
        var isWideSnow = (sx > 10 || sz > 10 || sy > 10);
        if (isFlatGround || !isWideSnow) return;
        var m = o.material;
        if (m.vertexColors) m.vertexColors = false;
        if (m.color) m.color.set(0xffffff);
        if (m.opacity != null && m.opacity < 0.3) m.opacity = 0.42;
        m.needsUpdate = true;
      });
    } catch (e) { /* 忽略，下轮重试 */ }
  }
  setInterval(apply, 1200);
  setTimeout(apply, 600);
})();

/* ===== 2026-12-10 挂饰圆球 bauble 统一香槟金（顶点色按亮度映射，保留高光/明暗；暖金自发光） ===== */
(function () {
  var doneAttr = new WeakSet();
  function goldifyColor(attr) {
    if (!attr || doneAttr.has(attr)) return;
    var a = attr.array;
    for (var i = 0; i < a.length; i += 3) {
      var r = a[i], g = a[i + 1], b = a[i + 2];
      var L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // 亮部偏亮香槟金，暗部偏深金，保留球体体积感
      a[i] = Math.min(1.25, L * 1.18);
      a[i + 1] = Math.min(1.08, L * 0.86);
      a[i + 2] = Math.min(0.82, L * 0.52);
    }
    attr.needsUpdate = true;
    doneAttr.add(attr);
  }
  function apply() {
    try {
      var app = window.__xmasApp, T = window.__xmasTHREE;
      if (!app || !T || !app.scene) return;
      app.scene.traverse(function (o) {
        if (!o.isMesh || o.name !== 'bauble') return;
        var g = o.geometry;
        if (g && g.attributes && g.attributes.color) goldifyColor(g.attributes.color);
        var m = o.material;
        if (m) {
          if (m.emissive) {
            m.emissive.setRGB(0.32, 0.19, 0.05);
            m.emissiveIntensity = 0.5;
          }
          if (m.metalness != null) m.metalness = 0.62;
          if (m.roughness != null) m.roughness = 0.28;
          m.needsUpdate = true;
        }
      });
    } catch (e) { /* 下轮重试 */ }
  }
  setInterval(apply, 900);
  setTimeout(apply, 700);
  setTimeout(apply, 2400);
})();
