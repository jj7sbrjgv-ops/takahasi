/**
 * 高橋名人チャレンジ - ゲームロジック
 */

const state = {
    mode: null,
    isPlaying: false,
    startTime: 0,
    timerId: null,      // ゲーム本編のタイマー
    countdownId: null,  // カウントダウン用のタイマー
    count: 0,
    targetKey: ' ',
    timeLeft: 0,
    possibleKeys: ['A', 'S', 'D', 'F', 'J', 'K', 'L', 'Enter', ' '],
    keyMap: {
        ' ': 'SPACE',
        'Enter': 'ENTER'
    }
};

// Web Elements
const screens = {
    menu: document.getElementById('menu-screen'),
    countdown: document.getElementById('countdown-screen'),
    play: document.getElementById('play-screen'),
    result: document.getElementById('result-screen')
};

const elements = {
    modeCards: document.querySelectorAll('.mode-card'),
    countdownNum: document.getElementById('countdown-number'),
    timer: document.getElementById('timer'),
    counter: document.getElementById('counter'),
    targetKey: document.getElementById('target-key'),
    resultCount: document.getElementById('result-count'),
    resultSpeed: document.getElementById('result-speed'),
    rankText: document.getElementById('rank-text'),
    retryBtn: document.getElementById('retry-btn'),
    backMenuBtn: document.getElementById('back-to-menu-btn'),
    hitEffects: document.getElementById('hit-effects')
};

// --- Initialization ---

function init() {
    elements.modeCards.forEach(card => {
        card.addEventListener('click', () => {
            const mode = card.dataset.mode;
            card.blur(); // フォーカスを外す
            startSequence(mode);
        });
    });

    elements.retryBtn.addEventListener('click', () => {
        elements.retryBtn.blur();
        startSequence(state.mode);
    });

    elements.backMenuBtn.addEventListener('click', () => {
        elements.backMenuBtn.blur();
        resetAllTimers();
        showScreen('menu');
    });

    window.addEventListener('keydown', handleKeyPress);
}

// --- Navigation ---

function showScreen(screenName) {
    Object.keys(screens).forEach(name => {
        screens[name].classList.remove('active');
    });
    screens[screenName].classList.add('active');
}

// --- Game Flow ---

function resetAllTimers() {
    if (state.timerId) clearInterval(state.timerId);
    if (state.countdownId) clearInterval(state.countdownId);
    state.timerId = null;
    state.countdownId = null;
}

function startSequence(mode) {
    resetAllTimers();
    
    state.mode = mode;
    state.count = 0;
    state.isPlaying = false;
    elements.counter.textContent = '0';
    showScreen('countdown');
    
    let count = 3;
    elements.countdownNum.textContent = count;
    
    state.countdownId = setInterval(() => {
        count--;
        if (count > 0) {
            elements.countdownNum.textContent = count;
        } else {
            clearInterval(state.countdownId);
            state.countdownId = null;
            startGame();
        }
    }, 1000);
}

function startGame() {
    resetAllTimers();
    
    state.isPlaying = true;
    state.startTime = Date.now();
    
    if (state.mode === '1sec') {
        state.timeLeft = 1.0;
        elements.targetKey.textContent = 'ANY KEY';
    } else if (state.mode === '10sec') {
        state.timeLeft = 10.0;
        elements.targetKey.textContent = 'ANY KEY';
    } else if (state.mode === 'switch') {
        state.timeLeft = 10.0;
        setNewTargetKey();
    } else {
        // デフォルト
        state.timeLeft = 10.0;
        elements.targetKey.textContent = 'ANY KEY';
    }

    elements.timer.textContent = state.timeLeft.toFixed(2);
    showScreen('play');

    state.timerId = setInterval(updateTimer, 10);
}

function updateTimer() {
    if (!state.isPlaying) return;
    
    const elapsed = (Date.now() - state.startTime) / 1000;
    const remaining = Math.max(0, state.timeLeft - elapsed);
    
    elements.timer.textContent = remaining.toFixed(2);

    if (remaining <= 0) {
        endGame();
    }
}

function endGame() {
    state.isPlaying = false;
    resetAllTimers();
    
    // 全ボタンからフォーカスを外す（連打による誤入力を防ぐ）
    if (document.activeElement) document.activeElement.blur();
    
    const totalTime = state.mode === '1sec' ? 1 : 10;
    const speed = (state.count / totalTime).toFixed(1);
    
    elements.resultCount.textContent = state.count;
    elements.resultSpeed.textContent = speed;
    elements.rankText.textContent = calculateRank(speed);
    
    setTimeout(() => {
        // すでに別の画面に遷移していないか確認
        if (!state.isPlaying && !state.countdownId) {
            showScreen('result');
            // 結果表示直後にボタンが反応しないよう、さらにフォーカスを外す
            setTimeout(() => {
                if (document.activeElement) document.activeElement.blur();
            }, 50);
        }
    }, 500);
}

// --- Interaction ---

function handleKeyPress(e) {
    // ゲーム中またはカウントダウン中にスペースキー等でのスクロールを完全に防止
    if (state.isPlaying || state.countdownId) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
        }
    }

    // 結果画面が表示されている瞬間の連打がボタンに当たらないように制御
    // ゲーム中でない場合は入力を無視（ブラウザのデフォルト挙動を抑止しつつ）
    if (!state.isPlaying) {
        // カウントダウン中も防止済み。結果画面でのEnter/Spaceもここで抑止して誤クリックを防ぐ
        if (screens.result.classList.contains('active')) {
            if (e.key === ' ' || e.key === 'Enter') {
                // 連打中は無効化。クリックでのみ反応させる。
                e.preventDefault();
            }
        }
        return;
    }

    // キー名の変換
    const pressedKey = e.key;
    const target = state.targetKey;

    // 切り替えモードの場合は正しいキーのみカウント
    if (state.mode === 'switch') {
        if (pressedKey.toUpperCase() === target.toUpperCase() || 
            (state.keyMap[pressedKey] && state.keyMap[pressedKey] === target)) {
            registerHit();
            setNewTargetKey();
        }
    } else {
        // 通常モードはどのキーでもOK
        registerHit();
    }
}

function registerHit() {
    state.count++;
    elements.counter.textContent = state.count;
    createHitEffect();
}

function setNewTargetKey() {
    const idx = Math.floor(Math.random() * state.possibleKeys.length);
    state.targetKey = state.possibleKeys[idx];
    
    const displayKey = state.keyMap[state.targetKey] || state.targetKey.toUpperCase();
    elements.targetKey.textContent = displayKey;
}

function createHitEffect() {
    const particle = document.createElement('div');
    particle.className = 'hit-particle';
    
    const angle = Math.random() * Math.PI * 2;
    const distance = 50 + Math.random() * 50;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance;
    
    particle.style.setProperty('--tx', `${tx}px`);
    particle.style.setProperty('--ty', `${ty}px`);
    
    // 中央からのランダムな位置
    particle.style.left = `calc(50% + ${Math.random() * 40 - 20}px)`;
    particle.style.top = `calc(50% + ${Math.random() * 40 - 20}px)`;
    
    elements.hitEffects.appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, 500);
}

function calculateRank(speed) {
    const s = parseFloat(speed);
    if (s >= 16) return '伝説の名人 (16連射!)';
    if (s >= 12) return '連打の達人';
    if (s >= 8) return '熟練者';
    if (s >= 5) return '一般人';
    return '初心者';
}

// Start the app
init();
