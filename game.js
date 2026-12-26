(() => {
  'use strict';

  const CARD_DECK = [
    { name: 'Aries · First Flame', rarity: 'common', glyph: '♈', hue: '#e6d4a9', ink: '#997f50', signal: 0.055, dust: 0.035, note: 'A bright beginning, quick to answer the dark.' },
    { name: 'Taurus · Rooted Moon', rarity: 'common', glyph: '♉', hue: '#d8e3d5', ink: '#698978', signal: 0.06, dust: 0.04, note: 'A steady light that keeps its place in the sky.' },
    { name: 'Gemini · Twin Comets', rarity: 'common', glyph: '♊', hue: '#d5dfcb', ink: '#6f8767', signal: 0.065, dust: 0.045, note: 'Two wandering sparks, always finding one another.' },
    { name: 'Cancer · Tidal Shell', rarity: 'common', glyph: '♋', hue: '#ead7c2', ink: '#b07b5c', signal: 0.075, dust: 0.05, note: 'A small shelter carried through the lunar tide.' },
    { name: 'Leo · Sunheart', rarity: 'uncommon', glyph: '♌', hue: '#d3e3e1', ink: '#548b86', signal: 0.095, dust: 0.065, note: 'A small sun keeps courage glowing after dusk.' },
    { name: 'Virgo · Star Gardener', rarity: 'uncommon', glyph: '♍', hue: '#d3d9e6', ink: '#6b7699', signal: 0.105, dust: 0.07, note: 'Patient hands arrange the scattered lights.' },
    { name: 'Libra · Balance of Moons', rarity: 'uncommon', glyph: '♎', hue: '#d2e3df', ink: '#56867d', signal: 0.12, dust: 0.08, note: 'Two quiet worlds circle in perfect accord.' },
    { name: 'Scorpio · Night Sting', rarity: 'uncommon', glyph: '♏', hue: '#e8ddc9', ink: '#a78655', signal: 0.135, dust: 0.09, note: 'A secret constellation glimmers beneath the surface.' },
    { name: 'Sagittarius · Far Arrow', rarity: 'rare', glyph: '♐', hue: '#e7d2d3', ink: '#a76e79', signal: 0.16, dust: 0.105, note: 'An arrow of light points beyond the known.' },
    { name: 'Capricorn · Mountain Star', rarity: 'rare', glyph: '♑', hue: '#d7e2cf', ink: '#668369', signal: 0.18, dust: 0.12, note: 'A patient star climbs the dark one step at a time.' },
    { name: 'Aquarius · Sky Vessel', rarity: 'rare', glyph: '♒', hue: '#e9dfbd', ink: '#a28a49', signal: 0.2, dust: 0.135, note: 'Pours new constellations into the night.' },
    { name: 'Pisces · Dreaming Pair', rarity: 'rare', glyph: '♓', hue: '#f0d9ad', ink: '#b07a42', signal: 0.22, dust: 0.15, note: 'Two silver fish swim through a shared dream.' },
    { name: 'Aries · Dawnstar', rarity: 'mythic', glyph: '♈', hue: '#d7d4e7', ink: '#7773a1', signal: 0.27, dust: 0.18, note: 'The ram returns as a beacon at the edge of morning.' },
    { name: 'Taurus · Celestial Bull', rarity: 'mythic', glyph: '♉', hue: '#d2dfdb', ink: '#568578', signal: 0.3, dust: 0.2, note: 'A steadfast constellation guards the long way home.' },
    { name: 'Gemini · Starling Twins', rarity: 'mythic', glyph: '♊', hue: '#e3d3c2', ink: '#986f56', signal: 0.34, dust: 0.23, note: 'Two bright minds keep a library between the stars.' },
    { name: 'Cancer · Unfinished Tide', rarity: 'mythic', glyph: '♋', hue: '#d2dceb', ink: '#667fa1', signal: 0.39, dust: 0.26, note: 'A changing sky still has room for one more dream.' },
    { name: 'Leo · Heart of the Sun', rarity: 'legendary', glyph: '♌', hue: '#ead8ad', ink: '#a27e3f', signal: 0.46, dust: 0.3, note: 'A calm, golden heart makes the whole sky shimmer.' },
    { name: 'Virgo · First Light', rarity: 'legendary', glyph: '♍', hue: '#edd3c7', ink: '#b07859', signal: 0.55, dust: 0.36, note: 'The archive was written in the stars all along.' }
  ];
  const LENS_MAX = 5;
  const THREAD_MAX = 5;
  const THREAD_RATES = [0.0325, 0.0425, 0.055, 0.0725, 0.095];
  const CARD_SIGNAL_SCALE = 0.12;
  const CARD_LEVEL_MAX = 10;
  const SIGN_STAR_MAX = 5;
  const SAVE_KEY = 'little-archive-save-v1';
  const BASE_GOAL = 8;
  const MIN_GOAL = 3.5;
  const GOAL_STEP = 0.28;
  const ZODIAC_SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const ZODIAC_GLYPHS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  let state = freshState();
  let lastUpdate = Date.now();
  let saveTimer = 0;
  let toastTimer;
  let audioEnabled = false;
  let audioContext;

  function freshState() {
    return {
      signal: 0, totalSignal: 0, dust: 0, astral: 0,
      discovered: [], cardLevels: {}, signStars: {}, lens: 0, thread: 0,
      started: Date.now(), lastSeen: Date.now(), muted: true
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.discovered)) return;
      state = { ...freshState(), ...saved };
      state.discovered = [...new Set(state.discovered.filter(i => Number.isInteger(i) && i >= 0 && i < CARD_DECK.length))].sort((a, b) => a - b);
      state.cardLevels = state.cardLevels && typeof state.cardLevels === 'object' ? state.cardLevels : {};
      state.signStars = state.signStars && typeof state.signStars === 'object' ? state.signStars : {};
      state.discovered.forEach((index) => {
        state.cardLevels[index] = Math.min(CARD_LEVEL_MAX, Math.max(1, Math.floor(Number(state.cardLevels[index]) || 1)));
      });
      ZODIAC_SIGNS.forEach((sign) => {
        state.signStars[sign] = Math.min(SIGN_STAR_MAX, Math.max(0, Math.floor(Number(state.signStars[sign]) || 0)));
      });
      state.astral = Math.max(0, Number(state.astral) || 0);
      state.signal = Math.max(0, Number(state.signal) || 0);
      state.totalSignal = Math.max(state.signal, Number(state.totalSignal) || 0);
      state.dust = Math.max(0, Number(state.dust) || 0);
      state.lens = Math.min(LENS_MAX, Math.max(0, Math.floor(state.lens) || 0));
      state.thread = Math.min(THREAD_MAX, Math.max(0, Math.floor(state.thread) || 0));
      const elapsed = Math.min(7200, Math.max(0, (Date.now() - (Number(state.lastSeen) || Date.now())) / 1000));
      if (elapsed > 4 && state.discovered.length) {
        const offlineSignal = signalRate() * elapsed;
        const offlineDust = dustRate() * elapsed;
        const offlineAstral = astralRate() * elapsed;
        addSignal(offlineSignal);
        state.dust += offlineDust;
        state.astral = Math.min(nextDiscoveryMaterialCost(), state.astral + offlineAstral);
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
  function signForIndex(index) { return ZODIAC_SIGNS[index % ZODIAC_SIGNS.length]; }
  function cardLevel(index) { return state.cardLevels[index] || (state.discovered.includes(index) ? 1 : 0); }
  function signStars(sign) { return state.signStars[sign] || 0; }
  function cardSignal(item, index) {
    const level = cardLevel(index);
    if (!level) return item.signal * CARD_SIGNAL_SCALE;
    const signBonus = 1 + signStars(signForIndex(index)) * 0.08;
    return item.signal * CARD_SIGNAL_SCALE * level * signBonus;
  }
  function rateLabel(rate) { return rate.toFixed(rate < 0.1 ? 3 : 2); }
  function signalRate() {
    return state.discovered.reduce((sum, index) => sum + cardSignal(CARD_DECK[index], index), 0) + THREAD_RATES.slice(0, state.thread).reduce((a, b) => a + b, 0);
  }
  function dustRate() { return state.discovered.reduce((sum, index) => sum + CARD_DECK[index].dust * (1 + (cardLevel(index) - 1) * 0.12), 0); }
  function astralRate() {
    return state.discovered.reduce((sum, index) => {
      const level = cardLevel(index);
      if (level < 2) return sum;
      const signBonus = 1 + signStars(signForIndex(index)) * 0.18;
      return sum + (level - 1) * 0.035 * signBonus;
    }, 0);
  }
  function cardUpgradeCost(index) {
    const level = cardLevel(index);
    return Math.round((12 + level * 8) * Math.pow(1.12, index));
  }
  function signStarCost(sign) {
    const stars = signStars(sign);
    return Math.round(18 * Math.pow(1.65, stars));
  }
  function nextDiscoveryMaterialCost() {
    if (state.discovered.length >= CARD_DECK.length) return 1;
    return Math.round(18 + state.discovered.length * 5);
  }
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
    const materialCost = nextDiscoveryMaterialCost();
    while (state.signal >= goal() && state.astral >= materialCost && state.discovered.length < CARD_DECK.length) {
      state.signal -= goal();
      state.astral -= materialCost;
      const newIndex = state.discovered.length;
      state.discovered.push(newIndex);
      state.cardLevels[newIndex] = 1;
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
  function buyCardLevel(index) {
    if (!state.discovered.includes(index)) return;
    const level = cardLevel(index);
    if (level >= CARD_LEVEL_MAX) return;
    const cost = cardUpgradeCost(index);
    if (state.dust < cost) return;
    state.dust -= cost;
    state.cardLevels[index] = level + 1;
    showToast(`${CARD_DECK[index].name} reached level ${level + 1}.`);
    renderCollection(); renderSigns(); render(); saveSoon(); playChime(1);
  }
  function buySignStar(sign) {
    const stars = signStars(sign);
    if (stars >= SIGN_STAR_MAX) return;
    const cost = signStarCost(sign);
    if (state.dust < cost) return;
    state.dust -= cost;
    state.signStars[sign] = stars + 1;
    showToast(`${sign} gained a star · its constellation shines brighter.`);
    renderSigns(); renderCollection(); render(); saveSoon(); playChime(1);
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
      desc.textContent = `${CARD_DECK[count].name} · gather signal and astral material to draw it near.`;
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
        const level = cardLevel(index);
        const cardRate = cardSignal(item, index);
        const upgradeCost = cardUpgradeCost(index);
        const sign = signForIndex(index);
        article.setAttribute('aria-label', `${item.name}, ${item.rarity}. ${item.note} Level ${level}. Produces ${rateLabel(cardRate)} signal and astral material.`);
        article.innerHTML = `<div class="card-art"><span class="card-corner">№ ${String(index + 1).padStart(2, '0')}</span><span class="art-orbit"></span><span class="card-glyph">${item.glyph}</span><span class="card-level-badge">LV ${level}</span></div><div class="card-info"><span class="card-name" title="${item.name}">${item.name}</span><span class="card-number">${String(index + 1).padStart(2, '0')}</span></div><div class="card-rarity">${item.rarity} · +${rateLabel(cardRate)} / sec</div><button class="card-level-button" type="button" data-card-level="${index}" ${level >= CARD_LEVEL_MAX || state.dust < upgradeCost ? 'disabled' : ''}><span>${level >= CARD_LEVEL_MAX ? 'MAX LEVEL' : `LEVEL UP · ✧ ${upgradeCost}`}</span><small>${level >= CARD_LEVEL_MAX ? 'Constellation complete' : `Level ${level + 1} makes more material`}</small></button>`;
        article.title = `${item.note} ${sign} · Level ${level} (+${rateLabel(cardRate)} signal)`;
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
  function renderSigns() {
    const grid = document.getElementById('sign-grid');
    if (!grid) return;
    const fragment = document.createDocumentFragment();
    ZODIAC_SIGNS.forEach((sign, index) => {
      const stars = signStars(sign);
      const cost = signStarCost(sign);
      const ownedCards = state.discovered.filter(cardIndex => signForIndex(cardIndex) === sign).length;
      const card = document.createElement('article');
      card.className = `sign-card${ownedCards ? ' sign-owned' : ''}`;
      card.innerHTML = `<div class="sign-header"><span class="sign-glyph">${ZODIAC_GLYPHS[index]}</span><div><strong>${sign}</strong><small>${ownedCards ? `${ownedCards} ${ownedCards === 1 ? 'card' : 'cards'} found` : 'Awaiting a card'}</small></div></div><div class="sign-stars" aria-label="${stars} of ${SIGN_STAR_MAX} stars">${[1,2,3,4,5].map(star => `<i class="${star <= stars ? 'lit' : ''}">✦</i>`).join('')}</div><button class="sign-star-button" type="button" data-sign="${sign}" ${stars >= SIGN_STAR_MAX || state.dust < cost ? 'disabled' : ''}><span>${stars >= SIGN_STAR_MAX ? 'ALL STARS LIT' : `ADD STAR · ✧ ${cost}`}</span></button>`;
      fragment.appendChild(card);
    });
    grid.replaceChildren(fragment);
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
    const materialCost = nextDiscoveryMaterialCost();
    document.getElementById('material-count').textContent = state.discovered.length >= CARD_DECK.length ? 'COMPLETE' : `${format(state.astral, 1)} / ${materialCost}`;
    document.getElementById('material-fill').style.width = state.discovered.length >= CARD_DECK.length ? '100%' : `${Math.min(100, state.astral / materialCost * 100)}%`;
    document.getElementById('material-rate').textContent = `+${astralRate().toFixed(3)} `;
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
    const sr = signalRate(), dr = dustRate(), ar = astralRate();
    if (sr > 0 && elapsed > 0) addSignal(sr * elapsed);
    if (dr > 0 && elapsed > 0) state.dust += dr * elapsed;
    if (ar > 0 && elapsed > 0) {
      state.astral = Math.min(nextDiscoveryMaterialCost(), state.astral + ar * elapsed);
    }
    render();
    if (now % 3000 < 120) save();
  }
  function reset() {
    state = freshState();
    lastUpdate = Date.now();
    try { localStorage.removeItem(SAVE_KEY); } catch (error) {}
    document.getElementById('reset-modal').hidden = true;
    renderCollection(); renderSigns(); renderHorizon(); render();
    showToast('A new page. A whole sky of firsts.');
    save();
  }
  function bindEvents() {
    document.getElementById('pulse-button').addEventListener('click', doPulse);
    document.getElementById('buy-lens').addEventListener('click', buyLens);
    document.getElementById('buy-thread').addEventListener('click', buyThread);
    document.getElementById('card-grid').addEventListener('click', event => {
      const button = event.target.closest('[data-card-level]');
      if (button) buyCardLevel(Number(button.dataset.cardLevel));
    });
    document.getElementById('sign-grid').addEventListener('click', event => {
      const button = event.target.closest('[data-sign]');
      if (button) buySignStar(button.dataset.sign);
    });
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
  renderSigns();
  renderHorizon();
  render();
  lastUpdate = Date.now();
  window.setInterval(tick, 100);
})();
