
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ===============================
// GAME VARIABLES
// ===============================

let player;
let bullets = [];
let enemies = [];
let stars = [];

let score = 0;
let gameOver = false;
let victory = false;
let gameRunning = true;

let frame = 0;
let enemySpawnTimer = 0;
let boss = null;

const keys = {
    left: false,
    right: false,
    shoot: false
};

// ===============================
// MOBILE TOUCH CONTROLS
// ===============================

const moveLeftBtn = document.getElementById("moveLeftBtn");
const moveRightBtn = document.getElementById("moveRightBtn");
const fireBtn = document.getElementById("fireBtn");
const restartBtn = document.getElementById("restartBtn");

// Hold a button to keep the action active
function bindHoldButton(button, action) {
    if (!button) return;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();

        if (button.setPointerCapture) {
            button.setPointerCapture(event.pointerId);
        }

        keys[action] = true;
    });

    const release = event => {
        event.preventDefault();
        keys[action] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);

    button.addEventListener("lostpointercapture", () => {
        keys[action] = false;
    });

    button.addEventListener("contextmenu", event => {
        event.preventDefault();
    });
}

// Connect mobile buttons
bindHoldButton(moveLeftBtn, "left");
bindHoldButton(moveRightBtn, "right");
bindHoldButton(fireBtn, "shoot");

// Restart button
if (restartBtn) {
    restartBtn.addEventListener("click", () => {
        restartGame();
    });
}

// ===============================
// PLAYER
// ===============================

function createPlayer() {
    return {
        x: canvas.width / 2 - 20,
        y: canvas.height - 85,
        width: 40,
        height: 50,
        speed: 5,
        lives: 3,
        invincible: 0,
        shootCooldown: 0
    };
}

// ===============================
// BACKGROUND STARS
// ===============================

function createStars() {
    stars = [];

    for (let i = 0; i < 80; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 1.5 + 0.3
        });
    }
}

function drawStars() {
    ctx.fillStyle = "#ffffff";

    stars.forEach(star => {
        ctx.globalAlpha = Math.random() * 0.5 + 0.5;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        star.y += star.speed;

        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    });

    ctx.globalAlpha = 1;
}

// ===============================
// PLAYER SPACESHIP
// ===============================

function drawPlayer() {
    if (player.invincible > 0 && frame % 8 < 4) {
        return;
    }

    ctx.save();
    ctx.translate(player.x, player.y);

    // Engine flames
    const flameLength = 12 + Math.sin(frame * 0.4) * 5;

    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00eaff";

    const flameGradient = ctx.createLinearGradient(
        0, 38, 0, 55 + flameLength
    );

    flameGradient.addColorStop(0, "#ffffff");
    flameGradient.addColorStop(0.3, "#00eaff");
    flameGradient.addColorStop(1, "transparent");

    ctx.fillStyle = flameGradient;

    // Left engine
    ctx.beginPath();
    ctx.moveTo(7, 36);
    ctx.lineTo(13, 36);
    ctx.lineTo(10, 48 + flameLength);
    ctx.closePath();
    ctx.fill();

    // Right engine
    ctx.beginPath();
    ctx.moveTo(27, 36);
    ctx.lineTo(33, 36);
    ctx.lineTo(30, 48 + flameLength);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    // Wings
    const wingGradient = ctx.createLinearGradient(0, 15, 0, 45);

    wingGradient.addColorStop(0, "#a9eaff");
    wingGradient.addColorStop(1, "#07518c");

    ctx.fillStyle = wingGradient;

    ctx.beginPath();
    ctx.moveTo(20, 12);
    ctx.lineTo(0, 37);
    ctx.lineTo(7, 42);
    ctx.lineTo(20, 34);
    ctx.lineTo(33, 42);
    ctx.lineTo(40, 37);
    ctx.closePath();
    ctx.fill();

    // Main body
    const bodyGradient = ctx.createLinearGradient(0, 0, 40, 45);

    bodyGradient.addColorStop(0, "#ffffff");
    bodyGradient.addColorStop(0.4, "#36caff");
    bodyGradient.addColorStop(1, "#07518c");

    ctx.fillStyle = bodyGradient;

    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(30, 27);
    ctx.lineTo(27, 43);
    ctx.lineTo(13, 43);
    ctx.lineTo(10, 27);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#071c40";

    ctx.beginPath();
    ctx.ellipse(20, 17, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#8af5ff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cockpit reflection
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.7;
    ctx.fillRect(18, 10, 2, 7);
    ctx.globalAlpha = 1;

    // Wing lights
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00ffff";
    ctx.fillStyle = "#00ffff";

    ctx.beginPath();
    ctx.arc(5, 36, 2, 0, Math.PI * 2);
    ctx.arc(35, 36, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ===============================
// PLAYER MOVEMENT
// ===============================

function movePlayer() {
    if (keys.left) {
        player.x -= player.speed;
    }

    if (keys.right) {
        player.x += player.speed;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    if (player.invincible > 0) {
        player.invincible--;
    }

    if (player.shootCooldown > 0) {
        player.shootCooldown--;
    }

    if (keys.shoot && player.shootCooldown <= 0) {
        shootBullet();
        player.shootCooldown = 15;
    }
}

// ===============================
// PLAYER ROCKETS
// ===============================

function shootBullet() {
    bullets.push({
        x: player.x + player.width / 2 - 3,
        y: player.y,
        width: 6,
        height: 15,
        speed: 8
    });
}

function drawBullets() {
    bullets.forEach(bullet => {

        ctx.save();

        // Rocket glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#00eaff";

        // Rocket body
        const rocketGradient = ctx.createLinearGradient(
            bullet.x,
            bullet.y,
            bullet.x + bullet.width,
            bullet.y
        );

        rocketGradient.addColorStop(0, "#087da8");
        rocketGradient.addColorStop(0.5, "#ffffff");
        rocketGradient.addColorStop(1, "#00eaff");

        ctx.fillStyle = rocketGradient;

        ctx.beginPath();
        ctx.roundRect(
            bullet.x,
            bullet.y,
            bullet.width,
            bullet.height,
            3
        );
        ctx.fill();

        // Rocket flame
        ctx.fillStyle = "#ffb347";

        ctx.beginPath();
        ctx.moveTo(bullet.x + 1, bullet.y + bullet.height);
        ctx.lineTo(bullet.x + bullet.width / 2, bullet.y + bullet.height + 7);
        ctx.lineTo(bullet.x + bullet.width - 1, bullet.y + bullet.height);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Move rocket upward
        bullet.y -= bullet.speed;
    });

    // Remove rockets outside the canvas
    bullets = bullets.filter(bullet => bullet.y + bullet.height > 0);
}

// ===============================
// CREATE ENEMY
// ===============================

function createEnemy() {
    return {
        x: Math.random() * (canvas.width - 45),
        y: -60,
        width: 45,
        height: 45,
        speed: Math.random() * 2 + 1
    };
}

// ===============================
// DRAW ENEMY AIRCRAFT
// ===============================

function drawEnemy(enemy) {
    ctx.save();

    // Position enemy
    ctx.translate(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2
    );

    // Turn enemy downward toward player
    ctx.rotate(Math.PI);

    // Animated engine flame
    const flameLength = 8 + Math.sin(frame * 0.4) * 4;

    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff3b65";

    const flameGradient = ctx.createLinearGradient(
        0, 30, 0, 45 + flameLength
    );

    flameGradient.addColorStop(0, "#ffffff");
    flameGradient.addColorStop(0.4, "#ff6b35");
    flameGradient.addColorStop(1, "transparent");

    ctx.fillStyle = flameGradient;

    // Left engine flame
    ctx.beginPath();
    ctx.moveTo(-12, 17);
    ctx.lineTo(-6, 17);
    ctx.lineTo(-9, 32 + flameLength);
    ctx.closePath();
    ctx.fill();

    // Right engine flame
    ctx.beginPath();
    ctx.moveTo(6, 17);
    ctx.lineTo(12, 17);
    ctx.lineTo(9, 32 + flameLength);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    // Aircraft wings
    const wingGradient = ctx.createLinearGradient(
        -25, 0, 25, 0
    );

    wingGradient.addColorStop(0, "#650d2c");
    wingGradient.addColorStop(0.5, "#ff477e");
    wingGradient.addColorStop(1, "#650d2c");

    ctx.fillStyle = wingGradient;

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(-23, 13);
    ctx.lineTo(-18, 19);
    ctx.lineTo(0, 12);
    ctx.lineTo(18, 19);
    ctx.lineTo(23, 13);
    ctx.closePath();
    ctx.fill();

    // Main aircraft body
    const bodyGradient = ctx.createLinearGradient(
        -10, -20, 10, 25
    );

    bodyGradient.addColorStop(0, "#ffb0c5");
    bodyGradient.addColorStop(0.5, "#ff477e");
    bodyGradient.addColorStop(1, "#8c123b");

    ctx.fillStyle = bodyGradient;

    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(9, 4);
    ctx.lineTo(7, 23);
    ctx.lineTo(-7, 23);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#300c28";

    ctx.beginPath();
    ctx.ellipse(0, -7, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffb0c5";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Wing lights
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#ff1744";
    ctx.fillStyle = "#ff1744";

    ctx.beginPath();
    ctx.arc(-18, 12, 2, 0, Math.PI * 2);
    ctx.arc(18, 12, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ===============================
// CREATE BOSS
// ===============================

function createBoss() {
    return {
        x: canvas.width / 2 - 100,
        y: 35,
        width: 200,
        height: 115,
        speed: 2,
        direction: 1,
        health: 30,
        maxHealth: 30
    };
}

// ===============================
// DRAW BOSS AIRCRAFT
// ===============================

function drawBoss() {
    if (!boss) return;

    ctx.save();

    // Position boss
    ctx.translate(
        boss.x + boss.width / 2,
        boss.y + boss.height / 2
    );

    // Face the player
    ctx.rotate(Math.PI);

    // Animated engine flames
    const flameLength = 15 + Math.sin(frame * 0.3) * 6;

    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff1744";

    const flameGradient = ctx.createLinearGradient(
        0, 75, 0, 100 + flameLength
    );

    flameGradient.addColorStop(0, "#ffffff");
    flameGradient.addColorStop(0.3, "#ff8c42");
    flameGradient.addColorStop(1, "transparent");

    ctx.fillStyle = flameGradient;

    // Left engine
    ctx.beginPath();
    ctx.moveTo(-55, 45);
    ctx.lineTo(-35, 45);
    ctx.lineTo(-45, 75 + flameLength);
    ctx.closePath();
    ctx.fill();

    // Right engine
    ctx.beginPath();
    ctx.moveTo(35, 45);
    ctx.lineTo(55, 45);
    ctx.lineTo(45, 75 + flameLength);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    // Large aircraft wings
    const wingGradient = ctx.createLinearGradient(
        -100, 0, 100, 0
    );

    wingGradient.addColorStop(0, "#5b071e");
    wingGradient.addColorStop(0.3, "#c91542");
    wingGradient.addColorStop(0.5, "#ff5c83");
    wingGradient.addColorStop(0.7, "#c91542");
    wingGradient.addColorStop(1, "#5b071e");

    ctx.fillStyle = wingGradient;

    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(-100, 35);
    ctx.lineTo(-85, 55);
    ctx.lineTo(-35, 45);
    ctx.lineTo(0, 60);
    ctx.lineTo(35, 45);
    ctx.lineTo(85, 55);
    ctx.lineTo(100, 35);
    ctx.closePath();
    ctx.fill();

    // Main aircraft body
    const bodyGradient = ctx.createLinearGradient(
        -30, -55, 30, 65
    );

    bodyGradient.addColorStop(0, "#ffd1dc");
    bodyGradient.addColorStop(0.3, "#ff477e");
    bodyGradient.addColorStop(0.7, "#c9184a");
    bodyGradient.addColorStop(1, "#590d22");

    ctx.fillStyle = bodyGradient;

    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(30, -10);
    ctx.lineTo(25, 48);
    ctx.lineTo(12, 62);
    ctx.lineTo(-12, 62);
    ctx.lineTo(-25, 48);
    ctx.lineTo(-30, -10);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#210b24";

    ctx.beginPath();
    ctx.ellipse(0, -22, 13, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffb0c5";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cockpit reflection
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.65;
    ctx.fillRect(-5, -38, 4, 12);
    ctx.globalAlpha = 1;

    // Wing lights
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#ff1744";
    ctx.fillStyle = "#ff1744";

    ctx.beginPath();
    ctx.arc(-82, 35, 5, 0, Math.PI * 2);
    ctx.arc(82, 35, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ===============================
    // BOSS HEALTH BAR
    // ===============================

    const barWidth = 200;
    const barHeight = 10;

    const healthPercentage = Math.max(
        0,
        boss.health / boss.maxHealth
    );

    // Health bar background
    ctx.fillStyle = "#4a1020";

    ctx.fillRect(
        boss.x,
        boss.y - 18,
        barWidth,
        barHeight
    );

    // Health bar fill
    ctx.fillStyle = "#ff1744";

    ctx.fillRect(
        boss.x,
        boss.y - 18,
        barWidth * healthPercentage,
        barHeight
    );

    // Health bar border
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;

    ctx.strokeRect(
        boss.x,
        boss.y - 18,
        barWidth,
        barHeight
    );

    // Boss label
    ctx.fillStyle = "#ff6b8a";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "BOSS",
        boss.x + boss.width / 2,
        boss.y - 24
    );
}

// ===============================
// UPDATE ENEMIES
// ===============================


function updateEnemies() {

    // Continue spawning small enemies during the game,
    // including while the boss is present.
    if (!gameOver && !victory) {
        enemySpawnTimer++;

        if (enemySpawnTimer > 70) {
            enemies.push(createEnemy());
            enemySpawnTimer = 0;
        }
    }

    // Move small enemies downward
    enemies.forEach(enemy => {
        enemy.y += enemy.speed;
    });

    // Remove enemies outside the screen
    enemies = enemies.filter(enemy => {
        return enemy.y < canvas.height;
    });

    // Spawn boss at 100 points
    if (score >= 100 && !boss && !victory) {
        enemies = [];
        boss = createBoss();
    }
}


// ===============================
// UPDATE BOSS
// ===============================

function updateBoss() {
    if (!boss) return;

    // Move boss horizontally
    boss.x += boss.speed * boss.direction;

    // Reverse direction at screen boundaries
    if (boss.x <= 0) {
        boss.x = 0;
        boss.direction = 1;
    }

    if (boss.x + boss.width >= canvas.width) {
        boss.x = canvas.width - boss.width;
        boss.direction = -1;
    }
}

// ===============================
// COLLISION DETECTION
// ===============================

function isColliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

// ===============================
// HANDLE COLLISIONS
// ===============================


function handleCollisions() {

    // Player rockets vs small enemies
    for (let i = bullets.length - 1; i >= 0; i--) {

        for (let j = enemies.length - 1; j >= 0; j--) {

            if (isColliding(bullets[i], enemies[j])) {

                bullets.splice(i, 1);
                enemies.splice(j, 1);

                score += 10;

                break;
            }
        }
    }

    // Player rockets vs boss
    if (boss) {

        for (let i = bullets.length - 1; i >= 0; i--) {

            if (isColliding(bullets[i], boss)) {

                bullets.splice(i, 1);

                boss.health--;

                // Boss defeated
                if (boss.health <= 0) {

                    score += 100;

                    boss = null;

                    victory = true;
                    gameRunning = false;

                    // Stop collision processing immediately
                    return;
                }
            }
        }
    }

    // Small enemy aircraft vs player
    if (player.invincible <= 0) {

        for (let i = enemies.length - 1; i >= 0; i--) {

            if (isColliding(player, enemies[i])) {

                enemies.splice(i, 1);

                player.lives--;

                player.invincible = 90;

                if (player.lives <= 0) {

                    gameOver = true;
                    gameRunning = false;

                    return;
                }

                break;
            }
        }
    }
}

// ===============================
// SCORE AND LIVES
// ===============================

function drawScore() {

    ctx.save();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "left";

    // Display score
    ctx.fillText(
        "SCORE: " + score,
        15,
        30
    );

    // Display lives
    ctx.textAlign = "right";
    ctx.fillStyle = "#ff5c83";

    ctx.fillText(
        "LIVES: " + player.lives,
        canvas.width - 15,
        30
    );

    // Boss warning
    if (boss) {
        ctx.fillStyle = "#ff477e";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "⚠ BOSS BATTLE ⚠",
            canvas.width / 2,
            30
        );
    }

    ctx.restore();
}

// ===============================
// GAME OVER SCREEN
// ===============================

function drawGameOver() {

    ctx.save();

    // Dark overlay
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Game over title
    ctx.textAlign = "center";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ff1744";

    ctx.fillStyle = "#ff477e";
    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "GAME OVER",
        canvas.width / 2,
        canvas.height / 2 - 45
    );

    // Final score
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px Arial";

    ctx.fillText(
        "FINAL SCORE: " + score,
        canvas.width / 2,
        canvas.height / 2 + 5
    );

    // Restart instruction
    ctx.fillStyle = "#55eaff";
    ctx.font = "16px Arial";

    ctx.fillText(
        "Press R or click RESTART",
        canvas.width / 2,
        canvas.height / 2 + 55
    );

    ctx.restore();
}

// ===============================
// VICTORY SCREEN
// ===============================

function drawVictory() {

    ctx.save();

    // Dark overlay
    ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Victory title
    ctx.textAlign = "center";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#00eaff";

    ctx.fillStyle = "#55eaff";
    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "VICTORY!",
        canvas.width / 2,
        canvas.height / 2 - 45
    );

    // Victory message
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Arial";

    ctx.fillText(
        "BOSS DEFEATED!",
        canvas.width / 2,
        canvas.height / 2 + 5
    );

    // Final score
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 22px Arial";

    ctx.fillText(
        "FINAL SCORE: " + score,
        canvas.width / 2,
        canvas.height / 2 + 45
    );

    // Restart instruction
    ctx.fillStyle = "#55eaff";
    ctx.font = "16px Arial";

    ctx.fillText(
        "Press R or click RESTART",
        canvas.width / 2,
        canvas.height / 2 + 85
    );

    ctx.restore();
}

// ===============================
// RESTART GAME
// ===============================

function restartGame() {

    // Check whether the previous game loop has stopped
    const wasStopped = !gameRunning;

    // Reset player and game objects
    player = createPlayer();

    bullets = [];
    enemies = [];

    // Reset score and game state
    score = 0;
    frame = 0;
    enemySpawnTimer = 0;

    boss = null;

    gameOver = false;
    victory = false;
    gameRunning = true;

    // Reset all controls
    keys.left = false;
    keys.right = false;
    keys.shoot = false;

    // Start a new loop only if the previous one stopped
    if (wasStopped) {
        gameLoop();
    }
}

// ===============================
// KEYBOARD CONTROLS
// ===============================

document.addEventListener("keydown", event => {

    // Prevent unwanted browser scrolling
    if (
        event.code === "ArrowLeft" ||
        event.code === "ArrowRight" ||
        event.code === "Space"
    ) {
        event.preventDefault();
    }

    // Move left
    if (
        event.code === "ArrowLeft" ||
        event.code === "KeyA"
    ) {
        keys.left = true;
    }

    // Move right
    if (
        event.code === "ArrowRight" ||
        event.code === "KeyD"
    ) {
        keys.right = true;
    }

    // Shoot rockets
    if (event.code === "Space") {
        keys.shoot = true;
    }

    // Restart after game over or victory
    if (
        event.code === "KeyR" &&
        (gameOver || victory)
    ) {
        restartGame();
    }
});

// Release keyboard controls
document.addEventListener("keyup", event => {

    if (
        event.code === "ArrowLeft" ||
        event.code === "KeyA"
    ) {
        keys.left = false;
    }

    if (
        event.code === "ArrowRight" ||
        event.code === "KeyD"
    ) {
        keys.right = false;
    }

    if (event.code === "Space") {
        keys.shoot = false;
    }
});

// ===============================
// CLEAR CONTROLS WHEN WINDOW LOSES FOCUS
// ===============================

window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
    keys.shoot = false;
});

// Also clear controls when the tab becomes hidden
document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
        keys.left = false;
        keys.right = false;
        keys.shoot = false;
    }
});

// ===============================
// MAIN GAME LOOP
// ===============================

function gameLoop() {

    // Clear canvas
    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Draw animated galaxy background
    drawStars();

    // Update game objects
    if (gameRunning) {

        frame++;

        movePlayer();

        updateEnemies();

        updateBoss();

        handleCollisions();
    }

    // Draw player rockets
    drawBullets();

    // Draw enemy aircraft
    enemies.forEach(enemy => {
        drawEnemy(enemy);
    });

    // Draw boss aircraft
    if (boss) {
        drawBoss();
    }

    // Draw player spaceship
    drawPlayer();

    // Draw score and lives
    drawScore();

    // Display game over screen
    if (gameOver) {
        drawGameOver();
    }

    // Display victory screen
    if (victory) {
        drawVictory();
    }

    // Continue animation while game is running
    if (gameRunning) {
        requestAnimationFrame(gameLoop);
    }
}

// ===============================
// INITIALIZE GAME
// ===============================

player = createPlayer();

createStars();

gameLoop();
