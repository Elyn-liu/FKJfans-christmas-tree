# 定制与构建参考

## 目录与文件

- `index.src.html`：页面结构（标题、说明、照片弹窗、形态按钮、设置抽屉）。
- `christmas.css`：全部样式；末尾是后续叠加的主题/移动端补丁，覆盖前面的规则。
- `effects.js`：粒子转柔圆、青金地面、烟花、树顶星、配色、苹果、雪花、金色挂件等运行时补丁。
- `apple-patch.js`：照片球 → 金苹果（金边、金属底、光晕、果柄、叶子）。
- `snow-patch.js`：雪花统一白色。
- `app.bundle.js`：原应用混淆产物（形态动画、照片、手势、设置都在这里），一般不改。
- `custom-config.json`：默认配置（主题、初始形态、照片列表）。
- `assemble.py`：把 CSS/JS/字体/配置内联进 `index.src.html`，输出单文件。
- `build.mjs`：用 esbuild 把 `entry.js` 打包成 `dist/app.js`（three 走 vendor alias）。

## 改文案

- 主标题/副标题：`assemble.py` 中 `old_h1` / `new_h1`。当前为
  `Merry Christmas` + `方块江的粉丝们`。
- 说明句：`index.src.html` 中 `<p>所有可爱的人，都能收到圣诞老人偷偷塞的糖。</p>`。
- 品牌名：`index.src.html` 顶部 `.brand` 与 `<title>`。
- 改完必须重新 `python3 assemble.py`，直接改产物 HTML 会在下次构建被覆盖。

## 改配色

- 深蓝 UI 色板：标题 `#d4e0f7`、正文 `#b9c6dc`、强调 `#6ea2ff/#4f86f7`、
  主按钮渐变 `#4f86f7→#2f63d8`、选中态 `rgba(91,147,255,.20)` + 边 `rgba(125,170,255,.6)`。
- 树体青绿 + 香槟金：`effects.js` 的 `gradeTreeColor(r,g,b)`。
  - 暖金（螺旋）：`[L*1.05, L*0.90, L*0.62]`。
  - 冷色（树体）：基色 `(0.38,0.92,0.76)`，高亮向白混合，整体增益 `1.10`。
- 挂件圆球：`effects.js` 末尾 `bauble` 顶点色映射，金属度 `0.62`、粗糙度 `0.28`、
  自发光 `(0.32,0.19,0.05)`、强度 `0.5`。
- 金苹果：`apple-patch.js` 中金属底 `#dbb76d`、自发光 `#c68e37`、
  描边渐变 `#fff8e0→#f6d488→#e0a94a`，光晕为 additive 径向渐变。

## 照片

- 页面左上角「＋ 放入我的照片」可本地选图，不上传。
- 预置照片：`custom-config.json` 的 `photos` 数组；无照片时应用内置 7 张示例图。
- 照片弹窗：`#previous-photo` / `#next-photo` / `#photo-index` / `#close-photo`。
- 照片在 3D 中是 `CircleGeometry`（800×1000 画布），苹果补丁把它换成苹果形
  `ShapeGeometry`，并保留原圆的射线命中与贴图同步。

## 形态

- 底部按钮：`button[data-shape="tree|cloud|ring|heart"]`。
- 形态文案随应用切换（树/星光云/花环/爱心）。
- 运行时全局对象：`window.__xmasApp`（应用实例）、`window.__xmasTHREE`（THREE）。
  浏览器自动化的隔离世界读不到主世界变量，需要注入 `<script src>` 或用 DOM 状态判断。

## 手机与部署

- 单文件已内联 three、字体、样式，无外网请求；发到手机用系统浏览器打开即可。
- 触摸：单指旋转、双指缩放、点照片；`#scene{touch-action:none}`。
- 刘海屏：viewport `viewport-fit=cover` + `env(safe-area-inset-*)`。
- 摄像头手势需要 HTTPS 或 localhost；`file://` 下 `getUserMedia` 不可用。
- 局域网给手机访问：电脑在项目目录运行 `python3 -m http.server 8000`，
  手机访问 `http://电脑局域网IP:8000`（同一 WiFi）。
- 公网部署：把 `index.html` 放到任意静态托管（GitHub Pages / Vercel / Netlify / 对象存储）。

## 构建与排错

```bash
cd src
node build.mjs
python3 assemble.py
```

- 输出路径写死在 `assemble.py` 末尾，迁移目录时同步修改。
- 本地多文件调试：把 `effects.js`、`christmas.css` 复制到静态目录，
  并递增 `index.html` 里的 `?v=` 缓存版本号。
- 同一标签反复 `goto` 可能耗尽 WebGL 上下文导致树空白（UI 正常）；新建标签即可。
- 长时间打开后若按钮/文案响应但 3D 冻结，多为渲染循环异常或 GPU 上下文问题，
  硬刷新（Cmd/Ctrl+Shift+R）或重开标签。
- 内联脚本里不要出现未转义的 `</script>` 字符串。
