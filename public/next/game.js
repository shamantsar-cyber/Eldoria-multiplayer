(() => {
"use strict";
if (!window.Phaser) return;
const TILE=32,WORLD_W=360,WORLD_H=76,SAVE_KEY="eldoria_next_save_v2";
const ITEMS=[
 {key:"wood",label:"Древесина",icon:"🪵",type:"material"},
 {key:"stone",label:"Камень",icon:"🪨",type:"material"},
 {key:"copper",label:"Медная руда",icon:"🟠",type:"material"},
 {key:"crystal",label:"Кристалл",icon:"💎",type:"material"},
 {key:"pickaxe",label:"Кирка",icon:"⛏️",type:"tool"},
 {key:"axe",label:"Топор",icon:"🪓",type:"tool"},
 {key:"sword",label:"Меч",icon:"⚔️",type:"tool"}
];
const state={hp:100,maxHp:100,level:1,xp:0,nextXp:35,inventory:{wood:0,stone:0,copper:0,crystal:0},selected:"pickaxe",equipment:{tool:"pickaxe",weapon:"sword"},keys:{left:"A",right:"D",jump:"SPACE",interact:"E",inventory:"I",build:"B"},buildMode:false};
let sceneRef;const $=id=>document.getElementById(id);
const toast=m=>{const e=$("toast");e.textContent=m;e.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("show"),1800)};
const label=k=>ITEMS.find(i=>i.key===k)?.label||k;
function hud(biome){$("health").textContent=Math.ceil(state.hp)+" / "+state.maxHp;$("health-fill").style.width=state.hp/state.maxHp*100+"%";$("level").textContent=state.level+" · "+state.xp+" XP";$("xp-fill").style.width=state.xp/state.nextXp*100+"%";$("resources").textContent="🪵 "+state.inventory.wood+" · 🪨 "+state.inventory.stone;$("biome").textContent=biome||"Равнины"}
function renderInventory(){
 $("inventory-list").innerHTML=ITEMS.map(i=>'<button class="inv-item '+(state.selected===i.key?'chosen':'')+'" data-item="'+i.key+'"><span>'+i.icon+" "+i.label+'</span><b>'+(i.type==="tool"?"Экипирован":state.inventory[i.key])+"</b></button>").join("");
 document.querySelectorAll("[data-item]").forEach(b=>b.onclick=()=>{const k=b.dataset.item;state.selected=k;if(ITEMS.find(i=>i.key===k)?.type==="tool"){state.equipment.tool=k;toast(label(k)+" экипирована")}renderInventory();renderBar()});
 $("equipped-tool").textContent=label(state.equipment.tool);$("equipped-weapon").textContent=label(state.equipment.weapon);
}
function renderBar(){const el=$("toolbar");el.innerHTML="";ITEMS.forEach(i=>{const b=document.createElement("button");b.className="slot"+(state.selected===i.key?" active":"");b.innerHTML=i.icon+(i.type==="material"?"<small>"+state.inventory[i.key]+"</small>":"");b.onclick=()=>{state.selected=i.key;if(i.type==="tool")state.equipment.tool=i.key;renderInventory();renderBar()};el.append(b)})}
function addXp(n){state.xp+=n;while(state.xp>=state.nextXp){state.xp-=state.nextXp;state.level++;state.nextXp=Math.round(state.nextXp*1.32);state.maxHp+=8;state.hp=state.maxHp;toast("Новый уровень: "+state.level)}hud(sceneRef?.biomeAt(sceneRef.player.x))}
class WorldScene extends Phaser.Scene{
 constructor(){super("world");this.blocks=[];this.trees=[];this.biomes=["Хвойный лес","Зелёные равнины","Пустошь","Кристальные земли","Снежные пики"]}
 create(){
 sceneRef=this;this.makeTextures();this.cameras.main.setBackgroundColor("#91b8c1");this.physics.world.setBounds(0,0,WORLD_W*TILE,WORLD_H*TILE);this.createWorld();this.createPlayer();this.createCreatures();this.cameras.main.startFollow(this.player,true,.08,.08);this.cameras.main.setBounds(0,0,WORLD_W*TILE,WORLD_H*TILE);
 this.refreshBindings();
 this.input.on("pointerdown",p=>this.handleTap(p));
 this.input.keyboard.on("keydown",e=>{const code=e.code;if(e.key.toUpperCase()===state.keys.interact)this.beginAction();if(e.key.toUpperCase()===state.keys.inventory)togglePanel("inventory-panel");if(e.key.toUpperCase()===state.keys.build)toggleBuild();if(code==="F5")saveGame(this)});
 this.createTouchInput();this.actionHeld=false;this.actionTimer=0;this.day=0;this.weather="Ясно";
 this.time.addEvent({delay:7000,loop:true,callback:()=>this.spawnMob()});
 this.time.addEvent({delay:12000,loop:true,callback:()=>this.changeWeather()});
 this.time.addEvent({delay:1000,loop:true,callback:()=>{this.day=(this.day+1)%180;this.updateAtmosphere()}});
 const saved=loadGame();if(saved?.player)this.player.setPosition(saved.player.x,saved.player.y);
 hud(this.biomeAt(this.player.x));this.updateAtmosphere();
 }
 makeTextures(){const g=this.make.graphics({x:0,y:0,add:false});const colors={grass:[0x638d57,0x749d64],dirt:[0x765b43,0x896b4c],stone:[0x687477,0x818b87],sand:[0xb49a6b,0xc4ad7c],wood:[0x79563b,0x9a7048],crystal:[0x648c9b,0x91c2c5],snow:[0xc9d9dc,0xe9eeee]};Object.entries(colors).forEach(([n,c])=>{g.clear();g.fillStyle(c[0],1);g.fillRect(0,0,TILE,TILE);g.fillStyle(c[1],.7);for(let i=0;i<12;i++)g.fillRect((i*13)%TILE,(i*19)%TILE,3,3);g.generateTexture("tile-"+n,TILE,TILE)});
 g.clear();g.fillStyle(0x4d684c,1);g.fillEllipse(14,14,32,36);g.fillStyle(0x79563b,1);g.fillRect(11,22,6,24);g.generateTexture("tree",28,46);
 g.clear();g.fillStyle(0xd9b98b,1);g.fillRoundedRect(1,0,19,29,7);g.fillStyle(0x31464a,1);g.fillCircle(11,7,7);g.fillStyle(0x9c7555,1);g.fillRect(4,17,13,12);g.generateTexture("hero",21,30);
 g.clear();g.fillStyle(0x7aab79,1);g.fillEllipse(14,15,27,21);g.fillStyle(0x263b37,1);g.fillCircle(9,12,2);g.fillCircle(19,12,2);g.generateTexture("slime",28,22);g.destroy()}
 createWorld(){this.ground=this.physics.add.staticGroup();this.heights=[];let h=34;for(let x=0;x<WORLD_W;x++){h=Phaser.Math.Clamp(h+Phaser.Math.Between(-1,1),25,42);this.heights[x]=h;const biome=x<65?0:x<140?1:x<215?2:x<290?3:4;const surface=biome===2?"sand":biome===3?"crystal":biome===4?"snow":"grass";const soil=biome===2?"sand":"dirt";const sy=h*TILE,depth=(WORLD_H-h)*TILE;this.add.tileSprite(x*TILE+16,sy+depth/2,32,depth,"tile-"+soil).setDepth(0);const body=this.ground.create(x*TILE+16,sy+depth/2,"tile-stone");body.setDisplaySize(32,depth);body.refreshBody();body.setVisible(false);this.add.image(x*TILE+16,sy+8,"tile-"+surface).setDisplaySize(32,16).setDepth(1);if(x>4&&biome!==2&&Phaser.Math.Between(0,100)<14)this.addTree(x,h)}
 for(let i=0;i<42;i++){const x=Phaser.Math.Between(8,WORLD_W-8),y=this.heights[x]+Phaser.Math.Between(8,27);if(y<WORLD_H-2)this.addNode(x,y,i%4===0?"copper":"stone")}
 this.add.rectangle(WORLD_W*TILE/2,WORLD_H*TILE+60,WORLD_W*TILE,120,0x253a3a).setDepth(-2)}
 addTree(x,y){const tree=this.add.image(x*32+16,y*32-17,"tree").setDepth(3);tree.setData({resource:"wood",hits:0});this.trees.push(tree);this.blocks.push(tree)}
 addNode(x,y,k){const n=this.add.circle(x*32+16,y*32+16,10,k==="copper"?0xc6814d:0x82908e).setStrokeStyle(2,0x293c3b).setDepth(2);n.setData({resource:k,hits:0});this.physics.add.existing(n,true);this.blocks.push(n)}
 createPlayer(){this.player=this.physics.add.sprite(8*32,(this.heights[8]-2)*32,"hero").setDepth(5);this.player.setCollideWorldBounds(true);this.player.setMaxVelocity(230,650);this.player.body.setSize(15,27).setOffset(2,2);this.player.setDragX(1250);this.physics.add.collider(this.player,this.ground);this.toolSprite=this.add.text(this.player.x+15,this.player.y-12,"⛏️",{fontSize:"21px"}).setDepth(8)}
 createCreatures(){this.mobsGroup=this.physics.add.group();this.physics.add.collider(this.mobsGroup,this.ground);this.physics.add.overlap(this.player,this.mobsGroup,(_,m)=>{if(m.getData("cool"))return;m.setData("cool",true);state.hp=Math.max(0,state.hp-6);this.time.delayedCall(900,()=>m.setData("cool",false));if(!state.hp){state.hp=state.maxHp;this.player.setPosition(8*32,(this.heights[8]-2)*32)}hud(this.biomeAt(this.player.x))});this.spawnMob()}
 spawnMob(){if(!this.mobsGroup||this.mobsGroup.countActive(true)>=8)return;const x=Phaser.Math.Clamp(this.player.x+Phaser.Math.Between(330,550),100,WORLD_W*32-100);const m=this.mobsGroup.create(x,(this.heights[Math.floor(x/32)]-1)*32,"slime");m.setBounce(.1);m.setCollideWorldBounds(true);m.setData({hp:28,cool:false})}
 refreshBindings(){const codes={SPACE:Phaser.Input.Keyboard.KeyCodes.SPACE,ARROWLEFT:Phaser.Input.Keyboard.KeyCodes.LEFT,ARROWRIGHT:Phaser.Input.Keyboard.KeyCodes.RIGHT,ARROWUP:Phaser.Input.Keyboard.KeyCodes.UP};const code=k=>codes[k]||Phaser.Input.Keyboard.KeyCodes[k]||k.toUpperCase().charCodeAt(0);this.boundKeys={left:this.input.keyboard.addKey(code(state.keys.left)),right:this.input.keyboard.addKey(code(state.keys.right)),jump:this.input.keyboard.addKey(code(state.keys.jump))};}\n createTouchInput(){const stick=$("joystick"),nub=$("stick-knob");this.touch={x:0,jump:false};let pid=null;const move=e=>{if(pid!==e.pointerId)return;const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy)||1,s=Math.min(1,max/len);this.touch.x=Math.abs(dx)<8?0:dx/len*s;nub.style.transform="translate("+this.touch.x*max+"px,"+(Math.abs(dy)<8?0:Math.max(-max,Math.min(max,dy)))+"px)"};stick.onpointerdown=e=>{pid=e.pointerId;stick.setPointerCapture(pid);move(e)};stick.onpointermove=move;const release=()=>{pid=null;this.touch.x=0;nub.style.transform="translate(0,0)"};stick.onpointerup=release;stick.onpointercancel=release;
 $("jump-button").onpointerdown=e=>{e.preventDefault();this.touch.jump=true};["pointerup","pointercancel","pointerleave"].forEach(t=>$("jump-button").addEventListener(t,()=>this.touch.jump=false));
 const action=$("hold-action");action.onpointerdown=e=>{e.preventDefault();this.actionHeld=true;this.beginAction();action.setPointerCapture(e.pointerId)};["pointerup","pointercancel","pointerleave"].forEach(t=>action.addEventListener(t,()=>this.actionHeld=false));
 $("attack-button").onpointerdown=e=>{e.preventDefault();this.attack();};}
 handleTap(p){if(p.y<65||p.y>this.scale.height-90)return;const w=this.cameras.main.getWorldPoint(p.x,p.y);if(state.buildMode){this.placeBlockAt(Math.round(w.x/32)*32,Math.round(w.y/32)*32);return}const target=this.nearestTarget(w.x,w.y);if(target&&Phaser.Math.Distance.Between(this.player.x,this.player.y,target.x,target.y)<150)this.mine(target)}
 nearestTarget(x=this.player.x,y=this.player.y){return this.blocks.filter(b=>b.active).sort((a,b)=>Phaser.Math.Distance.Between(x,y,a.x,a.y)-Phaser.Math.Distance.Between(x,y,b.x,b.y))[0]}
 beginAction(){if(this.actionHeld&&this.actionTimer>0)return;this.actionTimer=0;this.performToolAction()}
 performToolAction(){const tool=state.equipment.tool;this.swing(tool);if(tool==="axe"){const tree=this.blocks.filter(b=>b.active&&b.getData("resource")==="wood").sort((a,b)=>Phaser.Math.Distance.Between(this.player.x,this.player.y,a.x,a.y)-Phaser.Math.Distance.Between(this.player.x,this.player.y,b.x,b.y))[0];if(tree&&Phaser.Math.Distance.Between(this.player.x,this.player.y,tree.x,tree.y)<105)this.mine(tree);else toast("Подойди к дереву");}
 else if(tool==="pickaxe"){const node=this.blocks.filter(b=>b.active&&b.getData("resource")!=="wood").sort((a,b)=>Phaser.Math.Distance.Between(this.player.x,this.player.y,a.x,a.y)-Phaser.Math.Distance.Between(this.player.x,this.player.y,b.x,b.y))[0];if(node&&Phaser.Math.Distance.Between(this.player.x,this.player.y,node.x,node.y)<105)this.mine(node);else toast("Руда или камень поблизости не найдены")}
 else this.attack()}
 swing(tool){this.toolSprite.setText(tool==="axe"?"🪓":tool==="sword"?"⚔️":"⛏️");this.toolSprite.setPosition(this.player.x+(this.player.flipX?-22:15),this.player.y-12);this.tweens.killTweensOf(this.toolSprite);this.toolSprite.setRotation(-.9);this.tweens.add({targets:this.toolSprite,angle:65,duration:190,yoyo:true,onComplete:()=>this.toolSprite.setRotation(0)})}
 mine(b){if(!b?.active)return;const r=b.getData("resource");if(r==="wood"&&state.equipment.tool!=="axe"){toast("Для дерева нужен топор");return}if(r!=="wood"&&state.equipment.tool!=="pickaxe"){toast("Для руды нужна кирка");return}const hits=(b.getData("hits")||0)+1;b.setData("hits",hits);b.setAlpha(Math.max(.35,1-hits*.18));if(hits<3){toast("Удар "+hits+"/3");return}state.inventory[r]=(state.inventory[r]||0)+1;b.destroy();addXp(2);renderInventory();renderBar();toast("Добыто: "+label(r))}
 attack(){const m=this.mobsGroup.getChildren().find(v=>v.active&&Phaser.Math.Distance.Between(this.player.x,this.player.y,v.x,v.y)<76);this.swing("sword");if(!m){toast("Существо вне досягаемости");return}const hp=m.getData("hp")-12;m.setData("hp",hp);m.setTint(0xffd2a1);this.time.delayedCall(120,()=>m.active&&m.clearTint());if(hp<=0){m.destroy();addXp(12)}}
 placeBlockAt(x,y){const k=state.selected;if(!["wood","stone","copper","crystal"].includes(k)||state.inventory[k]<1){toast("Выбери материал в панели");return}const tex=k==="wood"?"tile-wood":k==="crystal"?"tile-crystal":"tile-stone";const b=this.physics.add.staticImage(x,y,tex).setDepth(2);b.refreshBody();this.ground.add(b);state.inventory[k]--;hud(this.biomeAt(this.player.x));renderInventory();renderBar()}
 biomeAt(x){const n=Math.floor(x/32);return this.biomes[n<65?0:n<140?1:n<215?2:n<290?3:4]}
 changeWeather(){const types=["Ясно","Дождь","Ветер","Снег"];this.weather=types[Phaser.Math.Between(0,3)];$("weather").textContent=this.weather}
 updateAtmosphere(){const night=this.day>110;this.cameras.main.setBackgroundColor(night?"#24334b":"#91b8c1");$("clock").textContent=night?"Ночь":"День"}
 update(_,delta){const k=this.boundKeys,left=k.left.isDown||this.touch.x<-.18,right=k.right.isDown||this.touch.x>.18;this.player.setAccelerationX(left?-850:right?850:0);if(left)this.player.setFlipX(true);if(right)this.player.setFlipX(false);if((Phaser.Input.Keyboard.JustDown(k.jump)||this.touch.jump)&&this.player.body.blocked.down)this.player.setVelocityY(-430);if(this.actionHeld){this.actionTimer+=delta;if(this.actionTimer>370){this.actionTimer=0;this.performToolAction()}}this.toolSprite.setPosition(this.player.x+(this.player.flipX?-22:15),this.player.y-12);this.mobsGroup.getChildren().forEach(m=>m.active&&m.setVelocityX(Math.sign(this.player.x-m.x)*38));if(this.player.y>WORLD_H*32-100)this.player.setPosition(8*32,(this.heights[8]-2)*32);hud(this.biomeAt(this.player.x))}
}
function togglePanel(id){$(id).classList.toggle("hidden");renderInventory()}
function toggleBuild(){state.buildMode=!state.buildMode;toast(state.buildMode?"Режим строительства":"Обычный режим")}
function saveGame(s){try{localStorage.setItem(SAVE_KEY,JSON.stringify({state,player:{x:s.player.x,y:s.player.y}}));toast("Мир сохранён")}catch(e){toast("Не удалось сохранить")}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(d?.state){Object.assign(state,d.state);state.inventory=Object.assign({wood:0,stone:0,copper:0,crystal:0},d.state.inventory);return d}return null}catch(e){return null}}
$("inventory-toggle").onclick=()=>togglePanel("inventory-panel");$("settings-toggle").onclick=()=>togglePanel("settings-panel");$("build-toggle").onclick=toggleBuild;$("save-game").onclick=()=>sceneRef&&saveGame(sceneRef);
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).classList.add("hidden"));
const keyFields={left:"key-left",right:"key-right",jump:"key-jump",interact:"key-interact",inventory:"key-inventory",build:"key-build"};
try{state.keys=Object.assign(state.keys,JSON.parse(localStorage.getItem("eldoria_next_keys")||"{}"))}catch(_){}
Object.entries(keyFields).forEach(([action,id])=>{const input=$(id);input.value=state.keys[action];input.onkeydown=e=>{e.preventDefault();state.keys[action]=e.code==="Space"?"SPACE":e.key.toUpperCase();input.value=state.keys[action];sceneRef?.refreshBindings();try{localStorage.setItem("eldoria_next_keys",JSON.stringify(state.keys))}catch(_){}}});
const config={type:Phaser.AUTO,parent:"game-root",scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH,width:innerWidth,height:innerHeight},physics:{default:"arcade",arcade:{gravity:{y:1050},debug:false}},render:{antialias:true,pixelArt:false,roundPixels:true},scene:[WorldScene]};
new Phaser.Game(config);window.addEventListener("beforeunload",()=>sceneRef&&saveGame(sceneRef));
})();