// Game State
let questions = [];
let wrongQuestions = [];
let currentQuestionIndex = 0;
let playerHP = 100;
let enemyHP = 100;
const maxHP = 100;
const damagePerQuestion = 20; // 5 questions to kill enemy (100 / 5)

// DOM Elements
const screens = {
  title: document.getElementById('title-screen'),
  difficulty: document.getElementById('difficulty-screen'),
  battle: document.getElementById('battle-screen'),
  gameover: document.getElementById('gameover-screen'),
  clear: document.getElementById('clear-screen')
};

const UI = {
  gameContainer: document.getElementById('game-container'),
  qNum: document.getElementById('question-number'),
  qText: document.getElementById('question-text'),
  optionsContainer: document.getElementById('options-container'),
  feedbackPanel: document.getElementById('feedback-panel'),
  feedbackResult: document.getElementById('feedback-result'),
  feedbackExp: document.getElementById('feedback-explanation'),
  playerHpBar: document.getElementById('player-hp-bar'),
  enemyHpBar: document.getElementById('enemy-hp-bar'),
  playerHpText: document.getElementById('player-hp-text'),
  enemyHpText: document.getElementById('enemy-hp-text'),
  playerSprite: document.getElementById('player-sprite'),
  enemySprite: document.getElementById('enemy-sprite'),
  damageEffect: document.getElementById('damage-effect'),
  timerBar: document.getElementById('timer-bar')
};

let timerInterval;
let timeLeft = 100;
let isHardMode = false;

// Event Listeners
document.getElementById('start-btn').addEventListener('click', () => switchScreen('difficulty'));
document.getElementById('btn-normal').addEventListener('click', () => startGame(false));
document.getElementById('btn-hard').addEventListener('click', () => startGame(true));
document.getElementById('next-btn').addEventListener('click', nextTurn);
document.getElementById('restart-btn').addEventListener('click', resetGame);
document.getElementById('home-btn').addEventListener('click', resetGame);

function switchScreen(screenName) {
  Object.values(screens).forEach(screen => screen.classList.remove('active'));
  screens[screenName].classList.add('active');
}

function updateHPUI() {
  UI.playerHpBar.style.width = `${Math.max(0, playerHP)}%`;
  UI.enemyHpBar.style.width = `${Math.max(0, enemyHP)}%`;
  UI.playerHpText.textContent = `${Math.max(0, playerHP)} / ${maxHP}`;
  UI.enemyHpText.textContent = `${Math.max(0, enemyHP)} / ${maxHP}`;

  // Change color based on HP
  UI.playerHpBar.className = 'hp-bar player';
  if (playerHP <= 50 && playerHP > 20) UI.playerHpBar.classList.add('low');
  if (playerHP <= 20) UI.playerHpBar.classList.add('critical');

  // Glitch effect on low HP
  if (playerHP <= 30 && playerHP > 0) {
    UI.gameContainer.classList.add('low-hp-glitch');
  } else {
    UI.gameContainer.classList.remove('low-hp-glitch');
  }
}

function startGame(hardMode) {
  isHardMode = hardMode;
  // Shuffle and pick 5 questions
  const sourceQuestions = isHardMode ? hardQuestions : allQuestions;
  const shuffled = [...sourceQuestions].sort(() => 0.5 - Math.random());
  questions = shuffled.slice(0, 5);

  currentQuestionIndex = 0;
  playerHP = 100;
  enemyHP = 100;
  wrongQuestions = [];
  
  UI.playerSprite.classList.remove('glitch-death');
  updateHPUI();
  loadQuestion();
  switchScreen('battle');
}

// Simple Web Audio API Sound Generator
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  if (type === 'correct') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'wrong') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'timeout') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.3);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

function loadQuestion() {
  const q = questions[currentQuestionIndex];
  UI.qNum.textContent = `Q${currentQuestionIndex + 1}`;
  UI.qText.textContent = q.text;
  UI.optionsContainer.innerHTML = '';
  
  // Update enemy sprite and name
  UI.enemySprite.className = `sprite enemy-sprite ${q.enemyType}`;
  document.getElementById('enemy-name').textContent = q.enemyType === 'cyber' ? 'CYBER CRIMINAL' : 'FAKE NEWS MONSTER';

  UI.feedbackPanel.classList.add('hidden');

  q.options.forEach((opt, index) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn cyber-btn';
    btn.textContent = opt;
    btn.onclick = () => handleAnswer(index, btn);
    UI.optionsContainer.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  clearInterval(timerInterval);
  timeLeft = 100;
  UI.timerBar.style.width = '100%';
  
  const timerSpeed = isHardMode ? 50 : 100; // Hard mode timer is twice as fast

  timerInterval = setInterval(() => {
    timeLeft -= 1;
    UI.timerBar.style.width = `${timeLeft}%`;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      handleTimeOut();
    }
  }, timerSpeed);
}

function handleTimeOut() {
  playSound('timeout');
  const buttons = UI.optionsContainer.querySelectorAll('.option-btn');
  buttons.forEach(btn => btn.disabled = true);
  
  const q = questions[currentQuestionIndex];
  buttons[q.correctIndex].classList.add('correct');
  
  if (!wrongQuestions.includes(q)) wrongQuestions.push(q);

  playerHP -= damagePerQuestion * 1.5;
  showDamageEffect(UI.playerSprite, damagePerQuestion * 1.5);
  UI.playerSprite.classList.add('shake');
  setTimeout(() => UI.playerSprite.classList.remove('shake'), 400);

  UI.feedbackResult.textContent = 'TIME OVER (時間切れ)';
  UI.feedbackResult.className = 'fail';
  updateHPUI();
  UI.feedbackExp.textContent = q.explanation;
  setTimeout(() => { UI.feedbackPanel.classList.remove('hidden'); }, 1000);
}

function handleAnswer(selectedIndex, btnElement) {
  clearInterval(timerInterval);

  // Disable all buttons
  const buttons = UI.optionsContainer.querySelectorAll('.option-btn');
  buttons.forEach(btn => btn.disabled = true);

  const q = questions[currentQuestionIndex];
  const isCorrect = selectedIndex === q.correctIndex;

  if (isCorrect) {
    playSound('correct');
    btnElement.classList.add('correct');
    
    // Combo / Critical Hit logic
    let damage = damagePerQuestion;
    let resultText = 'ACCESS GRANTED (正解)';
    if (timeLeft > 70) {
      damage = damagePerQuestion * 2;
      resultText = 'CRITICAL HIT! (大正解!)';
    }

    enemyHP -= damage;
    showDamageEffect(UI.enemySprite, damage);
    UI.enemySprite.classList.add('shake');
    setTimeout(() => UI.enemySprite.classList.remove('shake'), 400);
    
    UI.feedbackResult.textContent = resultText;
    UI.feedbackResult.className = 'success';
  } else {
    playSound('wrong');
    btnElement.classList.add('wrong');
    // Highlight correct answer
    buttons[q.correctIndex].classList.add('correct');
    
    if (!wrongQuestions.includes(q)) wrongQuestions.push(q);

    playerHP -= damagePerQuestion * 1.5; // Player takes more damage to make it challenging
    showDamageEffect(UI.playerSprite, damagePerQuestion * 1.5);
    UI.playerSprite.classList.add('shake');
    setTimeout(() => UI.playerSprite.classList.remove('shake'), 400);

    UI.feedbackResult.textContent = 'ACCESS DENIED (不正解)';
    UI.feedbackResult.className = 'fail';
  }

  updateHPUI();
  UI.feedbackExp.textContent = q.explanation;
  
  // Show feedback after a short delay
  setTimeout(() => {
    UI.feedbackPanel.classList.remove('hidden');
  }, 1000);
}

function showDamageEffect(targetElement, amount) {
  UI.damageEffect.textContent = `-${amount}`;
  UI.damageEffect.classList.remove('hidden');
  
  // Position the damage effect near the target
  const rect = targetElement.getBoundingClientRect();
  const containerRect = document.getElementById('battle-screen').getBoundingClientRect();
  
  UI.damageEffect.style.left = `${rect.left - containerRect.left + rect.width / 2 - 20}px`;
  UI.damageEffect.style.top = `${rect.top - containerRect.top}px`;

  // Remove animation to re-trigger it
  UI.damageEffect.style.animation = 'none';
  UI.damageEffect.offsetHeight; /* trigger reflow */
  UI.damageEffect.style.animation = null;

  setTimeout(() => {
    UI.damageEffect.classList.add('hidden');
  }, 1000);
}

function nextTurn() {
  if (playerHP <= 0) {
    triggerGameOver();
  } else if (enemyHP <= 0 || currentQuestionIndex >= questions.length - 1) {
    // If enemy is dead or no more questions
    if (enemyHP <= 0) {
        showClearScreen();
    } else {
        showClearScreen();
    }
  } else {
    currentQuestionIndex++;
    loadQuestion();
  }
}

function triggerGameOver() {
  // Surreal defeat animation
  UI.feedbackPanel.classList.add('hidden');
  UI.playerSprite.classList.add('glitch-death');
  
  setTimeout(() => {
    renderReview('gameover');
    switchScreen('gameover');
  }, 1500);
}

function showClearScreen() {
  document.getElementById('secret-word').textContent = `あいことば: 「顔認証を「変顔」で突破しようとする猫」`;
  
  // Calculate Rank
  let rank = 'C';
  let rankColor = '#aaaaaa';
  if (playerHP === 100) { rank = 'S'; rankColor = '#ffd700'; }
  else if (playerHP >= 70) { rank = 'A'; rankColor = '#ff003c'; }
  else if (playerHP >= 40) { rank = 'B'; rankColor = '#00f0ff'; }
  
  const rankDisplay = document.getElementById('rank-display');
  rankDisplay.textContent = rank;
  rankDisplay.style.color = rankColor;
  rankDisplay.style.textShadow = `0 0 20px ${rankColor}`;

  renderReview('clear');
  switchScreen('clear');
}

function renderReview(screenType) {
  const areaId = screenType === 'clear' ? 'clear-review-area' : 'gameover-review-area';
  const listId = screenType === 'clear' ? 'clear-review-list' : 'gameover-review-list';
  const area = document.getElementById(areaId);
  const list = document.getElementById(listId);
  
  if (wrongQuestions.length === 0) {
    area.style.display = 'none';
    return;
  }
  
  area.style.display = 'block';
  list.innerHTML = '';
  
  wrongQuestions.forEach(q => {
    const div = document.createElement('div');
    div.style.marginBottom = '15px';
    div.style.borderBottom = '1px solid #444';
    div.style.paddingBottom = '10px';
    div.innerHTML = `
      <p style="color: #ffb86c; font-weight: bold; margin-bottom: 5px;">${q.text}</p>
      <p style="color: #00f0ff;">正解: ${q.options[q.correctIndex]}</p>
      <p style="color: #ccc; font-size: 0.85rem; margin-top: 5px;">${q.explanation}</p>
    `;
    list.appendChild(div);
  });
}

function resetGame() {
  switchScreen('title');
}
