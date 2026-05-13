const TS = 40;
const COLS = 20;
const ROWS = 15;
const CW = 800;
const CH = 600;

const D = { U: 0, R: 1, D: 2, L: 3 };
const T = { E: 0, B: 1, S: 2, W: 3, G: 4, BA: 5 };

const DV = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
];

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rectHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function rectsOverlap(r1, r2) {
    return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y;
}

function parseMap(rows) {
    const map = [];
    for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
            const ch = rows[r][c];
            row.push(ch === '0' ? T.E : ch === '1' ? T.B : ch === '2' ? T.S : ch === '3' ? T.W : ch === '4' ? T.G : T.BA);
        }
        map.push(row);
    }
    return map;
}

const LEVELS = [
    {
        mapData: [
            "11111111111111111111",
            "10000000000000000001",
            "10111000000000011101",
            "10100000000000000101",
            "10000000000000000001",
            "10001100000000110001",
            "10000000000000000001",
            "10000000000000000001",
            "10000000000000000001",
            "10001100000000110001",
            "10000000000000000001",
            "10100000000000000101",
            "10111000000000011101",
            "10000000000000000001",
            "11111111111111111111"
        ],
        enemyCount: 3,
        enemySpeed: 1.2
    },
    {
        mapData: [
            "11111111111111111111",
            "10000000000000000001",
            "10222000000000022201",
            "10200000000000000201",
            "10000001100110000001",
            "10000000000000000001",
            "10011000000000011001",
            "10000000000000000001",
            "10011000000000011001",
            "10000000000000000001",
            "10000001100110000001",
            "10200000000000000201",
            "10222000000000022201",
            "10000000000000000001",
            "11111111111111111111"
        ],
        enemyCount: 5,
        enemySpeed: 1.5
    },
    {
        mapData: [
            "11111111111111111111",
            "10000000000000000001",
            "10111000000000011101",
            "10100000033000000101",
            "10000000333300000001",
            "10001100033000110001",
            "10000000000000000001",
            "10000000000000000001",
            "10000000000000000001",
            "10001100033000110001",
            "10000000333300000001",
            "10100000033000000101",
            "10111000000000011101",
            "10000000000000000001",
            "11111111111111111111"
        ],
        enemyCount: 6,
        enemySpeed: 1.5
    },
    {
        mapData: [
            "11111111111111111111",
            "10000000000000000001",
            "10222000044400022201",
            "10200000044400000201",
            "10000001144110000001",
            "10000000000000000001",
            "10011000000000011001",
            "10000000000000000001",
            "10011000000000011001",
            "10000000000000000001",
            "10000001144110000001",
            "10200000044400000201",
            "10222000044400022201",
            "10000000000000000001",
            "11111111111111111111"
        ],
        enemyCount: 8,
        enemySpeed: 1.8
    },
    {
        mapData: [
            "11111111111111111111",
            "10000000000000000001",
            "12221100033000111221",
            "12000100033000100021",
            "10000001144110000001",
            "10000000000000000001",
            "10011200000000211001",
            "10000000333300000001",
            "10011200000000211001",
            "10000000000000000001",
            "10000001144110000001",
            "12000100033000100021",
            "12221100033000111221",
            "10000000000000000001",
            "11111111111111111111"
        ],
        enemyCount: 10,
        enemySpeed: 2
    }
];

class Bullet {
    constructor(x, y, dir, speed, owner) {
        this.x = x;
        this.y = y;
        this.dir = dir;
        this.speed = speed;
        this.owner = owner;
        this.active = true;
        this.r = 3;
    }

    update() {
        const d = DV[this.dir];
        this.x += d.x * this.speed;
        this.y += d.y * this.speed;
        if (this.x < 0 || this.x > CW || this.y < 0 || this.y > CH) {
            this.active = false;
        }
    }

    getHitBox() {
        return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 };
    }

    render(ctx) {
        ctx.fillStyle = this.owner === 'player' ? '#fbbf24' : '#fb923c';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.x - 1, this.y - 1, 1, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Explosion {
    constructor(x, y, size = 35) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.frame = 0;
        this.maxFrames = 25;
        this.active = true;
        this.particles = [];
        const colors = ['#fbbf24', '#f59e0b', '#ef4444', '#dc2626', '#fff'];
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i + Math.random() * 0.5;
            const spd = 1 + Math.random() * 3;
            this.particles.push({
                dx: Math.cos(angle) * spd,
                dy: Math.sin(angle) * spd,
                color: colors[randInt(0, colors.length - 1)],
                size: 2 + Math.random() * 4,
                life: 15 + randInt(0, 10)
            });
        }
    }

    update() {
        this.frame++;
        for (const p of this.particles) {
            p.dx *= 0.95;
            p.dy *= 0.95;
        }
        if (this.frame >= this.maxFrames) this.active = false;
    }

    render(ctx) {
        const progress = this.frame / this.maxFrames;
        const radius = this.size * (0.2 + progress * 0.8) * (1 - progress * 0.5);
        const alpha = 1 - progress;

        ctx.save();
        ctx.globalAlpha = alpha;
        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, radius);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.3, '#fbbf24');
        grad.addColorStop(0.6, '#ef4444');
        grad.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.fill();

        for (const p of this.particles) {
            const px = this.x + p.dx * this.frame;
            const py = this.y + p.dy * this.frame;
            const pa = Math.max(0, 1 - this.frame / p.life);
            ctx.globalAlpha = pa;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, p.size * (1 - this.frame / p.life * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

class Tank {
    constructor(x, y, type, speed) {
        this.x = x;
        this.y = y;
        this.w = 34;
        this.h = 34;
        this.type = type;
        this.dir = D.U;
        this.speed = speed;
        this.lives = type === 'player' ? 3 : 1;
        this.maxLives = this.lives;
        this.shootCd = type === 'player' ? 400 : randInt(1200, 2500);
        this.lastShot = 0;
        this.active = true;
        this.invincible = 0;
        this.flashTimer = 0;
        this.moveTimer = 0;
        this.changeDirTimer = 0;
        this.moveTime = randInt(30, 90);
        this.aiPauseTimer = 0;
    }

    center() {
        return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
    }

    barrelTip() {
        const c = this.center();
        const d = DV[this.dir];
        return { x: c.x + d.x * 20, y: c.y + d.y * 20 };
    }

    hitBox() {
        return { x: this.x + 2, y: this.y + 2, w: this.w - 4, h: this.h - 4 };
    }

    canMoveTo(nx, ny, map, otherTanks) {
        const hb = { x: nx + 2, y: ny + 2, w: this.w - 4, h: this.h - 4 };
        if (nx < 0 || nx + this.w > CW || ny < 0 || ny + this.h > CH) return false;

        const c1 = Math.floor(hb.x / TS), r1 = Math.floor(hb.y / TS);
        const c2 = Math.floor((hb.x + hb.w - 1) / TS), r2 = Math.floor((hb.y + hb.h - 1) / TS);

        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
                const tile = map[r][c];
                if (tile === T.B || tile === T.S || tile === T.W || tile === T.BA) return false;
            }
        }

        for (const t of otherTanks) {
            if (t !== this && t.active) {
                const thb = t.hitBox();
                if (rectsOverlap(hb, thb)) return false;
            }
        }
        return true;
    }

    move(map, otherTanks) {
        const d = DV[this.dir];
        const nx = this.x + d.x * this.speed;
        const ny = this.y + d.y * this.speed;
        if (this.canMoveTo(nx, ny, map, otherTanks)) {
            this.x = nx;
            this.y = ny;
            return true;
        }
        return false;
    }

    shoot(timestamp) {
        if (timestamp - this.lastShot < this.shootCd) return null;
        this.lastShot = timestamp;
        const tip = this.barrelTip();
        const spd = this.type === 'player' ? 5.5 : 4;
        return new Bullet(tip.x, tip.y, this.dir, spd, this.type);
    }

    takeDamage() {
        if (this.invincible > 0) return false;
        this.lives--;
        if (this.lives <= 0) {
            this.active = false;
            return true;
        }
        if (this.type === 'player') {
            this.invincible = 120;
        }
        return false;
    }

    updateAI(map, player, timestamp, allTanks) {
        if (this.aiPauseTimer > 0) { this.aiPauseTimer--; return; }

        this.moveTimer++;
        this.changeDirTimer++;

        if (this.moveTimer >= this.moveTime || !this.move(map, allTanks)) {
            this.moveTimer = 0;
            this.moveTime = randInt(20, 80);

            const choices = [D.U, D.R, D.D, D.L];
            let bestDir = choices[randInt(0, 3)];

            if (player && player.active && Math.random() < 0.3) {
                const pc = player.center();
                const tc = this.center();
                const dx = pc.x - tc.x;
                const dy = pc.y - tc.y;
                if (Math.abs(dx) > Math.abs(dy)) {
                    bestDir = dx > 0 ? D.R : D.L;
                } else {
                    bestDir = dy > 0 ? D.D : D.U;
                }
                if (!this.canMoveTo(this.x + DV[bestDir].x * this.speed, this.y + DV[bestDir].y * this.speed, map, allTanks)) {
                    const valid = choices.filter(d => d !== bestDir && this.canMoveTo(this.x + DV[d].x * this.speed, this.y + DV[d].y * this.speed, map, allTanks));
                    if (valid.length > 0) bestDir = valid[randInt(0, valid.length - 1)];
                }
            } else {
                const valid = choices.filter(d => this.canMoveTo(this.x + DV[d].x * this.speed, this.y + DV[d].y * this.speed, map, allTanks));
                if (valid.length > 0) bestDir = valid[randInt(0, valid.length - 1)];
            }
            this.dir = bestDir;
            this.aiPauseTimer = randInt(3, 10);
        }

        if (Math.random() < 0.025) {
            const b = this.shoot(timestamp);
            if (b) return b;
        }
        return null;
    }

    render(ctx) {
        if (!this.active) return;
        if (this.invincible > 0) {
            this.flashTimer++;
            if (this.flashTimer % 6 < 3) return;
        }

        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const isPlayer = this.type === 'player';
        const bodyColor = isPlayer ? '#4ade80' : '#ef4444';
        const darkColor = isPlayer ? '#16a34a' : '#b91c1c';
        const trackColor = isPlayer ? '#15803d' : '#991b1b';

        ctx.save();

        ctx.fillStyle = trackColor;
        ctx.fillRect(this.x, this.y + 3, 5, this.h - 6);
        ctx.fillRect(this.x + this.w - 5, this.y + 3, 5, this.h - 6);

        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i % 2 === 0 ? trackColor : '#000';
            ctx.fillRect(this.x, this.y + 5 + i * 7, 5, 3);
            ctx.fillRect(this.x + this.w - 5, this.y + 5 + i * 7, 5, 3);
        }

        ctx.fillStyle = bodyColor;
        ctx.fillRect(this.x + 6, this.y + 6, this.w - 12, this.h - 12);
        ctx.strokeStyle = darkColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x + 6, this.y + 6, this.w - 12, this.h - 12);

        ctx.fillStyle = darkColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isPlayer ? '#86efac' : '#fca5a5';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#374151';
        const bl = 13, bw = 4;
        let bx, by, bW, bH;
        switch (this.dir) {
            case D.U: bx = cx - bw / 2; by = cy - bl; bW = bw; bH = bl; break;
            case D.R: bx = cx; by = cy - bw / 2; bW = bl; bH = bw; break;
            case D.D: bx = cx - bw / 2; by = cy; bW = bw; bH = bl; break;
            case D.L: bx = cx - bl; by = cy - bw / 2; bW = bl; bH = bw; break;
        }
        ctx.fillRect(bx, by, bW, bH);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(bx + (bW > bH ? 1 : 0), by + (bH > bW ? 1 : 0), bW - (bW > bH ? 2 : 0), bH - (bH > bW ? 2 : 0));

        if (this.invincible > 0) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 20, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = 'start';
        this.map = [];
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.explosions = [];
        this.score = 0;
        this.level = 1;
        this.maxLevel = LEVELS.length;
        this.enemiesToSpawn = 0;
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 2500;
        this.levelTransitionTimer = 0;
        this.keys = {};
        this.lastTime = 0;
        this.baseDestroyed = false;
        this.animFrame = 0;
        this.waterAnimFrame = 0;

        this.ui = {
            start: document.getElementById('startScreen'),
            gameOver: document.getElementById('gameOverScreen'),
            pause: document.getElementById('pauseScreen'),
            level: document.getElementById('levelScreen'),
            score: document.getElementById('score'),
            levelNum: document.getElementById('level'),
            enemiesLeft: document.getElementById('enemiesLeft'),
            playerLives: document.getElementById('playerLives'),
            finalScore: document.getElementById('finalScore'),
            finalLevel: document.getElementById('finalLevel'),
            levelNumOverlay: document.getElementById('levelNum'),
            gameOverTitle: document.getElementById('gameOverTitle'),
            startBtn: document.getElementById('startBtn'),
            restartBtn: document.getElementById('restartBtn')
        };

        this.setupEvents();
        requestAnimationFrame(t => this.loop(t));
    }

    setupEvents() {
        window.addEventListener('keydown', e => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.code === 'Space') this.keys['space'] = true;
            if (e.key === 'p' || e.key === 'P') {
                if (this.state === 'playing') {
                    this.state = 'paused';
                    this.ui.pause.classList.remove('hidden');
                } else if (this.state === 'paused') {
                    this.state = 'playing';
                    this.ui.pause.classList.add('hidden');
                }
            }
        });
        window.addEventListener('keyup', e => {
            this.keys[e.key.toLowerCase()] = false;
            if (e.code === 'Space') this.keys['space'] = false;
        });
        this.ui.startBtn.addEventListener('click', () => this.startGame());
        this.ui.restartBtn.addEventListener('click', () => this.startGame());
    }

    startGame() {
        this.score = 0;
        this.level = 1;
        this.baseDestroyed = false;
        this.loadLevel(this.level);
        this.state = 'playing';
        this.ui.start.classList.add('hidden');
        this.ui.gameOver.classList.add('hidden');
        this.updateUI();
    }

    loadLevel(lvl) {
        const data = LEVELS[lvl - 1];
        this.map = parseMap(data.mapData);
        this.enemies = [];
        this.bullets = [];
        this.explosions = [];
        this.enemiesToSpawn = data.enemyCount;
        this.enemySpawnTimer = 0;
        this.player = new Tank(6 * TS + 3, 12 * TS + 3, 'player', 2.2);
        this.ui.levelNum.textContent = lvl;
        this.ui.levelNumOverlay.textContent = lvl;
        this.updateUI();
    }

    spawnEnemy() {
        const data = LEVELS[this.level - 1];
        const spawnPoints = [];
        for (let c = 0; c < COLS; c++) {
            if (this.map[1][c] === T.E) spawnPoints.push({ x: c * TS + 3, y: 1 * TS + 3 });
        }
        if (spawnPoints.length === 0) return;
        const pt = spawnPoints[randInt(0, spawnPoints.length - 1)];
        const enemy = new Tank(pt.x, pt.y, 'enemy', data.enemySpeed);
        enemy.dir = D.D;
        this.enemies.push(enemy);
    }

    respawnPlayer() {
        this.player.x = 6 * TS + 3;
        this.player.y = 12 * TS + 3;
        this.player.dir = D.U;
        this.player.invincible = 120;
    }

    update(timestamp) {
        this.animFrame++;
        if (this.animFrame % 20 === 0) this.waterAnimFrame++;

        if (this.state === 'levelTransition') {
            this.levelTransitionTimer--;
            if (this.levelTransitionTimer <= 0) {
                this.loadLevel(this.level);
                this.state = 'playing';
                this.ui.level.classList.add('hidden');
            }
            return;
        }

        if (this.state !== 'playing') return;

        if (this.player && this.player.active) {
            let moved = false;
            if (this.keys['w'] || this.keys['arrowup']) { this.player.dir = D.U; moved = true; }
            else if (this.keys['s'] || this.keys['arrowdown']) { this.player.dir = D.D; moved = true; }
            else if (this.keys['a'] || this.keys['arrowleft']) { this.player.dir = D.L; moved = true; }
            else if (this.keys['d'] || this.keys['arrowright']) { this.player.dir = D.R; moved = true; }

            if (moved) this.player.move(this.map, [...this.enemies, this.player]);

            if (this.keys[' '] || this.keys['space']) {
                const b = this.player.shoot(timestamp);
                if (b) this.bullets.push(b);
            }

            if (this.player.invincible > 0) this.player.invincible--;
        }

        for (const e of this.enemies) {
            if (!e.active) continue;
            const b = e.updateAI(this.map, this.player, timestamp, [...this.enemies, this.player]);
            if (b) this.bullets.push(b);
        }

        for (const b of this.bullets) {
            if (b.active) b.update();
        }

        for (const ex of this.explosions) {
            if (ex.active) ex.update();
        }

        this.bullets = this.bullets.filter(b => b.active);
        this.explosions = this.explosions.filter(e => e.active);
        this.enemies = this.enemies.filter(e => e.active);

        this.checkCollisions();

        if (this.enemiesToSpawn > 0) {
            this.enemySpawnTimer += 16;
            if (this.enemySpawnTimer >= this.enemySpawnInterval) {
                this.enemySpawnTimer = 0;
                this.spawnEnemy();
                this.enemiesToSpawn--;
            }
        }

        if (this.enemies.length === 0 && this.enemiesToSpawn === 0) {
            if (this.level < this.maxLevel) {
                this.level++;
                this.state = 'levelTransition';
                this.levelTransitionTimer = 120;
                this.ui.level.classList.remove('hidden');
                this.ui.levelNumOverlay.textContent = this.level;
            } else {
                this.gameOver(true);
            }
        }

        if (this.baseDestroyed) {
            this.gameOver(false);
        }

        if (this.player && !this.player.active && this.player.lives <= 0) {
            this.gameOver(false);
        }

        this.updateUI();
    }

    checkCollisions() {
        for (const b of this.bullets) {
            if (!b.active) continue;
            const bhb = b.getHitBox();

            const c = Math.floor(b.x / TS);
            const r = Math.floor(b.y / TS);
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                const tile = this.map[r][c];
                if (tile === T.B) {
                    this.map[r][c] = T.E;
                    b.active = false;
                    this.explosions.push(new Explosion(b.x, b.y, 20));
                    continue;
                }
                if (tile === T.S) {
                    b.active = false;
                    this.explosions.push(new Explosion(b.x, b.y, 15));
                    continue;
                }
                if (tile === T.BA) {
                    b.active = false;
                    this.baseDestroyed = true;
                    this.explosions.push(new Explosion(c * TS + TS / 2, r * TS + TS / 2, 50));
                    continue;
                }
            }

            for (const e of this.enemies) {
                if (!e.active) continue;
                if (b.owner === 'enemy') continue;
                if (rectsOverlap(bhb, e.hitBox())) {
                    b.active = false;
                    if (e.takeDamage()) {
                        const c = e.center();
                        this.explosions.push(new Explosion(c.x, c.y, 40));
                        this.score += 100;
                    } else {
                        const c = e.center();
                        this.explosions.push(new Explosion(c.x, c.y, 20));
                    }
                    break;
                }
            }

            if (this.player && this.player.active && b.owner === 'enemy') {
                if (rectsOverlap(bhb, this.player.hitBox())) {
                    b.active = false;
                    if (this.player.takeDamage()) {
                        const c = this.player.center();
                        this.explosions.push(new Explosion(c.x, c.y, 45));
                    } else {
                        const c = this.player.center();
                        this.explosions.push(new Explosion(c.x, c.y, 25));
                        this.respawnPlayer();
                    }
                }
            }
        }

        for (let i = 0; i < this.bullets.length; i++) {
            for (let j = i + 1; j < this.bullets.length; j++) {
                const b1 = this.bullets[i];
                const b2 = this.bullets[j];
                if (!b1.active || !b2.active) continue;
                const dx = b1.x - b2.x;
                const dy = b1.y - b2.y;
                if (dx * dx + dy * dy < 36) {
                    b1.active = false;
                    b2.active = false;
                    this.explosions.push(new Explosion((b1.x + b2.x) / 2, (b1.y + b2.y) / 2, 18));
                }
            }
        }
    }

    gameOver(victory) {
        this.state = victory ? 'victory' : 'gameOver';
        this.ui.gameOverTitle.textContent = victory ? '恭喜通关！' : '游戏结束';
        this.ui.finalScore.textContent = this.score;
        this.ui.finalLevel.textContent = this.level;
        this.ui.gameOver.classList.remove('hidden');
    }

    updateUI() {
        this.ui.score.textContent = this.score;
        this.ui.levelNum.textContent = this.level;
        const remaining = this.enemies.length + this.enemiesToSpawn;
        this.ui.enemiesLeft.textContent = remaining;

        if (this.player) {
            this.ui.playerLives.innerHTML = '';
            for (let i = 0; i < this.player.lives; i++) {
                const icon = document.createElement('div');
                icon.className = 'life-icon';
                this.ui.playerLives.appendChild(icon);
            }
        }
    }

    drawMap() {
        const ctx = this.ctx;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const tile = this.map[r][c];
                const x = c * TS;
                const y = r * TS;

                ctx.fillStyle = '#0f1f2e';
                ctx.fillRect(x, y, TS, TS);
                ctx.strokeStyle = '#1a2f3e';
                ctx.lineWidth = 0.5;
                ctx.strokeRect(x, y, TS, TS);

                switch (tile) {
                    case T.B:
                        ctx.fillStyle = '#8B4513';
                        ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
                        ctx.fillStyle = '#A0522D';
                        ctx.fillRect(x + 3, y + 3, TS - 6, TS - 6);
                        ctx.fillStyle = '#CD853F';
                        for (let i = 0; i < 2; i++) {
                            for (let j = 0; j < 2; j++) {
                                ctx.fillRect(x + 6 + i * 16, y + 6 + j * 16, 12, 12);
                            }
                        }
                        break;
                    case T.S:
                        ctx.fillStyle = '#64748b';
                        ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
                        ctx.fillStyle = '#94a3b8';
                        ctx.fillRect(x + 3, y + 3, TS - 6, TS - 6);
                        ctx.strokeStyle = '#475569';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(x + 6, y + 6, TS - 12, TS - 12);
                        ctx.beginPath();
                        ctx.moveTo(x + 6, y + 6);
                        ctx.lineTo(x + TS - 6, y + TS - 6);
                        ctx.moveTo(x + TS - 6, y + 6);
                        ctx.lineTo(x + 6, y + TS - 6);
                        ctx.stroke();
                        break;
                    case T.W:
                        ctx.fillStyle = '#1e3a5f';
                        ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
                        ctx.fillStyle = '#3b82f6';
                        const off = (this.waterAnimFrame % 3) * 3;
                        ctx.globalAlpha = 0.4;
                        for (let i = 0; i < 3; i++) {
                            ctx.beginPath();
                            ctx.arc(x + 8 + i * 12 + off, y + 20 + Math.sin(this.animFrame * 0.1 + i) * 3, 4, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        ctx.globalAlpha = 1;
                        break;
                    case T.G:
                        ctx.fillStyle = '#0f1f2e';
                        ctx.fillRect(x, y, TS, TS);
                        break;
                    case T.BA:
                        ctx.fillStyle = '#581c87';
                        ctx.fillRect(x + 2, y + 2, TS - 4, TS - 4);
                        ctx.fillStyle = '#7c3aed';
                        ctx.fillRect(x + 6, y + 6, TS - 12, TS - 12);
                        ctx.fillStyle = '#fbbf24';
                        ctx.beginPath();
                        ctx.moveTo(x + TS / 2, y + 8);
                        ctx.lineTo(x + TS - 8, y + TS - 8);
                        ctx.lineTo(x + 8, y + TS - 8);
                        ctx.closePath();
                        ctx.fill();
                        break;
                }
            }
        }
    }

    drawGrass() {
        const ctx = this.ctx;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (this.map[r][c] === T.G) {
                    const x = c * TS;
                    const y = r * TS;
                    ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
                    ctx.fillRect(x, y, TS, TS);
                    ctx.fillStyle = 'rgba(34, 197, 94, 0.5)';
                    for (let i = 0; i < 5; i++) {
                        const px = x + 5 + (i * 7 + r * 3) % 30;
                        const py = y + 5 + ((i * 11 + c * 5) % 30);
                        ctx.fillRect(px, py, 3, 8);
                    }
                }
            }
        }
    }

    render() {
        this.ctx.clearRect(0, 0, CW, CH);

        if (this.state === 'start') {
            this.drawBackground();
            return;
        }

        this.drawMap();

        if (this.player) this.player.render(this.ctx);
        for (const e of this.enemies) e.render(this.ctx);
        for (const b of this.bullets) if (b.active) b.render(this.ctx);
        for (const e of this.explosions) if (e.active) e.render(this.ctx);

        this.drawGrass();
    }

    drawBackground() {
        const ctx = this.ctx;
        ctx.fillStyle = '#0d1b2a';
        ctx.fillRect(0, 0, CW, CH);
        ctx.strokeStyle = '#1a2f3e';
        ctx.lineWidth = 0.5;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                ctx.strokeRect(c * TS, r * TS, TS, TS);
            }
        }
    }

    loop(timestamp) {
        this.update(timestamp);
        this.render();
        requestAnimationFrame(t => this.loop(t));
    }
}

const game = new Game();
