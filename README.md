# 方块江粉丝版 · 3D 粒子圣诞树

一个**单文件、可离线打开**的圣诞粒子网页：手机 / 电脑浏览器直接运行，支持触摸旋转、点击照片、四种形态切换（圣诞树 / 星光云 / 圣诞花环 / 爱心）。

> 本项目由「方块江」在原开源项目基础上二次开发，仅供学习交流与粉丝分享。

## 在线体验

把 `index.html` 放到任意静态托管（GitHub Pages / Vercel / Netlify / 对象存储）即可获得网址，手机扫码打开。

GitHub Pages 开启方式：仓库 **Settings → Pages → Source 选 `main` 分支 / 根目录**，保存后得到：

```
https://<你的用户名>.github.io/FKJfans-christmas-tree/
```

## 快速开始

### 手机（离线）

1. 把 `圣诞树-手机离线版.html` 发到手机（微信文件传输助手 / AirDrop / 网盘均可）。
2. 用系统浏览器打开：
   - iPhone：右上角「···」→「用 Safari 打开」；
   - 安卓：选择 Chrome / 系统浏览器。
3. 单指旋转、双指缩放，点击树上的照片苹果查看大图。
4. 想长期使用：浏览器菜单选「添加到主屏幕」，像 App 一样点开。

> 摄像头手势（捏合、张掌切换形态）需要 HTTPS 或 localhost，离线 `file://` 下不可用；手机离线版以触摸操作为准。

### 电脑

- 直接双击 `index.html` 用浏览器打开；或
- 在本目录运行 `python3 -m http.server 8000`，访问 `http://localhost:8000`。

## 自定义

- 改副标题 / 祝福语 / 说明句：编辑 `src/assemble.py` 与 `src/index.src.html` 后重新构建。
- 换照片：页面左上角「＋ 放入我的照片」，或修改 `src/custom-config.json`。
- 改配色、金苹果、挂件圆球：见 `src/effects.js`、`src/apple-patch.js`、`src/christmas.css`。
- 详细字段与构建命令：[`skill/fkj-christmas-tree/references/customization.md`](skill/fkj-christmas-tree/references/customization.md)。

### 重新构建

```bash
cd src
node build.mjs
python3 assemble.py
```

## 豆包技能包

`skill/fkj-christmas-tree/` 是可导入豆包 / Agent 的技能包，包含：

- `SKILL.md`：触发场景与定制流程；
- `assets/christmas-tree.html`：可直接复用的离线模板；
- `references/customization.md`：字段、构建与排错；
- `references/prompts.md`：粉丝可直接复制的定制提示词。

导入方式：把 `fkj-christmas-tree` 文件夹放到豆包技能目录（`workspace/.user_skills/`），或在技能管理中导入。

## 目录结构

```
FKJfans-christmas-tree/
├── index.html                    # 单文件离线版（GitHub Pages 入口）
├── 圣诞树-手机离线版.html         # 同文件，中文文件名方便粉丝识别
├── README.md
├── NOTICE.md                     # 原项目署名与授权说明
├── docs/
│   ├── 手机使用教程.md
│   └── 分享文案.md
├── prompts/
│   └── 提示词合集.md
├── skill/fkj-christmas-tree/     # 豆包技能包
└── src/                          # 可编辑源码与构建脚本
```

## 开源与署名

- 原项目：[`guoshanshan520/guoshanshan520.github.io`](https://github.com/guoshanshan520/guoshanshan520.github.io)。
- 原仓库未附带明确的开源许可证，本仓库保留原作者署名（见 [NOTICE.md](NOTICE.md)），不声称完全原创。
- 若原作者认为本仓库不合适，可联系下架；本项目不包含任何第三方付费素材。
