const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const COLS = 10, ROWS = 20, BLOCK = Math.floor(canvas.width / COLS);
canvas.width = COLS * BLOCK; canvas.height = ROWS * BLOCK;

const colors = [null,'#0ea5e9','#ef4444','#f59e0b','#10b981','#8b5cf6','#f43f5e','#06b6d4'];

const SHAPES = [
  [],
  [[1,1,1,1]],
  [[2,2],[2,2]],
  [[0,3,0],[3,3,3]],
  [[4,0,0],[4,4,4]],
  [[0,0,5],[5,5,5]],
  [[6,6,0],[0,6,6]],
  [[0,7,7],[7,7,0]]
];

function createMatrix(w,h){
  const m =[]; while(h--) m.push(new Array(w).fill(0));
  return m;
}

function drawMatrix(matrix, offset){
  matrix.forEach((row,y)=>{
    row.forEach((value,x)=>{
      if(value){
        ctx.fillStyle = colors[value];
        ctx.fillRect((x+offset.x)*BLOCK, (y+offset.y)*BLOCK, BLOCK-1, BLOCK-1);
      }
    });
  });
}

function rotate(matrix){
  // rotate any rectangular matrix clockwise
  const h = matrix.length;
  const w = matrix[0].length;
  const res = [];
  for (let x = 0; x < w; ++x) {
    res[x] = new Array(h).fill(0);
  }
  for (let y = 0; y < h; ++y) {
    for (let x = 0; x < w; ++x) {
      res[x][h - 1 - y] = matrix[y][x];
    }
  }
  return res;
}

class Player{
  constructor(){this.reset(); this.score=0; this.lines=0; this.level=1}
  reset(){
    this.matrix = this.randomPiece();
    this.pos = {x: Math.floor(COLS/2) - Math.floor(this.matrix[0].length/2), y: 0};
    // if spawn collides, end the game
    if(collide(arena,this)) { gameOver(); }
  }
  randomPiece(){
    const id = Math.floor(Math.random()* (SHAPES.length-1)) +1;
    return SHAPES[id].map(r=>r.slice());
  }
}

const arena = createMatrix(COLS, ROWS);
const player = new Player();

function collide(arena, player){
  const m = player.matrix, o = player.pos;
  for (let y = 0; y < m.length; ++y) {
    for (let x = 0; x < m[y].length; ++x) {
      if (!m[y][x]) continue;
      const ay = y + o.y;
      const ax = x + o.x;
      // out of bounds is a collision
      if (ay < 0 || ay >= ROWS || ax < 0 || ax >= COLS) return true;
      if (arena[ay][ax] !== 0) return true;
    }
  }
  return false;
}

function merge(arena, player){
  player.matrix.forEach((row,y)=>{row.forEach((val,x)=>{if(val) arena[y+player.pos.y][x+player.pos.x]=val})});
}

function sweep(){
  let rowCount=0;
  outer: for(let y=arena.length-1;y>=0;--y){
    if(arena[y].every(v=>v!==0)){
      const row = arena.splice(y,1)[0].fill(0);
      arena.unshift(row);
      ++y;
      rowCount++;
    }
  }
  if(rowCount){
    player.lines += rowCount;
    player.score += (rowCount * 100) * player.level;
    player.level = 1 + Math.floor(player.lines / 10);
    updateUI();
  }
}

function playerDrop(){
  player.pos.y++;
  if(collide(arena, player)){
    player.pos.y--;
    merge(arena, player);
    sweep();
    player.matrix = player.randomPiece();
    player.pos.y = 0;
    player.pos.x = Math.floor(COLS/2) - Math.floor(player.matrix[0].length/2);
    if(collide(arena, player)) { gameOver(); }
  }
  dropCounter = 0;
}

function playerMove(dir){
  player.pos.x += dir;
  if(collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(){
  const rotated = rotate(player.matrix);
  const oldX = player.pos.x;
  let offset = 0;
  player.matrix = rotated;
  while(collide(arena, player)){
    offset = (offset > 0) ? -offset : -(offset-1);
    player.pos.x += offset;
    if(Math.abs(offset) > player.matrix[0].length){ player.matrix = rotate(rotate(rotate(player.matrix))); player.pos.x = oldX; break; }
  }
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawMatrix(arena, {x:0,y:0});
  drawMatrix(player.matrix, player.pos);
}

let dropCounter = 0, dropInterval = 1000, lastTime = 0, paused=false, running=false, rafId=null;

function updateUI(){
  document.getElementById('score').textContent = player.score;
  document.getElementById('level').textContent = player.level;
  document.getElementById('lines').textContent = player.lines;
  dropInterval = Math.max(100, 1000 - (player.level-1)*80);
}

function update(time=0){
  const delta = time - lastTime; lastTime = time;
  if(!paused && running){
    dropCounter += delta;
    if(dropCounter > dropInterval){ playerDrop(); updateUI(); }
    draw();
  }
  rafId = requestAnimationFrame(update);
}

function hardDrop(){
  while(!collide(arena, player)){ player.pos.y++; }
  player.pos.y--;
  merge(arena, player);
  sweep();
  player.matrix = player.randomPiece();
  player.pos.x = Math.floor(COLS/2) - Math.floor(player.matrix[0].length/2);
  player.pos.y = 0;
  updateUI();
}

function gameOver(){
  running = false; paused = true;
  alert('Game Over — Score: ' + player.score);
}

document.addEventListener('keydown', e=>{
  if(!running && e.code === 'Space'){ start(); return; }
  if(e.code === 'ArrowLeft') playerMove(-1);
  if(e.code === 'ArrowRight') playerMove(1);
  if(e.code === 'ArrowDown') { playerDrop(); updateUI(); }
  if(e.code === 'ArrowUp') playerRotate();
  if(e.code === 'Space'){ hardDrop(); }
  if(e.key.toLowerCase() === 'p'){ paused = !paused; }
  draw();
});

document.getElementById('start').addEventListener('click', start);
document.getElementById('pause').addEventListener('click', ()=>{ paused = !paused });
document.getElementById('reset').addEventListener('click', ()=>{ location.reload() });

function start(){
  if(!running){
    for(let y=0;y<arena.length;y++) arena[y].fill(0);
    player.score = 0; player.lines = 0; player.level=1;
    player.matrix = player.randomPiece(); player.pos = {x: Math.floor(COLS/2)-1,y:0};
    running = true; paused = false; lastTime = 0; updateUI();
    if(!rafId) update();
  }
}

update();
