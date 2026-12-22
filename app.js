let playerScore = 0;
let botScore = 0;
let streak = 0;
let bestStreak = Number(localStorage.getItem('rpsBestStreak') || 0);
let isRolling = false;

const choices = document.querySelectorAll('.choice');
const playerScoreEl = document.querySelector('#player-score');
const botScoreEl = document.querySelector('#Bot-score');
const msgEl = document.querySelector('#Message');
const msgContainerEl = document.querySelector('.msg-container');
const playerPickEl = document.querySelector('#player-pick');
const botPickEl = document.querySelector('#bot-pick');
const streakBadgeEl = document.querySelector('#streak-badge');
const bestBadgeEl = document.querySelector('#best-badge');
const resetBtnEl = document.querySelector('#reset-btn');

const confettiCanvasEl = document.querySelector('#confetti-canvas');
const confettiCtx = confettiCanvasEl ? confettiCanvasEl.getContext('2d') : null;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const EMOJI = { rock: '🪨', paper: '📄', scissors: '✂️' };
const OPTIONS = ['rock', 'paper', 'scissors'];

let particles = [];
let animFrameId = null;
let audioCtx = null;

bestBadgeEl.textContent = `Best: ${bestStreak}`;

const playTone = (type) => {
  if (prefersReducedMotion.matches) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioCtx = audioCtx || new AudioContext();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  if (type === 'win') {
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    osc.frequency.setValueAtTime(783.99, now + 0.16);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.start(now);
    osc.stop(now + 0.32);
  } else if (type === 'lose') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  }
};

const resizeCanvas = () => {
  if (!confettiCanvasEl) return;
  confettiCanvasEl.width = window.innerWidth;
  confettiCanvasEl.height = window.innerHeight;
};

const stepParticles = () => {
  if (!confettiCanvasEl || !confettiCtx) return;
  confettiCtx.clearRect(0, 0, confettiCanvasEl.width, confettiCanvasEl.height);

  const alive = [];
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.angle += p.spin;
    p.life -= 1;

    if (p.life <= 0) continue;
    alive.push(p);

    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate(p.angle);
    confettiCtx.globalAlpha = Math.min(1, p.life / 25);

    if (p.kind === 'emoji') {
      confettiCtx.font = `${p.size}px sans-serif`;
      confettiCtx.textAlign = 'center';
      confettiCtx.textBaseline = 'middle';
      confettiCtx.fillText(p.glyph, 0, 0);
    } else {
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    confettiCtx.restore();
  }

  particles = alive;
  if (particles.length > 0) {
    animFrameId = requestAnimationFrame(stepParticles);
  } else {
    animFrameId = null;
  }
};

const spawnBurst = (mode) => {
  if (!confettiCanvasEl || !confettiCtx || prefersReducedMotion.matches) return;
  resizeCanvas();

  const colors = ['#7c3aed', '#22c55e', '#f59e0b', '#ec4899', '#38bdf8'];
  const faces = ['😢', '😔', '💀'];

  const next = mode === 'win'
    ? Array.from({ length: 90 }, () => ({
        kind: 'rect',
        x: Math.random() * confettiCanvasEl.width,
        y: -20 - Math.random() * 140,
        w: 6 + Math.random() * 6,
        h: 10 + Math.random() * 8,
        vx: -2.5 + Math.random() * 5,
        vy: 3 + Math.random() * 4.5,
        angle: Math.random() * Math.PI * 2,
        spin: -0.16 + Math.random() * 0.32,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 95 + Math.floor(Math.random() * 40),
      }))
    : Array.from({ length: 28 }, () => ({
        kind: 'emoji',
        x: Math.random() * confettiCanvasEl.width,
        y: -30 - Math.random() * 120,
        size: 22 + Math.random() * 14,
        vx: -1.2 + Math.random() * 2.4,
        vy: 2.2 + Math.random() * 2.6,
        angle: -0.25 + Math.random() * 0.5,
        spin: -0.05 + Math.random() * 0.1,
        glyph: faces[Math.floor(Math.random() * faces.length)],
        life: 85 + Math.floor(Math.random() * 30),
      }));

  particles = particles.concat(next);
  if (!animFrameId) {
    animFrameId = requestAnimationFrame(stepParticles);
  }
};

const genBotChoice = () => OPTIONS[Math.floor(Math.random() * OPTIONS.length)];

const updateStreakUI = () => {
  streakBadgeEl.textContent = streak >= 3 ? `🔥 Streak: ${streak}` : `Streak: ${streak}`;
  bestBadgeEl.textContent = `Best: ${bestStreak}`;
};

const showResult = (playerChoice, botChoice) => {
  playerPickEl.textContent = EMOJI[playerChoice];
  botPickEl.textContent = EMOJI[botChoice];
  playerPickEl.classList.add('pop');
  botPickEl.classList.add('pop');
  setTimeout(() => {
    playerPickEl.classList.remove('pop');
    botPickEl.classList.remove('pop');
  }, 220);

  if (playerChoice === botChoice) {
    streak = 0;
    updateStreakUI();
    msgEl.textContent = `🤝 Tie! Both threw ${playerChoice}`;
    msgContainerEl.style.backgroundColor = '#475569';
    playTone('tie');
    return;
  }

  const playerWins =
    (playerChoice === 'rock' && botChoice === 'scissors') ||
    (playerChoice === 'paper' && botChoice === 'rock') ||
    (playerChoice === 'scissors' && botChoice === 'paper');

  if (playerWins) {
    playerScore++;
    streak++;
    if (streak > bestStreak) {
      bestStreak = streak;
      localStorage.setItem('rpsBestStreak', String(bestStreak));
    }
    playerScoreEl.textContent = playerScore;
    updateStreakUI();
    msgEl.textContent = `🎉 You win! ${playerChoice} crushes ${botChoice}`;
    msgContainerEl.style.backgroundColor = '#16a34a';
    playTone('win');
    spawnBurst('win');
  } else {
    botScore++;
    streak = 0;
    botScoreEl.textContent = botScore;
    updateStreakUI();
    msgEl.textContent = `😢 Bot wins! ${botChoice} beats ${playerChoice}`;
    msgContainerEl.style.backgroundColor = '#dc2626';
    document.body.classList.remove('shake');
    void document.body.offsetWidth;
    document.body.classList.add('shake');
    playTone('lose');
    spawnBurst('lose');
  }
};

const playRound = (playerChoice, clickedEl) => {
  if (isRolling) return;
  isRolling = true;

  choices.forEach((c) => c.classList.remove('is-selected'));
  clickedEl.classList.add('is-selected');

  const botChoice = genBotChoice();
  const beats = ['3...', '2...', '1...'];
  let tick = 0;

  msgContainerEl.style.backgroundColor = '#2e1065';
  playerPickEl.textContent = EMOJI[playerChoice];

  const interval = setInterval(() => {
    try {
      msgEl.textContent = beats[tick] || 'SHOOT!';
      botPickEl.textContent = EMOJI[OPTIONS[tick % OPTIONS.length]];
      playTone('tie');
      tick++;

      if (tick >= beats.length) {
        clearInterval(interval);
        showResult(playerChoice, botChoice);
        isRolling = false;
      }
    } catch (err) {
      clearInterval(interval);
      isRolling = false;
      console.error(err);
    }
  }, 240);
};

choices.forEach((choice) => {
  choice.addEventListener('click', () => {
    const choiceId = choice.dataset.value;
    if (!choiceId) return;
    playRound(choiceId, choice);
  });
});

resetBtnEl?.addEventListener('click', () => {
  playerScore = 0;
  botScore = 0;
  streak = 0;
  playerScoreEl.textContent = '0';
  botScoreEl.textContent = '0';
  playerPickEl.textContent = '?';
  botPickEl.textContent = '?';
  msgEl.textContent = 'Play your move!';
  msgContainerEl.style.backgroundColor = '';
  choices.forEach((c) => c.classList.remove('is-selected'));
  updateStreakUI();
});

window.addEventListener('resize', resizeCanvas);