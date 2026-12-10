---
name: fkj-christmas-tree
description: 生成、定制并部署可离线打开的 3D 粒子圣诞树网页（手机/电脑）。支持改主副标题与祝福语、照片苹果球、青金配色、挂件圆球、四种形态（圣诞树/星光云/圣诞花环/爱心）、手机触摸与局域网/HTTPS 部署。当用户提到圣诞树、圣诞祝福页、直播间圣诞背景、粉丝祝福 H5、圣诞粒子树、手机离线 HTML、圣诞开源项目部署时使用。
---

# 方块江 · 粒子圣诞树定制技能

一套基于 Three.js 的粒子圣诞树单文件网页，已内联 three.js、字体、样式与全部脚本，**无外网请求**，手机浏览器直接打开即可离线运行。

## 交付物

- `assets/christmas-tree.html`：已构建的单文件离线版（约 1.2MB），可直接发给粉丝。
- 可编辑源码与构建方法见 `references/customization.md`。
- 可直接复制给 AI 的定制提示词见 `references/prompts.md`。

## 最快流程（不改代码）

1. 复制 `assets/christmas-tree.html` 到电脑或手机。
2. 手机：用系统浏览器（Safari/Chrome）打开；单指旋转、双指缩放、点击照片球查看大图。
3. 电脑：双击打开，或用任意静态服务器（`python3 -m http.server`）访问。
4. 想换照片：页面左上角「＋ 放入我的照片」，或改 `custom-config.json` 的 `photos` 后重新构建。

> 摄像头手势（捏合/张掌切换形态）需要 `getUserMedia`，在 `file://` 离线或非 HTTPS 下不可用；手机离线版以触摸操作为准。需要手势时走局域网 HTTP 或 HTTPS 部署。

## 常见定制点

| 需求 | 位置 |
| --- | --- |
| 主标题 / 副标题 / 说明句 | `assemble.py` 的 `new_h1`、`index.src.html` 的 `<p>` |
| 主题色（当前为深蓝） | `christmas.css` 末尾「蓝色主题」块 |
| 树体青绿 + 香槟金螺旋 | `effects.js` 的 `gradeTreeColor` |
| 照片苹果（金边/光晕/果柄） | `apple-patch.js`（`buildApple`） |
| 挂件圆球改金色 | `effects.js` 末尾 `bauble` 金色映射 |
| 形态按钮与文案 | `index.src.html` 的 `.shape-dock`；形态由应用内部驱动 |
| 默认照片 | `custom-config.json` 的 `photos` |
| 手机适配 | `index.src.html` viewport、`christmas.css` 末尾 mobile 块 |

详细字段、构建命令、踩坑记录见 `references/customization.md`。

## 构建

```bash
cd src
node build.mjs        # 打包 app.bundle.js -> dist/app.js
python3 assemble.py   # 内联 CSS/JS/字体/配置，输出单文件 HTML
```

`assemble.py` 内的输出路径按实际项目目录调整。构建后用全新浏览器标签验证（同一标签反复 goto 可能耗尽 WebGL 上下文导致树空白）。

## 验证清单

- 树 / 星光云 / 花环 / 爱心四形态可来回切换，按钮选中态与文案同步。
- 照片苹果金边、光晕、点击弹窗、上一张/下一张/关闭正常。
- 手机窄屏（360–430px）底部胶囊按钮不溢出，设置面板可滚动。
- 控制台无红色报错；`THREE.Clock` 的 deprecation 警告可忽略。

## 开源与署名

本项目基于 `guoshanshan520/guoshanshan520.github.io` 二次开发。原仓库未声明明确开源许可证，发布时必须保留原作者署名与 `NOTICE`，不得声称完全原创；若原作者提出异议应及时下架或补充授权。
