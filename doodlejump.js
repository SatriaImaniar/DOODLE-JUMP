// Board dimensions
let board;
let boardWidth = 360; // Default
let boardHeight = 576; // Default
let context;

// Doodler
let doodlerWidth = 46;
let doodlerHeight = 46;
let doodlerX;
let doodlerY;
let doodlerRightImg;
let doodlerLeftImg;

let doodler = {
    img: null,
    x: 0,
    y: 0,
    width: doodlerWidth,
    height: doodlerHeight,
    direction: "right"
};

// Physics
let velocityX = 0;
let velocityY = 0;
let initialVelocityY = -10; // Jump strength (adjusted for mobile)
let gravity = 0.45;

// Platforms
let platformArray = [];
let platformWidth = 60;
let platformHeight = 18;
let platformImg;
let brokenPlatformImg;

// Game State
let score = 0;
let gameOver = false;
let gameStarted = false;

// UI Elements
let gameOverScreen;
let scoreValSpan;
let restartBtn;
let liveScore;

window.onload = function () {
    board = document.getElementById("board");

    // 2. Sinkronisasi Ukuran Canvas (Mobile Resolution)
    boardWidth = Math.min(window.innerWidth, 360);
    boardHeight = window.innerHeight;

    board.width = boardWidth;
    board.height = boardHeight;
    context = board.getContext("2d");

    // Initialize Doodler position based on new board size
    doodler.x = boardWidth / 2 - doodlerWidth / 2;
    doodler.y = boardHeight * 7 / 8 - doodlerHeight;

    gameOverScreen = document.getElementById("game-over-screen");
    scoreValSpan = document.getElementById("score-val");
    restartBtn = document.getElementById("restart-btn");
    liveScore = document.getElementById("live-score");

    // Load Images
    doodlerRightImg = new Image();
    doodlerRightImg.src = "./doodler-right.png";
    doodler.img = doodlerRightImg;

    doodlerLeftImg = new Image();
    doodlerLeftImg.src = "./doodler-left.png";

    platformImg = new Image();
    platformImg.src = "./platform.png";

    brokenPlatformImg = new Image();
    brokenPlatformImg.src = "./platform-broken.png";

    // Controls
    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("keyup", handleKeyup);

    // 4. Start Game Trigger
    window.addEventListener("touchstart", startGame, { passive: false });
    window.addEventListener("mousedown", startGame);

    // Mobile Touch Zones
    const touchLeft = document.getElementById("touch-left");
    const touchRight = document.getElementById("touch-right");

    touchLeft.addEventListener("touchstart", (e) => {
        e.preventDefault();
        velocityX = -5;
        doodler.direction = "left";
    });
    touchLeft.addEventListener("touchend", (e) => {
        e.preventDefault();
        if (velocityX < 0) velocityX = 0;
    });

    touchRight.addEventListener("touchstart", (e) => {
        e.preventDefault();
        velocityX = 5;
        doodler.direction = "right";
    });
    touchRight.addEventListener("touchend", (e) => {
        e.preventDefault();
        if (velocityX > 0) velocityX = 0;
    });

    restartBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        resetGame();
    });

    resetGame();
    requestAnimationFrame(update);
};

function startGame() {
    if (!gameStarted && !gameOver) {
        gameStarted = true;
        // Optional: Remove start hint if you add one
    }
}

function update() {
    requestAnimationFrame(update);
    if (gameOver) return;
    if (!gameStarted) {
        // Just draw initial state
        drawAll();
        return;
    }

    context.clearRect(0, 0, board.width, board.height);

    // Update Doodler Physics
    velocityY += gravity;
    doodler.y += velocityY;
    doodler.x += velocityX;

    // Screen Wrap
    if (doodler.x > boardWidth) {
        doodler.x = -doodler.width;
    } else if (doodler.x + doodler.width < 0) {
        doodler.x = boardWidth;
    }

    // Directional Flip
    doodler.img = (doodler.direction === "right") ? doodlerRightImg : doodlerLeftImg;

    // Game Over Condition
    if (doodler.y > board.height) {
        endGame();
        return;
    }

    // Camera move & Scoring
    if (velocityY < 0 && doodler.y < boardHeight / 2) {
        let distance = -velocityY;
        doodler.y += distance;
        score += Math.floor(distance / 10);

        if (liveScore) liveScore.innerText = "Score: " + score;

        platformArray.forEach(p => {
            p.y += distance;
        });
    }

    // Platforms Logic
    for (let i = 0; i < platformArray.length; i++) {
        let p = platformArray[i];

        // Moving platforms
        if (p.type === "moving") {
            p.x += p.speed * p.dir;
            if (p.x + p.width > boardWidth || p.x < 0) {
                p.dir *= -1;
            }
        }

        // 1. Perbaiki Logika Auto-Jump (Bounce Logic)
        if (velocityY > 0 && detectCollision(doodler, p)) {
            if (p.type === "broken") {
                p.broken = true;
            } else {
                velocityY = initialVelocityY; // Auto loop
            }
        }
    }

    // Clear old platforms and spawn new ones
    while (platformArray.length > 0 && platformArray[0].y > boardHeight) {
        platformArray.shift();
        spawnNewPlatform();
    }

    drawAll();
}

function drawAll() {
    context.clearRect(0, 0, boardWidth, boardHeight);

    // Draw Platforms
    platformArray.forEach(p => drawPlatform(p));

    // Draw Doodler
    context.drawImage(doodler.img, doodler.x, doodler.y, doodler.width, doodler.height);
}

function drawPlatform(p) {
    if (p.type === "broken" && p.broken) {
        context.globalAlpha = 0.5;
        context.drawImage(brokenPlatformImg, p.x, p.y, p.width, p.height);
        context.globalAlpha = 1.0;
        return;
    }

    if (p.type === "moving") {
        context.fillStyle = "#5d97f2"; // Blue color for moving platforms
        context.fillRect(p.x, p.y, p.width, p.height);
    } else {
        context.drawImage(platformImg, p.x, p.y, p.width, p.height);
    }

    if (p.type === "broken") {
        context.fillStyle = "rgba(139, 69, 19, 0.4)";
        context.fillRect(p.x, p.y, p.width, p.height);
    }
}

function handleKeydown(e) {
    if (!gameStarted) gameStarted = true;

    if (e.code === "ArrowLeft" || e.code === "KeyA") {
        velocityX = -5;
        doodler.direction = "left";
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        velocityX = 5;
        doodler.direction = "right";
    }
}

function handleKeyup(e) {
    if ((e.code === "ArrowLeft" || e.code === "KeyA") && velocityX < 0) velocityX = 0;
    if ((e.code === "ArrowRight" || e.code === "KeyD") && velocityX > 0) velocityX = 0;
}

// 1. Perbaiki fungsi checkCollision() dengan toleransi
function detectCollision(a, b) {
    // a = doodler, b = platform
    let doodlerBottom = a.y + a.height;
    let platformTop = b.y;

    // Toleransi 5px: Cek apakah kaki doodler berada di area atas platform
    // Dan pastikan doodler secara horizontal berada di atas platform
    return a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        doodlerBottom >= platformTop &&
        doodlerBottom <= platformTop + 15; // 15px window for collision
}

function resetGame() {
    doodler.x = boardWidth / 2 - doodlerWidth / 2;
    doodler.y = boardHeight * 7 / 8 - doodlerHeight;
    doodler.direction = "right";
    velocityX = 0;
    velocityY = initialVelocityY;
    score = 0;
    gameOver = false;
    gameStarted = false;
    platformArray = [];

    // UI Reset
    if (liveScore) {
        liveScore.innerText = "Score: 0";
        liveScore.classList.remove("hidden");
    }
    gameOverScreen.classList.add("hidden");

    // Initial platforms
    let startPlatform = {
        x: boardWidth / 2 - platformWidth / 2,
        y: boardHeight - 80,
        width: platformWidth,
        height: platformHeight,
        type: "normal"
    };
    platformArray.push(startPlatform);

    for (let i = 0; i < 6; i++) {
        spawnInitialPlatforms(i);
    }
}

function spawnInitialPlatforms(i) {
    let randomX = Math.random() * (boardWidth - platformWidth);
    let platform = {
        x: randomX,
        y: boardHeight - 100 * i - 180,
        width: platformWidth,
        height: platformHeight,
        type: "normal"
    };
    platformArray.push(platform);
}

function spawnNewPlatform() {
    let randomX = Math.random() * (boardWidth - platformWidth);

    let type = "normal";
    let rand = Math.random();

    let movingChance = Math.min(0.4, score / 10000);
    let brokenChance = Math.min(0.2, score / 15000);

    if (rand < movingChance) {
        type = "moving";
    } else if (rand < movingChance + brokenChance) {
        type = "broken";
    }

    let platform = {
        x: randomX,
        y: -platformHeight,
        width: platformWidth,
        height: platformHeight,
        type: type,
        speed: 2 + Math.random() * 2,
        dir: 1,
        broken: false
    };
    platformArray.push(platform);
}

function endGame() {
    gameOver = true;
    scoreValSpan.innerText = score;
    context.clearRect(0, 0, boardWidth, boardHeight);

    if (liveScore) liveScore.classList.add("hidden");
    gameOverScreen.classList.remove("hidden");
}
