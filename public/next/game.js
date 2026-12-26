(() => {
  "use strict";
  if (!window.Phaser) return;

  const TILE = 32;
  const WORLD_W = 240;
  const WORLD_H = 72;
  const SAVE_KEY = "eldoria_next_save_v1";
  const MATERIALS = [
    { key: "wood", label: "Древесина", icon: "🪵" },
    { key: "stone", label: "Камень", icon: "🪨" },
    { key: "copper", label: "Медная руда", icon: "🟠" },
    { key: "crystal", label: "Кристалл", icon: "💎" }
  ];
  const state = {
    hp: 100, maxHp: 100, level: 1, xp: 0, nextXp: 35,
    inventory: { wood: 0, stone: 0, copper: 0, crystal: 0 },
    selected: 0, buildMode: false, name: "Путник"
  };
  let sceneRef;
  const $ = id => document.getElementById(id);
  const toast = message => {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 1900);
  };

  function updateHud(biome) {
    $("health").textContent = Math.ceil(state.hp) + " / " + state.maxHp;
    $("health-fill").style.width = (state.hp / state.maxHp * 100) + "%";
    $("level").textContent = state.level + " · " + state.xp + " XP";
    $("xp-fill").style.width = (state.xp / state.nextXp * 100) + "%";
    $("resources").textContent = "Дерево " + state.inventory.wood + " · Камень " + state.inventory.stone;
    $("biome").textContent = biome || "Зелёные равнины";
    renderInventory();
  }
  function renderInventory() {
    $("inventory-list").innerHTML = MATERIALS.map(item =>
      '<div class="inventory-row"><span>' + item.icon + " " + item.label + "</span><b>" + state.inventory[item.key] + "</b></div>"
    ).join("");
  }
  function renderToolbar() {
    const bar = $("toolbar"); bar.innerHTML = "";
    MATERIALS.forEach((item, index) => {
      const button = document.createElement("button");
      button.className = "slot" + (state.selected === index ? " active" : "");
      button.type = "button"; button.title = item.label;
      button.innerHTML = item.icon + "<small>" + state.inventory[item.key] + "</small>";
      button.addEventListener("click", () => { state.selected = index; renderToolbar(); });
      bar.append(button);
    });
  }
  function addXp(amount) {
    state.xp += amount;
    while (state.xp >= state.nextXp) {
      state.xp -= state.nextXp; state.level++; state.nextXp = Math.round(state.nextXp * 1.32);
      state.maxHp += 8; state.hp = state.maxHp; toast("Новый уровень: " + state.level);
    }
    updateHud(sceneRef ? sceneRef.biomeAt(sceneRef.player.x) : undefined);
  }

  class WorldScene extends Phaser.Scene {
    constructor() { super("world"); this.blocks = []; this.trees = []; this.mobs = []; this.biomeNames = ["Северный лес", "Изумрудные равнины", "Янтарная пустошь", "Кристальные земли"]; }
    create() {
      sceneRef = this;
      this.makeTextures();
      this.cameras.main.setBackgroundColor("#91b8c1");
      this.physics.world.setBounds(0, 0, WORLD_W * TILE, WORLD_H * TILE);
      this.createWorld();
      this.createPlayer();
      this.createCreatures();
      this.cameras.main.startFollow(this.player, true, .08, .08);
      this.cameras.main.setBounds(0, 0, WORLD_W * TILE, WORLD_H * TILE);
      this.keys = this.input.keyboard.addKeys("A,D,W,SPACE,LEFT,RIGHT,UP,E,I,B,F5,ONE,TWO,THREE,FOUR");
      this.input.on("pointerdown", pointer => this.handleWorldTap(pointer));
      this.input.keyboard.on("keydown-E", () => this.interact());
      this.input.keyboard.on("keydown-I", toggleInventory);
      this.input.keyboard.on("keydown-B", toggleBuild);
      this.input.keyboard.on("keydown-F5", () => saveGame(this));
      this.input.keyboard.on("keydown-ONE", () => selectSlot(0));
      this.input.keyboard.on("keydown-TWO", () => selectSlot(1));
      this.input.keyboard.on("keydown-THREE", () => selectSlot(2));
      this.input.keyboard.on("keydown-FOUR", () => selectSlot(3));
      this.createTouchInput();
      this.spawnTimer = this.time.addEvent({ delay: 6500, loop: true, callback: () => this.spawnMob() });
      updateHud(this.biomeAt(this.player.x)); renderToolbar();
      this.add.text(18, 18, "WASD / ← → · SPACE — прыжок · E — действие", { fontFamily: "system-ui", fontSize: "12px", color: "#183137", backgroundColor: "#ffffff66", padding: {x:8,y:5} }).setScrollFactor(0).setDepth(100);
    }
    makeTextures() {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      const tileColors = { grass: [0x638d57,0x749d64], dirt: [0x765b43,0x896b4c], stone: [0x687477,0x818b87], sand: [0xb49a6b,0xc4ad7c], wood: [0x79563b,0x9a7048], crystal: [0x648c9b,0x91c2c5] };
      Object.entries(tileColors).forEach(([name, colors]) => {
        g.clear(); g.fillStyle(colors[0],1); g.fillRoundedRect(0,0,TILE,TILE,3);
        g.fillStyle(colors[1],.75); g.fillRect(2,2,TILE-4,5); g.fillStyle(0x172a2a,.12);
        for(let i=0;i<8;i++) g.fillRect((i*11)%TILE,(i*17)%TILE,2,2);
        g.generateTexture("tile-"+name,TILE,TILE);
      });
      g.clear(); g.fillStyle(0x4d684c,1); g.fillRoundedRect(0,0,22,46,8); g.fillStyle(0x8caa79,1); g.fillCircle(11,9,10);
      g.generateTexture("tree",22,46);
      g.clear(); g.fillStyle(0xd9b98b,1); g.fillRoundedRect(0,0,19,29,7); g.fillStyle(0x31464a,1); g.fillCircle(10,7,7); g.fillStyle(0x9c7555,1); g.fillRect(3,17,13,12);
      g.generateTexture("hero",19,29);
      g.clear(); g.fillStyle(0x7aab79,1); g.fillEllipse(14,15,27,21); g.fillStyle(0x263b37,1); g.fillCircle(9,12,2); g.fillCircle(19,12,2);
      g.generateTexture("slime",28,22);
      g.destroy();
    }
    createWorld() {
      this.ground = this.physics.add.staticGroup();
      this.platforms = this.physics.add.staticGroup();
      this.heights = [];
      let height = 34;
      for(let x=0;x<WORLD_W;x++){
        height += Phaser.Math.Between(-1,1); height = Phaser.Math.Clamp(height,27,39); this.heights[x]=height;
        const biome = x<58?0:x<120?1:x<180?2:3;
        const surfaceKind = biome===2 ? "sand" : biome===3 ? "crystal" : "grass";
        const soilKind = biome===2 ? "sand" : "dirt";
        const surfaceY = height*TILE;
        const soilDepth = Math.min(8, WORLD_H-height-1)*TILE;
        const rockY = surfaceY+soilDepth;
        const rockDepth = Math.max(TILE,(WORLD_H-height)*TILE-soilDepth);
        this.add.tileSprite(x*TILE+TILE/2,surfaceY+soilDepth/2,TILE,soilDepth,"tile-"+soilKind).setDepth(0);
        this.add.tileSprite(x*TILE+TILE/2,rockY+rockDepth/2,TILE,rockDepth,"tile-stone").setDepth(-1);
        const collider=this.ground.create(x*TILE+TILE/2,surfaceY+((WORLD_H-height)*TILE)/2,"tile-stone");
        collider.setDisplaySize(TILE,(WORLD_H-height)*TILE); collider.refreshBody(); collider.setVisible(false);
        this.add.image(x*TILE+TILE/2,surfaceY+8,"tile-"+surfaceKind).setDisplaySize(TILE,TILE/2).setDepth(1);
        if(x>5 && x<WORLD_W-5 && biome<2 && Phaser.Math.Between(0,100)<13) this.addTree(x,height);
      }
      for(let i=0;i<24;i++){
        const x=Phaser.Math.Between(8,WORLD_W-8), y=this.heights[x]+Phaser.Math.Between(9,24);
        if(y<WORLD_H-2) this.addResourceNode(x,y,i%3===0?"copper":"stone");
      }
      this.add.rectangle(WORLD_W*TILE/2,WORLD_H*TILE+60,WORLD_W*TILE,120,0x253a3a).setDepth(-2);
      this.addParallax();
    }
    addParallax() {
      for(let layer=0;layer<3;layer++){
        const points=[]; const base=420+layer*85;
        for(let x=0;x<=WORLD_W*TILE;x+=120) points.push({x,y:base+Phaser.Math.Between(-55,55)});
        const shape=this.add.graphics({fillStyle:{color:[0x78999a,0x557b79,0x395e57][layer],alpha:[.28,.36,.5][layer]}});
        shape.beginPath();shape.moveTo(0,base+100);points.forEach(p=>shape.lineTo(p.x,p.y));shape.lineTo(WORLD_W*TILE,base+150);shape.closePath();shape.fillPath();
        shape.setScrollFactor(.12+layer*.12).setDepth(-5+layer);
      }
    }
    addTree(x,y) {
      const tree=this.add.image(x*TILE+TILE/2,y*TILE-18,"tree").setDepth(3);
      this.trees.push(tree);
    }
    addResourceNode(x,y,kind) {
      const color=kind==="copper"?0xc6814d:0x82908e;
      const node=this.add.circle(x*TILE+16,y*TILE+16,9,color).setStrokeStyle(2,0x293c3b).setDepth(2);
      node.setData({resource:kind,hits:0}); this.physics.add.existing(node,true); this.blocks.push(node);
    }
    createPlayer() {
      const x=8*TILE,y=(this.heights[8]-2)*TILE;
      this.player=this.physics.add.sprite(x,y,"hero").setDepth(5);
      this.player.setCollideWorldBounds(true); this.player.setBounce(0); this.player.setMaxVelocity(230,650);
      this.player.body.setSize(15,27).setOffset(2,2);
      this.physics.add.collider(this.player,this.ground);
      this.player.setDragX(1250);
    }
    createCreatures() {
      this.mobsGroup=this.physics.add.group();
      this.physics.add.collider(this.mobsGroup,this.ground);
      this.physics.add.overlap(this.player,this.mobsGroup,(_,mob)=>{
        if(mob.getData("damageCooldown")) return;
        mob.setData("damageCooldown",true); state.hp=Math.max(0,state.hp-7);
        this.time.delayedCall(950,()=>mob.setData("damageCooldown",false));
        if(state.hp<=0){state.hp=state.maxHp;this.player.setPosition(8*TILE,(this.heights[8]-2)*TILE);toast("Герой восстановился у начала пути.");}
        updateHud(this.biomeAt(this.player.x));
      });
      this.spawnMob();
    }
    spawnMob() {
      if(this.mobsGroup.countActive(true)>=8) return;
      const x=Phaser.Math.Clamp(this.player.x+Phaser.Math.Between(360,600),100,WORLD_W*TILE-100);
      const mob=this.mobsGroup.create(x,(this.heights[Math.floor(x/TILE)]-1)*TILE,"slime").setDepth(4);
      mob.setBounce(.1);mob.setCollideWorldBounds(true);mob.setData("hp",24);mob.setData("damageCooldown",false);
    }
    createTouchInput() {
      this.touch={left:false,right:false,jump:false};
      document.querySelectorAll("[data-control]").forEach(button=>{
        const control=button.dataset.control;
        const down=e=>{e.preventDefault();if(control==="mine")this.interact();else if(control==="attack")this.attack();else if(control==="build")this.placeBlock();else this.touch[control]=true;};
        const up=e=>{e.preventDefault();if(control in this.touch)this.touch[control]=false;};
        button.addEventListener("pointerdown",down);button.addEventListener("pointerup",up);button.addEventListener("pointercancel",up);button.addEventListener("pointerleave",up);
      });
    }
    handleWorldTap(pointer) {
      if(pointer.y<70 || pointer.y>this.scale.height-65) return;
      const world=this.cameras.main.getWorldPoint(pointer.x,pointer.y);
      if(state.buildMode){
        const x=Math.round(world.x/TILE)*TILE, y=Math.round(world.y/TILE)*TILE;
        if(Phaser.Math.Distance.Between(this.player.x,this.player.y,x,y)<TILE*5.5) this.placeBlockAt(x,y);
        return;
      }
      const target=this.blocks.find(block=>block.active && block.getData("resource") && Phaser.Math.Distance.Between(block.x,block.y,world.x,world.y)<TILE*.7);
      if(target && Phaser.Math.Distance.Between(this.player.x,this.player.y,target.x,target.y)<TILE*5.5) this.mineBlock(target);
    }
    interact() {
      const nearest=this.blocks.filter(block=>block.active && block.getData("resource")).sort((a,b)=>Phaser.Math.Distance.Between(this.player.x,this.player.y,a.x,a.y)-Phaser.Math.Distance.Between(this.player.x,this.player.y,b.x,b.y))[0];
      if(nearest && Phaser.Math.Distance.Between(this.player.x,this.player.y,nearest.x,nearest.y)<TILE*5) this.mineBlock(nearest);
      else toast("Подойди ближе к ресурсу и нажми E.");
    }
    mineBlock(block) {
      if(!block || !block.active) return;
      const data=block.data ? block.data.values : {};
      const resource=data.resource || (data.kind==="stone"?"stone":data.kind==="crystal"?"crystal":data.kind==="sand"?"stone":"wood");
      state.inventory[resource]=(state.inventory[resource]||0)+1;
      block.destroy();addXp(2);renderToolbar();updateHud(this.biomeAt(this.player.x));toast("Добыто: "+resourceLabel(resource));
    }
    placeBlock() {
      const selected=MATERIALS[state.selected];
      if(!selected || state.inventory[selected.key]<=0){toast("Нет выбранного материала.");return;}
      const x=Math.round(this.player.x/TILE)*TILE,y=Math.round((this.player.y+TILE)/TILE)*TILE;
      this.placeBlockAt(x,y,selected.key);
    }
    placeBlockAt(x,y,material) {
      const selected=material || MATERIALS[state.selected].key;
      if(state.inventory[selected]<=0){toast("Недостаточно материала.");return;}
      const texture=selected==="wood"?"tile-wood":selected==="crystal"?"tile-crystal":"tile-stone";
      const block=this.physics.add.staticImage(x,y,texture).setDepth(2);block.refreshBody();
      this.ground.add(block);state.inventory[selected]--;renderToolbar();updateHud(this.biomeAt(this.player.x));
    }
    attack() {
      const mob=this.mobsGroup.getChildren().find(item=>item.active && Phaser.Math.Distance.Between(this.player.x,this.player.y,item.x,item.y)<64);
      if(!mob){toast("Поблизости нет существ.");return;}
      const hp=mob.getData("hp")-10;mob.setData("hp",hp);mob.setTint(0xffd2a1);
      this.time.delayedCall(130,()=>{if(mob.active)mob.clearTint();});
      if(hp<=0){mob.destroy();addXp(12);state.inventory.crystal+=1;renderToolbar();toast("Слизень побеждён · +12 XP");}
    }
    biomeAt(x) {const index=Math.floor(x/TILE);return this.biomeNames[index<58?0:index<120?1:index<180?2:3];}
    update(_,delta) {
      const dt=Math.min(delta/1000,.04),keys=this.keys;
      const left=keys.A.isDown||keys.LEFT.isDown||this.touch.left,right=keys.D.isDown||keys.RIGHT.isDown||this.touch.right;
      if(left)this.player.setAccelerationX(-850);else if(right)this.player.setAccelerationX(850);else this.player.setAccelerationX(0);
      if((Phaser.Input.Keyboard.JustDown(keys.SPACE)||Phaser.Input.Keyboard.JustDown(keys.W)||Phaser.Input.Keyboard.JustDown(keys.UP)||this.touch.jump)&&this.player.body.blocked.down)this.player.setVelocityY(-430);
      this.mobsGroup.getChildren().forEach(mob=>{if(!mob.active)return;mob.setVelocityX(Math.sign(this.player.x-mob.x)*38);});
      if(this.player.y>WORLD_H*TILE-100){this.player.setPosition(8*TILE,(this.heights[8]-2)*TILE);state.hp=Math.max(1,state.hp-10);}
      updateHud(this.biomeAt(this.player.x));
    }
  }
  function resourceLabel(key){return ({wood:"древесина",stone:"камень",copper:"медная руда",crystal:"кристалл"})[key]||key;}
  function toggleInventory(){ $("inventory-panel").classList.toggle("hidden"); renderInventory(); }
  function toggleBuild(){state.buildMode=!state.buildMode;toast(state.buildMode?"Режим строительства включён":"Режим строительства выключен");}
  function selectSlot(index){state.selected=index;renderToolbar();}
  function saveGame(scene){
    const data={state:{...state,inventory:{...state.inventory}},player:{x:scene.player.x,y:scene.player.y},savedAt:Date.now()};
    try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));toast("Прогресс Eldoria Next сохранён.");}
    catch(error){toast("Браузер не разрешил сохранить игру.");}
  }
  function loadGame(){
    try{
      const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;
      const data=JSON.parse(raw);if(!data.state||!data.player)return null;
      Object.assign(state,data.state);state.inventory=Object.assign({wood:0,stone:0,copper:0,crystal:0},data.state.inventory||{});
      return data.player;
    }catch(error){console.warn("Eldoria Next save ignored:",error);return null;}
  }
  $("inventory-toggle").addEventListener("click",toggleInventory);
  $("build-toggle").addEventListener("click",toggleBuild);
  $("save-game").addEventListener("click",()=>sceneRef&&saveGame(sceneRef));
  document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>$(button.dataset.close).classList.add("hidden")));
  const savedPlayer=loadGame();
  const config={type:Phaser.AUTO,parent:"game-root",backgroundColor:"#91b8c1",scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH,width:window.innerWidth,height:window.innerHeight},physics:{default:"arcade",arcade:{gravity:{y:1050},debug:false}},render:{antialias:true,pixelArt:false,roundPixels:true},scene:[WorldScene]};
  const game=new Phaser.Game(config);
  game.events.once("ready",()=>{});
  if(savedPlayer){
    game.events.once("step",()=>{if(sceneRef&&sceneRef.player)sceneRef.player.setPosition(savedPlayer.x,savedPlayer.y);});
  }
  window.addEventListener("beforeunload",()=>{if(sceneRef)saveGame(sceneRef);});
})();