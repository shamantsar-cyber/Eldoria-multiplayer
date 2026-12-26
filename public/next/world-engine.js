(() => {
"use strict";
if (!window.Phaser) {
  document.getElementById("toast").textContent = "Не удалось загрузить игровой движок. Обнови страницу.";
  return;
}
const PhaserRef = window.Phaser;
const TILE = 32;
const CHUNK_W = 24;
const CHUNK_H = 16;
const MAX_WORLD_Y = 128;
const SAVE_KEY = "eldoria_world_v3";
const HOTBAR = ["pickaxe", "axe", "sword", "dirt", "stone", "wood", "torch"];
const ITEM_META = {
  pickaxe: { label: "Кирка", icon: "⛏️", kind: "tool" },
  axe: { label: "Топор", icon: "🪓", kind: "tool" },
  sword: { label: "Меч", icon: "⚔️", kind: "tool" },
  dirt: { label: "Земля", icon: "🟫", kind: "block" },
  grass: { label: "Дёрн", icon: "🌱", kind: "block" },
  stone: { label: "Камень", icon: "🪨", kind: "block" },
  sand: { label: "Песок", icon: "🟨", kind: "block" },
  wood: { label: "Древесина", icon: "🪵", kind: "block" },
  leaves: { label: "Листва", icon: "🍃", kind: "block" },
  torch: { label: "Факел", icon: "🔥", kind: "placeable" },
  copper: { label: "Медь", icon: "🟠", kind: "material" },
  iron: { label: "Железо", icon: "⚙️", kind: "material" },
  gold: { label: "Золото", icon: "🟡", kind: "material" },
  crystal: { label: "Кристалл", icon: "💎", kind: "material" }
};
const DEFAULT_INVENTORY = {
  dirt: 24, grass: 0, stone: 12, sand: 0, wood: 12, leaves: 0, torch: 0,
  copper: 0, iron: 0, gold: 0, crystal: 0
};
const $ = id => document.getElementById(id);
const toast = message => {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("visible"), 1900);
};
const tileKey = (x, y) => x + "," + y;
const mix = (a, b, t) => a + (b - a) * t;
const fract = n => n - Math.floor(n);

function hash2(x, y, seed) {
  return fract(Math.sin(x * 127.1 + y * 311.7 + seed * 0.017) * 43758.5453123);
}
function smoothNoise1(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return mix(hash2(i, 0, seed), hash2(i + 1, 0, seed), u);
}
function surfaceHeight(x, seed) {
  const hills = Math.sin(x * 0.018 + seed * 0.01) * 4.5;
  const broad = Math.sin(x * 0.005 + seed * 0.003) * 7;
  const detail = (smoothNoise1(x * 0.075, seed) - 0.5) * 3;
  return Math.max(19, Math.min(43, Math.round(30 + hills + broad + detail)));
}
function biomeAt(x, seed) {
  const band = Math.floor(x / 420);
  const n = hash2(band, 71, seed);
  if (n < 0.18) return "snow";
  if (n < 0.37) return "desert";
  if (n < 0.54) return "forest";
  if (n < 0.72) return "autumn";
  return "meadow";
}
function caveAt(x, y, seed) {
  if (y < surfaceHeight(x, seed) + 9) return false;
  const a = Math.sin(x * 0.105 + Math.sin(y * 0.12 + seed) * 2.3);
  const b = Math.cos(y * 0.18 + Math.cos(x * 0.075 + seed) * 1.8);
  const c = Math.sin((x + y) * 0.047 + seed * 0.2);
  return a + b + c * 0.45 > 1.42;
}
function treeTileAt(x, y, seed) {
  for (let anchor = x - 2; anchor <= x + 2; anchor++) {
    if (hash2(anchor, 19, seed) > 0.978) {
      const biome = biomeAt(anchor, seed);
      if (biome === "desert") continue;
      const groundY = surfaceHeight(anchor, seed);
      const height = 4 + Math.floor(hash2(anchor, 22, seed) * 3);
      const top = groundY - height;
      if (x === anchor && y >= top && y < groundY) return "wood";
      const dx = Math.abs(x - anchor);
      if (dx <= 2 && y >= top - 1 && y <= top + 2 && !(dx === 2 && y === top - 1 && hash2(anchor + dx, y, seed) > 0.5)) return "leaves";
    }
  }
  return null;
}
function generatedTile(x, y, seed) {
  if (y < 0) return null;
  if (y >= MAX_WORLD_Y - 1) return "bedrock";
  const surface = surfaceHeight(x, seed);
  if (y < surface) return treeTileAt(x, y, seed);
  const depth = y - surface;
  if (caveAt(x, y, seed)) return null;
  const biome = biomeAt(x, seed);
  if (depth === 0) return biome === "snow" ? "snow" : biome === "desert" ? "sand" : "grass";
  if (depth < 5) return biome === "desert" ? "sand" : "dirt";
  if (depth < 9) return "stone";
  const oreRoll = hash2(x, y, seed);
  const vein = hash2(Math.floor(x / 3), Math.floor(y / 2), seed + 9);
  if (depth > 18 && oreRoll > 0.991 && vein > 0.42) return "gold";
  if (depth > 12 && oreRoll > 0.978 && vein > 0.36) return "iron";
  if (depth > 10 && oreRoll > 0.955 && vein > 0.31) return "copper";
  if (depth > 30 && oreRoll > 0.997) return "crystal";
  return "stone";
}

class EldoriaWorld extends PhaserRef.Scene {
  constructor() {
    super("EldoriaWorld");
    this.chunks = new Map();
    this.blocks = new Map();
    this.overrides = new Map();
    this.damage = new Map();
    this.inventory = Object.assign({}, DEFAULT_INVENTORY);
    this.seed = Math.floor(Math.random() * 900000000) + 100000000;
    this.selected = "pickaxe";
    this.equipped = "pickaxe";
    this.buildMode = false;
    this.target = { x: 0, y: 0 };
    this.actionHeld = false;
    this.mineClock = 0;
    this.saveClock = 0;
    this.touch = { x: 0, jump: false, up: false };
  }

  create() {
    const saved = this.readSave();
    if (saved) {
      this.seed = saved.seed || this.seed;
      this.inventory = Object.assign({}, DEFAULT_INVENTORY, saved.inventory || {});
      this.overrides = new Map(saved.overrides || []);
      this.selected = saved.selected || this.selected;
      this.equipped = saved.equipped || this.equipped;
    }
    this.makeTextures();
    this.ground = this.physics.add.staticGroup();
    const spawnX = saved && saved.player ? saved.player.x : 0;
    const spawnY = saved && saved.player ? saved.player.y : (surfaceHeight(0, this.seed) - 2) * TILE;
    this.player = this.physics.add.sprite(spawnX, spawnY, "hero-idle-0");
    this.player.setDepth(8).setCollideWorldBounds(false).setDragX(1250).setMaxVelocity(210, 760);
    this.player.body.setSize(17, 26).setOffset(4, 5);
    this.physics.add.collider(this.player, this.ground);
    this.cameras.main.setBackgroundColor("#83b8d4");
    this.cameras.main.setZoom(window.innerWidth < 720 ? 1.12 : 1.35);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.targetMarker = this.add.graphics().setDepth(20);
    this.helpLayer = this.add.graphics().setScrollFactor(0).setDepth(30);
    this.createAnimations();
    this.createControls();
    this.createPointerControls();
    this.refreshChunks(true);
    this.player.play("hero-idle");
    this.renderHotbar();
    this.renderInventory();
    this.updateHud();
    this.scale.on("resize", size => {
      this.cameras.main.setZoom(size.width < 720 ? 1.12 : 1.35);
      this.positionMobileControls();
    });
    this.time.addEvent({ delay: 15000, loop: true, callback: () => this.save(false) });
    $("save-button").onclick = () => this.save(true);
    $("inventory-button").onclick = () => $("inventory-panel").classList.toggle("hidden");
    $("build-button").onclick = () => this.toggleBuildMode();
    $("close-inventory").onclick = () => $("inventory-panel").classList.add("hidden");
    $("new-world-button").onclick = () => this.newWorld();
    this.positionMobileControls();
    if (!saved) toast("Мир создан. Нажми на блок, чтобы выбрать его для добычи.");
    else toast("Мир загружен. Изменения блоков сохранены.");
  }

  readSave() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); }
    catch (_) { return null; }
  }

  makeTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    const palettes = {
      grass: [0x527c42, 0x8cbd62], dirt: [0x76513c, 0x9a7050],
      stone: [0x68757c, 0x9ba4a4], sand: [0xb99c62, 0xe0c783],
      snow: [0xa9c4d0, 0xf0f6f4], wood: [0x70472b, 0xb17a43],
      leaves: [0x2d673e, 0x5e9e54], copper: [0x854f3b, 0xd58a57],
      iron: [0x667d89, 0xb0c4cb], gold: [0x9b7838, 0xf2d26c],
      crystal: [0x386b91, 0x91d9ed], bedrock: [0x262c34, 0x515d69]
    };
    Object.keys(palettes).forEach(name => {
      const colors = palettes[name];
      g.clear();
      g.fillStyle(colors[0], 1);
      g.fillRect(0, 0, TILE, TILE);
      g.fillStyle(colors[1], 0.9);
      for (let i = 0; i < 22; i++) {
        const px = (i * 13 + name.length * 7) % 29;
        const py = (i * 19 + name.length * 3) % 29;
        g.fillRect(px, py, i % 3 === 0 ? 4 : 2, i % 4 === 0 ? 3 : 2);
      }
      g.lineStyle(1, 0x17232a, 0.22);
      g.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);
      if (name === "grass") {
        g.fillStyle(0x83bd62, 1);
        g.fillRect(0, 0, TILE, 5);
        g.fillStyle(0xb1d879, 0.8);
        g.fillRect(4, 1, 5, 2);
        g.fillRect(19, 2, 7, 2);
      }
      if (name === "snow") {
        g.fillStyle(0xf3fbff, 1);
        g.fillRect(0, 0, TILE, 7);
      }
      if (name === "wood") {
        g.fillStyle(0xc18a4e, 0.8);
        g.fillRect(6, 0, 3, TILE);
        g.fillRect(21, 0, 2, TILE);
      }
      if (name === "leaves") {
        g.fillStyle(0x9bd36a, 0.7);
        g.fillRect(5, 5, 7, 4);
        g.fillRect(19, 18, 6, 5);
      }
      if (name === "crystal") {
        g.fillStyle(0xc2f3ff, 0.9);
        g.fillTriangle(16, 4, 23, 16, 16, 28);
        g.fillTriangle(16, 4, 9, 16, 16, 28);
      }
      g.generateTexture("tile-" + name, TILE, TILE);
    });
    this.drawHeroTexture(g, "hero-idle-0", 0);
    this.drawHeroTexture(g, "hero-idle-1", 1);
    this.drawHeroTexture(g, "hero-walk-0", 2);
    this.drawHeroTexture(g, "hero-walk-1", 3);
    this.drawHeroTexture(g, "hero-jump", 4);
    g.destroy();
  }

  drawHeroTexture(g, key, pose) {
    g.clear();
    const px = (x, y, w, h, color) => { g.fillStyle(parseInt(color.slice(1), 16), 1); g.fillRect(x, y, w, h); };
    const legA = pose === 2 ? -2 : pose === 3 ? 2 : 0;
    const legB = -legA;
    const arm = pose === 2 ? 2 : pose === 3 ? -2 : 0;
    // Boots and legs
    px(6 + legA, 24, 6, 6, "#263342");
    px(14 + legB, 24, 6, 6, "#263342");
    px(7 + legA, 21, 5, 5, "#466a99");
    px(14 + legB, 21, 5, 5, "#355987");
    // Body and belt
    px(5, 13, 15, 10, "#263342");
    px(6, 14, 13, 8, "#3c78a0");
    px(6, 19, 13, 3, "#8b653c");
    px(11, 19, 3, 3, "#e7c36f");
    // Arms
    px(2, 14 + arm, 4, 9, "#d2a06f");
    px(19, 14 - arm, 4, 9, "#d2a06f");
    // Head, hair, face
    px(6, 2, 13, 12, "#263342");
    px(7, 3, 11, 10, "#d7a77b");
    px(6, 2, 13, 4, "#70442c");
    px(5, 5, 4, 6, "#70442c");
    px(16, 6, 3, 3, "#70442c");
    px(14, 8, 2, 2, "#17212b");
    px(9, 8, 2, 2, "#17212b");
    if (pose === 4) {
      px(7, 28, 6, 2, "#f4d28a");
      px(15, 28, 6, 2, "#f4d28a");
    }
    g.generateTexture(key, 24, 32);
  }

  createAnimations() {
    this.anims.create({ key: "hero-idle", frames: [{ key: "hero-idle-0" }, { key: "hero-idle-1" }], frameRate: 2, repeat: -1 });
    this.anims.create({ key: "hero-walk", frames: [{ key: "hero-walk-0" }, { key: "hero-walk-1" }], frameRate: 9, repeat: -1 });
    this.anims.create({ key: "hero-jump", frames: [{ key: "hero-jump" }], frameRate: 1, repeat: -1 });
  }

  getBaseTile(x, y) {
    return generatedTile(x, y, this.seed);
  }

  getTile(x, y) {
    const key = tileKey(x, y);
    if (this.overrides.has(key)) return this.overrides.get(key);
    return this.getBaseTile(x, y);
  }

  refreshChunks(force) {
    const pcx = Math.floor(this.player.x / (CHUNK_W * TILE));
    const pcy = Math.floor(this.player.y / (CHUNK_H * TILE));
    if (!force && pcx === this.lastChunkX && pcy === this.lastChunkY) return;
    this.lastChunkX = pcx;
    this.lastChunkY = pcy;
    const wanted = new Set();
    for (let cx = pcx - 2; cx <= pcx + 2; cx++) {
      for (let cy = Math.max(0, pcy - 2); cy <= Math.min(Math.ceil(MAX_WORLD_Y / CHUNK_H), pcy + 2); cy++) {
        const key = cx + ":" + cy;
        wanted.add(key);
        if (!this.chunks.has(key)) this.loadChunk(cx, cy, key);
      }
    }
    for (const [key, chunk] of this.chunks) {
      if (!wanted.has(key)) this.unloadChunk(key, chunk);
    }
  }

  loadChunk(cx, cy, chunkKey) {
    const chunk = { objects: [] };
    const startX = cx * CHUNK_W;
    const startY = cy * CHUNK_H;
    for (let y = startY; y < startY + CHUNK_H; y++) {
      for (let x = startX; x < startX + CHUNK_W; x++) {
        const type = this.getTile(x, y);
        if (!type) continue;
        const block = this.ground.create((x + 0.5) * TILE, (y + 0.5) * TILE, "tile-" + type);
        block.setDepth(type === "leaves" ? 4 : 2);
        block.setData({ worldX: x, worldY: y, type: type });
        this.blocks.set(tileKey(x, y), block);
        chunk.objects.push(block);
      }
    }
    this.chunks.set(chunkKey, chunk);
  }

  unloadChunk(key, chunk) {
    for (const block of chunk.objects) {
      if (!block.active) continue;
      const x = block.getData("worldX");
      const y = block.getData("worldY");
      if (this.blocks.get(tileKey(x, y)) === block) this.blocks.delete(tileKey(x, y));
      block.destroy();
    }
    this.chunks.delete(key);
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: PhaserRef.Input.Keyboard.KeyCodes.A,
      right: PhaserRef.Input.Keyboard.KeyCodes.D,
      jump: PhaserRef.Input.Keyboard.KeyCodes.SPACE,
      action: PhaserRef.Input.Keyboard.KeyCodes.E,
      build: PhaserRef.Input.Keyboard.KeyCodes.B,
      save: PhaserRef.Input.Keyboard.KeyCodes.F5
    });
    this.input.keyboard.on("keydown-B", () => this.toggleBuildMode());
    this.input.keyboard.on("keydown-F5", () => this.save(true));
    this.createJoystick();
    $("action-button").addEventListener("pointerdown", e => {
      e.preventDefault();
      this.actionHeld = true;
      this.mineClock = 280;
      $("action-button").setPointerCapture(e.pointerId);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(eventName => {
      $("action-button").addEventListener(eventName, () => { this.actionHeld = false; });
    });
    $("place-button").addEventListener("click", () => this.placeAtTarget());
  }

  createJoystick() {
    const stick = $("joystick");
    const knob = $("stick-knob");
    let pointerId = null;
    const move = e => {
      if (pointerId !== e.pointerId) return;
      const rect = stick.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy) || 1;
      const scale = Math.min(1, 39 / length);
      this.touch.x = Math.abs(dx) < 7 ? 0 : dx / length * scale;
      const up = dy / length * scale < -0.58;
      if (up && !this.touch.up) this.touch.jump = true;
      this.touch.up = up;
      knob.style.transform = "translate(" + (dx / length * Math.min(39, length)) + "px," + (dy / length * Math.min(39, length)) + "px)";
    };
    stick.addEventListener("pointerdown", e => {
      pointerId = e.pointerId;
      stick.setPointerCapture(pointerId);
      move(e);
    });
    stick.addEventListener("pointermove", move);
    const release = () => {
      pointerId = null;
      this.touch.x = 0;
      this.touch.up = false;
      knob.style.transform = "translate(0,0)";
    };
    stick.addEventListener("pointerup", release);
    stick.addEventListener("pointercancel", release);
  }

  createPointerControls() {
    this.input.on("pointermove", pointer => {
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.setTarget(Math.floor(world.x / TILE), Math.floor(world.y / TILE), false);
    });
    this.input.on("pointerdown", pointer => {
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.setTarget(Math.floor(world.x / TILE), Math.floor(world.y / TILE), true);
      if (pointer.rightButtonDown()) {
        if (this.buildMode) this.placeAtTarget();
        else toast("Включи режим строительства кнопкой B.");
        return;
      }
      if (!pointer.wasTouch) {
        this.actionHeld = true;
        this.mineClock = 280;
      }
    });
    this.input.on("pointerup", () => { this.actionHeld = false; });
    this.input.on("gameout", () => { this.actionHeld = false; });
    this.input.mouse.disableContextMenu();
  }

  setTarget(x, y, clicked) {
    this.target.x = x;
    this.target.y = y;
    this.targetMarker.clear();
    this.targetMarker.lineStyle(2, clicked ? 0xffe5a0 : 0xf4f0da, clicked ? 1 : 0.72);
    this.targetMarker.strokeRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
  }

  targetInReach() {
    const cx = (this.target.x + 0.5) * TILE;
    const cy = (this.target.y + 0.5) * TILE;
    return PhaserRef.Math.Distance.Between(this.player.x, this.player.y, cx, cy) <= TILE * 6.2;
  }

  mineTarget() {
    if (!this.targetInReach()) {
      toast("Подойди ближе к выбранному блоку.");
      this.actionHeld = false;
      return;
    }
    const key = tileKey(this.target.x, this.target.y);
    const block = this.blocks.get(key);
    if (!block || !block.active) return;
    const type = block.getData("type");
    if (type === "bedrock") {
      toast("Коренная порода не разрушается.");
      return;
    }
    const requiredTool = type === "wood" || type === "leaves" ? "axe" : "pickaxe";
    if (this.equipped !== requiredTool) {
      toast(type === "wood" || type === "leaves" ? "Выбери топор." : "Выбери кирку.");
      return;
    }
    const hardness = ({ dirt: 2, grass: 2, sand: 1, leaves: 1, wood: 3, stone: 4, copper: 4, iron: 5, gold: 6, crystal: 7, snow: 1 })[type] || 3;
    const hits = (this.damage.get(key) || 0) + 1;
    this.damage.set(key, hits);
    block.setAlpha(Math.max(0.25, 1 - hits / (hardness + 1) * 0.72));
    if (hits < hardness) {
      $("action-hint").textContent = "Удар " + hits + " / " + hardness + " · " + (ITEM_META[type]?.label || type);
      return;
    }
    this.damage.delete(key);
    this.overrides.set(key, null);
    block.destroy();
    this.blocks.delete(key);
    const drop = type === "grass" ? "dirt" : type === "snow" ? "dirt" : type;
    if (this.inventory[drop] !== undefined) this.inventory[drop] += type === "stone" ? 1 : type === "wood" ? 2 : 1;
    this.renderHotbar();
    this.renderInventory();
    this.updateHud();
    $("action-hint").textContent = "Блок разрушен · добыча добавлена";
  }

  placeAtTarget() {
    if (!this.buildMode) {
      toast("Сначала включи строительство.");
      return;
    }
    if (!this.targetInReach()) {
      toast("Слишком далеко для строительства.");
      return;
    }
    const key = this.selected;
    const meta = ITEM_META[key];
    if (!meta || meta.kind !== "block" || (this.inventory[key] || 0) < 1) {
      toast("Выбери блок на панели быстрого доступа.");
      return;
    }
    const x = this.target.x;
    const y = this.target.y;
    if (this.getTile(x, y)) {
      toast("Это место уже занято.");
      return;
    }
    if (PhaserRef.Math.Distance.Between(this.player.x, this.player.y, (x + 0.5) * TILE, (y + 0.5) * TILE) < TILE * 0.8) {
      toast("Нельзя поставить блок внутри персонажа.");
      return;
    }
    this.inventory[key]--;
    this.overrides.set(tileKey(x, y), key);
    const chunkKey = Math.floor(x / CHUNK_W) + ":" + Math.floor(y / CHUNK_H);
    if (!this.chunks.has(chunkKey)) this.loadChunk(Math.floor(x / CHUNK_W), Math.floor(y / CHUNK_H), chunkKey);
    const block = this.ground.create((x + 0.5) * TILE, (y + 0.5) * TILE, "tile-" + key);
    block.setDepth(2).setData({ worldX: x, worldY: y, type: key });
    this.blocks.set(tileKey(x, y), block);
    this.chunks.get(chunkKey).objects.push(block);
    this.renderHotbar();
    this.renderInventory();
    this.updateHud();
  }

  toggleBuildMode() {
    this.buildMode = !this.buildMode;
    document.body.classList.toggle("build-mode", this.buildMode);
    $("build-button").textContent = this.buildMode ? "Строительство: ВКЛ" : "Строительство";
    $("action-button").textContent = this.buildMode ? "Ставить" : "Добывать";
    $("place-button").classList.toggle("hidden", !this.buildMode);
    toast(this.buildMode ? "Выбери блок и место для установки." : "Режим добычи.");
  }

  renderHotbar() {
    const bar = $("hotbar");
    bar.innerHTML = "";
    HOTBAR.forEach((key, index) => {
      const meta = ITEM_META[key];
      const button = document.createElement("button");
      button.className = "hot-slot" + (this.selected === key ? " selected" : "");
      button.type = "button";
      button.title = meta.label;
      button.innerHTML = '<small>' + (index + 1) + '</small><span>' + meta.icon + '</span><b>' + (meta.kind === "tool" ? "" : (this.inventory[key] || 0)) + '</b>';
      button.addEventListener("click", () => {
        this.selected = key;
        if (meta.kind === "tool") this.equipped = key;
        this.renderHotbar();
        this.updateHud();
      });
      bar.appendChild(button);
    });
  }

  renderInventory() {
    const list = $("inventory-list");
    list.innerHTML = "";
    Object.keys(ITEM_META).forEach(key => {
      const meta = ITEM_META[key];
      const count = this.inventory[key];
      if (count === undefined && meta.kind !== "tool") return;
      const row = document.createElement("div");
      row.className = "inventory-row";
      row.innerHTML = '<span>' + meta.icon + " " + meta.label + '</span><b>' + (meta.kind === "tool" ? (this.equipped === key ? "В руках" : "Инструмент") : (count || 0)) + '</b>';
      list.appendChild(row);
    });
  }

  updateHud() {
    $("world-seed").textContent = "МИР " + String(this.seed).slice(0, 6);
    $("biome-label").textContent = this.biomeName(biomeAt(Math.floor(this.player.x / TILE), this.seed));
    $("tool-label").textContent = ITEM_META[this.equipped].label;
    $("coords-label").textContent = Math.floor(this.player.x / TILE) + " : " + Math.floor(this.player.y / TILE);
  }

  biomeName(id) {
    return ({ forest: "Хвойный лес", meadow: "Зелёные равнины", desert: "Пустыня", snow: "Снежные земли", autumn: "Осенний лес" })[id] || id;
  }

  save(showMessage) {
    try {
      const data = {
        seed: this.seed,
        player: { x: this.player.x, y: this.player.y },
        inventory: this.inventory,
        selected: this.selected,
        equipped: this.equipped,
        overrides: Array.from(this.overrides.entries())
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      if (showMessage) toast("Мир и изменения сохранены.");
    } catch (error) {
      if (showMessage) toast("Не удалось сохранить мир: закончилось место.");
    }
  }

  newWorld() {
    if (!window.confirm("Создать новый мир? Старое сохранение в этом браузере будет заменено.")) return;
    localStorage.removeItem(SAVE_KEY);
    window.location.reload();
  }

  positionMobileControls() {
    const mobile = window.innerWidth < 850 || window.matchMedia("(pointer: coarse)").matches;
    document.body.classList.toggle("touch-device", mobile);
  }

  update(time, delta) {
    const left = this.cursors.left.isDown || this.keys.left.isDown || this.touch.x < -0.18;
    const right = this.cursors.right.isDown || this.keys.right.isDown || this.touch.x > 0.18;
    const jump = PhaserRef.Input.Keyboard.JustDown(this.cursors.up) ||
      PhaserRef.Input.Keyboard.JustDown(this.keys.jump) || this.touch.jump;
    this.touch.jump = false;
    this.player.setVelocityX(left ? -190 : right ? 190 : 0);
    if (left) this.player.setFlipX(true);
    if (right) this.player.setFlipX(false);
    if (jump && this.player.body.blocked.down) this.player.setVelocityY(-440);
    if (!this.player.body.blocked.down) {
      if (this.player.anims.currentAnim?.key !== "hero-jump") this.player.play("hero-jump", true);
    } else if (left || right) {
      if (this.player.anims.currentAnim?.key !== "hero-walk") this.player.play("hero-walk", true);
    } else if (this.player.anims.currentAnim?.key !== "hero-idle") {
      this.player.play("hero-idle", true);
    }

    const mining = this.actionHeld || this.keys.action.isDown;
    if (mining && !this.buildMode) {
      this.mineClock += delta;
      if (this.mineClock >= 280) {
        this.mineClock = 0;
        this.mineTarget();
      }
    } else if (this.actionHeld && this.buildMode) {
      this.mineClock += delta;
      if (this.mineClock >= 360) {
        this.mineClock = 0;
        this.placeAtTarget();
      }
    } else {
      this.mineClock = 0;
    }

    if (this.keys.save.isDown) {
      if (!this.saveKeyDown) this.save(true);
      this.saveKeyDown = true;
    } else this.saveKeyDown = false;

    this.refreshChunks(false);
    this.updateHud();
    this.saveClock += delta;
    if (this.saveClock > 15000) {
      this.saveClock = 0;
      this.save(false);
    }
    if (this.player.y > (MAX_WORLD_Y - 3) * TILE) {
      this.player.setPosition(this.player.x, (surfaceHeight(Math.floor(this.player.x / TILE), this.seed) - 3) * TILE);
      this.player.setVelocity(0, 0);
    }
  }
}

const game = new PhaserRef.Game({
  type: PhaserRef.AUTO,
  parent: "game-root",
  backgroundColor: "#83b8d4",
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: PhaserRef.Scale.RESIZE,
    autoCenter: PhaserRef.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight
  },
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 1120 }, debug: false }
  },
  scene: [EldoriaWorld]
});
window.addEventListener("beforeunload", () => {
  const scene = game.scene.getScene("EldoriaWorld");
  if (scene && scene.scene.isActive()) scene.save(false);
});
})();