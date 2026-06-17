/**
 * Quantum Calc - Core Application Logic
 * Implements state machine, safety math parser, precision rounding, keyboard hook,
 * audio feedback synthesizer, theme toggling, and history logging.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const formulaText = document.getElementById('formula-text');
  const outputText = document.getElementById('output-text');
  const previewText = document.getElementById('preview-text');
  const expressionScroll = document.getElementById('expression-scroll');
  
  // Toggles and Drawer Elements
  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = themeToggle.querySelector('.sun-icon');
  const moonIcon = themeToggle.querySelector('.moon-icon');
  
  const soundToggle = document.getElementById('sound-toggle');
  const soundOnIcon = soundToggle.querySelector('.sound-on-icon');
  const soundOffIcon = soundToggle.querySelector('.sound-off-icon');
  
  const historyToggle = document.getElementById('history-toggle');
  const closeHistory = document.getElementById('close-history');
  const historyPanel = document.getElementById('history-panel');
  const historyItems = document.getElementById('history-items');
  const clearHistoryBtn = document.getElementById('clear-history');
  
  // Keypad
  const buttons = document.querySelectorAll('.btn');

  // --- Calculator State ---
  let currentInput = '';      // Current number being typed
  let formulaTokens = [];     // Array of tokens: numbers and operators (e.g. [12, '+', 5])
  let isResultDisplayed = false; // Flag to check if output is displaying a final result
  
  // Settings (loaded from localStorage or defaults)
  let currentTheme = localStorage.getItem('theme') || 'dark';
  let isSoundEnabled = localStorage.getItem('sound') !== 'false'; // Defaults to true
  let history = JSON.parse(localStorage.getItem('calc-history')) || [];

  // Web Audio Context (Lazily initialized on first interaction)
  let audioCtx = null;

  // --- Theme Manager ---
  function initTheme() {
    document.body.className = `${currentTheme}-theme`;
    if (currentTheme === 'dark') {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
    } else {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
    }
  }

  function toggleTheme() {
    playTapSound(currentTheme === 'dark' ? 600 : 500);
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', currentTheme);
    initTheme();
  }

  // --- Sound Manager (Web Audio Synthesizer) ---
  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTapSound(frequency = 600) {
    if (!isSoundEnabled) return;
    
    try {
      initAudio();
      
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      // Softer sound using triangle wave
      osc.type = 'triangle'; 
      
      // Sweeping frequency creates a clean, premium "click" haptic effect
      osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.05);
      
      // Volume envelope to prevent popping sounds
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
      
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.05);
    } catch (e) {
      console.warn('Audio Context failed to play sound', e);
    }
  }

  function toggleSound() {
    isSoundEnabled = !isSoundEnabled;
    localStorage.setItem('sound', isSoundEnabled);
    updateSoundUI();
    if (isSoundEnabled) {
      playTapSound(800);
    }
  }

  function updateSoundUI() {
    if (isSoundEnabled) {
      soundOnIcon.style.display = 'block';
      soundOffIcon.style.display = 'none';
    } else {
      soundOnIcon.style.display = 'none';
      soundOffIcon.style.display = 'block';
    }
  }

  // --- Math Precision & Evaluation Engine ---
  
  /**
   * Evaluates the math tokens with algebraic operator precedence (*, / before +, -)
   */
  function evaluateTokens(tokens) {
    if (tokens.length === 0) return 0;
    
    // Create a copy to manipulate
    const workingTokens = [...tokens];
    
    // 1. Process Multiplication and Division first
    let i = 0;
    while (i < workingTokens.length) {
      const token = workingTokens[i];
      if (token === '*' || token === '/') {
        const left = parseFloat(workingTokens[i - 1]);
        const right = parseFloat(workingTokens[i + 1]);
        
        if (isNaN(left) || isNaN(right)) return 'Error';
        
        let result;
        if (token === '*') {
          result = left * right;
        } else {
          if (right === 0) return 'Cannot divide by zero';
          result = left / right;
        }
        
        workingTokens.splice(i - 1, 3, result);
        i--; // Adjust index since items were removed
      } else {
        i++;
      }
    }
    
    // 2. Process Addition and Subtraction
    i = 0;
    while (i < workingTokens.length) {
      const token = workingTokens[i];
      if (token === '+' || token === '-') {
        const left = parseFloat(workingTokens[i - 1]);
        const right = parseFloat(workingTokens[i + 1]);
        
        if (isNaN(left) || isNaN(right)) return 'Error';
        
        const result = (token === '+') ? (left + right) : (left - right);
        workingTokens.splice(i - 1, 3, result);
        i--;
      } else {
        i++;
      }
    }
    
    if (workingTokens.length === 1) {
      return workingTokens[0];
    }
    
    return 'Error';
  }

  /**
   * Corrects decimal rounding errors and formats numbers cleanly
   */
  function formatValue(val) {
    if (typeof val === 'string') return val;
    if (isNaN(val)) return 'Error';
    if (!isFinite(val)) {
      if (val === Infinity) return 'Infinity';
      if (val === -Infinity) return '-Infinity';
      return 'Error';
    }
    
    // Scientific notation for extreme bounds
    const absVal = Math.abs(val);
    if (absVal > 1e12 || (absVal < 1e-7 && absVal > 0)) {
      return val.toExponential(6);
    }
    
    // Floating point correction: format decimals with max 10 decimal precision
    // and strip any trailing zeroes using parseFloat()
    return parseFloat(val.toFixed(10)).toString();
  }

  // --- Display Updates & Formatting ---

  /**
   * Adjusts font sizes dynamically based on character length to prevent screen overflows
   */
  function adjustFontSize(text) {
    const len = text.length;
    if (len > 16) {
      outputText.style.fontSize = '1.45rem';
    } else if (len > 12) {
      outputText.style.fontSize = '1.85rem';
    } else if (len > 8) {
      outputText.style.fontSize = '2.3rem';
    } else {
      outputText.style.fontSize = '2.85rem';
    }
  }

  /**
   * Converts math operator codes (*, /) to premium visual symbols (×, ÷, −) for screen display
   */
  function formatFormulaDisplay(tokens) {
    return tokens.map(token => {
      if (token === '*') return ' × ';
      if (token === '/') return ' ÷ ';
      if (token === '+') return ' + ';
      if (token === '-') return ' − ';
      return token;
    }).join('');
  }

  function updateDisplay() {
    // 1. Format and display the formula chain
    const displayFormula = formatFormulaDisplay(formulaTokens);
    formulaText.textContent = displayFormula;
    
    // Auto scroll formula line to the right to keep up with typing
    expressionScroll.scrollLeft = expressionScroll.scrollWidth;

    // 2. Format current input display
    let displayInput = '0';
    if (currentInput !== '') {
      // Handle formatting numbers (like separating decimal, adding minus sign)
      displayInput = currentInput.replace('*', '×').replace('/', '÷');
    } else if (formulaTokens.length > 0 && isOperator(formulaTokens[formulaTokens.length - 1])) {
      // If user typed an operator, show the last number token in output temporarily
      const lastNum = findLastNumberToken(formulaTokens);
      displayInput = lastNum !== null ? formatValue(lastNum) : '0';
    }
    
    outputText.textContent = displayInput;
    adjustFontSize(displayInput);

    // 3. Update real-time Live Preview
    updateLivePreview();
  }

  function updateLivePreview() {
    // We only preview if formula is active and we have either a current input or a formula
    if (formulaTokens.length === 0) {
      previewText.textContent = '';
      return;
    }

    // Build temporary token stream for preview
    const previewTokens = [...formulaTokens];
    if (currentInput !== '') {
      previewTokens.push(currentInput);
    }

    // Strip trailing operator for calculation preview
    if (previewTokens.length > 0 && isOperator(previewTokens[previewTokens.length - 1])) {
      previewTokens.pop();
    }

    // Don't show preview if it's just a single number
    if (previewTokens.length <= 1) {
      previewText.textContent = '';
      return;
    }

    const rawPreviewResult = evaluateTokens(previewTokens);
    if (typeof rawPreviewResult === 'number' && isFinite(rawPreviewResult)) {
      previewText.textContent = '= ' + formatValue(rawPreviewResult);
    } else {
      previewText.textContent = '';
    }
  }

  // --- Helper Functions ---
  function isOperator(char) {
    return ['+', '-', '*', '/'].includes(char);
  }

  function findLastNumberToken(tokens) {
    for (let i = tokens.length - 1; i >= 0; i--) {
      if (!isOperator(tokens[i])) {
        return tokens[i];
      }
    }
    return null;
  }

  // --- Input State Machine Handlers ---

  function handleNumber(num) {
    initAudio(); // Initialize audio context on click
    playTapSound(550);

    if (isResultDisplayed) {
      // If starting fresh after pressing '=', reset input
      currentInput = num;
      formulaTokens = [];
      isResultDisplayed = false;
    } else {
      // Prevent multiple zeroes as leading digits
      if (currentInput === '0' && num === '0') return;
      if (currentInput === '0' && num !== '0') {
        currentInput = num; // Replace leading zero
      } else {
        currentInput += num;
      }
    }
    updateDisplay();
  }

  function handleDecimal() {
    playTapSound(550);
    
    if (isResultDisplayed) {
      currentInput = '0.';
      formulaTokens = [];
      isResultDisplayed = false;
    } else {
      if (currentInput === '') {
        currentInput = '0.';
      } else if (!currentInput.includes('.')) {
        currentInput += '.';
      }
    }
    updateDisplay();
  }

  function handleOperator(op) {
    playTapSound(650);

    if (isResultDisplayed) {
      // Use previous calculation result as the base for new operation
      const currentVal = outputText.textContent;
      if (currentVal !== 'Error' && currentVal !== 'Cannot divide by zero') {
        formulaTokens = [currentVal, op];
      } else {
        formulaTokens = ['0', op];
      }
      currentInput = '';
      isResultDisplayed = false;
    } else {
      if (currentInput !== '') {
        // Strip trailing decimal if present
        if (currentInput.endsWith('.')) {
          currentInput = currentInput.slice(0, -1);
        }
        formulaTokens.push(currentInput);
        formulaTokens.push(op);
        currentInput = '';
      } else if (formulaTokens.length > 0) {
        // Replace last operator if clicked in succession
        const lastToken = formulaTokens[formulaTokens.length - 1];
        if (isOperator(lastToken)) {
          formulaTokens[formulaTokens.length - 1] = op;
        } else {
          formulaTokens.push(op);
        }
      } else {
        // If empty formula and no input, default to '0 [op]'
        formulaTokens = ['0', op];
      }
    }
    updateDisplay();
  }

  function handleEquals() {
    playTapSound(750);
    
    // Nothing to calculate
    if (formulaTokens.length === 0 && currentInput === '') return;

    if (currentInput !== '') {
      if (currentInput.endsWith('.')) {
        currentInput = currentInput.slice(0, -1);
      }
      formulaTokens.push(currentInput);
      currentInput = '';
    }

    // Strip trailing operator if present before calculating
    if (formulaTokens.length > 0 && isOperator(formulaTokens[formulaTokens.length - 1])) {
      formulaTokens.pop();
    }

    if (formulaTokens.length === 0) return;

    // Evaluate
    const rawResult = evaluateTokens(formulaTokens);
    const finalResult = formatValue(rawResult);

    // Save calculation to history
    if (finalResult !== 'Error' && finalResult !== 'Cannot divide by zero') {
      const formulaStr = formatFormulaDisplay(formulaTokens);
      addHistoryItem(formulaStr, finalResult);
    }

    // Update display outputs
    formulaText.textContent = formatFormulaDisplay(formulaTokens) + ' =';
    outputText.textContent = finalResult;
    adjustFontSize(finalResult);
    previewText.textContent = '';
    
    // Clean states
    currentInput = finalResult === 'Error' || finalResult === 'Cannot divide by zero' ? '' : finalResult;
    formulaTokens = [];
    isResultDisplayed = true;
  }

  function handleClear() {
    playTapSound(400);
    currentInput = '';
    formulaTokens = [];
    isResultDisplayed = false;
    updateDisplay();
  }

  function handleBackspace() {
    playTapSound(450);
    if (isResultDisplayed) {
      // Backspace clears result entirely
      handleClear();
    } else if (currentInput !== '') {
      currentInput = currentInput.slice(0, -1);
      updateDisplay();
    }
  }

  function handlePercent() {
    playTapSound(600);
    if (isResultDisplayed) {
      const val = parseFloat(outputText.textContent);
      if (!isNaN(val)) {
        currentInput = formatValue(val / 100);
        formulaTokens = [];
        isResultDisplayed = false;
      }
    } else if (currentInput !== '') {
      const val = parseFloat(currentInput);
      if (!isNaN(val)) {
        currentInput = formatValue(val / 100);
      }
    }
    updateDisplay();
  }

  function handleToggleSign() {
    playTapSound(600);
    if (isResultDisplayed) {
      const val = parseFloat(outputText.textContent);
      if (!isNaN(val) && val !== 0) {
        currentInput = formatValue(-val);
        formulaTokens = [];
        isResultDisplayed = false;
      }
    } else if (currentInput !== '') {
      if (currentInput.startsWith('-')) {
        currentInput = currentInput.substring(1);
      } else if (currentInput !== '0') {
        currentInput = '-' + currentInput;
      }
    } else {
      // If currentInput is empty, toggle negative sign on zero or start negative number
      currentInput = '-';
    }
    updateDisplay();
  }

  // --- Keyboard Events Bridge ---
  window.addEventListener('keydown', (e) => {
    // Avoid interfering with browser shortcuts
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    
    let key = e.key;
    
    // Normalize operator key values
    if (key === '*') key = '*';
    if (key === 'x' || key === 'X') key = '*';
    if (key === '/') key = '/';
    if (key === 'c' || key === 'C') key = 'Escape';
    if (key === '=') key = 'Enter';
    
    // Find visual button representing key
    const btn = document.querySelector(`.btn[data-key="${key}"]`);
    if (btn) {
      e.preventDefault();
      
      // Simulate haptic press styles
      btn.classList.add('active-press');
      setTimeout(() => btn.classList.remove('active-press'), 100);
      
      // Route key triggers to calculator actions
      const type = btn.getAttribute('data-type');
      const val = btn.getAttribute('data-val');
      
      if (type === 'number') {
        handleNumber(val);
      } else if (type === 'decimal') {
        handleDecimal();
      } else if (type === 'operator') {
        handleOperator(val);
      } else if (type === 'equals') {
        handleEquals();
      } else if (type === 'clear') {
        handleClear();
      } else if (type === 'backspace') {
        handleBackspace();
      } else if (type === 'percent') {
        handlePercent();
      } else if (type === 'toggle-sign') {
        handleToggleSign();
      }
    }
  });

  // --- Click Events Bridge for Keypad ---
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-type');
      const val = btn.getAttribute('data-val');
      
      if (type === 'number') {
        handleNumber(val);
      } else if (type === 'decimal') {
        handleDecimal();
      } else if (type === 'operator') {
        handleOperator(val);
      } else if (type === 'equals') {
        handleEquals();
      } else if (type === 'clear') {
        handleClear();
      } else if (type === 'backspace') {
        handleBackspace();
      } else if (type === 'percent') {
        handlePercent();
      } else if (type === 'toggle-sign') {
        handleToggleSign();
      }
    });
  });

  // --- History Log Drawer Manager ---

  function addHistoryItem(formula, result) {
    const newItem = { formula, result, id: Date.now() };
    history.unshift(newItem); // Prepend to show latest first
    
    // Limit to 50 entries
    if (history.length > 50) {
      history.pop();
    }
    
    localStorage.setItem('calc-history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    if (history.length === 0) {
      historyItems.innerHTML = '<div class="empty-history">No history yet. Make some calculations!</div>';
      return;
    }
    
    historyItems.innerHTML = history.map(item => `
      <div class="history-item" data-formula="${item.formula}" data-result="${item.result}">
        <div class="history-formula">${item.formula}</div>
        <div class="history-result">${item.result}</div>
      </div>
    `).join('');
    
    // Attach event listeners to newly rendered history cards
    const historyCards = historyItems.querySelectorAll('.history-item');
    historyCards.forEach(card => {
      card.addEventListener('click', () => {
        playTapSound(700);
        const resultVal = card.getAttribute('data-result');
        
        // Re-inject result value as current input
        currentInput = resultVal;
        formulaTokens = [];
        isResultDisplayed = false;
        
        updateDisplay();
        
        // Auto slide-out close
        toggleHistoryDrawer(false);
      });
    });
  }

  function clearHistory() {
    playTapSound(400);
    history = [];
    localStorage.removeItem('calc-history');
    renderHistory();
  }

  function toggleHistoryDrawer(open) {
    playTapSound(600);
    if (open) {
      historyPanel.classList.add('open');
      historyPanel.setAttribute('aria-hidden', 'false');
    } else {
      historyPanel.classList.remove('open');
      historyPanel.setAttribute('aria-hidden', 'true');
    }
  }

  // --- Event Listeners for Controls & Settings ---
  themeToggle.addEventListener('click', toggleTheme);
  soundToggle.addEventListener('click', toggleSound);
  historyToggle.addEventListener('click', () => toggleHistoryDrawer(true));
  closeHistory.addEventListener('click', () => toggleHistoryDrawer(false));
  clearHistoryBtn.addEventListener('click', clearHistory);

  // Close history drawer when clicking outside the calculator container
  document.addEventListener('click', (e) => {
    const isClickInside = historyPanel.contains(e.target) || 
                          historyToggle.contains(e.target) || 
                          (e.target.closest('.history-item'));
    if (!isClickInside && historyPanel.classList.contains('open')) {
      toggleHistoryDrawer(false);
    }
  });

  // --- Initial Setup ---
  initTheme();
  updateSoundUI();
  renderHistory();
  updateDisplay();
});
