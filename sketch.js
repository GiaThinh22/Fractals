let zoom          = 1;
let logZoom       = 0;
let logZoomTarget = 0;
const ZOOM_MIN  = 1e-2;
const ZOOM_MAX  = 1e12;
const ZOOM_STEP = 0.2;
const ZOOM_WHEEL = 0.001;
const ZOOM_EASE  = 1;

const ROOT_SIZE  = 500;          
const TARGET_PX  = 300;          
const HALF_WIN   = 5;            
const FADE_RANGE = 1.5;          

let panX, panY;
let isDragging = false;
let dragStartX, dragStartY, panStartX, panStartY;

let vpL, vpR, vpT, vpB;

let drawnCount = 0;
let skippedCount = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  panX = width  / 2;
  panY = height / 2 + ROOT_SIZE * 0.22;
}

function draw() {
  logZoom = lerp(logZoom, logZoomTarget, ZOOM_EASE);
  zoom    = exp(logZoom);

  vpL = -panX / zoom;
  vpR = (width  - panX) / zoom;
  vpT = -panY / zoom;
  vpB = (height - panY) / zoom;

  background(228, 24, 7);
  drawGrid();

  drawnCount   = 0;
  skippedCount = 0;

  let currentDepth = log(ROOT_SIZE * zoom / TARGET_PX) / log(2);

  let minDepth = floor(currentDepth - HALF_WIN);
  let maxDepth = ceil (currentDepth + HALF_WIN);
  minDepth = max(minDepth, 0);

  let h  = ROOT_SIZE * sqrt(3) / 2;
  let ax =  0,              ay = -h * 2 / 3;
  let bx = -ROOT_SIZE / 2,  by =  h / 3;
  let cx =  ROOT_SIZE / 2,  cy =  h / 3;

  push();
  translate(panX, panY);
  scale(zoom);
  noStroke();
  sierpinski(ax, ay, bx, by, cx, cy, 0, minDepth, maxDepth, currentDepth);
  pop();

  drawHUD(currentDepth);
}

function sierpinski(ax, ay, bx, by, cx, cy, depth,
                    minD, maxD, currentDepth) {

  let centX = (ax + bx + cx) / 3;
  let centY = (ay + by + cy) / 3;
  let rad   = dist(centX, centY, ax, ay);
  if (centX + rad < vpL || centX - rad > vpR ||
      centY + rad < vpT || centY - rad > vpB) {
    skippedCount++;
    return;
  }

  if (depth > maxD) { skippedCount++; return; }

  if (depth < maxD) {
    let mabx = (ax + bx) / 2, maby = (ay + by) / 2;
    let mbcx = (bx + cx) / 2, mbcy = (by + cy) / 2;
    let mcax = (cx + ax) / 2, mcay = (cy + ay) / 2;
    sierpinski(ax,   ay,   mabx, maby, mcax, mcay, depth+1, minD, maxD, currentDepth);
    sierpinski(mabx, maby, bx,   by,   mbcx, mbcy, depth+1, minD, maxD, currentDepth);
    sierpinski(mcax, mcay, mbcx, mbcy, cx,   cy,   depth+1, minD, maxD, currentDepth);
  }

  if (depth < minD) { skippedCount++; return; }

  let alpha = 100;
  let dFromCurrent = depth - currentDepth;

  let upperEdge = dFromCurrent - (-HALF_WIN);   
  if (upperEdge < FADE_RANGE) {
    alpha *= upperEdge / FADE_RANGE;
  }
  let lowerEdge = (HALF_WIN) - dFromCurrent;    
  if (lowerEdge < FADE_RANGE) {
    alpha *= lowerEdge / FADE_RANGE;
  }
  alpha = constrain(alpha, 0, 100);
  if (alpha < 1) { skippedCount++; return; }

  let t   = ((depth * 0.37 + logZoom * 0.08) % 1 + 1) % 1; 
  let h   = lerp(185, 310, t);
  let s   = 75;
  let bv  = 88;
  fill(228, 24, 7, alpha);
  noStroke();
  let mabx = (ax + bx) / 2, maby = (ay + by) / 2;
  let mbcx = (bx + cx) / 2, mbcy = (by + cy) / 2;
  let mcax = (cx + ax) / 2, mcay = (cy + ay) / 2;
  triangle(mabx, maby, mbcx, mbcy, mcax, mcay);

  let sideLen = dist(ax, ay, bx, by);
  let pxSide  = sideLen * zoom;
  let sw = constrain(pxSide * 0.008, 0.2, 2.5);
  stroke(h, s, bv, alpha * 0.9);
  strokeWeight(sw / zoom);
  noFill();
  triangle(ax, ay, bx, by, cx, cy);

  drawnCount++;
}

function drawGrid() {
  let spacing = constrain(60 * zoom, 10, 180);
  stroke(228, 12, 20, 25);
  strokeWeight(1);
  let ox = ((panX % spacing) + spacing) % spacing;
  let oy = ((panY % spacing) + spacing) % spacing;
  for (let x = ox; x < width;  x += spacing) line(x, 0, x, height);
  for (let y = oy; y < height; y += spacing) line(0, y, width, y);
}

function drawHUD(currentDepth) {
  textFont('monospace');
  textSize(12);

  let lines = [
    'SCROLL / Q·E  zoom',
    'DRAG          pan',
    'R             reset',
    '──────────────────',
    'DEPTH   ' + nf(currentDepth, 1, 1),
    'DRAWN   ' + drawnCount,
    'SKIPPED ' + skippedCount,
  ];

  let pad = 11, lh = 18;
  let bw = 200, bh = lines.length * lh + pad * 1.4;
  let bx = 14,  by = height - bh - 14;

  noStroke();
  fill(228, 30, 5, 88);
  rect(bx, by, bw, bh, 6);

  lines.forEach((txt, i) => {
    let accent  = /^(ZOOM|DEPTH|DRAWN|SKIPPED)/.test(txt);
    let divider = txt.startsWith('─');
    if (divider) {
      stroke(200, 18, 36, 45); strokeWeight(1);
      line(bx + 7, by + pad / 2 + (i + 0.55) * lh,
           bx + bw - 7, by + pad / 2 + (i + 0.55) * lh);
      noStroke(); return;
    }
    fill(accent ? color(44, 88, 100, 96) : color(200, 18, 65, 78));
    text(txt, bx + pad / 2, by + pad / 2 + (i + 0.82) * lh);
  });
}

function formatZoom(z) {
  if (z >= 1e9)  return nf(z / 1e9, 1, 2) + 'B×';
  if (z >= 1e6)  return nf(z / 1e6, 1, 2) + 'M×';
  if (z >= 1e3)  return nf(z / 1e3, 1, 2) + 'K×';
  if (z < 0.01)  return nf(z * 100, 1, 3) + '%';
  return nf(z * 100, 1, 1) + '%';
}

function applyZoom(logDelta, fx, fy) {
  let clamped = constrain(logZoomTarget + logDelta,
                           log(ZOOM_MIN), log(ZOOM_MAX));
  let ratio = exp(clamped - logZoomTarget);
  panX = fx - ratio * (fx - panX);
  panY = fy - ratio * (fy - panY);
  logZoomTarget = clamped;
}

function keyPressed() {
  if (key === 'e' || key === 'E') applyZoom( ZOOM_STEP, width / 2, height / 2);
  if (key === 'q' || key === 'Q') applyZoom(-ZOOM_STEP, width / 2, height / 2);
  if (key === 'r' || key === 'R') {
    logZoomTarget = 0; logZoom = 0; zoom = 1;
    panX = width  / 2;
    panY = height / 2 + ROOT_SIZE * 0.22;
  }
}

function mouseWheel(event) {
  applyZoom(-event.delta * ZOOM_WHEEL, mouseX, mouseY);
  return false;
}

function mousePressed() {
  isDragging = true;
  dragStartX = mouseX; dragStartY = mouseY;
  panStartX  = panX;   panStartY  = panY;
}
function mouseDragged() {
  if (!isDragging) return;
  panX = panStartX + (mouseX - dragStartX);
  panY = panStartY + (mouseY - dragStartY);
}
function mouseReleased() { isDragging = false; }

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  panX = width  / 2;
  panY = height / 2 + ROOT_SIZE * 0.22;
}