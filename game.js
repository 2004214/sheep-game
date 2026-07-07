// 游戏配置
const CONFIG = {
    CARD_TYPES: ['🐑', '🌾', '🌻', '🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝', '🍍', '🥭'],
    SLOTS_COUNT: 7,
    LAYERS: 3,
    CARDS_PER_LAYER: [12, 8, 4],
    CARD_SIZE: 45
};

// 游戏状态
let gameState = {
    cards: [],
    slots: [],
    remaining: 0,
    gameOver: false,
    history: [], // 用于回退功能
    tools: {
        undo: 3,
        remove: 3,
        shuffle: 1
    }
};

// 初始化游戏
function initGame() {
    gameState = {
        cards: [],
        slots: [],
        remaining: 0,
        gameOver: false,
        history: [],
        tools: {
            undo: 3,
            remove: 3,
            shuffle: 1
        }
    };

    generateCards();
    renderGame();
    updateRemaining();
    updateTools();
    document.getElementById('message').textContent = '';
}

// 生成卡片
function generateCards() {
    const totalCards = CONFIG.CARDS_PER_LAYER.reduce((a, b) => a + b, 0);
    const cardsPerType = 3;
    const numTypes = Math.ceil(totalCards / cardsPerType);

    // 生成卡片数据
    let cardData = [];
    for (let i = 0; i < numTypes; i++) {
        const type = CONFIG.CARD_TYPES[i % CONFIG.CARD_TYPES.length];
        for (let j = 0; j < cardsPerType; j++) {
            cardData.push(type);
        }
    }

    // 打乱顺序
    cardData = shuffleArray(cardData);

    // 分配到各层
    let cardIndex = 0;
    const gameArea = document.getElementById('game-area');
    const areaWidth = gameArea.offsetWidth - CONFIG.CARD_SIZE;
    const areaHeight = gameArea.offsetHeight - CONFIG.CARD_SIZE;

    for (let layer = 0; layer < CONFIG.LAYERS; layer++) {
        const cardsInLayer = CONFIG.CARDS_PER_LAYER[layer];

        for (let i = 0; i < cardsInLayer && cardIndex < cardData.length; i++) {
            const x = Math.random() * areaWidth;
            const y = Math.random() * areaHeight;

            gameState.cards.push({
                id: cardIndex,
                type: cardData[cardIndex],
                x: x,
                y: y,
                layer: layer,
                removed: false
            });

            cardIndex++;
        }
    }

    gameState.remaining = gameState.cards.length;
}

// 渲染游戏
function renderGame() {
    const gameArea = document.getElementById('game-area');
    const slotArea = document.getElementById('slot-area');

    gameArea.innerHTML = '';
    slotArea.innerHTML = '';

    // 渲染卡片
    gameState.cards.forEach(card => {
        if (!card.removed) {
            const cardEl = document.createElement('div');
            cardEl.className = 'card';
            cardEl.textContent = card.type;
            cardEl.style.left = card.x + 'px';
            cardEl.style.top = card.y + 'px';
            cardEl.style.zIndex = card.layer + 1;

            // 检查是否被遮挡
            if (isCardBlocked(card)) {
                cardEl.classList.add('disabled');
            } else {
                cardEl.addEventListener('click', () => onCardClick(card));
            }

            gameArea.appendChild(cardEl);
        }
    });

    // 渲染槽位
    gameState.slots.forEach((slot, index) => {
        const slotEl = document.createElement('div');
        slotEl.className = 'slot-card';
        slotEl.textContent = slot.type;
        slotArea.appendChild(slotEl);
    });
}

// 检查卡片是否被遮挡
function isCardBlocked(card) {
    return gameState.cards.some(other => {
        if (other.id === card.id || other.removed) return false;
        if (other.layer <= card.layer) return false;

        const overlapX = Math.abs(other.x - card.x) < CONFIG.CARD_SIZE;
        const overlapY = Math.abs(other.y - card.y) < CONFIG.CARD_SIZE;

        return overlapX && overlapY;
    });
}

// 点击卡片
function onCardClick(card) {
    if (gameState.gameOver || card.removed) return;

    // 保存历史记录
    gameState.history.push({
        type: 'move',
        cardId: card.id,
        cardType: card.type
    });

    // 移除卡片
    card.removed = true;

    // 添加到槽位
    gameState.slots.push({ type: card.type, id: card.id });

    // 检查是否有3个相同的
    checkMatches();

    // 检查槽位是否已满
    if (gameState.slots.length >= CONFIG.SLOTS_COUNT) {
        checkSlotsFull();
    }

    // 更新剩余数量
    gameState.remaining = gameState.cards.filter(c => !c.removed).length;
    updateRemaining();
    updateTools();

    // 重新渲染
    renderGame();

    // 检查是否胜利
    if (gameState.remaining === 0) {
        showMessage('恭喜你赢了！🎉', 'win');
        gameState.gameOver = true;
    }
}

// 检查匹配
function checkMatches() {
    const typeCount = {};

    gameState.slots.forEach(slot => {
        typeCount[slot.type] = (typeCount[slot.type] || 0) + 1;
    });

    // 找到有3个相同的类型
    for (const type in typeCount) {
        if (typeCount[type] >= 3) {
            // 移除这3个
            let removed = 0;
            gameState.slots = gameState.slots.filter(slot => {
                if (slot.type === type && removed < 3) {
                    removed++;
                    return false;
                }
                return true;
            });
            break;
        }
    }
}

// 检查槽位是否已满
function checkSlotsFull() {
    if (gameState.slots.length >= CONFIG.SLOTS_COUNT) {
        showMessage('槽位已满，游戏结束！😢', 'lose');
        gameState.gameOver = true;
    }
}

// 更新剩余数量显示
function updateRemaining() {
    document.getElementById('remaining').textContent = gameState.remaining;
}

// 更新道具显示
function updateTools() {
    document.getElementById('undo-count').textContent = gameState.tools.undo;
    document.getElementById('remove-count').textContent = gameState.tools.remove;
    document.getElementById('shuffle-count').textContent = gameState.tools.shuffle;

    document.getElementById('undo-btn').disabled = gameState.tools.undo <= 0 || gameState.gameOver;
    document.getElementById('remove-btn').disabled = gameState.tools.remove <= 0 || gameState.slots.length === 0 || gameState.gameOver;
    document.getElementById('shuffle-btn').disabled = gameState.tools.shuffle <= 0 || gameState.gameOver;
}

// 显示消息
function showMessage(text, className) {
    const msgEl = document.getElementById('message');
    msgEl.textContent = text;
    msgEl.className = className;
}

// 打乱数组
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// 回退功能
function undoAction() {
    if (gameState.tools.undo <= 0 || gameState.history.length === 0 || gameState.gameOver) return;

    const lastAction = gameState.history.pop();

    if (lastAction.type === 'move') {
        // 从槽位移除最后一张牌
        const lastSlot = gameState.slots.pop();

        // 将牌放回游戏区域
        const card = gameState.cards.find(c => c.id === lastAction.cardId);
        if (card) {
            card.removed = false;
        }

        gameState.tools.undo--;
        gameState.remaining = gameState.cards.filter(c => !c.removed).length;
        updateRemaining();
        updateTools();
        renderGame();
        showMessage('已回退', '');
    }
}

// 移除槽位中3张牌
function removeThreeCards() {
    if (gameState.tools.remove <= 0 || gameState.slots.length === 0 || gameState.gameOver) return;

    // 移除槽位中最后3张牌（或更少）
    const removeCount = Math.min(3, gameState.slots.length);
    for (let i = 0; i < removeCount; i++) {
        gameState.slots.pop();
    }

    gameState.tools.remove--;
    updateTools();
    renderGame();
    showMessage(`已移除${removeCount}张牌`, '');
}

// 洗牌功能
function shuffleCards() {
    if (gameState.tools.shuffle <= 0 || gameState.gameOver) return;

    // 获取所有未移除的卡片
    const remainingCards = gameState.cards.filter(c => !c.removed);

    // 打乱它们的位置
    const positions = remainingCards.map(c => ({ x: c.x, y: c.y }));
    const shuffledPositions = shuffleArray(positions);

    remainingCards.forEach((card, index) => {
        card.x = shuffledPositions[index].x;
        card.y = shuffledPositions[index].y;
    });

    gameState.tools.shuffle--;
    updateTools();
    renderGame();
    showMessage('已洗牌', '');
}

// 重新开始按钮
document.getElementById('restart-btn').addEventListener('click', initGame);

// 道具按钮事件
document.getElementById('undo-btn').addEventListener('click', undoAction);
document.getElementById('remove-btn').addEventListener('click', removeThreeCards);
document.getElementById('shuffle-btn').addEventListener('click', shuffleCards);

// 启动游戏
window.addEventListener('load', initGame);
