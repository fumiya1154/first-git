// ブロック崩し (Breakout) — Main.js
(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");

  const W = canvas.width;
  const H = canvas.height;

  // --- ゲーム設定 -------------------------------------------------------
  const paddle = {
    w: 80,
    h: 12,
    x: (W - 80) / 2,
    y: H - 30,
    speed: 7,
  };

  const ball = {
    r: 8,
    x: W / 2,
    y: H - 45,
    dx: 4,
    dy: -4,
    baseSpeed: 5.6,
  };

  const brick = {
    rows: 5,
    cols: 8,
    w: 52,
    h: 20,
    gap: 4,
    offsetTop: 50,
    offsetLeft: 12,
  };

  const COLORS = ["#f87171", "#fb923c", "#facc15", "#4ade80", "#38bdf8"];

  let bricks = [];
  let score = 0;
  let lives = 3;
  let running = false;
  let gameOver = false;
  let won = false;

  // 入力状態
  const keys = { left: false, right: false };

  // --- 初期化 -----------------------------------------------------------
  function buildBricks() {
    bricks = [];
    for (let r = 0; r < brick.rows; r++) {
      const row = [];
      for (let c = 0; c < brick.cols; c++) {
        row.push({ alive: true });
      }
      bricks.push(row);
    }
  }

  function resetBall() {
    ball.x = W / 2;
    ball.y = paddle.y - ball.r - 1;
    const angle = (Math.random() * 0.5 + 0.25) * Math.PI; // 45°〜135°付近で上方向
    ball.dx = ball.baseSpeed * Math.cos(angle);
    ball.dy = -Math.abs(ball.baseSpeed * Math.sin(angle));
  }

  function resetGame() {
    score = 0;
    lives = 3;
    gameOver = false;
    won = false;
    paddle.x = (W - paddle.w) / 2;
    buildBricks();
    resetBall();
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
  }

  // --- 更新 -------------------------------------------------------------
  function update() {
    if (!running) return;

    // パドル移動 (キーボード)
    if (keys.left) paddle.x -= paddle.speed;
    if (keys.right) paddle.x += paddle.speed;
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

    // ボール移動
    ball.x += ball.dx;
    ball.y += ball.dy;

    // 壁との衝突
    if (ball.x - ball.r < 0) {
      ball.x = ball.r;
      ball.dx = -ball.dx;
    } else if (ball.x + ball.r > W) {
      ball.x = W - ball.r;
      ball.dx = -ball.dx;
    }
    if (ball.y - ball.r < 0) {
      ball.y = ball.r;
      ball.dy = -ball.dy;
    }

    // 下に落下 → ミス
    if (ball.y - ball.r > H) {
      lives -= 1;
      updateHud();
      if (lives <= 0) {
        gameOver = true;
        running = false;
      } else {
        resetBall();
        running = false; // スペースで再開
      }
      return;
    }

    // パドルとの衝突
    if (
      ball.dy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x >= paddle.x &&
      ball.x <= paddle.x + paddle.w
    ) {
      // 当たった位置で反射角を変える (-1〜1)
      const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const angle = hit * (Math.PI / 3); // 最大60°
      const speed = Math.hypot(ball.dx, ball.dy);
      ball.dx = speed * Math.sin(angle);
      ball.dy = -Math.abs(speed * Math.cos(angle));
      ball.y = paddle.y - ball.r - 1;
    }

    // ブロックとの衝突
    for (let r = 0; r < brick.rows; r++) {
      for (let c = 0; c < brick.cols; c++) {
        const b = bricks[r][c];
        if (!b.alive) continue;
        const bx = brick.offsetLeft + c * (brick.w + brick.gap);
        const by = brick.offsetTop + r * (brick.h + brick.gap);
        if (
          ball.x + ball.r > bx &&
          ball.x - ball.r < bx + brick.w &&
          ball.y + ball.r > by &&
          ball.y - ball.r < by + brick.h
        ) {
          b.alive = false;
          score += 10;
          updateHud();

          // どの面に当たったかで反射方向を決める
          const overlapLeft = ball.x + ball.r - bx;
          const overlapRight = bx + brick.w - (ball.x - ball.r);
          const overlapTop = ball.y + ball.r - by;
          const overlapBottom = by + brick.h - (ball.y - ball.r);
          const minX = Math.min(overlapLeft, overlapRight);
          const minY = Math.min(overlapTop, overlapBottom);
          if (minX < minY) {
            ball.dx = -ball.dx;
          } else {
            ball.dy = -ball.dy;
          }

          if (isCleared()) {
            won = true;
            running = false;
          }
          return; // 1フレームに1ブロックまで
        }
      }
    }
  }

  function isCleared() {
    return bricks.every((row) => row.every((b) => !b.alive));
  }

  // --- 描画 -------------------------------------------------------------
  function draw() {
    ctx.clearRect(0, 0, W, H);

    // ブロック
    for (let r = 0; r < brick.rows; r++) {
      for (let c = 0; c < brick.cols; c++) {
        if (!bricks[r][c].alive) continue;
        const bx = brick.offsetLeft + c * (brick.w + brick.gap);
        const by = brick.offsetTop + r * (brick.h + brick.gap);
        ctx.fillStyle = COLORS[r % COLORS.length];
        ctx.fillRect(bx, by, brick.w, brick.h);
      }
    }

    // パドル
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);

    // ボール
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();
    ctx.closePath();

    // メッセージ
    if (gameOver) {
      drawCenterText("GAME OVER", "スペースキーでリスタート");
    } else if (won) {
      drawCenterText("CLEAR!", "スペースキーでもう一度");
    } else if (!running) {
      drawCenterText("READY", "スペースキーでスタート");
    }
  }

  function drawCenterText(title, sub) {
    ctx.fillStyle = "rgba(2, 6, 23, 0.6)";
    ctx.fillRect(0, H / 2 - 50, W, 100);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.fillText(title, W / 2, H / 2 - 5);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText(sub, W / 2, H / 2 + 25);
  }

  // --- メインループ -----------------------------------------------------
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // --- 入力ハンドラ -----------------------------------------------------
  function startOrRestart() {
    if (gameOver || won) {
      resetGame();
    }
    running = true;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") keys.left = true;
    if (e.key === "ArrowRight") keys.right = true;
    if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      startOrRestart();
    }
  });

  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft") keys.left = false;
    if (e.key === "ArrowRight") keys.right = false;
  });

  function movePaddleTo(clientX) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const x = (clientX - rect.left) * scaleX;
    paddle.x = Math.max(0, Math.min(W - paddle.w, x - paddle.w / 2));
  }

  canvas.addEventListener("mousemove", (e) => movePaddleTo(e.clientX));
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches[0]) movePaddleTo(e.touches[0].clientX);
  });
  canvas.addEventListener("click", startOrRestart);

  // --- 起動 -------------------------------------------------------------
  resetGame();
  loop();
})();
