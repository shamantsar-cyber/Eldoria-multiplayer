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
const HOTBAR = ["pickaxe", "axe", "sword", "dirt", "stone", "wood", "torch", null];
const ITEM_META = {
  pickaxe: { label: "Каменная кирка", icon: "⛏️", kind: "tool", toolType: "pickaxe", power: 1 },
  wooden_pickaxe: { label: "Деревянная кирка", icon: "⛏️", kind: "tool", toolType: "pickaxe", power: 1.15 },
  copper_pickaxe: { label: "Медная кирка", icon: "⛏️", kind: "tool", toolType: "pickaxe", power: 2 },
  iron_pickaxe: { label: "Железная кирка", icon: "⛏️", kind: "tool", toolType: "pickaxe", power: 3 },
  axe: { label: "Каменный топор", icon: "🪓", kind: "tool", toolType: "axe", power: 1 },
  wooden_axe: { label: "Деревянный топор", icon: "🪓", kind: "tool", toolType: "axe", power: 1.1 },
  copper_axe: { label: "Медный топор", icon: "🪓", kind: "tool", toolType: "axe", power: 2 },
  iron_axe: { label: "Железный топор", icon: "🪓", kind: "tool", toolType: "axe", power: 3 },
  sword: { label: "Меч", icon: "⚔️", kind: "weapon", damage: 8 },
  wooden_sword: { label: "Деревянный меч", icon: "🗡️", kind: "weapon", damage: 12 },
  copper_sword: { label: "Медный меч", icon: "⚔️", kind: "weapon", damage: 20 },
  iron_sword: { label: "Железный меч", icon: "⚔️", kind: "weapon", damage: 32 },
  dirt: { label: "Земля", icon: "🟫", kind: "block" },
  grass: { label: "Дёрн", icon: "🌱", kind: "block" },
  stone: { label: "Камень", icon: "🪨", kind: "block" },
  dungeon_brick: { label: "Кирпич подземелья", icon: "🧱", kind: "block" },
  sand: { label: "Песок", icon: "🟨", kind: "block" },
  wood: { label: "Древесина", icon: "🪵", kind: "block" },
  leaves: { label: "Листва", icon: "🍃", kind: "block" },
  torch: { label: "Факел", icon: "🔥", kind: "placeable" },
  workbench: { label: "Верстак", icon: "🪚", kind: "placeable" },
  chest: { label: "Сундук", icon: "📦", kind: "placeable" },
  wooden_armor: { label: "Деревянная броня", icon: "🛡️", kind: "armor", defense: 2 },
  copper_armor: { label: "Медная броня", icon: "🛡️", kind: "armor", defense: 5 },
  iron_armor: { label: "Железная броня", icon: "🛡️", kind: "armor", defense: 9 },
  potion: { label: "Зелье", icon: "🧪", kind: "consumable" },
  copper: { label: "Медь", icon: "🟠", kind: "material" },
  iron: { label: "Железо", icon: "⚙️", kind: "material" },
  gold: { label: "Золото", icon: "🟡", kind: "material" },
  crystal: { label: "Кристалл", icon: "💎", kind: "material" }, gel: { label: "Слизь", icon: "🟢", kind: "material" }, bone: { label: "Кость", icon: "🦴", kind: "material" }, wing: { label: "Крыло", icon: "🪽", kind: "material" }, coin: { label: "Монета", icon: "🪙", kind: "material" }, ancient_core: { label: "Древнее ядро", icon: "🔮", kind: "material" }
};
const DEFAULT_INVENTORY = {
  pickaxe: 1, axe: 1, sword: 1, wooden_pickaxe: 0, copper_pickaxe: 0, iron_pickaxe: 0,
  wooden_axe: 0, copper_axe: 0, iron_axe: 0, wooden_sword: 0, copper_sword: 0, iron_sword: 0,
  dirt: 24, grass: 0, stone: 12, dungeon_brick: 0, sand: 0, wood: 12, leaves: 0, torch: 0,
  workbench: 0, chest: 0, wooden_armor: 0, copper_armor: 0, iron_armor: 0, potion: 0,
  copper: 0, iron: 0, gold: 0, crystal: 0, gel: 0, bone: 0, wing: 0, coin: 0, ancient_core: 0
};
const RECIPES = [
  { id: "torch", output: "torch", amount: 4, name: "Факелы ×4", icon: "🔥", cost: { wood: 2 } },
  { id: "workbench", output: "workbench", amount: 1, name: "Верстак", icon: "🪚", cost: { wood: 10 } },
  { id: "wooden_pickaxe", output: "wooden_pickaxe", amount: 1, name: "Деревянная кирка", icon: "⛏️", cost: { wood: 8, stone: 4 } },
  { id: "wooden_axe", output: "wooden_axe", amount: 1, name: "Деревянный топор", icon: "🪓", cost: { wood: 6, stone: 3 } },
  { id: "wooden_sword", output: "wooden_sword", amount: 1, name: "Деревянный меч", icon: "🗡️", cost: { wood: 7 } },
  { id: "wooden_armor", output: "wooden_armor", amount: 1, name: "Деревянная броня", icon: "🛡️", cost: { wood: 18, leaves: 6 } },
  { id: "chest", output: "chest", amount: 1, name: "Сундук", icon: "📦", cost: { wood: 8, iron: 2 }, station: true },
  { id: "copper_pickaxe", output: "copper_pickaxe", amount: 1, name: "Медная кирка", icon: "⛏️", cost: { wood: 8, copper: 10 }, station: true },
  { id: "copper_axe", output: "copper_axe", amount: 1, name: "Медный топор", icon: "🪓", cost: { wood: 6, copper: 8 }, station: true },
  { id: "copper_sword", output: "copper_sword", amount: 1, name: "Медный меч", icon: "⚔️", cost: { wood: 4, copper: 12 }, station: true },
  { id: "copper_armor", output: "copper_armor", amount: 1, name: "Медная броня", icon: "🛡️", cost: { copper: 22, iron: 6 }, station: true },
  { id: "iron_pickaxe", output: "iron_pickaxe", amount: 1, name: "Железная кирка", icon: "⛏️", cost: { wood: 8, iron: 14 }, station: true },
  { id: "iron_axe", output: "iron_axe", amount: 1, name: "Железный топор", icon: "🪓", cost: { wood: 6, iron: 12 }, station: true },
  { id: "iron_sword", output: "iron_sword", amount: 1, name: "Железный меч", icon: "⚔️", cost: { wood: 4, iron: 18 }, station: true },
  { id: "iron_armor", output: "iron_armor", amount: 1, name: "Железная броня", icon: "🛡️", cost: { iron: 28, gold: 4 }, station: true },
  { id: "potion", output: "potion", amount: 1, name: "Зелье восстановления", icon: "🧪", cost: { crystal: 1, gold: 1 } }
];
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
    this.equippedWeapon = "sword";
    this.equippedArmor = null;
    this.hotbar = HOTBAR.slice();
    this.chestContents = new Map();
    this.activeChestKey = null;
    this.dragState = null;
    this.dragMoved = false;
    this.buildMode = false;
    this.target = { x: 0, y: 0 };
    this.actionHeld = false;
    this.mineClock = 0;
    this.saveClock = 0;
    this.touch = { x: 0, jump: false, up: false };
    this.health = 100; this.maxHealth = 100; this.attackClock = 0; this.hurtClock = 0; this.potionClock = 0; this.facing = 1; this.enemies = null; this.enemyEffects = null;
    this.village = null; this.activeNPC = null;
    this.quest = { id: "slime_hunt", status: "available", progress: 0, target: 3 };
    this.defeatedDungeons = new Set();
  }

  create() {
    const saved = this.readSave();
    if (saved) {
      this.seed = saved.seed || this.seed;
      this.inventory = Object.assign({}, DEFAULT_INVENTORY, saved.inventory || {});
      this.overrides = new Map(saved.overrides || []);
      this.selected = saved.selected || this.selected;
      this.equipped = saved.equipped || this.equipped;
      this.equippedWeapon = saved.equippedWeapon || this.equippedWeapon;
      this.equippedArmor = saved.equippedArmor || null;
      this.experience = Number(saved.experience) || 0; this.experienceNext = Number(saved.experienceNext) || 60;
      this.level = Math.max(1, Number(saved.level) || 1);
      this.maxHealth = Math.max(100, Number(saved.maxHealth) || 100); this.health = Math.max(1, Math.min(this.maxHealth, Number(saved.health) || this.maxHealth));
      this.hotbar = Array.isArray(saved.hotbar) ? saved.hotbar.slice(0, 8).map(key => ITEM_META[key] ? key : null) : HOTBAR.slice();
      while (this.hotbar.length < 8) this.hotbar.push(null);
      if (!ITEM_META[this.equipped]) this.equipped = "pickaxe";
      if (!ITEM_META[this.equippedWeapon]) this.equippedWeapon = "sword";
      if (this.equippedArmor && !ITEM_META[this.equippedArmor]) this.equippedArmor = null;
      this.chestContents = new Map(saved.chestContents || []);
      if (saved.quest && saved.quest.id === "slime_hunt") this.quest = Object.assign(this.quest, saved.quest);
      this.defeatedDungeons = new Set(Array.isArray(saved.defeatedDungeons) ? saved.defeatedDungeons : []);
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
    this.createCombatTextures();
    this.createEnemies();
    this.createControls();
    this.createPointerControls();
    this.refreshChunks(true);
    this.refreshVillage(true);
    this.player.play("hero-idle");
    this.renderHealthHud();
    this.renderHotbar();
    this.renderInventory();
    this.updateHud();
    this.scale.on("resize", size => {
      this.cameras.main.setZoom(size.width < 720 ? 1.12 : 1.35);
      this.positionMobileControls();
    });
    this.time.addEvent({ delay: 15000, loop: true, callback: () => this.save(false) });
    $("save-button").onclick = () => this.save(true);
    $("inventory-button").onclick = () => {
      if ($("inventory-panel").classList.contains("hidden")) this.openInventory();
      else $("inventory-panel").classList.add("hidden");
    };
    $("craft-button").onclick = () => {
      this.openInventory();
      this.showInventoryTab("crafting");
    };
    $("build-button").onclick = () => this.toggleBuildMode();
    $("close-inventory").onclick = () => $("inventory-panel").classList.add("hidden");
    $("new-world-button").onclick = () => this.newWorld();
    $("inventory-tab").onclick = () => this.showInventoryTab("inventory");
    $("crafting-tab").onclick = () => this.showInventoryTab("crafting");
    $("close-storage").onclick = () => $("storage-panel").classList.add("hidden");
    $("close-npc").onclick = () => $("npc-panel").classList.add("hidden");
    $("npc-interact").onclick = () => { if (this.activeNPC) this.openNPC(this.activeNPC); };
    $("use-target-button").onclick = () => this.useTargetStructure();
    document.addEventListener("pointermove", e => this.updateItemDrag(e));
    document.addEventListener("pointerup", e => this.finishItemDrag(e));
    document.addEventListener("pointercancel", () => { this.dragState = null; });
    this.positionMobileControls();
    this.renderInventory();
    this.renderHotbar();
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
      crystal: [0x386b91, 0x91d9ed], bedrock: [0x262c34, 0x515d69], dungeon_brick: [0x34364b, 0x77718f],
      torch: [0x77512f, 0xffcb68], workbench: [0x70472b, 0xc79556], chest: [0x784a24, 0xd7a24e]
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
      if (name === "torch") {
        g.fillStyle(0x4c392b, 1); g.fillRect(14, 13, 4, 17);
        g.fillStyle(0xffd36e, 1); g.fillTriangle(16, 1, 23, 13, 9, 13);
        g.fillStyle(0xfff3b0, 0.9); g.fillCircle(16, 9, 3);
      }
      if (name === "workbench") {
        g.fillStyle(0x4b3327, 1); g.fillRect(3, 10, 26, 7);
        g.fillRect(6, 17, 4, 14); g.fillRect(22, 17, 4, 14);
        g.fillStyle(0xe1b779, 1); g.fillRect(6, 11, 20, 3);
      }
      if (name === "chest") {
        g.fillStyle(0x4b3327, 1); g.fillRect(3, 11, 26, 18);
        g.fillStyle(0xc68a40, 1); g.fillRect(3, 7, 26, 9);
        g.fillStyle(0xf3d17e, 1); g.fillRect(14, 12, 4, 9);
      }
      g.generateTexture("tile-" + name, TILE, TILE);
    });
    this.drawHeroTexture(g, "hero-idle-0", 0);
    this.drawHeroTexture(g, "hero-idle-1", 1);
    this.drawHeroTexture(g, "hero-walk-0", 2);
    this.drawHeroTexture(g, "hero-walk-1", 3);
    this.drawHeroTexture(g, "hero-jump", 4);
    g.clear();
    g.fillStyle(0x73bd78,1); g.fillEllipse(16,17,29,23); g.fillStyle(0x20352f,1); g.fillCircle(10,14,3); g.fillCircle(21,14,3); g.fillStyle(0xffffff,1); g.fillCircle(11,13,1); g.fillCircle(22,13,1); g.generateTexture("mob-slime",32,26);
    g.clear();
    g.fillStyle(0x59657d,1); g.fillEllipse(16,14,22,17); g.fillStyle(0x30394d,1); g.fillTriangle(4,14,0,2,12,10); g.fillTriangle(28,14,32,2,20,10); g.fillStyle(0xf0d98b,1); g.fillCircle(12,13,2); g.fillCircle(20,13,2); g.generateTexture("mob-bat",32,24);
    g.clear();
    g.fillStyle(0x6f7c78,1); g.fillRect(8,7,16,17); g.fillStyle(0xc8c4a7,1); g.fillRect(9,0,14,11); g.fillStyle(0x29302f,1); g.fillCircle(13,5,2); g.fillCircle(19,5,2); g.fillStyle(0x9b8b72,1); g.fillRect(5,23,8,5); g.fillRect(19,23,8,5); g.generateTexture("mob-skeleton",32,30);
    g.clear();
    g.fillStyle(0x39334f,1); g.fillEllipse(23,28,44,42); g.fillStyle(0x74628e,1); g.fillRect(11,8,24,34); g.fillStyle(0xb9a0d5,1); g.fillCircle(17,17,4); g.fillCircle(29,17,4); g.fillStyle(0xffd47b,1); g.fillCircle(17,17,2); g.fillCircle(29,17,2); g.fillStyle(0x272337,1); g.fillTriangle(23,0,29,11,17,11); g.generateTexture("mob-dungeon-guardian",46,48);
    g.destroy();
  }

  refreshVillage(force) {
    const villageId = Math.round(this.player.x / (TILE * 480));
    if (!force && this.village && this.village.id === villageId) return;
    if (this.village) {
      this.village.npcs.forEach(npc => npc.destroy());
      this.village.graphics.destroy();
    }
    const centerX = villageId * 480 * TILE;
    const groundY = surfaceHeight(villageId * 480, this.seed) * TILE;
    const graphics = this.add.graphics().setDepth(5);
    graphics.fillStyle(0x293642, 0.95); graphics.fillRect(centerX - 86, groundY - 142, 172, 126);
    graphics.fillStyle(0x8a5c3c, 1); graphics.fillRect(centerX - 76, groundY - 132, 152, 112);
    graphics.fillStyle(0x513a31, 1); graphics.fillTriangle(centerX - 96, groundY - 130, centerX, groundY - 204, centerX + 96, groundY - 130);
    graphics.fillStyle(0xb6d6d2, 1); graphics.fillRect(centerX - 57, groundY - 111, 26, 25); graphics.fillRect(centerX + 31, groundY - 111, 26, 25);
    graphics.lineStyle(3, 0x49352d, 1); graphics.strokeRect(centerX - 57, groundY - 111, 26, 25); graphics.strokeRect(centerX + 31, groundY - 111, 26, 25);
    graphics.fillStyle(0x4b3025, 1); graphics.fillRect(centerX - 12, groundY - 75, 24, 59);
    graphics.fillStyle(0xc68b43, 1); graphics.fillRect(centerX - 3, groundY - 45, 4, 4);
    const merchant = this.physics.add.staticImage(centerX - 43, groundY - 16, "npc-merchant").setDepth(7);
    const guide = this.physics.add.staticImage(centerX + 43, groundY - 16, "npc-guide").setDepth(7);
    merchant.setData({ id: "merchant", name: "Торговец", role: "merchant" });
    guide.setData({ id: "guide", name: "Проводник", role: "guide" });
    this.village = { id: villageId, graphics, npcs: [merchant, guide] };
    this.activeNPC = null;
    $("npc-interact").classList.add("hidden");
  }

  findNearbyNPC() {
    if (!this.village) return null;
    for (const npc of this.village.npcs) {
      if (PhaserRef.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y) < TILE * 3.2) return npc;
    }
    return null;
  }

  openNPC(npc) {
    if (!npc || !npc.active) return;
    const content = $("npc-content");
    $("npc-panel").classList.remove("hidden");
    if (npc.getData("role") === "merchant") {
      content.innerHTML = '<h3>Торговец</h3><p>Монеты: <b>' + (this.inventory.coin || 0) + '</b></p><div class="npc-actions"><button data-buy="potion" data-cost="5">Купить зелье · 5 монет</button><button data-buy="torch" data-cost="2">Купить 4 факела · 2 монеты</button><button data-sell="wood" data-count="5" data-value="2">Продать 5 древесины · +2 монеты</button><button data-sell="copper" data-count="3" data-value="3">Продать 3 меди · +3 монеты</button></div>';
      content.querySelectorAll("[data-buy]").forEach(button => button.onclick = () => this.tradeBuy(button.dataset.buy, Number(button.dataset.cost)));
      content.querySelectorAll("[data-sell]").forEach(button => button.onclick = () => this.tradeSell(button.dataset.sell, Number(button.dataset.count), Number(button.dataset.value)));
    } else {
      const q = this.quest;
      let body = "";
      if (q.status === "available") body = '<p>Победи трёх слизней возле поселения, и я награжу тебя.</p><button data-quest="accept">Принять задание</button>';
      else if (q.status === "active") body = '<p>Победи слизней: <b>' + q.progress + ' / ' + q.target + '</b>.</p><div class="quest-track"><span style="width:' + Math.min(100, q.progress / q.target * 100) + '%"></span></div>';
      else if (q.status === "complete") body = '<p>Задание выполнено! Забери награду.</p><button data-quest="claim">Получить награду</button>';
      else body = '<p>Спасибо за помощь! Новые поручения появятся позже.</p>';
      content.innerHTML = '<h3>Проводник</h3><p>Я слежу за безопасностью поселения.</p>' + body;
      const action = content.querySelector("[data-quest]");
      if (action) action.onclick = () => action.dataset.quest === "accept" ? this.acceptQuest() : this.claimQuest();
    }
  }

  tradeBuy(item, cost) {
    if ((this.inventory.coin || 0) < cost) { toast("Не хватает монет."); return; }
    this.inventory.coin -= cost;
    this.inventory[item] = (this.inventory[item] || 0) + (item === "torch" ? 4 : 1);
    this.renderInventory(); this.renderHotbar(); this.save(false);
    toast("Покупка совершена.");
    const npc = this.village?.npcs.find(n => n.getData("role") === "merchant"); if (npc) this.openNPC(npc);
  }

  tradeSell(item, count, value) {
    if ((this.inventory[item] || 0) < count) { toast("Недостаточно материала для продажи."); return; }
    this.inventory[item] -= count; this.inventory.coin = (this.inventory.coin || 0) + value;
    this.renderInventory(); this.renderHotbar(); this.save(false);
    toast("Материалы проданы.");
    const npc = this.village?.npcs.find(n => n.getData("role") === "merchant"); if (npc) this.openNPC(npc);
  }

  acceptQuest() {
    if (this.quest.status !== "available") return;
    this.quest.status = "active"; this.quest.progress = 0;
    this.save(false); this.openNPC(this.village.npcs.find(n => n.getData("role") === "guide"));
    toast("Задание принято: победи трёх слизней.");
  }

  claimQuest() {
    if (this.quest.status !== "complete") return;
    this.quest.status = "claimed";
    this.inventory.coin = (this.inventory.coin || 0) + 12;
    this.inventory.potion = (this.inventory.potion || 0) + 2;
    this.addExperience(35); this.renderInventory(); this.renderHotbar(); this.save(false);
    this.openNPC(this.village.npcs.find(n => n.getData("role") === "guide"));
    toast("Награда: 12 монет и 2 зелья.");
  }

  recordQuestKill(type) {
    if (type !== "slime" || this.quest.status !== "active") return;
    this.quest.progress = Math.min(this.quest.target, this.quest.progress + 1);
    if (this.quest.progress >= this.quest.target) { this.quest.status = "complete"; toast("Задание выполнено! Вернись к Проводнику."); }
    this.save(false);
  }

  createCombatTextures() {
    this.time.addEvent({delay:8500,loop:true,callback:()=>this.spawnEnemy()});
  }

  dungeonForBand(band) {
    const centerX = band * 700 + 350;
    const surface = surfaceHeight(centerX, this.seed);
    const floorY = Math.min(MAX_WORLD_Y - 8, surface + 42);
    return { id: "dungeon-" + band, band, centerX, surface, left: centerX - 8, right: centerX + 8, top: floorY - 8, floorY };
  }

  dungeonTileAt(x, y) {
    const band = Math.floor(x / 700);
    const d = this.dungeonForBand(band);
    // Narrow natural shaft leading down to the chamber.
    if (x >= d.left - 2 && x < d.left && y > d.surface && y < d.floorY - 2) return null;
    if (x < d.left || x > d.right || y < d.top || y > d.floorY) return undefined;
    const doorway = x === d.left && y >= d.floorY - 3 && y < d.floorY;
    if (doorway) return null;
    if (x === d.left || x === d.right || y === d.top || y === d.floorY) return "dungeon_brick";
    return null;
  }

  checkDungeonBoss() {
    const band = Math.floor(this.player.x / 700);
    const d = this.dungeonForBand(band);
    if (this.defeatedDungeons.has(d.id)) return;
    const near = PhaserRef.Math.Distance.Between(this.player.x / TILE, this.player.y / TILE, d.centerX, d.floorY - 2) < 13;
    if (!near) return;
    const exists = this.enemies.getChildren().some(enemy => enemy.active && enemy.getData("dungeonId") === d.id);
    if (exists) return;
    const boss = this.enemies.create(d.centerX * TILE, (d.floorY - 2) * TILE, "mob-dungeon-guardian");
    boss.setDepth(9).setCollideWorldBounds(false).setBounce(0.02);
    boss.body.setSize(36, 42).setOffset(5, 5);
    boss.setData({ type: "dungeon_boss", dungeonId: d.id, hp: 420, maxHp: 420, damage: 18, speed: 72, xp: 160, drop: "ancient_core", amount: 1, phase: 0 });
    const tag = this.add.text(boss.x, boss.y - 42, "ХРАНИТЕЛЬ ПОДЗЕМЕЛЬЯ", { fontSize: "10px", color: "#f0d8ff", stroke: "#211b32", strokeThickness: 3 }).setOrigin(0.5).setDepth(20);
    boss.setData("tag", tag);
    toast("Ты потревожил Хранителя подземелья!");
  }

  createEnemies() {
    this.enemies=this.physics.add.group({allowGravity:true});
    this.enemyEffects=this.add.graphics().setDepth(18);
    this.physics.add.collider(this.enemies,this.ground);
    this.physics.add.overlap(this.player,this.enemies,(_,enemy)=>this.enemyContact(enemy));
    for(let i=0;i<3;i++) this.spawnEnemy(true);
  }

  spawnEnemy(initial) {
    if(!this.enemies||this.enemies.countActive(true)>=10) return;
    const direction=Math.random()<.5?-1:1;
    const x=this.player.x+direction*PhaserRef.Math.Between(initial?180:300,initial?340:520);
    const surface=surfaceHeight(Math.floor(x/TILE),this.seed);
    const underground=this.player.y/TILE-surface>12;
    const roll=Math.random();
    const type=underground&&roll<.42?"skeleton":roll<.38?"bat":"slime";
    const texture=type==="skeleton"?"mob-skeleton":type==="bat"?"mob-bat":"mob-slime";
    const enemy=this.enemies.create(x,type==="bat"?this.player.y-70:(underground?this.player.y-40:(surface-1)*TILE),texture);
    enemy.setDepth(7).setCollideWorldBounds(false).setBounce(.05);
    enemy.body.setSize(type==="skeleton"?19:25,type==="skeleton"?26:19);
    if(type==="bat"){enemy.body.setAllowGravity(false);enemy.setVelocityY(0);}
    const stats=type==="skeleton"?{hp:58,damage:12,speed:62,xp:24,drop:"bone",amount:2}:type==="bat"?{hp:24,damage:7,speed:82,xp:12,drop:"wing",amount:1}:{hp:32,damage:8,speed:48,xp:14,drop:"gel",amount:2};
    enemy.setData({...stats,type,maxHp:stats.hp,phase:Math.random()*6.28});
  }

  usePotion() {
    if ((this.inventory.potion || 0) < 1) { toast("В инвентаре нет зелий."); return; }
    if (this.health >= this.maxHealth) { toast("Здоровье уже полностью восстановлено."); return; }
    if (this.potionClock > 0) { toast("Зелье ещё восстанавливается."); return; }
    this.inventory.potion--; this.health = Math.min(this.maxHealth, this.health + 45); this.potionClock = 1800;
    this.renderHealthHud(); this.renderHotbar(); this.renderInventory(); this.save(false); toast("Здоровье восстановлено на 45.");
  }

  enemyContact(enemy) {
    if(!enemy?.active||this.hurtClock>0)return;
    this.hurtClock=850;
    const defense=this.equippedArmor?(ITEM_META[this.equippedArmor]?.defense||0):0;
    this.health=Math.max(0,this.health-Math.max(1,enemy.getData("damage")-defense));
    this.player.setTint(0xffa0a0);
    this.time.delayedCall(180,()=>{if(this.player?.active)this.player.clearTint();});
    this.renderHealthHud();
    if(this.health<=0)this.respawnPlayer();
  }

  respawnPlayer() {
    this.health=this.maxHealth;
    this.player.setPosition(0,(surfaceHeight(0,this.seed)-3)*TILE);
    this.player.setVelocity(0,0); this.renderHealthHud();
    toast("Ты вернулся к началу мира. Здоровье восстановлено.");
  }

  renderHealthHud() {
    const fill=$("health-fill"),value=$("health-value");
    if(fill)fill.style.width=(this.health/this.maxHealth*100)+"%";
    if(value)value.textContent=Math.ceil(this.health)+" / "+this.maxHealth;
    const xpValue=$("xp-value"),xpFill=$("xp-fill");
    if(xpValue)xpValue.textContent="Уровень "+(this.level||1)+" · "+(this.experience||0)+" XP";
    if(xpFill)xpFill.style.width=((this.experience||0)/(this.experienceNext||60)*100)+"%";
  }

  updateEnemies(delta) {
    if(!this.enemies)return;
    this.enemyEffects.clear();
    this.enemies.getChildren().forEach(enemy=>{
      if(!enemy.active)return;
      const type=enemy.getData("type"),dx=this.player.x-enemy.x,dy=this.player.y-enemy.y,distance=Math.hypot(dx,dy);
      if(type==="dungeon_boss"){
        enemy.setVelocityX(Math.abs(dx)<520?Math.sign(dx)*enemy.getData("speed"):0);
        if(enemy.body.blocked.down&&Math.abs(dx)<150&&Math.random()<.018) enemy.setVelocityY(-360);
        const tag=enemy.getData("tag"); if(tag?.active) tag.setPosition(enemy.x,enemy.y-43);
      }else if(type==="bat"){
        enemy.setVelocityX(Math.abs(dx)<440?Math.sign(dx)*enemy.getData("speed"):0);
        enemy.setVelocityY(Math.abs(dx)<440?Math.sin(this.time.now*.004+enemy.getData("phase"))*42+Math.sign(dy)*24:0);
      }else if(distance<440){
        enemy.setVelocityX(Math.sign(dx)*enemy.getData("speed"));
        if(enemy.body.blocked.down&&Math.abs(dx)<105&&Math.random()<.012)enemy.setVelocityY(-300);
      }else enemy.setVelocityX(0);
      enemy.setFlipX(dx<0);
      if(distance<420){
        const ratio=Math.max(0,enemy.getData("hp")/enemy.getData("maxHp"));
        const boss=type==="dungeon_boss", width=boss?78:34, top=boss?enemy.y-34:enemy.y-25;
        this.enemyEffects.fillStyle(0x251f24,.88);this.enemyEffects.fillRect(enemy.x-width/2,top,width,boss?7:4);
        this.enemyEffects.fillStyle(boss?0xb58ad8:0xd56b62,1);this.enemyEffects.fillRect(enemy.x-width/2,top,width*ratio,boss?7:4);
      }
    });
  }

  attack() {
    if(this.attackClock>0)return;
    const weapon=ITEM_META[this.equippedWeapon]||ITEM_META.sword;
    const targets=this.enemies.getChildren().filter(e=>e.active&&Math.abs(e.y-this.player.y)<76&&Math.abs(e.x-this.player.x)<92&&Math.sign(e.x-this.player.x||this.facing)===this.facing);
    targets.sort((a,b)=>PhaserRef.Math.Distance.Between(this.player.x,this.player.y,a.x,a.y)-PhaserRef.Math.Distance.Between(this.player.x,this.player.y,b.x,b.y));
    const enemy=targets[0];this.attackClock=360;
    this.enemyEffects.clear();this.enemyEffects.lineStyle(4,0xffe0a0,.9);
    this.enemyEffects.arc(this.player.x+this.facing*15,this.player.y,42,this.facing>0?-1.1:2.05,this.facing>0?1.1:4.25,false);
    this.time.delayedCall(100,()=>this.enemyEffects?.clear());
    if(!enemy){$("action-hint").textContent="Удар мечом · рядом нет противника";return;}
    const hp=enemy.getData("hp")-(weapon.damage||8);enemy.setData("hp",hp);enemy.setTint(0xffd3b1);
    this.time.delayedCall(130,()=>{if(enemy.active)enemy.clearTint();});
    if(hp<=0)this.defeatEnemy(enemy);
  }

  defeatEnemy(enemy) {
    if(!enemy?.active)return;
    const x=enemy.x,y=enemy.y,drop=enemy.getData("drop"),amount=enemy.getData("amount"),xp=enemy.getData("xp");
    const enemyType = enemy.getData("type");
    const dungeonId=enemy.getData("dungeonId");
    const tag=enemy.getData("tag"); if(tag?.active) tag.destroy();
    enemy.destroy();this.inventory[drop]=(this.inventory[drop]||0)+amount;
    if(enemyType==="dungeon_boss"&&dungeonId){this.defeatedDungeons.add(dungeonId);toast("Хранитель побеждён! Древнее ядро твоё.");}
    this.recordQuestKill(enemyType);
    if(Math.random()<.22)this.inventory.coin=(this.inventory.coin||0)+1;
    this.addFloatingLoot(x,y,drop,amount);this.addExperience(xp);
    this.renderHotbar();this.renderInventory();
    if(!$("crafting-view").classList.contains("hidden"))this.renderCrafting();
    this.save(false);toast("Победа! +"+xp+" опыта · "+ITEM_META[drop].label+" ×"+amount);
  }

  addFloatingLoot(x,y,item,amount) {
    const text=this.add.text(x,y-20,(ITEM_META[item]?.icon||"✦")+" +"+amount,{fontSize:"13px",color:"#fff0b5",stroke:"#17232a",strokeThickness:3}).setOrigin(.5).setDepth(24);
    this.tweens.add({targets:text,y:y-54,alpha:0,duration:900,onComplete:()=>text.destroy()});
  }

  addExperience(amount) {
    this.experience=(this.experience||0)+amount;this.experienceNext=this.experienceNext||60;
    while(this.experience>=this.experienceNext){
      this.experience-=this.experienceNext;this.experienceNext=Math.round(this.experienceNext*1.35);
      this.maxHealth+=8;this.health=this.maxHealth;toast("Новый уровень! Максимальное здоровье увеличено.");
    }
    this.renderHealthHud();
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
    const dungeonTile = this.dungeonTileAt(x, y);
    if (dungeonTile !== undefined) return dungeonTile;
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
    this.input.keyboard.on("keydown-F", () => { if (this.activeNPC) this.openNPC(this.activeNPC); });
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
        this.mineClock = 0;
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
    const targetType = this.getTile(x, y);
    const useButton = $("use-target-button");
    useButton.classList.toggle("hidden", targetType !== "chest" && targetType !== "workbench");
    useButton.textContent = targetType === "chest" ? "Открыть сундук" : "Открыть верстак";
  }

  useTargetStructure() {
    if (!this.targetInReach()) { toast("Подойди ближе."); return; }
    const key = tileKey(this.target.x, this.target.y);
    const type = this.getTile(this.target.x, this.target.y);
    if (type === "workbench") {
      $("inventory-panel").classList.remove("hidden");
      this.showInventoryTab("crafting");
      $("crafting-help").textContent = "Верстак рядом: доступны улучшенные рецепты.";
      return;
    }
    if (type === "chest") {
      this.activeChestKey = key;
      this.renderChest();
      $("storage-panel").classList.remove("hidden");
      return;
    }
    toast("Здесь нечего использовать.");
  }

  hasNearbyWorkbench() {
    for (const [key, type] of this.overrides) {
      if (type !== "workbench") continue;
      const [x, y] = key.split(",").map(Number);
      if (PhaserRef.Math.Distance.Between(this.player.x, this.player.y, (x + 0.5) * TILE, (y + 0.5) * TILE) <= TILE * 7) return true;
    }
    return false;
  }

  canCraft(recipe) {
    const enough = Object.entries(recipe.cost).every(([key, amount]) => (this.inventory[key] || 0) >= amount);
    return enough && (!recipe.station || this.hasNearbyWorkbench());
  }

  craft(recipeId) {
    const recipe = RECIPES.find(item => item.id === recipeId);
    if (!recipe) return;
    if (recipe.station && !this.hasNearbyWorkbench()) { toast("Для этого рецепта нужен поставленный рядом верстак."); return; }
    if (!this.canCraft(recipe)) { toast("Недостаточно материалов."); return; }
    Object.entries(recipe.cost).forEach(([key, amount]) => { this.inventory[key] -= amount; });
    this.inventory[recipe.output] = (this.inventory[recipe.output] || 0) + recipe.amount;
    toast("Создано: " + ITEM_META[recipe.output].label);
    this.renderInventory();
    this.renderCrafting();
    this.renderHotbar();
    this.save(false);
  }

  showInventoryTab(tab) {
    const crafting = tab === "crafting";
    $("inventory-view").classList.toggle("hidden", crafting);
    $("crafting-view").classList.toggle("hidden", !crafting);
    $("inventory-tab").classList.toggle("active", !crafting);
    $("crafting-tab").classList.toggle("active", crafting);
    if (crafting) this.renderCrafting();
  }

  selectItem(key) {
    if (!key || !ITEM_META[key]) return;
    const meta = ITEM_META[key];
    if ((meta.kind === "tool" || meta.kind === "weapon" || meta.kind === "armor") && (this.inventory[key] || 0) < 1) {
      toast("Сначала создай этот предмет на верстаке.");
      return;
    }
    this.selected = key;
    if (meta.kind === "tool") this.equipped = key;
    if (meta.kind === "weapon") this.equippedWeapon = key;
    if (meta.kind === "armor") {
      if ((this.inventory[key] || 0) < 1) { toast("Такого предмета нет в инвентаре."); return; }
      this.equippedArmor = key;
    }
    if (meta.kind === "consumable" && key === "potion") this.usePotion();
    this.renderHotbar();
    this.renderInventory();
    this.updateHud();
  }

  renderCrafting() {
    const list = $("crafting-list");
    list.innerHTML = "";
    RECIPES.forEach(recipe => {
      const canCraft = this.canCraft(recipe);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "recipe-card" + (canCraft ? " available" : "");
      const costs = Object.entries(recipe.cost).map(([key, amount]) => (ITEM_META[key]?.icon || "") + " " + amount + " " + (ITEM_META[key]?.label || key) + " · есть " + (this.inventory[key] || 0)).join("  /  ");
      button.innerHTML = '<span class="recipe-icon">' + recipe.icon + '</span><span class="recipe-body"><b>' + recipe.name + '</b><small>' + costs + (recipe.station ? " · нужен верстак" : "") + '</small></span><strong>' + (canCraft ? "Создать" : "Недоступно") + '</strong>';
      button.disabled = !canCraft;
      button.addEventListener("click", () => this.craft(recipe.id));
      list.appendChild(button);
    });
    $("crafting-help").textContent = this.hasNearbyWorkbench() ? "Верстак рядом: доступны улучшенные рецепты." : "Часть рецептов требует поставленный рядом верстак.";
  }

  renderChest() {
    const contents = this.chestContents.get(this.activeChestKey) || {};
    const list = $("storage-list");
    list.innerHTML = "";
    const keys = Object.keys(ITEM_META).filter(key => ITEM_META[key].kind !== "tool" && ITEM_META[key].kind !== "weapon" && ITEM_META[key].kind !== "armor");
    keys.forEach(key => {
      const carried = this.inventory[key] || 0;
      const stored = contents[key] || 0;
      if (!carried && !stored) return;
      const row = document.createElement("div");
      row.className = "storage-row";
      row.innerHTML = '<span>' + ITEM_META[key].icon + " " + ITEM_META[key].label + '<small>У тебя: ' + carried + ' · В сундуке: ' + stored + '</small></span><span><button data-store="' + key + '" ' + (carried < 1 ? "disabled" : "") + '>→</button><button data-take="' + key + '" ' + (stored < 1 ? "disabled" : "") + '>←</button></span>';
      list.appendChild(row);
    });
    if (!list.children.length) list.innerHTML = '<p class="panel-note">Сундук пока пуст. Положи сюда предметы из инвентаря.</p>';
    list.querySelectorAll("[data-store]").forEach(button => button.onclick = () => this.transferChest(button.dataset.store, 1));
    list.querySelectorAll("[data-take]").forEach(button => button.onclick = () => this.transferChest(button.dataset.take, -1));
  }

  transferChest(key, direction) {
    const contents = this.chestContents.get(this.activeChestKey) || {};
    if (direction > 0) {
      if ((this.inventory[key] || 0) < 1) return;
      this.inventory[key]--;
      contents[key] = (contents[key] || 0) + 1;
    } else {
      if ((contents[key] || 0) < 1) return;
      contents[key]--;
      this.inventory[key] = (this.inventory[key] || 0) + 1;
    }
    this.chestContents.set(this.activeChestKey, contents);
    this.renderChest();
    this.renderInventory();
    this.renderHotbar();
    if (!$("crafting-view").classList.contains("hidden")) this.renderCrafting();
    this.save(false);
  }

  beginItemDrag(event, key, source, index) {
    if (event.button !== undefined && event.button !== 0) return;
    this.dragState = { key, source, index, startX: event.clientX, startY: event.clientY, moved: false };
  }

  updateItemDrag(event) {
    if (!this.dragState) return;
    if (Math.hypot(event.clientX - this.dragState.startX, event.clientY - this.dragState.startY) > 9) this.dragState.moved = true;
  }

  finishItemDrag(event) {
    const drag = this.dragState;
    if (!drag) return;
    this.dragState = null;
    this.dragMoved = drag.moved;
    setTimeout(() => { this.dragMoved = false; }, 100);
    if (!drag.moved) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const slot = target && target.closest("[data-hotbar-slot]");
    if (slot) {
      const index = Number(slot.dataset.hotbarSlot);
      const old = this.hotbar[index];
      this.hotbar[index] = drag.key;
      if (drag.source === "hotbar") this.hotbar[drag.index] = old || null;
      this.renderHotbar();
      this.save(false);
      return;
    }
    if (drag.source === "hotbar" && target && target.closest("#inventory-view")) {
      this.hotbar[drag.index] = null;
      this.renderHotbar();
      this.save(false);
    }
  }

  openInventory() {
    $("inventory-panel").classList.remove("hidden");
    this.showInventoryTab("inventory");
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
    const toolMeta = ITEM_META[this.equipped] || ITEM_META.pickaxe;
    if (toolMeta.toolType !== requiredTool) {
      toast(requiredTool === "axe" ? "Для дерева нужен топор." : "Для этого блока нужна кирка.");
      return;
    }
    const hardness = ({ dirt: 2, grass: 2, sand: 1, leaves: 1, wood: 3, stone: 4, copper: 4, iron: 5, gold: 6, crystal: 7, snow: 1, torch: 1, workbench: 4, chest: 4 })[type] || 3;
    const hits = (this.damage.get(key) || 0) + (toolMeta.power || 1);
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
    const drop = type === "grass" || type === "snow" ? "dirt" : type;
    if (type === "chest") {
      const contents = this.chestContents.get(key) || {};
      Object.entries(contents).forEach(([item, amount]) => { this.inventory[item] = (this.inventory[item] || 0) + amount; });
      this.chestContents.delete(key);
    }
    if (this.inventory[drop] !== undefined) this.inventory[drop] += type === "stone" ? 1 : type === "wood" ? 2 : 1;
    this.renderHotbar();
    this.renderInventory();
    if (!$("crafting-view").classList.contains("hidden")) this.renderCrafting();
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
    if (!meta || (meta.kind !== "block" && meta.kind !== "placeable") || (this.inventory[key] || 0) < 1) {
      toast("Выбери блок или предмет строительства на панели.");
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
    if (key === "chest" && !this.chestContents.has(tileKey(x, y))) this.chestContents.set(tileKey(x, y), {});
    const chunkKey = Math.floor(x / CHUNK_W) + ":" + Math.floor(y / CHUNK_H);
    if (!this.chunks.has(chunkKey)) this.loadChunk(Math.floor(x / CHUNK_W), Math.floor(y / CHUNK_H), chunkKey);
    const cellKey = tileKey(x, y);
    let block = this.blocks.get(cellKey);
    if (!block || !block.active) {
      block = this.ground.create((x + 0.5) * TILE, (y + 0.5) * TILE, "tile-" + key);
      block.setDepth(2).setData({ worldX: x, worldY: y, type: key });
      this.blocks.set(cellKey, block);
      this.chunks.get(chunkKey).objects.push(block);
    }
    this.renderHotbar();
    this.renderInventory();
    if (!$("crafting-view").classList.contains("hidden")) this.renderCrafting();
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
    this.hotbar.forEach((key, index) => {
      const meta = key ? ITEM_META[key] : null;
      const button = document.createElement("button");
      button.className = "hot-slot" + (this.selected === key ? " selected" : "");
      button.type = "button";
      button.dataset.hotbarSlot = String(index);
      button.title = meta ? meta.label : "Пустой слот";
      button.innerHTML = '<small>' + (index + 1) + '</small><span>' + (meta ? meta.icon : "＋") + '</span><b>' + (meta ? ((this.inventory[key] || 0) > 0 ? this.inventory[key] : "") : "") + '</b>';
      button.addEventListener("pointerdown", event => { if (key) this.beginItemDrag(event, key, "hotbar", index); });
      button.addEventListener("click", () => { if (key && !this.dragMoved) this.selectItem(key); });
      bar.appendChild(button);
    });
  }

  renderInventory() {
    const list = $("inventory-list");
    list.innerHTML = "";
    Object.keys(ITEM_META).forEach(key => {
      const meta = ITEM_META[key];
      const count = this.inventory[key] || 0;
      if (count <= 0 && this.equipped !== key && this.equippedWeapon !== key && this.equippedArmor !== key) return;
      const row = document.createElement("button");
      row.type = "button";
      row.className = "inventory-item-slot";
      row.dataset.item = key;
      row.innerHTML = '<span class="item-name">' + meta.icon + " " + meta.label + '</span><span class="item-count">' + count + '</span><small>' + this.equipmentLabel(key) + '</small>';
      row.addEventListener("pointerdown", event => this.beginItemDrag(event, key, "inventory", -1));
      row.addEventListener("click", () => { if (!this.dragMoved) this.selectItem(key); });
      list.appendChild(row);
    });
  }

  equipmentLabel(key) {
    if (this.equipped === key) return "Инструмент в руках";
    if (this.equippedWeapon === key) return "Оружие экипировано";
    if (this.equippedArmor === key) return "Броня надета";
    return ITEM_META[key]?.kind === "tool" || ITEM_META[key]?.kind === "weapon" || ITEM_META[key]?.kind === "armor" ? "Нажми, чтобы экипировать" : "Перетащи в быстрый слот";
  }

  updateHud() {
    $("world-seed").textContent = "МИР " + String(this.seed).slice(0, 6);
    $("biome-label").textContent = this.biomeName(biomeAt(Math.floor(this.player.x / TILE), this.seed));
    $("tool-label").textContent = ITEM_META[this.equipped].label;
    $("action-button").textContent=this.buildMode?"Ставить":(ITEM_META[this.selected]?.kind==="weapon"?"Атаковать":"Добывать");
    this.renderHealthHud();
    $("equipment-label").textContent = (this.equippedWeapon && ITEM_META[this.equippedWeapon] ? ITEM_META[this.equippedWeapon].label : "Без оружия") + (this.equippedArmor ? " · " + ITEM_META[this.equippedArmor].label : "");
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
        health:this.health,maxHealth:this.maxHealth,experience:this.experience||0,experienceNext:this.experienceNext||60,level:this.level||1,
        inventory: this.inventory,
        selected: this.selected,
        equipped: this.equipped,
        equippedWeapon: this.equippedWeapon,
        equippedArmor: this.equippedArmor,
        hotbar: this.hotbar,
        chestContents: Array.from(this.chestContents.entries()),
        quest: this.quest,
        defeatedDungeons: Array.from(this.defeatedDungeons),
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
    if(left){this.player.setFlipX(true);this.facing=-1;}
    if(right){this.player.setFlipX(false);this.facing=1;}
    if (jump && this.player.body.blocked.down) this.player.setVelocityY(-440);
    if (!this.player.body.blocked.down) {
      if (this.player.anims.currentAnim?.key !== "hero-jump") this.player.play("hero-jump", true);
    } else if (left || right) {
      if (this.player.anims.currentAnim?.key !== "hero-walk") this.player.play("hero-walk", true);
    } else if (this.player.anims.currentAnim?.key !== "hero-idle") {
      this.player.play("hero-idle", true);
    }

    this.attackClock=Math.max(0,this.attackClock-delta); this.hurtClock=Math.max(0,this.hurtClock-delta); this.potionClock=Math.max(0,this.potionClock-delta);
    const mining=this.actionHeld||this.keys.action.isDown;
    const selectedMeta=ITEM_META[this.selected];
    if(mining&&!this.buildMode&&selectedMeta?.kind==="weapon"){
      this.mineClock+=delta;if(this.mineClock>=360){this.mineClock=0;this.attack();}
    }else if(mining&&!this.buildMode){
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

    this.activeNPC = this.findNearbyNPC();
    $("npc-interact").classList.toggle("hidden", !this.activeNPC);
    if (this.keys.save.isDown) {
      if (!this.saveKeyDown) this.save(true);
      this.saveKeyDown = true;
    } else this.saveKeyDown = false;

    this.checkDungeonBoss();
    this.updateEnemies(delta);
    this.refreshChunks(false);
    this.refreshVillage(false);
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