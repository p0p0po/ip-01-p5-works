/* ============================================================
 * 包豪斯几何海报 · 活泼互动版
 *
 * 在抽象解构的基础上让画面更有生气：
 *   · 元素带弹跳节拍，弧段旋转更快，碎片更灵动
 *   · 新增一排上下跳动的彩色小圆点
 *   · 左侧黑色长方形也可互动：悬停拉伸变色、按下回弹、B 键摇摆
 *
 * 交互方式：
 *   鼠标移动  —— 元素视差牵引 + 跟随光晕；靠近左侧黑块时黑块拉伸变蓝
 *   单击左键  —— 迸发碎片、主弧脉冲；点在黑块上时黑块回弹变红
 *   空格键    —— 切换三套配色（原色 / 暗夜反白 / 米灰低饱和）
 *   方向键 ↑/↓ —— 提高 / 降低解构度
 *   B 键      —— 左侧黑块左右摇摆一次
 *   R 键      —— 清空碎片、复位脉冲与解构度
 * ============================================================ */

/* ---------- 1. 全局变量声明 ---------- */

let themeIndex = 0;        // 当前配色主题下标，默认第 0 套「原色」
let fragments = [];        // 点击迸发的几何碎片数组
let pulse = 0;             // 主弧脉冲值：点击时为 1，逐帧衰减到 0
let chaos = 0.5;           // 解构度 0~1：0 接近规整，1 高度抽象漂移

/* 左侧黑色长方形的互动状态 */
let blockHover = 0;        // 悬停过渡值 0~1，平滑逼近目标值
let blockBounce = 0;       // 按下回弹值，点击置 1，逐帧衰减
let blockWave = 0;         // 摇摆值，按 B 键置 1，逐帧衰减

let bouncers = [];         // 活泼跳动的彩色小圆点数组

/* ---------- 2. 三套配色主题：背景 / 墨色 / 红 / 蓝 / 黄 ---------- */

const themes = [
  {
    name: "原色",            // 主题一：原海报经典包豪斯配色
    bg:     [245, 240, 230], // 暖米白背景
    ink:    [20, 20, 20],    // 墨色：黑块、斜线、文字
    red:    [210, 50, 40],   // 正红：竖条与圆心
    blue:   [30, 90, 200],   // 钴蓝：主弧
    yellow: [240, 190, 30]   // 明黄：色块
  },
  {
    name: "暗夜反白",        // 主题二：黑底反白，彩色元素保留
    bg:     [22, 22, 26],    // 深灰黑背景
    ink:    [245, 240, 230], // 反白：原墨色位置改为暖白
    red:    [210, 50, 40],   // 红保留
    blue:   [70, 125, 220],  // 蓝略提亮，适应暗底
    yellow: [240, 190, 30]   // 黄保留
  },
  {
    name: "米灰低饱和",      // 主题三：灰调低饱和，更沉静
    bg:     [228, 223, 213], // 米灰背景
    ink:    [55, 52, 48],    // 墨色偏暖灰
    red:    [178, 82, 72],   // 红降饱和
    blue:   [92, 112, 152],  // 蓝降饱和
    yellow: [198, 168, 92]   // 黄降饱和
  }
];

/* ---------- 3. p5 生命周期：setup() 只在页面加载时执行一次 ---------- */

function setup() {
  createCanvas(380, 570);                        // 固定竖版海报尺寸 380×570
  describe("活泼互动的包豪斯几何海报，弹跳弧段、错位色块、跳动圆点与可互动黑块，带鼠标键盘交互"); // 无障碍描述

  /* 初始化 5 个上下跳动的彩色小圆点，散布在右侧区域 */
  for (let i = 0; i < 5; i++) {
    bouncers.push({
      x: random(180, 340),                       // 横坐标在右侧随机
      baseY: random(120, 480),                    // 基准纵坐标随机
      r: random(4, 8),                            // 半径随机
      phase: random(TWO_PI),                      // 随机相位，避免同步跳动
      speed: random(1.5, 2.5),                    // 弹跳节奏速度
      color: floor(random(3))                     // 颜色下标：0 红 / 1 蓝 / 2 黄
    });
  }
}

/* ---------- 4. p5 生命周期：draw() 每帧（约每秒 60 次）循环执行 ---------- */

function draw() {
  const t = themes[themeIndex];                   // 取出当前主题配色对象

  /* 4.1 铺背景色：每帧整帧重绘，保证画面干净、不留残影 */
  background(t.bg[0], t.bg[1], t.bg[2]);

  /* 4.2 计算本帧动态参数：时间相位、噪声漂移、鼠标视差、脉冲缩放 */
  const time = frameCount * 0.03;                // 时间相位，频率比上一版更快更活泼
  const px = (mouseX - width / 2) * 0.06;        // 鼠标视差横向分量（系数加大，跟随更明显）
  const py = (mouseY - height / 2) * 0.06;       // 鼠标视差纵向分量
  const scalePulse = 1 + pulse * 0.08;           // 主弧脉冲缩放系数
  const drift = chaos * 20;                       // 噪声漂移幅度，随解构度放大
  const hop = abs(sin(time * 1.6));              // 弹跳曲线：0~1 的起伏，模拟上下蹦跳

  /* 4.3 绘制可互动的左侧黑色长方形 */
  drawBlackBlock(t, time, hop);

  /* 4.4 主视觉：解构的同心弧段（蓝弧 + 背景挖空弧 + 漂移红心） */
  const cx = 250 + px * 0.8 + (noise(time, 1) - 0.5) * drift;  // 弧心横坐标
  const cy = 180 + py * 0.8 + (noise(time, 2) - 0.5) * drift - hop * 10; // 弧心纵坐标，叠加弹跳
  const rot = time * 0.6;                        // 弧段旋转角，速度加快
  const gap = map(chaos, 0, 1, 0.15, TWO_PI * 0.7); // 弧段缺口，随解构度变大

  /* 4.4.1 蓝色主弧：粗描边弧段，留出缺口 */
  noFill();
  stroke(t.blue[0], t.blue[1], t.blue[2]);
  strokeWeight(26);
  arc(cx, cy, 180 * scalePulse, 180 * scalePulse, rot, rot + TWO_PI - gap);

  /* 4.4.2 背景色挖空弧：内侧细弧，形成环形层次 */
  stroke(t.bg[0], t.bg[1], t.bg[2]);
  strokeWeight(12);
  arc(cx, cy, 90 * scalePulse, 90 * scalePulse, rot + 1, rot + 1 + TWO_PI - gap * 0.8);

  /* 4.4.3 红色圆心：随噪声小幅漂移的实心圆点 */
  noStroke();
  fill(t.red[0], t.red[1], t.red[2]);
  const dotX = cx + (noise(time, 5) - 0.5) * drift * 0.6;
  const dotY = cy + (noise(time, 6) - 0.5) * drift * 0.6;
  circle(dotX, dotY, 36 * scalePulse);

  /* 4.5 黄色块解构：两块倾斜、错位、带弹跳的矩形 */
  push();
  translate(190 + px * 0.5, 360 + py * 0.5 - hop * 8); // 叠加纵向弹跳
  rotate(-0.12 + chaos * 0.25 + sin(time) * 0.08);     // 摆动幅度加大
  fill(t.yellow[0], t.yellow[1], t.yellow[2]);
  rect(-60, -30, 120, 60);
  pop();

  push();
  translate(252 + px * 0.4, 332 + hop * 6);            // 小错位块反向弹跳
  rotate(0.2 - chaos * 0.15);
  fill(t.yellow[0], t.yellow[1], t.yellow[2]);
  rect(-25, -15, 50, 30);
  pop();

  /* 4.6 三角形解构：两条斜边 + 一条噪声摆动的底边斜线 */
  stroke(t.ink[0], t.ink[1], t.ink[2]);
  strokeWeight(3);
  line(170 + px * 0.3, 470 - hop * 6, 230 + px * 0.3, 400 - hop * 6);
  line(290 + px * 0.3, 470 - hop * 6, 230 + px * 0.3, 400 - hop * 6);
  const swing = noise(time, 3) * chaos * 30;
  line(170, 470 + swing, 290, 470);

  /* 4.7 抽象细线：原装饰线 + 一条左右漂移的竖线 */
  stroke(t.ink[0], t.ink[1], t.ink[2], 40);
  strokeWeight(1);
  line(134, 240, 380, 240);
  line(134, 340, 170, 340);
  line(290, 400, 380, 400);
  const vx = 200 + noise(time, 4) * chaos * 40;
  line(vx, 60, vx, 510);

  /* 4.8 绘制上下跳动的彩色小圆点 */
  drawBouncers(t, time);

  /* 4.9 交互层：点击迸发的几何碎片 */
  drawFragments(t);

  /* 4.10 鼠标跟随光晕：低透明度墨色大圆 */
  noStroke();
  fill(t.ink[0], t.ink[1], t.ink[2], 18);
  ellipse(mouseX, mouseY, 120);

  /* 4.11 底部标题文字 BAUHAUS */
  fill(t.ink[0], t.ink[1], t.ink[2]);
  textSize(20);
  textFont("sans-serif");
  textAlign(CENTER, BOTTOM);
  text("BAUHAUS", 190, 550);

  /* 4.12 脉冲与互动状态逐帧衰减 */
  pulse *= 0.95;
  blockBounce *= 0.9;
  blockWave *= 0.98;
}

/* ---------- 5. 左侧黑色长方形：互动绘制 ---------- */

function drawBlackBlock(t, time, hop) {
  /* 5.1 判断鼠标是否悬停在黑块区域内（左侧 130 像素宽） */
  const targetHover = (mouseX >= 0 && mouseX < 130) ? 1 : 0;
  blockHover += (targetHover - blockHover) * 0.12;   // 平滑逼近悬停目标值

  /* 5.2 黑块几何参数：悬停拉伸 + 按下回弹 + B 键摇摆平移 */
  const bw = 120 + blockHover * 20 + blockBounce * 15; // 宽度：基准 + 悬停变宽 + 回弹
  const waveX = sin(time * 8) * blockWave * 18;        // 摇摆水平位移
  const lift = hop * 6;                                 // 随节拍轻微上下起伏

  /* 5.3 颜色过渡：墨色 →（悬停）蓝 →（按下回弹）红 */
  const cInk = color(t.ink[0], t.ink[1], t.ink[2]);    // 墨色基准
  const cBlue = color(t.blue[0], t.blue[1], t.blue[2]); // 悬停目标蓝
  const cRed = color(t.red[0], t.red[1], t.red[2]);     // 回弹目标红
  let bc = lerpColor(cInk, cBlue, blockHover);          // 先向蓝色过渡
  bc = lerpColor(bc, cRed, blockBounce);                // 再叠加红色回弹

  noStroke();
  fill(bc);                                             // 过渡后的颜色填充黑块
  rect(waveX, -lift, bw, 570 + lift);                   // 画互动黑块（含摇摆与起伏）

  /* 5.4 黑块内部三条彩色竖条，随节拍上下生长跳动 */
  const stripeColors = [t.red, t.yellow, t.blue];        // 竖条取红 / 黄 / 蓝
  for (let i = 0; i < 3; i++) {
    const sx = 24 + i * 32;                             // 三条竖条横向排布
    const sh = 30 + abs(sin(time * 2 + i * 1.2)) * 50;  // 高度随节拍弹跳
    const sc = stripeColors[i];                         // 取对应颜色
    fill(sc[0], sc[1], sc[2], 200);                     // 半透明彩色
    rect(waveX + sx, 470 - sh, 10, sh);                // 从底部向上生长的竖条
  }
}

/* ---------- 6. 弹跳小圆点：更新并绘制 ---------- */

function drawBouncers(t, time) {
  const palette = [t.red, t.blue, t.yellow];           // 圆点可取色：红 / 蓝 / 黄
  noStroke();
  for (const b of bouncers) {                           // 遍历每个弹跳圆点
    /* 纵向位置：基准高度减去弹跳曲线乘以幅度，形成上下蹦跳 */
    const by = b.baseY - abs(sin(time * b.speed + b.phase)) * 55;
    const c = palette[b.color];                         // 取圆点颜色
    fill(c[0], c[1], c[2], 220);                       // 实色填充
    circle(b.x, by, b.r * 2);                           // 画圆点（直径 = 2×半径）
  }
}

/* ---------- 7. 碎片绘制与更新 ---------- */

function drawFragments(t) {
  const palette = [t.red, t.blue, t.yellow, t.ink];    // 碎片可取色

  for (let i = fragments.length - 1; i >= 0; i--) {
    const f = fragments[i];

    f.vx *= 0.96;                                       // 水平速度阻尼（略快于上一版）
    f.vy *= 0.96;                                       // 垂直速度阻尼
    f.x += f.vx;
    f.y += f.vy;
    f.rot += f.vr;
    f.life--;

    const alpha = map(f.life, 0, f.maxLife, 0, 220);
    const c = palette[f.color];

    push();
    translate(f.x, f.y);
    rotate(f.rot);
    noStroke();
    fill(c[0], c[1], c[2], alpha);

    if (f.kind === 0) {                                 // 类型 0：小方块
      rect(-f.size / 2, -f.size / 2, f.size, f.size);
    } else if (f.kind === 1) {                          // 类型 1：短线段
      stroke(c[0], c[1], c[2], alpha);
      strokeWeight(2);
      line(-f.size, 0, f.size, 0);
      noStroke();
    } else {                                            // 类型 2：小圆点
      circle(0, 0, f.size);
    }
    pop();

    if (f.life <= 0) fragments.splice(i, 1);
  }
}

/* ---------- 8. 鼠标交互回调 ---------- */

function mousePressed() {
  pulse = 1;                                            // 主弧脉冲放大
  if (mouseX < 130) blockBounce = 1;                    // 点在黑块上：触发黑块回弹变红
  for (let i = 0; i < 20; i++) {                        // 一次迸发 20 个碎片（更多更热闹）
    fragments.push(spawnFragment(mouseX, mouseY));
  }
  return false;
}

/* ---------- 9. 键盘交互回调 ---------- */

function keyPressed() {
  if (key === ' ') {                                   // 空格：切换配色主题
    themeIndex = (themeIndex + 1) % themes.length;
  } else if (key === 'ArrowUp') {                      // ↑：提高解构度
    chaos = min(chaos + 0.1, 1);
  } else if (key === 'ArrowDown') {                    // ↓：降低解构度
    chaos = max(chaos - 0.1, 0);
  } else if (key === 'b' || key === 'B') {             // B：黑块左右摇摆
    blockWave = 1;
  } else if (key === 'r' || key === 'R') {             // R：复位
    fragments = [];
    pulse = 0;
    blockBounce = 0;
    blockWave = 0;
    chaos = 0.5;
  }
  return false;
}

/* ---------- 10. 辅助函数 ---------- */

/* 10.1 在指定位置生成随机类型、随机颜色的碎片对象 */
function spawnFragment(x, y) {
  return {
    x: x,
    y: y,
    vx: random(-2, 2),                                 // 速度范围加大，碎片飞得更开
    vy: random(-2, 2),
    rot: random(TWO_PI),
    vr: random(-0.12, 0.12),
    size: random(3, 8),
    kind: floor(random(3)),
    color: floor(random(4)),
    life: random(40, 90),
    maxLife: 90
  };
}

/* 10.2 窗口尺寸改变时保持海报固定比例，重新铺背景 */
function windowResized() {
  resizeCanvas(380, 570);
  background(themes[themeIndex].bg);
}
//（注：内容由AI生成）
