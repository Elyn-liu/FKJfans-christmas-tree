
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
