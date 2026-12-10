#!/bin/bash
cd "$(dirname "$0")"
echo "正在启动方块江圣诞树… 浏览器会自动打开，关闭此窗口即停止服务。"
python3 start_server.py
