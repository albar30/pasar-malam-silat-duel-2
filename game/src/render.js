// Everything on screen: the stage, the two fighters with distinct
// silhouettes and attack poses, the HUD (health, meter, timer, round pips),
// sparks, and the title / round / winner overlays.
import { GROUND_Y, MAX_HP, MAX_METER, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { drawStage } from './stage.js';
import { attackBox } from './fighters.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './rounds.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A stylised silat fighter drawn from code: head, torso, sarong or kebaya,
 *  arms and legs posed by state, so Jaka and Sari read apart at a glance. */
function drawFighter(ctx, f, t) {
  const def = f.def;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const h = def.height;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + x) * 2 : 0;
  const crouch = f.state === 'block' ? 10 : f.state === 'attack' && f.attack && f.attack.name === 'sweep' ? 16 : 0;

  ctx.save();
  ctx.translate(x, y - crouch);
  // The drawing is laid out for a 168 px fighter; scale it to this fighter's height.
  const s = def.height / 168;
  ctx.scale(s, s);
  if (f.state === 'ko') {
    // Fallen flat, head toward the winner.
    ctx.rotate(dir * Math.PI * 0.46);
    ctx.translate(0, -6);
  } else if (f.state === 'hit') {
    ctx.rotate(dir * -0.12);
  }

  const skin = def.skin;
  const top = def.color;
  const dark = def.dark;
  const accent = def.accent;

  // Legs: Jaka in a wide red sarong, Sari in slim dark trousers.
  ctx.fillStyle = def.id === 'jaka' ? '#c0392b' : '#1d2f52';
  if (def.id === 'jaka') {
    ctx.beginPath();
    ctx.moveTo(-16, -62);
    ctx.lineTo(16, -62);
    ctx.lineTo(22, 0);
    ctx.lineTo(-22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-22, -8, 44, 5);
  } else {
    const stepSwing = f.state === 'walk' ? Math.sin(t * 10) * 10 : 0;
    ctx.fillRect(-14 + stepSwing, -62, 11, 62);
    ctx.fillRect(3 - stepSwing, -62, 11, 62);
  }

  // Torso.
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(-17, -118);
  ctx.lineTo(17, -118);
  ctx.lineTo(14, -62);
  ctx.lineTo(-14, -62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-17, -118, 34, 5);

  // Selendang (Sari): a flowing sash behind her.
  if (def.id === 'sari') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-dir * 12, -108);
    const wave = Math.sin(t * 4) * 10;
    ctx.quadraticCurveTo(-dir * 52, -96 + wave, -dir * 74, -70 + wave);
    ctx.stroke();
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -132 - bob, 15, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'jaka') {
    // Red headband with knot.
    ctx.fillStyle = '#e8442e';
    ctx.fillRect(-15, -146 - bob, 30, 7);
    ctx.fillRect(dir * 10, -146 - bob, 12, 5);
  } else {
    // Hair bun.
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.arc(-dir * 4, -144 - bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-15, -146 - bob, 30, 5);
  }
  // Eye, always looking at the opponent.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(dir * 6, -132 - bob, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Arms, posed by what the fighter is doing.
  ctx.strokeStyle = skin;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const reach = attackBox(f);
  const striking = f.state === 'attack' && f.attackPhase === 'active';
  if (f.state === 'block') {
    // Forearms crossed in front.
    ctx.beginPath();
    ctx.moveTo(-6, -112);
    ctx.lineTo(dir * 26, -96);
    ctx.moveTo(6, -112);
    ctx.lineTo(dir * 26, -118);
    ctx.stroke();
  } else if (striking && f.attack) {
    const ext = f.attack.range;
    if (f.attack.name === 'uppercut' || f.attack.name === 'special') {
      ctx.beginPath();
      ctx.moveTo(0, -112);
      ctx.lineTo(dir * 22, -158);
      ctx.stroke();
    } else if (f.attack.name === 'sweep') {
      // Leg sweep: draw the sweeping leg instead of an arm.
      ctx.strokeStyle = dark;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(dir * ext * 0.7, -14);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-6, -112);
      ctx.lineTo(dir * 14, -92);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -112);
      ctx.lineTo(dir * ext * 0.75, -118);
      ctx.stroke();
    }
  } else if (f.state === 'win') {
    // Winner raises a fist.
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.lineTo(dir * 10, -164);
    ctx.stroke();
  } else {
    // Guard: fists up, bouncing.
    const guard = Math.sin(t * 3 + x) * 3;
    ctx.beginPath();
    ctx.moveTo(-4, -112);
    ctx.lineTo(dir * 20, -108 + guard);
    ctx.moveTo(4, -112);
    ctx.lineTo(dir * 24, -122 + guard);
    ctx.stroke();
  }

  // Range arc: a faint trail while a strike is active, so the reach reads
  // in a still screenshot.
  if (striking && f.attack && f.attack.range < 900) {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const arcR = f.attack.range * 0.8;
    const cy = -118;
    ctx.arc(0, cy, arcR, dir > 0 ? -0.7 : Math.PI - 0.7, dir > 0 ? 0.7 : Math.PI + 0.7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Block shield flash.
  if (f.state === 'block') {
    ctx.strokeStyle = '#9fd8ff';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 30, -100, 34, -1.2, 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, hp, color, flip) {
  ctx.fillStyle = '#0d0a18';
  roundRect(ctx, x, y, w, 26, 6);
  ctx.fill();
  const frac = Math.max(0, hp / MAX_HP);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  const bw = (w - 6) * frac;
  if (flip) {
    roundRect(ctx, x + 3 + (w - 6 - bw), y + 3, bw, 20, 4);
  } else {
    roundRect(ctx, x + 3, y + 3, bw, 20, 4);
  }
  ctx.fill();
}

function drawMeterBar(ctx, x, y, w, meter, color) {
  ctx.fillStyle = '#0d0a18';
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = meter >= 50 ? color : '#5a4a7a';
  roundRect(ctx, x + 2, y + 2, (w - 4) * (meter / MAX_METER), 6, 3);
  ctx.fill();
}

function drawPips(ctx, x, y, won, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : '#3a2b55';
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('JAKA', 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText('SARI', VIEW_WIDTH - 40, 44);
  drawHealthBar(ctx, 40, 56, 480, p1.hp, '#e8442e', false);
  drawHealthBar(ctx, VIEW_WIDTH - 520, 56, 480, p2.hp, '#2e7fe8', true);
  drawMeterBar(ctx, 40, 88, 480, p1.meter, '#ffd23e');
  drawMeterBar(ctx, VIEW_WIDTH - 520, 88, 480, p2.meter, '#7ee8d2');
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('P1 · WASD + F/G/H', 40, 116);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7ee8d2';
  ctx.fillText('P2 · PANAH + , . /', VIEW_WIDTH - 40, 116);
  drawPips(ctx, 40, 140, p1.roundsWon, '#e8442e');
  drawPips(ctx, VIEW_WIDTH - 84, 140, p2.roundsWon, '#2e7fe8');

  // Timer in the middle.
  ctx.fillStyle = '#0d0a18';
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH / 2, 70, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(Math.max(0, match.timeLeft))), VIEW_WIDTH / 2, 81);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`RONDE ${match.round}`, VIEW_WIDTH / 2, 128);
}

function drawProjectiles(ctx, combat) {
  for (const p of combat.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.vx > 0 ? 0 : Math.PI);
    // A wavy keris blade.
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(-18, -3, 8, 6);
    ctx.restore();
    ctx.strokeStyle = '#7ee8d2';
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - (p.vx > 0 ? 26 : -26), p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawSparks(ctx, combat) {
  for (const s of combat.sparks) {
    const frac = 1 - s.t / s.life;
    ctx.globalAlpha = frac;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * frac + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 2 * frac, s.y);
    ctx.lineTo(s.x + s.size * 2 * frac, s.y);
    ctx.moveTo(s.x, s.y - s.size * 2 * frac);
    ctx.lineTo(s.x, s.y + s.size * 2 * frac);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const f of combat.floats) {
    const frac = 1 - f.t / f.life;
    ctx.globalAlpha = frac;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function banner(ctx, big, small, bigColor) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(13, 10, 24, 0.55)';
  ctx.fillRect(0, 210, VIEW_WIDTH, 150);
  ctx.fillStyle = bigColor;
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(big, VIEW_WIDTH / 2, 300);
  if (small) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(small, VIEW_WIDTH / 2, 340);
  }
  ctx.restore();
}

export function createRenderer(canvas, stage) {
  const ctx = canvas.getContext('2d');
  return {
    /** Draw the match in its current screen. `t` is seconds since boot. */
    draw(match, screen, t) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      drawStage(ctx, stage, t);
      drawProjectiles(ctx, match.combat);
      drawFighter(ctx, match.p1, t);
      drawFighter(ctx, match.p2, t);
      drawSparks(ctx, match.combat);
      if (screen !== SCREEN_TITLE) drawHud(ctx, match);

      if (screen === SCREEN_TITLE) {
        ctx.fillStyle = 'rgba(13, 10, 24, 0.3)';
        ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd23e';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('DUEL SILAT DI PASAR MALAM', VIEW_WIDTH / 2, 118);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 70px sans-serif';
        ctx.fillText('DUEL SILAT', VIEW_WIDTH / 2, 205);
        ctx.fillStyle = '#7ee8d2';
        ctx.font = 'bold 38px sans-serif';
        ctx.fillText('PASAR MALAM', VIEW_WIDTH / 2, 255);
        ctx.fillStyle = '#e8442e';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('JAKA  ·  SILAT BETAWI', 420, 320);
        ctx.fillStyle = '#2e7fe8';
        ctx.fillText('SARI  ·  SILAT MINANG', 860, 320);
        ctx.fillStyle = '#ffffff';
        ctx.font = '20px sans-serif';
        ctx.fillText('Dua petarung, satu layar. Best of 3 ronde, 60 detik per ronde.', VIEW_WIDTH / 2, 352);
        ctx.fillStyle = '#ffd23e';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('TEKAN ENTER ATAU KLIK UNTUK MULAI', VIEW_WIDTH / 2, 660);
        ctx.fillStyle = '#cfc6e8';
        ctx.font = '18px sans-serif';
        ctx.fillText('P1: A/D gerak · W lompat · S tahan · F pukulan · G uppercut · H special', VIEW_WIDTH / 2, 692);
        ctx.fillText('P2: ←/→ gerak · ↑ lompat · ↓ tahan · , sapuan · . selendang · / keris · Shift special', VIEW_WIDTH / 2, 714);
      } else if (match.phase === PHASE_INTRO) {
        banner(ctx, `RONDE ${match.round}`, 'SIAP...', '#ffd23e');
      } else if (match.phase === PHASE_ROUND_END) {
        banner(ctx, match.endReason, match.roundWinner ? `${match.roundWinner.def.name} MENANG RONDE INI` : '', '#ff5a2e');
      } else if (match.phase === PHASE_MATCH_END && match.winner) {
        banner(ctx, `${match.winner.def.name} MENANG!`, 'Tekan Enter atau klik untuk tanding ulang', match.winner.def.color);
      } else if (screen === SCREEN_PAUSED) {
        banner(ctx, 'JEDA', 'Tekan P untuk lanjut', '#ffffff');
      }
    },
  };
}
