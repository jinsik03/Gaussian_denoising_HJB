(function () {
  'use strict';
  const model = window.GaussianModel;
  const $ = (id) => document.getElementById(id);
  if (!model) {
    $('app-status').textContent = '실험을 불러오지 못했습니다. 페이지를 새로고침해 주세요.';
    for (const button of document.querySelectorAll('button')) button.disabled = true;
    return;
  }

  const stages = {
    forward: { title: 'Noise를 더하면 분포가 넓어집니다.', description: '평균 m, 표준편차 a인 데이터에 Brownian noise를 더합니다. 평균은 유지되고 variance만 증가합니다.', equation: 'forward', caption: 'Forward marginal · t: 0 → T', start: '데이터 · t = 0', end: 'Noise 추가 · t = T' },
    score: { title: 'Score를 따라 원래 분포를 복원합니다.', description: 'Forward의 마지막 분포에서 복원 시간 s = 0으로 시작합니다. s가 증가할수록 대응되는 원래 시간 t = T − s는 감소하며, 분포의 폭을 원래대로 되돌립니다.', equation: 'reverse', caption: 'Reverse SDE · s: 0 → T', start: 'Noisy 분포 · s = 0 (t = T)', end: '데이터 복원 · s = T (t = 0)' },
    hjb: { title: 'HJB로 구한 최적 drift도 같은 식입니다.', description: 'Expected reward를 최대화하는 control을 구하면, score 기반 복원과 같은 drift가 나옵니다. 두 drift가 모든 상태에서 일치합니다.', equation: 'equality', caption: 'Score drift = HJB optimal drift · s: 0 → T', start: 'Noisy 분포 · s = 0 (t = T)', end: '데이터 복원 · s = T (t = 0)' }
  };
  const state = { stage: 'forward', frame: 0, seed: 42, view: 'both', playing: false, animation: 0, lastTime: null, accumulator: 0, simulation: null, p: { m: 0, a: 0.5, sigma: 1, T: 1 } };
  const count = 600, frames = 240;
  const parameters = [
    { id: 'data-std', key: 'a' }, { id: 'noise', key: 'sigma' },
    { id: 'mean', key: 'm' }, { id: 'horizon', key: 'T' }
  ];
  const colors = { ink: '#22272e', muted: '#656d76', grid: '#e5e7eb', teal: '#246f67', rust: '#a25c3d', bars: 'rgba(36,111,103,0.16)', barEdge: 'rgba(36,111,103,0.2)', target: '#7a837b' };
  const format = (number, digits = 2) => (Math.abs(number) < 0.5 * 10 ** (-digits) ? 0 : number).toFixed(digits).replace('-', '−');
  // Model API accepts elapsed time: displayed as t forward, and s in reverse.
  const currentTime = () => state.frame / frames * state.p.T;
  const currentMoments = () => state.stage === 'forward' ? model.forwardMoments(currentTime(), state.p) : model.reverseMoments(currentTime(), state.p);
  const currentSamples = () => {
    const samples = state.stage === 'forward' ? state.simulation.forward : state.simulation.reverse;
    return samples.subarray(state.frame * count, (state.frame + 1) * count);
  };
  const bounds = () => {
    const spread = Math.sqrt(state.p.a ** 2 + state.p.sigma ** 2 * state.p.T);
    return [state.p.m - 4.2 * spread, state.p.m + 4.2 * spread];
  };

  function setupCanvas(canvas) {
    const box = canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return null;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = box.width, height = box.height;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '13px system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    return { ctx, width, height };
  }

  function drawDensity() {
    const surface = setupCanvas($('density-chart'));
    if (!surface) return;
    const { ctx, width, height } = surface;
    const padding = { left: 49, right: 19, top: 23, bottom: 48 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const [left, right] = bounds(), moments = currentMoments(), samples = currentSamples();
    const bins = Math.min(120, Math.max(36, Math.ceil((right - left) / (state.p.a / 3))));
    const binWidth = (right - left) / bins, histogram = new Float64Array(bins);
    for (const sample of samples) {
      const bin = Math.floor((sample - left) / binWidth);
      if (bin >= 0 && bin < bins) histogram[bin] += 1 / (count * binWidth);
    }
    const densityPeak = model.density(state.p.m, state.p.m, state.p.a ** 2);
    const top = Math.max(densityPeak * 1.18, ...histogram) * 1.08;
    const x = (value) => padding.left + (value - left) / (right - left) * plotWidth;
    const y = (value) => padding.top + plotHeight * (1 - value / top);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let tick = 0; tick <= 4; tick++) {
      const value = top * tick / 4, position = y(value);
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padding.left, position); ctx.lineTo(width - padding.right, position); ctx.stroke();
      ctx.fillStyle = colors.muted; ctx.fillText(value.toFixed(top > 3 ? 1 : 2), padding.left - 8, position);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = colors.muted; ctx.fillText('density', padding.left, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(padding.left, padding.top, plotWidth, plotHeight); ctx.clip();
    for (let bin = 0; bin < bins; bin++) {
      const pixelX = x(left + bin * binWidth), pixelWidth = plotWidth / bins;
      ctx.fillStyle = colors.bars; ctx.fillRect(pixelX + 0.5, y(histogram[bin]), Math.max(pixelWidth - 1, 1), y(0) - y(histogram[bin]));
      ctx.strokeStyle = colors.barEdge; ctx.lineWidth = 0.5;
      ctx.strokeRect(pixelX + 0.5, y(histogram[bin]), Math.max(pixelWidth - 1, 1), y(0) - y(histogram[bin]));
    }
    const drawCurve = (variance, color, dash, lineWidth) => {
      ctx.strokeStyle = color; ctx.lineWidth = lineWidth; ctx.setLineDash(dash); ctx.beginPath();
      for (let i = 0; i <= 500; i++) {
        const value = left + i / 500 * (right - left), heightValue = model.density(value, state.p.m, variance);
        if (i === 0) ctx.moveTo(x(value), y(heightValue)); else ctx.lineTo(x(value), y(heightValue));
      }
      ctx.stroke(); ctx.setLineDash([]);
    };
    drawCurve(moments.variance, colors.teal, [], 2.5);
    drawCurve(state.p.a ** 2, colors.target, [5, 4], 1.8);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = colors.muted;
    for (let tick = 0; tick <= 6; tick++) {
      const value = left + tick / 6 * (right - left);
      ctx.fillText(format(value, 1), x(value), y(0) + 9);
    }
    ctx.textAlign = 'right'; ctx.fillText(state.stage === 'forward' ? 'x(t)' : 'y(s)', width - padding.right, height - 15);
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(padding.left, y(0)); ctx.lineTo(width - padding.right, y(0)); ctx.stroke();
    $('density-chart').setAttribute('aria-label', `${state.stage === 'forward' ? 'Forward 시간 t' : '복원 시간 s'} = ${format(currentTime())}. 평균 ${format(moments.mean)}, 현재 표준편차 ${format(Math.sqrt(moments.variance))}, 데이터 표준편차 ${format(state.p.a)}. 600개 표본의 histogram과 이론적 Gaussian density.`);
  }

  function drawDrift() {
    if (state.stage !== 'hjb') return;
    const surface = setupCanvas($('drift-chart'));
    if (!surface) return;
    const { ctx, width, height } = surface, padding = { left: 53, right: 19, top: 22, bottom: 47 };
    const [left, right] = bounds(), time = currentTime();
    const extent = Math.max(Math.abs(model.scoreDrift(time, left, state.p)), 0.1) * 1.16;
    const x = (value) => padding.left + (value - left) / (right - left) * (width - padding.left - padding.right);
    const y = (value) => padding.top + (extent - value) / (2 * extent) * (height - padding.top - padding.bottom);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let tick = -2; tick <= 2; tick++) {
      const value = extent * tick / 2;
      ctx.strokeStyle = colors.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padding.left, y(value)); ctx.lineTo(width - padding.right, y(value)); ctx.stroke();
      ctx.fillStyle = colors.muted; ctx.fillText(format(value, 1), padding.left - 8, y(value));
    }
    ctx.strokeStyle = '#b8c0b7'; ctx.beginPath(); ctx.moveTo(x(state.p.m), padding.top); ctx.lineTo(x(state.p.m), height - padding.bottom); ctx.stroke();
    const draw = (fn, color, dash, lineWidth) => {
      ctx.strokeStyle = color; ctx.lineWidth = lineWidth; ctx.setLineDash(dash); ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const stateValue = left + i / 100 * (right - left), value = fn(time, stateValue, state.p);
        if (!i) ctx.moveTo(x(stateValue), y(value)); else ctx.lineTo(x(stateValue), y(value));
      }
      ctx.stroke(); ctx.setLineDash([]);
    };
    if (state.view !== 'hjb') draw(model.scoreDrift, colors.teal, [], 3);
    if (state.view !== 'score') draw(model.hjbDrift, colors.rust, [7, 5], 1.8);
    const probe = Number($('probe').value), drift = model.scoreDrift(time, probe, state.p);
    ctx.strokeStyle = '#aab4aa'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x(probe), y(0)); ctx.lineTo(x(probe), y(drift)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.arc(x(probe), y(drift), 3.5, 0, 2 * Math.PI); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = colors.muted;
    for (let tick = 0; tick <= 4; tick++) {
      const value = left + tick / 4 * (right - left);
      ctx.fillText(format(value, 1), x(value), height - padding.bottom + 8);
    }
    ctx.textAlign = 'left'; ctx.fillText('drift', padding.left, 0);
    ctx.textAlign = 'right'; ctx.fillText('x = y(s)', width - padding.right, height - 15);
    $('drift-chart').setAttribute('aria-label', `복원 시간 s = ${format(time)}에서 상태 x, 즉 y(s)의 값에 따른 ${state.view === 'score' ? 'score drift' : state.view === 'hjb' ? 'HJB drift' : 'score drift와 HJB drift'}. 두 접근은 같은 linear drift를 줍니다.`);
  }

  function updateProbe() {
    const probe = Number($('probe').value), time = currentTime();
    const score = model.scoreDrift(time, probe, state.p), hjb = model.hjbDrift(time, probe, state.p);
    $('probe-out').textContent = format(probe);
    $('score-drift').textContent = format(score, 4);
    $('hjb-drift').textContent = format(hjb, 4);
    const difference = Math.abs(score - hjb);
    $('drift-difference').textContent = difference === 0 ? '0' : difference.toExponential(1);
    drawDrift();
  }

  function renderFrame() {
    const time = currentTime(), moments = currentMoments();
    $('time').value = String(state.frame);
    $('time-out').textContent = `${state.stage === 'forward' ? 't' : 's'} = ${format(time)} / ${format(state.p.T)}`;
    $('time').setAttribute('aria-label', state.stage === 'forward' ? 'Forward 시간 t' : '복원 경과 시간 s');
    $('time').setAttribute('aria-valuetext', `${state.stage === 'forward' ? 'Forward 시간 t' : '복원 경과 시간 s'} = ${format(time)}, 전체 ${format(state.p.T)}`);
    $('chart-time').textContent = state.stage === 'forward' ? `t = ${format(time)}` : `s = ${format(time)} · t = ${format(state.p.T - time)}`;
    $('mean-value').textContent = format(moments.mean);
    $('std-value').textContent = format(Math.sqrt(moments.variance));
    $('target-std-value').textContent = format(state.p.a);
    drawDensity();
    if (state.stage === 'hjb') updateProbe();
  }

  function pause() {
    state.playing = false;
    cancelAnimationFrame(state.animation);
    state.lastTime = null;
    state.accumulator = 0;
    $('play-icon').textContent = '▶'; $('play-label').textContent = '재생';
    $('play').setAttribute('aria-label', '재생');
  }
  function animate(timestamp) {
    if (!state.playing) return;
    if (state.lastTime !== null) state.accumulator += Math.min(timestamp - state.lastTime, 150);
    state.lastTime = timestamp;
    const advance = Math.floor(state.accumulator / 25);
    if (advance > 0) {
      state.accumulator -= advance * 25;
      state.frame = Math.min(frames, state.frame + advance);
      renderFrame();
    }
    if (state.frame >= frames) { pause(); return; }
    state.animation = requestAnimationFrame(animate);
  }
  function play() {
    if (state.playing) { pause(); return; }
    if (state.frame === frames) { state.frame = 0; renderFrame(); }
    state.playing = true;
    $('play-icon').textContent = 'Ⅱ'; $('play-label').textContent = '일시정지';
    $('play').setAttribute('aria-label', '일시정지');
    state.animation = requestAnimationFrame(animate);
  }

  function regenerate() {
    pause();
    for (const { id, key } of parameters) {
      state.p[key] = Number($(id).value);
      $(`${id}-out`).textContent = format(state.p[key]);
    }
    try {
      state.simulation = model.simulate(state.p, { count, frames, seed: state.seed });
      const [left, right] = bounds(), probe = Number($('probe').value);
      $('probe').min = String(left); $('probe').max = String(right);
      $('probe').value = String(Math.max(left, Math.min(right, probe)));
      $('app-status').textContent = '';
      renderFrame();
    } catch (error) {
      $('app-status').textContent = '실험 계산 중 문제가 생겼습니다. 설정을 다시 조절해 주세요.';
      console.error(error);
    }
  }

  function setStage(stage, { focusTab = false } = {}) {
    if (!stages[stage]) return;
    const wasForward = state.stage === 'forward', willBeForward = stage === 'forward';
    pause();
    if (wasForward !== willBeForward) state.frame = 0;
    state.stage = stage;
    for (const button of document.querySelectorAll('[data-stage]')) {
      const selected = button.dataset.stage === stage;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) button.focus();
    }
    const content = stages[stage];
    $('experiment-panel').setAttribute('aria-labelledby', `tab-${stage}`);
    $('stage-title').textContent = content.title;
    $('stage-description').textContent = content.description;
    $('time-start').textContent = content.start; $('time-end').textContent = content.end;
    $('equation-caption').textContent = content.caption;
    $('main-equation').dataset.equation = content.equation;
    window.GaussianEquations?.renderAll($('main-equation'));
    $('drift-comparison').hidden = stage !== 'hjb';
    renderFrame();
  }

  $('play').addEventListener('click', play);
  $('reset').addEventListener('click', () => { pause(); state.frame = 0; renderFrame(); });
  $('time').addEventListener('input', () => { pause(); state.frame = Number($('time').value); renderFrame(); });
  let parameterFrame = 0;
  for (const { id } of parameters) $(id).addEventListener('input', () => {
    cancelAnimationFrame(parameterFrame);
    parameterFrame = requestAnimationFrame(regenerate);
  });
  $('resample').addEventListener('click', () => {
    state.seed = (state.seed + 1) >>> 0;
    regenerate();
    $('app-status').textContent = '새 표본을 생성했습니다.';
  });
  for (const button of document.querySelectorAll('[data-stage]')) {
    button.addEventListener('click', () => setStage(button.dataset.stage));
    button.addEventListener('keydown', (event) => {
      const order = ['forward', 'score', 'hjb'];
      let index = order.indexOf(state.stage);
      if (event.key === 'ArrowRight') index = (index + 1) % order.length;
      else if (event.key === 'ArrowLeft') index = (index + order.length - 1) % order.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = order.length - 1;
      else return;
      event.preventDefault(); setStage(order[index], { focusTab: true });
    });
  }
  for (const button of document.querySelectorAll('[data-go-stage]')) button.addEventListener('click', () => {
    setStage(button.dataset.goStage, { focusTab: true });
    $('experiment').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  for (const button of document.querySelectorAll('[data-drift-view]')) button.addEventListener('click', () => {
    state.view = button.dataset.driftView;
    for (const other of document.querySelectorAll('[data-drift-view]')) other.setAttribute('aria-pressed', String(other === button));
    drawDrift();
  });
  $('probe').addEventListener('input', updateProbe);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  let resizeFrame = 0;
  const resize = () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { if (state.simulation) renderFrame(); }); };
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resize);
    observer.observe($('density-chart').parentElement);
    observer.observe($('drift-chart').parentElement);
  } else window.addEventListener('resize', resize);
  regenerate();
  setStage('forward');
})();
