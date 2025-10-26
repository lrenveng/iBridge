// 游戏常量
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
    '#000000', // 空
    '#FF0D72', // I - 红色
    '#0DC2FF', // O - 青色
    '#0DFF72', // T - 绿色
    '#F538FF', // S - 紫色
    '#FF8E0D', // Z - 橙色
    '#FFE138', // J - 黄色
    '#3877FF'  // L - 蓝色
];

// 俄罗斯方块形状定义
const SHAPES = [
    [], // 占位
    [[1, 1, 1, 1]], // I
    [[1, 1], [1, 1]], // O
    [[0, 1, 0], [1, 1, 1]], // T
    [[0, 1, 1], [1, 1, 0]], // S
    [[1, 1, 0], [0, 1, 1]], // Z
    [[1, 0, 0], [1, 1, 1]], // J
    [[0, 0, 1], [1, 1, 1]]  // L
];

// 游戏状态
let canvas, ctx, nextCanvas, nextCtx;
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameRunning = false;
let gamePaused = false;
let gameInterval = null;
let dropSpeed = 1000;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    nextCanvas = document.getElementById('nextCanvas');
    nextCtx = nextCanvas.getContext('2d');

    // 按钮事件
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('pauseBtn').addEventListener('click', togglePause);
    document.getElementById('resetBtn').addEventListener('click', resetGame);
    document.getElementById('restartBtn').addEventListener('click', resetGame);

    // 键盘事件
    document.addEventListener('keydown', handleKeyPress);

    initBoard();
    drawBoard();
});

// 初始化游戏板
function initBoard() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
}

// 绘制游戏板
function drawBoard() {
    // 清空画布
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (board[row][col]) {
                drawBlock(ctx, col, row, board[row][col]);
            }
        }
    }

    // 绘制当前方块
    if (currentPiece) {
        drawPiece(ctx, currentPiece);
    }

    // 绘制网格线
    ctx.strokeStyle = '#2d2d44';
    ctx.lineWidth = 1;
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * BLOCK_SIZE);
        ctx.lineTo(COLS * BLOCK_SIZE, i * BLOCK_SIZE);
        ctx.stroke();
    }
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * BLOCK_SIZE, 0);
        ctx.lineTo(i * BLOCK_SIZE, ROWS * BLOCK_SIZE);
        ctx.stroke();
    }
}

// 绘制单个方块
function drawBlock(context, x, y, colorIndex) {
    const color = COLORS[colorIndex];
    context.fillStyle = color;
    context.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);

    // 添加高光效果
    context.fillStyle = 'rgba(255, 255, 255, 0.3)';
    context.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE / 3);
}

// 绘制方块
function drawPiece(context, piece) {
    piece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                drawBlock(context, piece.x + x, piece.y + y, piece.color);
            }
        });
    });
}

// 创建新方块
function createPiece() {
    const typeId = nextPiece ? nextPiece.typeId : Math.floor(Math.random() * 7) + 1;
    const shape = SHAPES[typeId];

    return {
        shape: shape.map(row => [...row]),
        x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
        y: 0,
        color: typeId,
        typeId: typeId
    };
}

// 生成下一个方块
function generateNextPiece() {
    const typeId = Math.floor(Math.random() * 7) + 1;
    const shape = SHAPES[typeId];

    return {
        shape: shape.map(row => [...row]),
        typeId: typeId
    };
}

// 绘制下一个方块预览
function drawNextPiece() {
    nextCtx.fillStyle = '#fff';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (nextPiece) {
        const offsetX = (nextCanvas.width / BLOCK_SIZE - nextPiece.shape[0].length) / 2;
        const offsetY = (nextCanvas.height / BLOCK_SIZE - nextPiece.shape.length) / 2;

        nextPiece.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    drawBlock(nextCtx, offsetX + x, offsetY + y, nextPiece.typeId);
                }
            });
        });
    }
}

// 检测碰撞
function checkCollision(piece, offsetX = 0, offsetY = 0) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const newX = piece.x + x + offsetX;
                const newY = piece.y + y + offsetY;

                // 检查边界
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }

                // 检查是否与已有方块重叠
                if (newY >= 0 && board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 合并方块到游戏板
function mergePiece() {
    currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = currentPiece.y + y;
                const boardX = currentPiece.x + x;
                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
            }
        });
    });
}

// 旋转方块
function rotate() {
    if (!currentPiece) return;

    const rotated = currentPiece.shape[0].map((_, i) =>
        currentPiece.shape.map(row => row[i]).reverse()
    );

    const previousShape = currentPiece.shape;
    currentPiece.shape = rotated;

    // 如果旋转后发生碰撞，尝试左右移动
    let offset = 0;
    if (checkCollision(currentPiece)) {
        // 尝试向右移动
        offset = 1;
        if (checkCollision(currentPiece, offset)) {
            // 尝试向左移动
            offset = -1;
            if (checkCollision(currentPiece, offset)) {
                // 无法旋转，恢复原状
                currentPiece.shape = previousShape;
                return;
            }
        }
        currentPiece.x += offset;
    }

    drawBoard();
}

// 移动方块
function move(offsetX, offsetY) {
    if (!currentPiece) return false;

    if (!checkCollision(currentPiece, offsetX, offsetY)) {
        currentPiece.x += offsetX;
        currentPiece.y += offsetY;
        drawBoard();
        return true;
    }
    return false;
}

// 快速下落
function hardDrop() {
    if (!currentPiece) return;

    while (move(0, 1)) {
        score += 2;
    }
    updateScore();
    lockPiece();
}

// 锁定方块
function lockPiece() {
    mergePiece();
    clearLines();

    // 生成新方块
    if (nextPiece) {
        currentPiece = createPiece();
        nextPiece = generateNextPiece();
    } else {
        currentPiece = createPiece();
        nextPiece = generateNextPiece();
    }

    drawNextPiece();

    // 检查游戏是否结束
    if (checkCollision(currentPiece)) {
        gameOver();
        return;
    }

    drawBoard();
}

// 消除行
function clearLines() {
    let linesCleared = 0;

    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            // 移除这一行
            board.splice(row, 1);
            // 在顶部添加新的空行
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            row++; // 重新检查当前行
        }
    }

    if (linesCleared > 0) {
        lines += linesCleared;

        // 计算分数
        const lineScores = [0, 100, 300, 500, 800];
        score += lineScores[linesCleared] * level;

        // 更新等级
        level = Math.floor(lines / 10) + 1;
        dropSpeed = Math.max(100, 1000 - (level - 1) * 100);

        updateScore();

        // 重新启动游戏循环以应用新速度
        if (gameRunning && !gamePaused) {
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, dropSpeed);
        }
    }
}

// 更新分数显示
function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// 游戏循环
function gameLoop() {
    if (!gamePaused && gameRunning) {
        if (!move(0, 1)) {
            lockPiece();
        }
    }
}

// 开始游戏
function startGame() {
    if (gameRunning) return;

    initBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropSpeed = 1000;

    currentPiece = createPiece();
    nextPiece = generateNextPiece();

    gameRunning = true;
    gamePaused = false;

    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    document.getElementById('gameOver').classList.add('hidden');

    updateScore();
    drawNextPiece();
    drawBoard();

    gameInterval = setInterval(gameLoop, dropSpeed);
}

// 暂停/继续游戏
function togglePause() {
    if (!gameRunning) return;

    gamePaused = !gamePaused;
    document.getElementById('pauseBtn').textContent = gamePaused ? '继续' : '暂停';

    if (gamePaused) {
        clearInterval(gameInterval);
    } else {
        gameInterval = setInterval(gameLoop, dropSpeed);
    }
}

// 重置游戏
function resetGame() {
    if (gameInterval) {
        clearInterval(gameInterval);
    }

    gameRunning = false;
    gamePaused = false;

    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('pauseBtn').textContent = '暂停';
    document.getElementById('gameOver').classList.add('hidden');

    initBoard();
    currentPiece = null;
    nextPiece = null;
    score = 0;
    level = 1;
    lines = 0;
    dropSpeed = 1000;

    updateScore();
    drawBoard();

    // 清空下一个方块预览
    nextCtx.fillStyle = '#fff';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    // 如果点击的是游戏结束界面的重新开始按钮，直接开始新游戏
    if (event && event.target.id === 'restartBtn') {
        startGame();
    }
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    gamePaused = false;
    clearInterval(gameInterval);

    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// 键盘控制
function handleKeyPress(event) {
    if (!gameRunning || gamePaused) {
        if (event.key === 'r' || event.key === 'R') {
            resetGame();
        } else if (event.key === 'p' || event.key === 'P') {
            togglePause();
        }
        return;
    }

    switch (event.key) {
        case 'ArrowLeft':
            event.preventDefault();
            move(-1, 0);
            break;
        case 'ArrowRight':
            event.preventDefault();
            move(1, 0);
            break;
        case 'ArrowDown':
            event.preventDefault();
            if (move(0, 1)) {
                score += 1;
                updateScore();
            }
            break;
        case 'ArrowUp':
            event.preventDefault();
            rotate();
            break;
        case ' ':
            event.preventDefault();
            hardDrop();
            break;
        case 'p':
        case 'P':
            event.preventDefault();
            togglePause();
            break;
        case 'r':
        case 'R':
            event.preventDefault();
            resetGame();
            break;
    }
}
