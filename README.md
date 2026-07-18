# 🪖 坦克大战 (Tank Battle)

经典 90 年代红白机风格的双人同屏坦克大战游戏，**纯 HTML5 + Canvas + 原生 JavaScript** 实现，零依赖、零打包、双击即玩。

![Tank Battle](https://img.shields.io/badge/HTML5-orange) ![Tank Battle](https://img.shields.io/badge/Canvas-yellow) ![Tank Battle](https://img.shields.io/badge/JavaScript-ES6+-blue) ![Tank Battle](https://img.shields.io/badge/依赖-0-green)

## ✨ 特色

- 🎮 **双人对战**：同一台电脑，两位玩家用键盘对战
- 🧱 **可破坏地图**：砖墙可被子弹击毁，钢墙不可破坏
- 💖 **生命系统**：每辆坦克 3 滴血，被击中后短暂无敌闪烁
- 💥 **粒子特效**：子弹火花、坦克爆炸、砖块碎屑
- 📱 **响应式设计**：支持手机/平板/桌面浏览器
- 🚀 **零依赖**：不需要 Node.js、不需要任何包管理器

## 🎮 玩法

| 玩家 | 移动 | 射击 |
|------|------|------|
| **玩家 1**（黄色） | `W` `A` `S` `D` | `F` 或 `Space` |
| **玩家 2**（灰色） | `↑` `←` `↓` `→` | `Enter` |

**获胜条件**：先把对方 3 滴血打光的玩家获胜。

## 🚀 运行方式

### 方法 1：双击打开
直接双击 `index.html`，在浏览器中即可开始游戏。

### 方法 2：本地服务器（推荐，避免某些浏览器限制）
```bash
# 进入项目目录
cd tank-battle

# Python 3
python -m http.server 8080

# Node.js (npx)
npx serve .

# PHP
php -S localhost:8080
```
然后在浏览器访问 `http://localhost:8080`。

## 📂 项目结构

```
tank-battle/
├── index.html      # 游戏页面
├── style.css       # 视觉样式
├── game.js         # 游戏核心逻辑
├── README.md       # 本文件
└── LICENSE         # MIT 协议
```

## 🗺️ 地图说明

- **橙色砖墙**：可被子弹击毁，提供掩体
- **灰色钢墙**：不可破坏，形成障碍
- **深绿草地**：坦克和子弹可自由通过的平地

地图为对称设计，两位玩家初始位置在左下和右上角，公平对等。

## 🛠️ 技术实现

- **HTML5 Canvas** 2D 渲染
- **requestAnimationFrame** 60 FPS 游戏循环
- **AABB 碰撞检测**（坦克-坦克、子弹-墙体、子弹-坦克）
- **粒子系统**（爆炸、火花）
- **状态机**（出生无敌闪烁）

## 📜 协议

[MIT License](LICENSE) - 自由使用、修改、分发。

## 🙏 致谢

灵感来自 1985 年 Namco 的经典游戏《Battle City》（坦克大战）。
