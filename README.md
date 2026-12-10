# 方块江圣诞 · 手机离线粒子树

把合照挂进一棵会发光的 3D 圣诞树。单指拖动旋转、双指缩放，轻点金色苹果照片球，照片就会放大到眼前；底部一键切换圣诞树、星光云、圣诞花环和爱心。

不用联网、不用装 App，把 HTML 发到手机，用浏览器打开就能玩。

[**下载豆包技能包 ZIP**](https://github.com/Elyn-liu/FKJfans-christmas-tree/raw/main/fkj-christmas-tree-fanpack.zip)（解压后把 `fkj-christmas-tree` 文件夹导入豆包 / Agent） · [在线体验（开启 GitHub Pages 后）](https://elyn-liu.github.io/FKJfans-christmas-tree/)

> 想在电脑上玩**手势互动**：点绿色 `Code → Download ZIP` 下载完整项目（含手势运行库与模型），解压后按下面「在电脑上运行」启动。

![方块江粉丝版粒子圣诞树](docs/preview.jpg)

## 手机上怎么玩

1. 把 `圣诞树-手机离线版.html` 发到手机（微信文件传输助手 / AirDrop / 网盘均可）。
2. 用系统浏览器打开：iPhone 选 Safari，安卓选 Chrome 或系统浏览器。
3. 单指旋转、双指缩放，点击树上的照片苹果查看大图。
4. 想长期使用：浏览器菜单选「添加到主屏幕」，以后像 App 一样点开。

> 微信里直接点开可能是预览模式，右上角选择「用浏览器打开」即可。

## 怎么互动

| 操作 | 效果 |
| --- | --- |
| 单指拖动 / 鼠标拖动 | 旋转圣诞树 |
| 双指捏合 / 滚轮 | 缩放画面 |
| 点击金色苹果照片球 | 放大查看照片，左右切换 |
| 底部四个胶囊按钮 | 切换圣诞树、星光云、圣诞花环、爱心 |
| 左上角「＋ 放入我的照片」 | 从本机选图，照片只在本地读取，不会上传 |

## 放自己的照片

- 最简单：打开页面后点左上角「＋ 放入我的照片」，选择最多 21 张照片即可。
- 想让打开文件就自带照片：把照片配置写进 `src/custom-config.json` 后重新构建。

## 改名字、祝福语和配色

副标题、祝福语、主题色、金苹果、金色挂饰等都可以改。可直接参考：

- [`prompts/提示词合集.md`](prompts/提示词合集.md)：把需求发给 AI 助手即可生成定制版本；
- [`skill/fkj-christmas-tree/`](skill/fkj-christmas-tree/)：可导入豆包 / Agent 的技能包，内含定制说明与离线模板。

## 在电脑上运行（支持手势）

手势识别需要摄像头和本地服务（`localhost`）；直接双击 HTML 时，浏览器可能禁止摄像头。

- **macOS**：双击 `启动圣诞树.command`（首次若被系统拦截，右键 →「打开」）；或在本目录执行：

```bash
python3 start_server.py
# 浏览器会自动打开 http://127.0.0.1:5173
```

- **Windows**：在文件夹地址栏输入 `cmd` 回车，执行 `python start_server.py`；没有 Python 可先安装 Python 3，或用 VS Code 的 Live Server 打开 `index.html`。

打开后点「开启手势」并允许摄像头：张开五指散开星光，握拳聚回圣诞树。鼠标拖动、滚轮缩放、点照片苹果、底部切换形态也都可以用。

> `vendor/mediapipe`（手势运行库）和 `public/models`（手势模型）必须和 HTML 一起保留；只单独下载 HTML 时手势不可用，触摸与鼠标操作不受影响。

## 重新构建

修改 `src/` 下的源码后，在 `src/` 目录执行：

```bash
npm install        # 首次需要，安装 esbuild
npm run build      # 打包并内联，输出仓库根目录 index.html
```

## 目录结构

```
FKJfans-christmas-tree/
├── index.html                    # 单文件离线版（GitHub Pages 入口）
├── 圣诞树-手机离线版.html         # 同文件，中文文件名方便粉丝识别
├── fkj-christmas-tree-fanpack.zip# 豆包技能包（仅 fkj-christmas-tree 技能目录）
├── vendor/mediapipe/             # 手势识别运行库（本地服务需要）
├── public/models/                # 手势模型 hand_landmarker.task
├── hand-worker.bundle.js         # 手势识别 Worker（必须与 HTML 同目录）
├── start_server.py               # 一键本地服务（自动打开浏览器）
├── 启动圣诞树.command            # macOS 双击启动
├── docs/
│   ├── preview.jpg               # 封面截图
│   └── 手机使用教程.md
├── prompts/
│   └── 提示词合集.md
├── skill/fkj-christmas-tree/     # 豆包技能包
└── src/                          # 可编辑源码与构建脚本
```
