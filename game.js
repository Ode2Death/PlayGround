(() => {
  'use strict';

  const CARD_DECK = [
    { name: 'Moth of the First Hour', rarity: 'common', glyph: '☼', hue: '#e6d4a9', ink: '#997f50', signal: 0.055, dust: 0.035, note: 'It remembers the shape of dawn.' },
    { name: 'Pocket Moon', rarity: 'common', glyph: '☾', hue: '#d8e3d5', ink: '#698978', signal: 0.06, dust: 0.04, note: 'A small light for the long way home.' },
    { name: 'Mossy Key', rarity: 'common', glyph: '⚿', hue: '#d5dfcb', ink: '#6f8767', signal: 0.065, dust: 0.045, note: 'Opens a door that has not been built.' },
    { name: 'Sunday Comet', rarity: 'common', glyph: '☄', hue: '#ead7c2', ink: '#b07b5c', signal: 0.075, dust: 0.05, note: 'Only passes when nobody is looking.' },
    { name: 'Cloud Shepherd', rarity: 'uncommon', glyph: '♧', hue: '#d3e3e1', ink: '#548b86', signal: 0.095, dust: 0.065, note: 'Keeps the weather soft around the edges.' },
    { name: 'The Blue Hour', rarity: 'uncommon', glyph: '◉', hue: '#d3d9e6', ink: '#6b7699', signal: 0.105, dust: 0.07, note: 'A place between one thought and the next.' },
    { name: 'Lantern Whale', rarity: 'uncommon', glyph: '♆', hue: '#d2e3df', ink: '#56867d', signal: 0.12, dust: 0.08, note: 'Its song makes the night feel close.' },
    { name: 'Paper Mountain', rarity: 'uncommon', glyph: '△', hue: '#e8ddc9', ink: '#a78655', signal: 0.135, dust: 0.09, note: 'Folded from a map of somewhere else.' },
    { name: 'Velvet Meteor', rarity: 'rare', glyph: '✴', hue: '#e7d2d3', ink: '#a76e79', signal: 0.16, dust: 0.105, note: 'Leaves a little color in its wake.' },
    { name: 'Garden at the End', rarity: 'rare', glyph: '❋', hue: '#d7e2cf', ink: '#668369', signal: 0.18, dust: 0.12, note: 'Every path through it leads to a beginning.' },
    { name: 'Clockwork Firefly', rarity: 'rare', glyph: '✺', hue: '#e9dfbd', ink: '#a28a49', signal: 0.2, dust: 0.135, note: 'Ticks only when you are being brave.' },
    { name: 'A Very Small Sun', rarity: 'rare', glyph: '☀', hue: '#f0d9ad', ink: '#b07a42', signal: 0.22, dust: 0.15, note: 'Warm enough to thaw a forgotten wish.' },
    { name: 'Keeper of Lost Things', rarity: 'mythic', glyph: '✧', hue: '#d7d4e7', ink: '#7773a1', signal: 0.27, dust: 0.18, note: 'Knows exactly where your other sock went.' },
    { name: 'The Long Way Home', rarity: 'mythic', glyph: '⌂', hue: '#d2dfdb', ink: '#568578', signal: 0.3, dust: 0.2, note: 'A constellation that looks like a porch light.' },
    { name: 'Starling Library', rarity: 'mythic', glyph: '❧', hue: '#e3d3c2', ink: '#986f56', signal: 0.34, dust: 0.23, note: 'The books leave before they can be borrowed.' },
    { name: 'The Unfinished Sky', rarity: 'mythic', glyph: '✺', hue: '#d2dceb', ink: '#667fa1', signal: 0.39, dust: 0.26, note: 'Still has room for one more bright idea.' },
    { name: 'Heart of the Quiet', rarity: 'legendary', glyph: '❂', hue: '#ead8ad', ink: '#a27e3f', signal: 0.46, dust: 0.3, note: 'A calm so complete it begins to shimmer.' },
    { name: 'First Light, Again', rarity: 'legendary', glyph: '✹', hue: '#edd3c7', ink: '#b07859', signal: 0.55, dust: 0.36, note: 'The archive was here all along.' }
  ];
  const LENS_MAX = 5;
  const THREAD_MAX = 5;
  const THREAD_RATES = [0.0325, 0.0425, 0.055, 0.0725, 0.095];
  const CARD_SIGNAL_SCALE = 0.12;
  const SAVE_KEY = 'little-archive-save-v1';
  const BASE_GOAL = 8;
  const MIN_GOAL = 3.5;
  const GOAL_STEP = 0.28;
  let state = freshState();
  let lastUpdate = Date.now();
  let saveTimer = 0;
  let toastTimer;
  let audioEnabled = false;
  let audioContext;

  function freshState() {
    return { signal: 0, totalSignal: 0, dust: 0, discovered: [], lens: 0, thread: 0, started: Date.now(), lastSeen: Date.now(), muted: true };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.discovered)) return;
      state = { ...freshState(), ...saved };
      state.discovered = [...new Set(state.discovered.filter(i => Number.isInteger(i) && i >= 0 && i < CARD_DECK.length))];
      state.signal = Math.max(0, Number(state.signal) || 0);
      state.totalSignal = Math.max(state.signal, Number(state.totalSignal) || 0);
      state.dust = Math.max(0, Number(state.dust) || 0);
      state.lens = Math.min(LENS_MAX, Math.max(0, Math.floor(state.lens) || 0));
      state.thread = Math.min(THREAD_MAX, Math.max(0, Math.floor(state.thread) || 0));
      const elapsed = Math.min(7200, Math.max(0, (Date.now() - (Number(state.lastSeen) || Date.now())) / 1000));
      if (elapsed > 4 && state.discovered.length) {
        const offlineSignal = signalRate() * elapsed;
        const offlineDust = dustRate() * elapsed;
        addSignal(offlineSignal);
        state.dust += offlineDust;
        state.lastSeen = Date.now();
        setTimeout(() => showToast(`While you were away, the archive found ${format(offlineSignal, 1)} signal.`), 700);
      }
    } catch (error) {
      console.warn('Could not read archive save.', error);
      state = freshState();
    }
  }
  function save() {
    state.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* The game remains playable without storage. */ }
    const status = document.getElementById('save-status');
    if (status) {
      status.textContent = 'SAVED';
      setTimeout(() => { if (status) status.textContent = 'AUTOSAVED'; }, 900);
    }
  }
  function goal() { return Math.max(MIN_GOAL, BASE_GOAL - state.discovered.length * GOAL_STEP); }
  function cardSignal(item) { return item.signal * CARD_SIGNAL_SCALE; }
  function rateLabel(rate) { return rate.toFixed(rate < 0.1 ? 3 : 2); }
  function signalRate() {
    return state.discovered.reduce((sum, index) => sum + cardSignal(CARD_DECK[index]), 0) + THREAD_RATES.slice(0, state.thread).reduce((a, b) => a + b, 0);
  }
  function dustRate() { return state.discovered.reduce((sum, index) => sum + CARD_DECK[index].dust, 0); }
  function pulseValue() { return 0.25 + state.lens * 0.15; }
  function lensCost() { return Math.round(10 * Math.pow(1.8, state.lens)); }
  function threadCost() { return Math.round(14 * Math.pow(1.95, state.thread)); }
  function format(value, digits = 1) {
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(2) + 'm';
    if (value >= 100_000) return Math.floor(value / 1000) + 'k';
    if (value >= 10_000) return (value / 1000).toFixed(1) + 'k';
    if (value >= 1000) return Math.floor(value).toLocaleString();
    return value.toFixed(digits);
  }
  function addSignal(amount) {
    if (!(amount > 0)) return;
    state.signal += amount;
    state.totalSignal += amount;
    let discoveries = 0;
    while (state.signal >= goal() && state.discovered.length < CARD_DECK.length) {
      state.signal -= goal();
      const newIndex = state.discovered.length;
      state.discovered.push(newIndex);
      state.signal += 0.65;
      state.totalSignal += 0.65;
      state.dust += 2.5;
      discoveries++;
      handleMilestone(state.discovered.length, CARD_DECK[newIndex]);
    }
    if (discoveries) {
      renderCollection();
      renderHorizon();
      updatePace();
      const last = CARD_DECK[state.discovered.length - 1];
      showToast(discoveries > 1 ? `${discoveries} new cards! The archive is in bloom.` : `Found: ${last.name}`);
      playChime(discoveries > 1 ? 2 : 1);
    }
  }
  function handleMilestone(count, card) {
    if ([3, 6, 9, 12, 15, 18].includes(count)) {
      const chapter = Math.floor(count / 3);
      state.dust += 3 + chapter;
      setTimeout(() => showToast(`Chapter ${chapter} complete · a little stardust for your trouble.`), 1100);
    }
    if (count === 18) setTimeout(() => showToast('The whole little universe is yours. Keep pulsing to watch it glow.'), 2100);
  }
  function doPulse() {
    addSignal(pulseValue());
    state.dust += 0.25;
    render();
    saveSoon();
    playChime(0);
  }
  function buyLens() {
    if (state.lens >= LENS_MAX || state.dust < lensCost()) return;
    state.dust -= lensCost();
    state.lens++;
    showToast(`Polished lens tuned · each pulse is stronger.`);
    render(); saveSoon(); playChime(1);
  }
  function buyThread() {
    if (state.thread >= THREAD_MAX || state.dust < threadCost()) return;
    state.dust -= threadCost();
    state.thread++;
    showToast(`Sleeper's thread woven · the archive will keep gathering.`);
    render(); saveSoon(); playChime(1);
  }
  function updatePace() {
    const count = state.discovered.length;
    const bonus = Math.round((1 - goal() / BASE_GOAL) * 100);
    document.getElementById('pace-bonus').textContent = `+${bonus}%`;
    const label = count < 2 ? 'JUST BEGINNING' : count < 5 ? 'A SOFT HUM' : count < 8 ? 'FINDING ITS RHYTHM' : count < 12 ? 'A LITTLE SWARM' : count < 16 ? 'IN FULL BLOOM' : 'ALL AGLOW';
    document.getElementById('pace-label').textContent = label;
    const bars = document.querySelectorAll('#pace-bars i');
    const filled = Math.ceil(count / CARD_DECK.length * bars.length);
    bars.forEach((bar, i) => bar.classList.toggle('active', i < filled));
  }
  function renderHorizon() {
    const count = state.discovered.length;
    const title = document.getElementById('horizon-title');
    const desc = document.getElementById('horizon-description');
    const card = document.getElementById('mystery-card');
    if (count >= CARD_DECK.length) {
      title.textContent = 'The whole sky, gathered.';
      desc.textContent = 'Eighteen little worlds. All of them found by you.';
      card.innerHTML = '<div class="mystery-art" style="background:radial-gradient(circle,#e3ddc6,#d5e2d3)"><span>✳</span><i>✧</i></div><div class="mystery-lines"><i></i><i></i><i></i></div><div class="mystery-label">ALL 18 FOUND</div>';
      card.classList.add('reveal');
      document.getElementById('horizon-count').textContent = '18 / 18';
    } else if (count > 0) {
      title.textContent = ['Something is listening.', 'The sky is opening.', 'A new orbit is forming.', 'The quiet is getting louder.', 'Almost, almost there.'][Math.min(4, Math.floor(count / 4))];
      desc.textContent = 'One more small signal, one more world to keep.';
      card.classList.remove('reveal');
      document.getElementById('horizon-count').textContent = `${String(count + 1).padStart(2, '0')} / 18`;
    } else {
      title.textContent = 'Something is listening.';
      desc.textContent = 'Gather a few signals to coax your first card out of the dark.';
      document.getElementById('horizon-count').textContent = '01 / 18';
    }
    document.getElementById('threshold-short').textContent = goal().toFixed(1);
  }
  function renderCollection() {
    const grid = document.getElementById('card-grid');
    const count = state.discovered.length;
    const fragment = document.createDocumentFragment();
    CARD_DECK.forEach((item, index) => {
      const isFound = state.discovered.includes(index);
      const isNext = !isFound && index === count;
      const article = document.createElement('article');
      article.className = `empty-card${isFound ? ' filled' : ''}${isNext ? ' is-next' : ''}`;
      if (isFound) {
        article.style.setProperty('--card-bg', item.hue);
        article.style.setProperty('--card-color', item.ink);
        const cardRate = cardSignal(item);
        article.setAttribute('aria-label', `${item.name}, ${item.rarity}. ${item.note} Produces ${rateLabel(cardRate)} signal and ${item.dust.toFixed(2)} stardust per second.`);
        article.innerHTML = `<div class="card-art"><span class="card-corner">№ ${String(index + 1).padStart(2, '0')}</span><span class="art-orbit"></span><span class="card-glyph">${item.glyph}</span></div><div class="card-info"><span class="card-name" title="${item.name}">${item.name}</span><span class="card-number">${String(index + 1).padStart(2, '0')}</span></div><div class="card-rarity">${item.rarity} · +${rateLabel(cardRate)} / sec</div>`;
        article.title = `${item.note} (+${rateLabel(cardRate)} signal and +${item.dust.toFixed(2)} stardust per second)`;
      } else {
        article.setAttribute('aria-label', isNext ? 'Next card to discover' : 'Undiscovered card');
        article.innerHTML = `<div class="empty-symbol">${isNext ? '✧' : '·'}</div><strong>${isNext ? 'Next to find' : 'Undiscovered'}</strong><span>${isNext ? 'THE SKY IS CALLING' : 'A LITTLE MYSTERY'}</span>`;
      }
      fragment.appendChild(article);
    });
    grid.replaceChildren(fragment);
    document.getElementById('collection-count').textContent = count;
    document.getElementById('collection-subtitle').textContent = count === 0 ? 'Every beginning is a good one.' : count === 18 ? 'A universe, gathered one card at a time.' : `${18 - count} little ${18 - count === 1 ? 'world' : 'worlds'} still out there.`;
  }
  function render() {
    document.getElementById('signal-count').textContent = format(state.totalSignal, 0);
    document.getElementById('dust-count').textContent = format(state.dust, 1);
    document.getElementById('signal-rate').textContent = `+${signalRate().toFixed(2)} / sec`;
    document.getElementById('dust-rate').textContent = `+${dustRate().toFixed(2)} / sec`;
    document.getElementById('signal-progress').textContent = state.signal.toFixed(1);
    document.getElementById('signal-goal').textContent = goal().toFixed(1);
    document.getElementById('threshold-short').textContent = goal().toFixed(1);
    document.getElementById('progress-fill').style.width = `${Math.min(100, state.signal / goal() * 100)}%`;
    document.getElementById('pulse-gain').textContent = pulseValue().toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    document.getElementById('lens-level').textContent = state.lens;
    document.getElementById('auto-level').textContent = state.thread;
    document.getElementById('lens-cost').textContent = state.lens >= LENS_MAX ? 'MAX' : lensCost();
    document.getElementById('auto-cost').textContent = state.thread >= THREAD_MAX ? 'MAX' : threadCost();
    document.getElementById('buy-lens').disabled = state.lens >= LENS_MAX || state.dust < lensCost();
    document.getElementById('buy-thread').disabled = state.thread >= THREAD_MAX || state.dust < threadCost();
    document.getElementById('lens-upgrade').classList.toggle('can-buy', state.lens < LENS_MAX && state.dust >= lensCost());
    document.getElementById('auto-upgrade').classList.toggle('can-buy', state.thread < THREAD_MAX && state.dust >= threadCost());
    document.getElementById('day-count').textContent = String(Math.max(1, Math.floor((Date.now() - state.started) / 86400000) + 1)).padStart(2, '0');
    updatePace();
  }
  function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-message').textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2700);
  }
  function playChime(intensity = 0) {
    if (!audioEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const now = audioContext.currentTime;
      const notes = intensity > 0 ? [523, 659 + intensity * 45] : [392];
      notes.forEach((frequency, i) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.09 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.3);
        oscillator.connect(gain); gain.connect(audioContext.destination);
        oscillator.start(now + i * 0.09); oscillator.stop(now + i * 0.09 + 0.32);
      });
    } catch (error) { /* Audio is an optional little flourish. */ }
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 450); }
  function tick() {
    const now = Date.now();
    const elapsed = Math.min(1, Math.max(0, (now - lastUpdate) / 1000));
    lastUpdate = now;
    const sr = signalRate(), dr = dustRate();
    if (sr > 0 && elapsed > 0) addSignal(sr * elapsed);
    if (dr > 0 && elapsed > 0) state.dust += dr * elapsed;
    render();
    if (now % 3000 < 120) save();
  }
  function reset() {
    state = freshState();
    lastUpdate = Date.now();
    try { localStorage.removeItem(SAVE_KEY); } catch (error) {}
    document.getElementById('reset-modal').hidden = true;
    renderCollection(); renderHorizon(); render();
    showToast('A new page. A whole sky of firsts.');
    save();
  }
  function bindEvents() {
    document.getElementById('pulse-button').addEventListener('click', doPulse);
    document.getElementById('buy-lens').addEventListener('click', buyLens);
    document.getElementById('buy-thread').addEventListener('click', buyThread);
    document.getElementById('reset-button').addEventListener('click', () => { document.getElementById('reset-modal').hidden = false; });
    document.getElementById('cancel-reset').addEventListener('click', () => { document.getElementById('reset-modal').hidden = true; });
    document.getElementById('confirm-reset').addEventListener('click', reset);
    document.getElementById('reset-modal').addEventListener('click', event => { if (event.target.id === 'reset-modal') event.currentTarget.hidden = true; });
    document.getElementById('sound-toggle').addEventListener('click', event => {
      audioEnabled = !audioEnabled;
      event.currentTarget.textContent = audioEnabled ? '♫' : '♪';
      event.currentTarget.setAttribute('aria-label', audioEnabled ? 'Turn sound off' : 'Turn sound on');
      event.currentTarget.title = audioEnabled ? 'Sound on' : 'Sound off';
      if (audioEnabled) playChime(1);
    });
    document.addEventListener('keydown', event => {
      if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat && !event.target.closest('button,a,input,textarea,select,[role="dialog"]')) {
        event.preventDefault(); doPulse();
      }
      if (event.key === 'Escape') document.getElementById('reset-modal').hidden = true;
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else lastUpdate = Date.now(); });
    window.addEventListener('beforeunload', save);
  }
  loadState();
  bindEvents();
  renderCollection();
  renderHorizon();
  render();
  lastUpdate = Date.now();
  window.setInterval(tick, 100);
})();
