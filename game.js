// ============================================================
// 坦克大战 - Tank Battle
// 经典 90 年代红白机风格，双人同屏对战
// ============================================================
(function () {
    'use strict';

    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const statusEl = document.getElementById('status');
    const p1HpEl = document.getElementById('p1-hp');
    const p2HpEl = document.getElementById('p2-hp');
    const restartBtn = document.getElementById('restart');

    const TILE = 30;
    const COLS = 20;
    const ROWS = 20;
    const W = COLS * TILE;   // 600
    const H = ROWS * TILE;   // 600
    const EMPTY = 0, BRICK = 1, STEEL = 2;

    // 经典对称地图设计：钢铁外墙 + 砖块掩体 + 出生点开阔
    // 0=空地, 1=砖块(可破坏), 2=钢铁(不可破坏)
    const MAP_TEMPLATE = [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,1,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,1,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,2],
        [2,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,2],
        [2,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,2],
        [2,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,2],
        [2,1,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,1,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ];

    let map;          // 当前地图（会被子弹修改）
    let p1, p2;
    let gameOver = false;
    let frameCount = 0;

    function resetMap() {
        map = MAP_TEMPLATE.map(row => row.slice());
    }

    // ---------- Tank ----------
    class Tank {
        constructor(x, y, bodyColor, turretColor, controls, name) {
            this.x = x; this.y = y;
            this.bodyColor = bodyColor;
            this.turretColor = turretColor;
            this.dir = name === 'P1' ? 'up' : 'down';
            this.speed = 2.2;
            this.hp = 3;
            this.maxHp = 3;
            this.size = TILE - 2;
            this.controls = controls;
            this.name = name;
            this.cooldown = 0;
            this.spawnFlash = 60;  // 出生无敌闪烁
            this.alive = true;
        }

        update() {
            if (!this.alive) return;
            if (this.cooldown > 0) this.cooldown--;
            if (this.spawnFlash > 0) { this.spawnFlash--; return; }

            let dx = 0, dy = 0;
            const c = this.controls;
            if (c.up) { dy = -1; this.dir = 'up'; }
            else if (c.down) { dy = 1; this.dir = 'down'; }
            else if (c.left) { dx = -1; this.dir = 'left'; }
            else if (c.right) { dx = 1; this.dir = 'right'; }

            if (dx !== 0 || dy !== 0) {
                const nx = this.x + dx * this.speed;
                const ny = this.y + dy * this.speed;
                if (this.canMove(nx, ny)) {
                    this.x = nx; this.y = ny;
                }
            }

            if (c.fire && this.cooldown === 0) {
                this.shoot();
                this.cooldown = 22;
            }
        }

        canMove(nx, ny) {
            // 边界
            if (nx < 0 || ny < 0 || nx + this.size > W || ny + this.size > H) return false;
            // 4 角 + 中心检测格子碰撞
            const pts = [
                [nx + 2, ny + 2],
                [nx + this.size - 2, ny + 2],
                [nx + 2, ny + this.size - 2],
                [nx + this.size - 2, ny + this.size - 2]
            ];
            for (const [px, py] of pts) {
                const tx = Math.floor(px / TILE);
                const ty = Math.floor(py / TILE);
                if (map[ty] && map[ty][tx] !== EMPTY) return false;
            }
            // 坦克之间碰撞
            const other = this === p1 ? p2 : p1;
            if (other.alive && this.rectCollide(nx, ny, this.size, this.size, other)) return false;
            return true;
        }

        rectCollide(x, y, w, h, other) {
            return x < other.x + other.size && x + w > other.x &&
                   y < other.y + other.size && y + h > other.y;
        }

        shoot() {
            const b = new Bullet(this);
            bullets.push(b);
        }

        takeDamage() {
            this.hp--;
            this.spawnFlash = 60;   // 1 秒无敌
            if (this.hp <= 0) {
                this.alive = false;
                explosions.push(new Explosion(this.x + this.size / 2, this.y + this.size / 2));
            }
        }

        draw() {
            if (!this.alive) return;
            // 无敌闪烁：每 4 帧跳过 2 帧
            if (this.spawnFlash > 0 && Math.floor(this.spawnFlash / 4) % 2 === 0) return;

            const x = this.x, y = this.y, s = this.size;
            const cx = x + s / 2, cy = y + s / 2;

            // 履带（黑色条）
            ctx.fillStyle = '#222';
            if (this.dir === 'up' || this.dir === 'down') {
                ctx.fillRect(x, y, 4, s);
                ctx.fillRect(x + s - 4, y, 4, s);
            } else {
                ctx.fillRect(x, y, s, 4);
                ctx.fillRect(x, y + s - 4, s, 4);
            }

            // 车身
            ctx.fillStyle = this.bodyColor;
            ctx.fillRect(x + 4, y + 4, s - 8, s - 8);

            // 高光
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x + 5, y + 5, s - 12, 3);

            // 炮塔
            ctx.fillStyle = this.turretColor;
            ctx.beginPath();
            ctx.arc(cx, cy, s / 3.5, 0, Math.PI * 2);
            ctx.fill();

            // 炮管
            ctx.fillStyle = '#111';
            if (this.dir === 'up') {
                ctx.fillRect(cx - 2, y - 10, 4, s / 2 + 6);
            } else if (this.dir === 'down') {
                ctx.fillRect(cx - 2, cy + 4, 4, s / 2 + 6);
            } else if (this.dir === 'left') {
                ctx.fillRect(x - 10, cy - 2, s / 2 + 6, 4);
            } else if (this.dir === 'right') {
                ctx.fillRect(cx + 4, cy - 2, s / 2 + 6, 4);
            }
        }
    }

    // ---------- Bullet ----------
    class Bullet {
        constructor(tank) {
            this.owner = tank;
            this.size = 6;
            const cx = tank.x + tank.size / 2;
            const cy = tank.y + tank.size / 2;
            const s = tank.size;
            if (tank.dir === 'up') { this.x = cx - 3; this.y = tank.y - 6; this.vy = -7; this.vx = 0; }
            else if (tank.dir === 'down') { this.x = cx - 3; this.y = cy + s / 2; this.vy = 7; this.vx = 0; }
            else if (tank.dir === 'left') { this.x = tank.x - 6; this.y = cy - 3; this.vx = -7; this.vy = 0; }
            else { this.x = cx + s / 2; this.y = cy - 3; this.vx = 7; this.vy = 0; }
            this.alive = true;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;
            if (this.x < -10 || this.y < -10 || this.x > W + 10 || this.y > H + 10) {
                this.alive = false; return;
            }
            // 墙体碰撞
            const cx = this.x + this.size / 2;
            const cy = this.y + this.size / 2;
            const tx = Math.floor(cx / TILE);
            const ty = Math.floor(cy / TILE);
            if (map[ty] && map[ty][tx] === BRICK) {
                map[ty][tx] = EMPTY;
                particles.push(new Spark(cx, cy, '#a04020'));
                this.alive = false; return;
            }
            if (map[ty] && map[ty][tx] === STEEL) {
                particles.push(new Spark(cx, cy, '#fff'));
                this.alive = false; return;
            }
            // 击中对方坦克
            const target = this.owner === p1 ? p2 : p1;
            if (target.alive && target.spawnFlash === 0 &&
                this.x < target.x + target.size && this.x + this.size > target.x &&
                this.y < target.y + target.size && this.y + this.size > target.y) {
                target.takeDamage();
                this.alive = false;
            }
        }

        draw() {
            // 子弹：白底黄芯
            ctx.fillStyle = '#fff';
            ctx.fillRect(this.x, this.y, this.size, this.size);
            ctx.fillStyle = '#ff0';
            ctx.fillRect(this.x + 1, this.y + 1, this.size - 2, this.size - 2);
        }
    }

    // ---------- Effects ----------
    class Explosion {
        constructor(cx, cy) {
            this.x = cx; this.y = cy;
            this.radius = 4;
            this.maxRadius = 36;
            this.life = 30;
        }
        update() { this.life--; this.radius += 1.5; }
        get alive() { return this.life > 0; }
        draw() {
            const a = this.life / 30;
            ctx.fillStyle = `rgba(255, ${100 + Math.random() * 100}, 0, ${a})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255, 255, 200, ${a})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    class Spark {
        constructor(x, y, color) {
            this.x = x; this.y = y;
            this.color = color;
            this.life = 12;
            this.vx = (Math.random() - 0.5) * 3;
            this.vy = (Math.random() - 0.5) * 3;
        }
        update() { this.x += this.vx; this.y += this.vy; this.life--; }
        get alive() { return this.life > 0; }
        draw() {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, 3, 3);
        }
    }

    // ---------- Game State ----------
    const bullets = [];
    const explosions = [];
    const particles = [];

    const p1Controls = { up: false, down: false, left: false, right: false, fire: false };
    const p2Controls = { up: false, down: false, left: false, right: false, fire: false };

    function initTanks() {
        p1 = new Tank(30, 510, '#ffd700', '#a07000', p1Controls, 'P1');
        p2 = new Tank(540, 30, '#d0d0d0', '#606060', p2Controls, 'P2');
    }

    // ---------- Input ----------
    const keys = Object.create(null);
    window.addEventListener('keydown', e => {
        const k = e.key;
        // 阻止方向键和空格滚动页面
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
        keys[k.toLowerCase()] = true;
        keys[k] = true;
    });
    window.addEventListener('keyup', e => {
        const k = e.key;
        keys[k.toLowerCase()] = false;
        keys[k] = false;
    });

    function syncControls() {
        p1Controls.up    = !!keys['w'];
        p1Controls.down  = !!keys['s'];
        p1Controls.left  = !!keys['a'];
        p1Controls.right = !!keys['d'];
        p1Controls.fire  = !!(keys['f'] || keys[' ']);

        p2Controls.up    = !!keys['ArrowUp'];
        p2Controls.down  = !!keys['ArrowDown'];
        p2Controls.left  = !!keys['ArrowLeft'];
        p2Controls.right = !!keys['ArrowRight'];
        p2Controls.fire  = !!keys['Enter'];
    }

    // ---------- Render ----------
    function drawMap() {
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                const t = map[y][x];
                const px = x * TILE, py = y * TILE;
                if (t === BRICK) {
                    // 砖块：橙色 + 砖缝
                    ctx.fillStyle = '#b85a30';
                    ctx.fillRect(px, py, TILE, TILE);
                    ctx.fillStyle = '#5a2410';
                    ctx.fillRect(px, py, TILE, 2);
                    ctx.fillRect(px, py + TILE / 2 - 1, TILE, 2);
                    ctx.fillRect(px, py, 2, TILE);
                    ctx.fillRect(px + TILE / 2 - 1, py, 2, TILE);
                } else if (t === STEEL) {
                    // 钢铁：灰色 + 高光
                    ctx.fillStyle = '#a0a0a0';
                    ctx.fillRect(px, py, TILE, TILE);
                    ctx.fillStyle = '#505050';
                    ctx.fillRect(px, py, TILE, 2);
                    ctx.fillRect(px, py, 2, TILE);
                    ctx.fillStyle = '#d0d0d0';
                    ctx.fillRect(px + 2, py + 2, 4, 4);
                } else {
                    // 草地：深绿 + 装饰小点
                    ctx.fillStyle = '#1f3a15';
                    ctx.fillRect(px, py, TILE, TILE);
                    if ((x * 7 + y * 13) % 5 === 0) {
                        ctx.fillStyle = '#2d5424';
                        ctx.fillRect(px + 6, py + 6, 3, 3);
                    }
                }
            }
        }
    }

    function drawHUD() {
        if (gameOver) return;
        if (p2 && !p2.alive) {
            statusEl.textContent = '🎉 玩家 1 胜利！';
            statusEl.style.color = '#ffd700';
            gameOver = true;
        } else if (p1 && !p1.alive) {
            statusEl.textContent = '🎉 玩家 2 胜利！';
            statusEl.style.color = '#c0c0c0';
            gameOver = true;
        } else {
            statusEl.textContent = '🔥 战斗中…';
            statusEl.style.color = '#ff4444';
        }
    }

    function renderHearts() {
        const draw = (el, n) => {
            el.innerHTML = '';
            for (let i = 0; i < 3; i++) {
                const h = document.createElement('div');
                h.className = 'heart' + (i >= n ? ' lost' : '');
                el.appendChild(h);
            }
        };
        draw(p1HpEl, p1.hp);
        draw(p2HpEl, p2.hp);
    }

    // ---------- Main Loop ----------
    let lastTime = 0;
    function loop(t) {
        if (!lastTime) lastTime = t;
        const delta = Math.min(t - lastTime, 50);
        lastTime = t;
        frameCount++;

        if (!gameOver) {
            syncControls();
            p1.update();
            p2.update();
            for (let i = bullets.length - 1; i >= 0; i--) {
                bullets[i].update();
                if (!bullets[i].alive) bullets.splice(i, 1);
            }
        }
        for (let i = explosions.length - 1; i >= 0; i--) {
            explosions[i].update();
            if (!explosions[i].alive) explosions.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update();
            if (!particles[i].alive) particles.splice(i, 1);
        }

        // 渲染
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        drawMap();
        if (p1) p1.draw();
        if (p2) p2.draw();
        for (const b of bullets) b.draw();
        for (const e of explosions) e.draw();
        for (const p of particles) p.draw();

        drawHUD();
        renderHearts();

        requestAnimationFrame(loop);
    }

    function start() {
        resetMap();
        bullets.length = 0;
        explosions.length = 0;
        particles.length = 0;
        initTanks();
        gameOver = false;
        lastTime = 0;
        statusEl.textContent = '🔥 战斗开始！';
        statusEl.style.color = '#ff4444';
    }

    restartBtn.addEventListener('click', start);

    // 启动
    start();
    requestAnimationFrame(loop);
})();
