// main.ts — Comet Cup Soccer generator (Node 22+ TypeScript)
// Run:  node main.ts
// It writes the complete offline game into game/ :
//   game/index.html, game/style.css, game/game.js
// No network, no dependencies, no make.fun kit — just the game.
// Original teams / art / names. Do not copy any commercial game.
import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "game");

const INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Comet Cup Soccer - Azure Comets vs Crimson Foxes</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main class="wrap">
<header class="top">
<h1>COMET CUP SOCCER</h1>
<p class="sub">Azure Comets (blue, you) vs Crimson Foxes (red, computer) - original game, plays offline</p>
</header>
<section class="scoreboard" aria-label="Scoreboard">
<div class="team blue"><span class="dot"></span><span>Azure Comets</span><strong id="scoreBlue">0</strong></div>
<div class="clockbox"><div id="clock">02:00</div><div id="status">Press Start - 2:00 match</div></div>
<div class="team red"><strong id="scoreRed">0</strong><span>Crimson Foxes</span><span class="dot"></span></div>
</section>
<div class="controls-row">
<button id="startBtn">Start match</button>
<button id="pauseBtn">Pause (P)</button>
<button id="restartBtn">Restart (R)</button>
<button id="muteBtn">Sound on (M)</button>
</div>
<div class="power"><label>Shot power</label><div class="bar"><div id="powerFill"></div></div><span id="powerLabel">Hold Space to charge, release to shoot</span></div>
<div class="stage">
<canvas id="pitch" width="960" height="600"></canvas>
<div id="overlay" class="overlay"><div class="overlay-card"><h2 id="overlayTitle">Comet Cup Soccer</h2><p id="overlayText">You are blue, attacking the right goal. Press Start to kick off.</p><button id="overlayBtn">Start match</button></div></div>
<div id="banner" class="banner" hidden>GOAL!</div>
</div>
<section class="help">
<h2>How to play</h2>
<ul>
<li><b>Move:</b> WASD or Arrow keys - you control the blue player with the yellow ring (it auto-switches to the blue player nearest the ball).</li>
<li><b>Mouse:</b> Move the mouse to aim. Click and hold to charge a shot toward the mouse, release to shoot. Clicking the pitch also sets a run-to point.</li>
<li><b>Shoot:</b> Hold <b>Space</b> to charge, release to shoot toward the right goal (or toward the mouse if you moved it). <b>Shift</b> = sprint. <b>X</b> = pass to a teammate.</li>
<li><b>Pause / Restart / Sound:</b> <b>P</b> pause, <b>R</b> restart, <b>M</b> mute. The buttons above do the same.</li>
<li><b>Match:</b> 2:00 on the clock. Most goals wins. After a goal, kick-off resets at the centre. At 00:00 the whistle blows and the winner is shown.</li>
</ul>
<p class="note">Offline only - no network, no accounts, no downloads. Sounds are made with WebAudio. Original teams, art and names.</p>
</section>
<footer><p>Built for the make.fun "Make the best soccer game" bounty. Azure Comets vs Crimson Foxes.</p></footer>
</main>
<script src="game.js"></script>
</body>
</html>
`;

const STYLE_CSS = `* { box-sizing: border-box; }
body { margin: 0; background: #0b1f14; color: #eef7f0; font-family: Arial, Helvetica, sans-serif; }
.wrap { max-width: 1020px; margin: 0 auto; padding: 16px; }
.top h1 { margin: 0; font-size: 30px; letter-spacing: 2px; }
.top .sub { margin: 4px 0 12px; color: #b9d6c2; }
.scoreboard { display: flex; align-items: center; justify-content: space-between; background: #123524; border: 1px solid #2c5a40; border-radius: 12px; padding: 10px 16px; }
.team { display: flex; align-items: center; gap: 10px; font-weight: bold; }
.team strong { font-size: 34px; }
.team.blue .dot { background: #2f7bff; }
.team.red .dot { background: #ff4d4d; }
.dot { width: 16px; height: 16px; border-radius: 50%; display: inline-block; }
.clockbox { text-align: center; }
#clock { font-size: 32px; font-weight: bold; font-variant-numeric: tabular-nums; }
#status { font-size: 13px; color: #b9d6c2; }
.controls-row { display: flex; gap: 8px; margin: 12px 0; flex-wrap: wrap; }
button { background: #ffd23f; color: #12210f; border: none; border-radius: 8px; padding: 10px 14px; font-size: 15px; font-weight: bold; cursor: pointer; }
button:hover { background: #ffe27a; }
.power { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; font-size: 14px; }
.power .bar { flex: 1; height: 14px; background: #1c3a2a; border-radius: 7px; overflow: hidden; }
#powerFill { height: 100%; width: 0%; background: linear-gradient(90deg, #ffd23f, #ff7b2f, #ff4d4d); }
.stage { position: relative; }
canvas { width: 100%; height: auto; display: block; background: #2e9e4f; border-radius: 12px; border: 3px solid #ffffff; }
.overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.55); border-radius: 12px; }
.overlay[hidden] { display: none; }
.overlay-card { background: #10281a; border: 1px solid #3a7a52; border-radius: 14px; padding: 22px; text-align: center; max-width: 420px; }
.overlay-card h2 { margin: 0 0 8px; }
.banner { position: absolute; left: 50%; top: 38%; transform: translate(-50%, -50%); background: #ffd23f; color: #12210f; font-size: 52px; font-weight: bold; padding: 10px 28px; border-radius: 14px; box-shadow: 0 8px 30px rgba(0,0,0,0.5); }
.banner[hidden] { display: none; }
.help { background: #123524; border: 1px solid #2c5a40; border-radius: 12px; padding: 12px 18px; margin-top: 14px; }
.help h2 { margin: 6px 0; }
.help li { margin: 6px 0; line-height: 1.5; }
.note, footer { color: #b9d6c2; font-size: 13px; }
`;

const GAME_JS = `'use strict';
// Comet Cup Soccer — Azure Comets (blue, you) vs Crimson Foxes (red, AI)
// Original game. Offline, no network. Canvas 960x600. 2:00 match.
var canvas = document.getElementById('pitch');
var ctx = canvas.getContext('2d');
var W = 960, H = 600;
var GOAL_TOP = 250, GOAL_BOTTOM = 350;
var MATCH_SECONDS = 120;
var state = 'menu'; // menu | playing | paused | goal | ended
var timeLeft = MATCH_SECONDS;
var scoreBlue = 0, scoreRed = 0;
var shotsBlue = 0, shotsRed = 0;
var charge = 0, charging = false;
var mouse = { x: 700, y: 300, down: false, active: false };
var clickTarget = null;
var keys = {};
var goalTimer = 0;
var switchTimer = 0;
var muted = false;
var audioCtx = null;
var controlled = null;

function $(id) { return document.getElementById(id); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  var m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? '0' + m : '' + m) + ':' + (r < 10 ? '0' + r : '' + r);
}
function audio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') { audioCtx.resume(); }
  return audioCtx;
}
function tone(freq, dur, type, vol, delay) {
  if (muted) return;
  var ac = audio(); if (!ac) return;
  var t0 = ac.currentTime + (delay || 0);
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function playKick() { tone(160, 0.12, 'triangle', 0.25); tone(90, 0.1, 'sine', 0.2, 0.01); }
function playWhistle(times) {
  var i; for (i = 0; i < (times || 1); i++) { tone(2350, 0.28, 'square', 0.08, i * 0.35); }
}
function playGoal() {
  tone(523, 0.16, 'triangle', 0.18, 0);
  tone(659, 0.16, 'triangle', 0.18, 0.14);
  tone(784, 0.3, 'triangle', 0.2, 0.28);
  tone(1047, 0.35, 'triangle', 0.16, 0.44);
}
function playClick() { tone(700, 0.06, 'sine', 0.08); }

// ---- Teams / players ----
function makePlayer(team, role, x, y, num) {
  return { team: team, role: role, num: num, x: x, y: y, hx: x, hy: y, vx: 0, vy: 0, r: 14, speed: 215 };
}
var players = [];
var ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 8 };
function buildTeams() {
  players = [
    makePlayer('blue', 'GK', 58, 300, 1),
    makePlayer('blue', 'DF', 205, 165, 2),
    makePlayer('blue', 'DF', 205, 435, 3),
    makePlayer('blue', 'MF', 360, 300, 4),
    makePlayer('blue', 'FW', 470, 300, 5),
    makePlayer('red', 'GK', W - 58, 300, 1),
    makePlayer('red', 'DF', W - 205, 165, 2),
    makePlayer('red', 'DF', W - 205, 435, 3),
    makePlayer('red', 'MF', W - 360, 300, 4),
    makePlayer('red', 'FW', W - 470, 300, 5)
  ];
  controlled = players[4];
}
function resetPositions(kickoffTeam) {
  var i, p;
  for (i = 0; i < players.length; i++) { p = players[i]; p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; }
  ball.x = W / 2; ball.y = H / 2; ball.vx = 0; ball.vy = 0;
  if (kickoffTeam === 'red') { ball.x = W / 2 - 30; } else { ball.x = W / 2 + 30; }
  clickTarget = null; charge = 0; charging = false;
  pickControlled();
}
function resetMatch() {
  buildTeams();
  scoreBlue = 0; scoreRed = 0; shotsBlue = 0; shotsRed = 0;
  timeLeft = MATCH_SECONDS; goalTimer = 0;
  resetPositions('blue');
  updateHUD();
}
function pickControlled() {
  var best = null, bestD = 1e9, i, p, d;
  for (i = 0; i < players.length; i++) {
    p = players[i];
    if (p.team !== 'blue' || p.role === 'GK') continue;
    d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) controlled = best;
}
function nearestTeammate(p) {
  var best = null, bestD = 1e9, i, q, d;
  for (i = 0; i < players.length; i++) {
    q = players[i];
    if (q.team !== p.team || q === p) continue;
    d = dist(q.x, q.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

// ---- Shooting / passing ----
function aimPoint() {
  if (mouse.active) return { x: mouse.x, y: mouse.y };
  return { x: 930, y: 300 };
}
function shoot(power) {
  var a = aimPoint();
  var dx = a.x - ball.x, dy = a.y - ball.y;
  var len = Math.sqrt(dx * dx + dy * dy) || 1;
  var speed = 340 + power * 560;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  shotsBlue++;
  playKick();
}
function passBall() {
  if (!controlled) return;
  var t = nearestTeammate(controlled);
  if (!t) return;
  var dx = t.x - ball.x, dy = t.y - ball.y;
  var len = Math.sqrt(dx * dx + dy * dy) || 1;
  ball.vx = (dx / len) * 420; ball.vy = (dy / len) * 420;
  playKick();
}

// ---- HUD ----
function updateHUD() {
  $('scoreBlue').textContent = String(scoreBlue);
  $('scoreRed').textContent = String(scoreRed);
  $('clock').textContent = fmtClock(timeLeft);
  var st = $('status');
  if (state === 'menu') st.textContent = 'Press Start - 2:00 match';
  else if (state === 'playing') st.textContent = 'Playing - shots you ' + shotsBlue + ' : ' + shotsRed + ' Foxes';
  else if (state === 'paused') st.textContent = 'Paused - press P to resume';
  else if (state === 'goal') st.textContent = 'GOAL! Kick-off again in a moment';
  else if (state === 'ended') st.textContent = 'Full time - press Restart to play again';
  $('powerFill').style.width = Math.round(charge * 100) + '%';
  $('powerLabel').textContent = charging ? 'Charging... release Space / mouse to shoot!' : 'Hold Space to charge, release to shoot';
}
function showOverlay(title, text, btn) {
  $('overlayTitle').textContent = title;
  $('overlayText').textContent = text;
  $('overlayBtn').textContent = btn;
  $('overlay').hidden = false;
}
function hideOverlay() { $('overlay').hidden = true; }
function showBanner(text) {
  var b = $('banner'); b.textContent = text; b.hidden = false;
  setTimeout(function () { b.hidden = true; }, 1800);
}

function onGoal(scorer) {
  if (scorer === 'blue') { scoreBlue++; showBanner('GOAL! Azure Comets score!'); }
  else { scoreRed++; showBanner('GOAL! Crimson Foxes score!'); }
  playGoal();
  state = 'goal'; goalTimer = 2.0;
  updateHUD();
}
function endMatch() {
  state = 'ended';
  playWhistle(3);
  var title, text;
  if (scoreBlue > scoreRed) { title = 'Full time - Azure Comets win!'; text = 'Final score ' + scoreBlue + ' - ' + scoreRed + '. You win the Comet Cup. Press Restart to play again.'; }
  else if (scoreRed > scoreBlue) { title = 'Full time - Crimson Foxes win'; text = 'Final score ' + scoreBlue + ' - ' + scoreRed + '. The Foxes take it this time. Press Restart for a rematch.'; }
  else { title = 'Full time - Draw!'; text = 'Final score ' + scoreBlue + ' - ' + scoreRed + '. Honours even. Press Restart to play again.'; }
  showOverlay(title, text, 'Play again');
  updateHUD();
}
function startMatch() {
  audio();
  if (state === 'menu' || state === 'ended') { resetMatch(); }
  state = 'playing';
  hideOverlay();
  playWhistle(1);
  updateHUD();
}
function togglePause() {
  if (state === 'playing') { state = 'paused'; updateHUD(); }
  else if (state === 'paused') { state = 'playing'; updateHUD(); }
}

function movePlayer(p, tx, ty, dt, speedMul) {
  var dx = tx - p.x, dy = ty - p.y;
  var len = Math.sqrt(dx * dx + dy * dy);
  if (len < 4) { p.vx = 0; p.vy = 0; return; }
  var sp = p.speed * (speedMul || 1);
  p.vx = (dx / len) * sp; p.vy = (dy / len) * sp;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.x = clamp(p.x, 22, W - 22); p.y = clamp(p.y, 22, H - 22);
}

function update(dt) {
  if (state === 'goal') {
    goalTimer -= dt;
    ball.vx *= Math.exp(-2 * dt); ball.vy *= Math.exp(-2 * dt);
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (goalTimer <= 0) { resetPositions(scoreRed > scoreBlue ? 'blue' : 'red'); state = 'playing'; updateHUD(); }
    return;
  }
  if (state !== 'playing') return;
  timeLeft -= dt;
  if (timeLeft <= 0) { timeLeft = 0; updateHUD(); endMatch(); return; }
  if (charging) { charge = Math.min(1, charge + dt / 0.8); }

  switchTimer -= dt;
  if (switchTimer <= 0) { pickControlled(); switchTimer = 0.25; }

  // Player-controlled blue player
  var sprint = (keys['Shift'] || keys['ShiftLeft'] || keys['ShiftRight']) ? 1.25 : 1;
  var kx = 0, ky = 0;
  if (keys['a'] || keys['ArrowLeft']) kx -= 1;
  if (keys['d'] || keys['ArrowRight']) kx += 1;
  if (keys['w'] || keys['ArrowUp']) ky -= 1;
  if (keys['s'] || keys['ArrowDown']) ky += 1;
  if (controlled) {
    if (kx !== 0 || ky !== 0) {
      clickTarget = null;
      var len = Math.sqrt(kx * kx + ky * ky);
      var tx = controlled.x + (kx / len) * 60, ty = controlled.y + (ky / len) * 60;
      movePlayer(controlled, tx, ty, dt, sprint);
    } else if (clickTarget) {
      movePlayer(controlled, clickTarget.x, clickTarget.y, dt, 1);
      if (dist(controlled.x, controlled.y, clickTarget.x, clickTarget.y) < 10) clickTarget = null;
    } else {
      controlled.vx = 0; controlled.vy = 0;
    }
  }

  // AI: every other player
  var i, p, closestRed = null, bestD = 1e9, d;
  for (i = 0; i < players.length; i++) {
    p = players[i];
    if (p.team === 'red' && p.role !== 'GK') { d = dist(p.x, p.y, ball.x, ball.y); if (d < bestD) { bestD = d; closestRed = p; } }
  }
  for (i = 0; i < players.length; i++) {
    p = players[i];
    if (p === controlled) continue;
    if (p.role === 'GK') {
      var gx = p.team === 'blue' ? 58 : W - 58;
      var gy = clamp(ball.y, 210, 390);
      movePlayer(p, gx, gy, dt, 0.9);
    } else if (p.team === 'red') {
      if (p === closestRed) {
        movePlayer(p, ball.x, ball.y, dt, 0.95);
        // Red shoots when close to the blue goal
        if (ball.x < 260 && Math.abs(ball.y - 300) < 130 && Math.random() < dt * 0.7) {
          ball.vx = -520; ball.vy = (300 - ball.y) * 1.2; shotsRed++; playKick();
        }
      } else {
        var hx = p.hx + (ball.x - W / 2) * 0.25, hy = p.hy + (ball.y - H / 2) * 0.25;
        movePlayer(p, hx, hy, dt, 0.85);
      }
    } else {
      // Blue team-mates hold shape, drift toward the ball a little
      var bx = p.hx + (ball.x - W / 2) * 0.3, by = p.hy + (ball.y - H / 2) * 0.3;
      movePlayer(p, bx, by, dt, 0.8);
    }
  }

  // Ball physics
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  ball.vx *= Math.exp(-0.9 * dt); ball.vy *= Math.exp(-0.9 * dt);
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  if (ball.y < ball.r) { ball.y = ball.r; ball.vy = -ball.vy * 0.7; }
  if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy = -ball.vy * 0.7; }
  var inMouth = ball.y > GOAL_TOP && ball.y < GOAL_BOTTOM;
  if (ball.x < ball.r) {
    if (inMouth) { if (ball.x < 6) onGoal('red'); }
    else { ball.x = ball.r; ball.vx = -ball.vx * 0.7; }
  }
  if (ball.x > W - ball.r) {
    if (inMouth) { if (ball.x > W - 6) onGoal('blue'); }
    else { ball.x = W - ball.r; ball.vx = -ball.vx * 0.7; }
  }

  // Player-ball collisions: dribble / tackle
  for (i = 0; i < players.length; i++) {
    p = players[i];
    var dx = ball.x - p.x, dy = ball.y - p.y;
    var dd = Math.sqrt(dx * dx + dy * dy);
    var minD = p.r + ball.r;
    if (dd > 0 && dd < minD) {
      var nx = dx / dd, ny = dy / dd;
      ball.x = p.x + nx * minD; ball.y = p.y + ny * minD;
      var push = 140 + Math.sqrt(p.vx * p.vx + p.vy * p.vy) * 0.9;
      ball.vx = nx * push + p.vx * 0.6;
      ball.vy = ny * push + p.vy * 0.6;
      if (p === controlled && Math.random() < 0.12) playKick();
    }
  }
  updateHUD();
}

function drawPitch() {
  var i;
  for (i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e9e4f' : '#2a8f47';
    ctx.fillRect(i * 80, 0, 80, H);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.beginPath(); ctx.moveTo(W / 2, 14); ctx.lineTo(W / 2, H - 14); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 70, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeRect(14, 150, 130, 300);
  ctx.strokeRect(W - 144, 150, 130, 300);
  ctx.strokeRect(14, 210, 55, 180);
  ctx.strokeRect(W - 69, 210, 55, 180);
  ctx.beginPath(); ctx.arc(144, 300, 55, -Math.PI / 3, Math.PI / 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(W - 144, 300, 55, Math.PI * 0.67, Math.PI * 1.33); ctx.stroke();
  // Goals
  ctx.fillStyle = '#e8f0ff';
  ctx.fillRect(0, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
  ctx.fillRect(W - 16, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.strokeRect(0, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
  ctx.strokeRect(W - 16, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
}
function drawPlayers() {
  var i, p;
  for (i = 0; i < players.length; i++) {
    p = players[i];
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.team === 'blue' ? '#2f7bff' : '#ff4d4d';
    if (p.role === 'GK') ctx.fillStyle = p.team === 'blue' ? '#ffb020' : '#ff9f1c';
    ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y);
    if (p === controlled && state === 'playing') {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    }
  }
}
function drawBall() {
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r + 1, 0, Math.PI * 2); ctx.fillStyle = '#111111'; ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 2, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 3, ball.y + 3, 2, 0, Math.PI * 2); ctx.fill();
  if (charging && state === 'playing') {
    var a = aimPoint();
    ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(a.x, a.y);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(a.x, a.y, 8, 0, Math.PI * 2); ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  }
  if (clickTarget && state === 'playing') {
    ctx.beginPath(); ctx.arc(clickTarget.x, clickTarget.y, 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  }
}
function render() {
  ctx.clearRect(0, 0, W, H);
  drawPitch();
  drawPlayers();
  drawBall();
}
var last = 0;
function loop(ts) {
  var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ---- Input ----
function canvasPos(e) {
  var r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
window.addEventListener('keydown', function (e) {
  var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys[k] = true; keys[e.key] = true;
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) >= 0) e.preventDefault();
  if (e.key === ' ' && state === 'playing' && !charging) { charging = true; charge = 0; audio(); }
  if (k === 'x' && state === 'playing') passBall();
  if (k === 'p') togglePause();
  if (k === 'r') { resetMatch(); state = 'playing'; hideOverlay(); updateHUD(); }
  if (k === 'm') toggleMute();
});
window.addEventListener('keyup', function (e) {
  var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys[k] = false; keys[e.key] = false;
  if (e.key === ' ' && charging) { charging = false; if (state === 'playing') shoot(charge); charge = 0; updateHUD(); }
});
canvas.addEventListener('mousemove', function (e) {
  var p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.active = true;
});
canvas.addEventListener('mousedown', function (e) {
  var p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.active = true; mouse.down = true;
  if (state === 'playing') { clickTarget = { x: p.x, y: p.y }; charging = true; charge = 0; audio(); }
});
window.addEventListener('mouseup', function (e) {
  mouse.down = false;
  if (charging) { charging = false; if (state === 'playing') shoot(charge); charge = 0; updateHUD(); }
});
function toggleMute() {
  muted = !muted;
  $('muteBtn').textContent = muted ? 'Sound off (M)' : 'Sound on (M)';
}
$('startBtn').addEventListener('click', function () { playClick(); startMatch(); });
$('overlayBtn').addEventListener('click', function () { playClick(); startMatch(); });
$('pauseBtn').addEventListener('click', function () { togglePause(); });
$('restartBtn').addEventListener('click', function () { resetMatch(); state = 'playing'; hideOverlay(); updateHUD(); });
$('muteBtn').addEventListener('click', function () { toggleMute(); });

// ---- Boot ----
resetMatch();
state = 'menu';
showOverlay('Comet Cup Soccer', 'You are blue, attacking the right goal. Press Start to kick off. 2:00 match, most goals wins.', 'Start match');
updateHUD();
requestAnimationFrame(loop);
`;

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), INDEX_HTML);
writeFileSync(join(outDir, "style.css"), STYLE_CSS);
writeFileSync(join(outDir, "game.js"), GAME_JS);
console.log("Wrote game/index.html, game/style.css, game/game.js to " + outDir);
console.log("Open game/index.html in desktop Chrome. No network needed.");

// ---- Hand the entry in (as the kit's starter main.ts does) ----
// Copy game/ and screenshots/ beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and write /output/dossier.json
// with the vendored make.fun library. The scorer rebuilds the dossier
// with the same library and requires the two to match byte for byte.
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(handInDir, { recursive: true });
cpSync(join(root, "game"), join(handInDir, "game"), { recursive: true });
mkdirSync(join(handInDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(handInDir, "screenshots"), { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(handInDir, "dossier.json"), buildDossier(handInDir, caps));
  console.log("Wrote " + join(handInDir, "dossier.json"));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(handInDir, "game", caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----
function dossierRefusals(dir: string, root: "game" | "app", caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString("en-US");
  const cap = (k: "max_files" | "max_bytes" | "path_max_bytes"): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try { return lstatSync(path).isDirectory(); } catch { return false; }
  };
  const listing = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); }
    catch { found.push(`dossier: ${shown} cannot be read`); return []; }
  };
  const treeDir = join(dir, root);
  const maxEntries = cap("max_files") ?? Infinity;
  const maxTreeBytes = cap("max_bytes") ?? Infinity;
  const maxPathBytes = cap("path_max_bytes") ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [""];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === "" ? treeDir : join(treeDir, rel), rel === "" ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === "" ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split("/")[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) { directories.push(path); stack.push(path); }
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== "") under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(", ")}` : ""}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(", ")}`);
    }
    const index = files.find((f) => f.path === "index.html");
    if (directories.includes("index.html")) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push("dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)");
  else {
    const shots = listing(shotsDir, "screenshots/")
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push("dossier: screenshots/ holds no image (the first by name is the cover)");
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(", ")}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, "r");
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

function refusalReport(dir: string, root: "game" | "app", caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try { found = dossierRefusals(dir, root, caps); } catch { /* buildDossier's own words below still name what it refused */ }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? "1 reason" : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join("\n");
}
