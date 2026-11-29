// The pasar malam stage: a dark night sky, a ferris wheel silhouette and
// string lights kept in the upper third, stalls at the back, and a clean
// mid-value band behind the fighters so the sprites and sparks stay readable.
import { GROUND_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

const LIGHT_COLORS = ['#ffd23e', '#ff7a59', '#7ee8d2', '#ff9ecf', '#9ecfff'];

export function createStage(random) {
  const bulbs = [];
  for (let strand = 0; strand < 3; strand += 1) {
    const y0 = 46 + strand * 34;
    const sag = 26 + strand * 8;
    for (let i = 0; i <= 24; i += 1) {
      const x = (i / 24) * VIEW_WIDTH;
      const y = y0 + Math.sin((i / 24) * Math.PI) * sag;
      bulbs.push({ x, y, color: LIGHT_COLORS[(i + strand * 3) % LIGHT_COLORS.length], phase: random.next() * Math.PI * 2 });
    }
  }
  const crowd = [];
  for (let i = 0; i < 26; i += 1) {
    crowd.push({ x: 30 + random.next() * (VIEW_WIDTH - 60), h: 26 + random.next() * 22, bob: random.next() * Math.PI * 2 });
  }
  return { bulbs, crowd, wheelAngle: 0 };
}

function drawFerrisWheel(ctx, t, cx, cy, radius) {
  ctx.save();
  ctx.strokeStyle = '#241a3d';
  ctx.fillStyle = '#241a3d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.moveTo(cx - radius * 0.7, cy - radius * 0.7);
  ctx.lineTo(cx + radius * 0.7, cy + radius * 0.7);
  ctx.moveTo(cx + radius * 0.7, cy - radius * 0.7);
  ctx.lineTo(cx - radius * 0.7, cy + radius * 0.7);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = t * 0.05 + (i / 8) * Math.PI * 2;
    const gx = cx + Math.cos(a) * radius;
    const gy = cy + Math.sin(a) * radius;
    ctx.beginPath();
    ctx.arc(gx, gy, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 16, GROUND_Y);
  ctx.lineTo(cx, cy + radius * 0.4);
  ctx.lineTo(cx + 16, GROUND_Y);
  ctx.stroke();
  ctx.restore();
}

function drawStall(ctx, x, y, w, awning, sign) {
  ctx.save();
  ctx.fillStyle = '#1d1430';
  ctx.fillRect(x, y - 118, w, 118);
  ctx.fillStyle = awning;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? awning : '#2a1c44';
    ctx.fillRect(x + (i * w) / 5, y - 142, w / 5, 26);
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sign, x + w / 2, y - 104);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(x + 8, y - 96, w - 16, 4);
  ctx.restore();
}

export function drawStage(ctx, stage, t) {
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#120e26');
  sky.addColorStop(0.55, '#241a3d');
  sky.addColorStop(1, '#33244d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // No moon: the string lights and the wheel already sell the night, and a
  // moon keeps landing behind the health bars.

  // Ferris wheel silhouette, upper right.
  drawFerrisWheel(ctx, t, 1090, 150, 96);

  // Stalls at the back, left and right, below the lights.
  drawStall(ctx, 30, 470, 190, '#c0392b', 'SATE AYAM');
  drawStall(ctx, 1060, 470, 190, '#247a5c', 'ES CAMPUR');
  drawStall(ctx, 250, 486, 150, '#8e44ad', 'GORENGAN');

  // String lights across the top.
  for (const bulb of stage.bulbs) {
    const glow = 0.65 + 0.35 * Math.sin(t * 2 + bulb.phase);
    ctx.globalAlpha = glow;
    ctx.fillStyle = bulb.color;
    ctx.beginPath();
    ctx.arc(bulb.x, bulb.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow * 0.25;
    ctx.beginPath();
    ctx.arc(bulb.x, bulb.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crowd silhouettes along the back, small and dark.
  ctx.fillStyle = '#160f28';
  for (const person of stage.crowd) {
    const bob = Math.sin(t * 1.4 + person.bob) * 2;
    const x = person.x;
    const top = 470 - person.h + bob;
    ctx.beginPath();
    ctx.arc(x, top, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8, top + 6, 16, person.h - 4);
  }

  // Clean mid band behind the fighters, then the ground.
  ctx.fillStyle = '#1c1332';
  ctx.fillRect(0, 470, VIEW_WIDTH, GROUND_Y - 470);
  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
  ground.addColorStop(0, '#3a2b55');
  ground.addColorStop(1, '#241a38');
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#ffd23e';
  ctx.globalAlpha = 0.5;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 3);
  ctx.globalAlpha = 1;
  // Rope boundary of the fighting ring.
  ctx.strokeStyle = '#ffd23e';
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y - 2);
  ctx.lineTo(1220, GROUND_Y - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
