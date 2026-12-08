/* Gaussian noising and its reward-optimal reverse process. */
(function (root) {
  'use strict';

  function finite(value, name) {
    if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
  }

  function validate(p) {
    if (!p || typeof p !== 'object') throw new TypeError('Parameters are required');
    for (const name of ['m', 'a', 'sigma', 'T']) finite(p[name], name);
    for (const name of ['a', 'sigma', 'T']) {
      if (!(p[name] > 0)) throw new RangeError(`${name} must be positive`);
    }
    const dataVariance = p.a * p.a, noiseVariance = p.sigma * p.sigma;
    const initialVariance = dataVariance + noiseVariance * p.T;
    const coefficient = noiseVariance / dataVariance;
    if (!(dataVariance > 0 && noiseVariance > 0)
      || !Number.isFinite(initialVariance)
      || !Number.isFinite(coefficient)
      || !Number.isFinite(coefficient * p.T)) {
      throw new RangeError('Parameters exceed the supported numeric range');
    }
    return p;
  }

  function boundedTime(time, p) {
    finite(time, 'time');
    const tolerance = 32 * Number.EPSILON * Math.max(1, p.T);
    if (time < -tolerance || time > p.T + tolerance) {
      throw new RangeError('Time must lie between 0 and T');
    }
    return Math.max(0, Math.min(p.T, time));
  }

  function normalGenerator(seed = 42) {
    if (!Number.isSafeInteger(seed)) throw new TypeError('Seed must be a safe integer');
    let state = seed >>> 0, spare = null;
    function uniform() {
      state = (state + 0x6D2B79F5) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return (((z ^ (z >>> 14)) >>> 0) + 0.5) / 4294967296;
    }
    return function normal() {
      if (spare !== null) {
        const z = spare;
        spare = null;
        return z;
      }
      const radius = Math.sqrt(-2 * Math.log(uniform()));
      const angle = 2 * Math.PI * uniform();
      spare = radius * Math.sin(angle);
      return radius * Math.cos(angle);
    };
  }

  function forwardMoments(r, p) {
    validate(p);
    r = boundedTime(r, p);
    return { mean: p.m, variance: p.a * p.a + p.sigma * p.sigma * r };
  }

  function reverseMoments(t, p) {
    validate(p);
    t = boundedTime(t, p);
    return { mean: p.m, variance: p.a * p.a + p.sigma * p.sigma * (p.T - t) };
  }

  function score(t, x, p) {
    finite(x, 'x');
    return -(x - p.m) / reverseMoments(t, p).variance;
  }

  function scoreDrift(t, x, p) {
    const logDensityGradient = score(t, x, p);
    return p.sigma * p.sigma * logDensityGradient;
  }

  // HJB maximizes negative effort and negative terminal distance.
  // Its quadratic coefficient solves A' = A^2, A(T) = sigma^2 / a^2.
  function value(t, x, p) {
    validate(p);
    finite(x, 'x');
    t = boundedTime(t, p);
    const kappa = (p.sigma * p.sigma) / (p.a * p.a);
    const remaining = p.T - t;
    const coefficient = kappa / (1 + kappa * remaining);
    return -0.5 * coefficient * (x - p.m) ** 2
      - 0.5 * p.sigma * p.sigma * Math.log1p(kappa * remaining);
  }

  function valueGradient(t, x, p) {
    validate(p);
    finite(x, 'x');
    t = boundedTime(t, p);
    const kappa = (p.sigma * p.sigma) / (p.a * p.a);
    const coefficient = kappa / (1 + kappa * (p.T - t));
    return coefficient * (p.m - x);
  }

  function hjbDrift(t, x, p) {
    return valueGradient(t, x, p);
  }

  function expectedReward(p) {
    validate(p);
    const sigma2 = p.sigma * p.sigma;
    const effortReward = -0.5 * sigma2 * Math.log1p(sigma2 * p.T / (p.a * p.a));
    const terminalReward = -0.5 * sigma2;
    return { effortReward, terminalReward, total: effortReward + terminalReward };
  }

  function density(x, mean, variance) {
    finite(x, 'x');
    finite(mean, 'mean');
    finite(variance, 'variance');
    if (!(variance > 0)) throw new RangeError('Variance must be positive');
    return Math.exp(-0.5 * (x - mean) ** 2 / variance) / Math.sqrt(2 * Math.PI * variance);
  }

  function simulate(p, { count = 600, frames = 240, seed = 42 } = {}) {
    validate(p);
    for (const [name, number] of [['count', count], ['frames', frames]]) {
      if (!Number.isSafeInteger(number) || number <= 0) {
        throw new RangeError(`${name} must be a positive integer`);
      }
    }
    if (!Number.isSafeInteger((frames + 1) * count)) {
      throw new RangeError('Requested sample array is too large');
    }
    const forwardNormal = normalGenerator(seed);
    // A separate stream supplies fresh reverse innovations, never reversed
    // forward increments. Reusing the endpoint only preserves its marginal law.
    const reverseNormal = normalGenerator((seed >>> 0) ^ 0x9E3779B9);
    const params = { m: p.m, a: p.a, sigma: p.sigma, T: p.T };
    const length = (frames + 1) * count;
    const forward = new Float64Array(length), reverse = new Float64Array(length);
    const dt = p.T / frames, sigma2 = p.sigma * p.sigma;
    const dataVariance = p.a * p.a, forwardScale = p.sigma * Math.sqrt(dt);

    for (let j = 0; j < count; j++) forward[j] = p.m + p.a * forwardNormal();
    for (let frame = 0; frame < frames; frame++) {
      const offset = frame * count, next = offset + count;
      for (let j = 0; j < count; j++) {
        forward[next + j] = forward[offset + j] + forwardScale * forwardNormal();
      }
    }

    reverse.set(forward.subarray(frames * count), 0);
    for (let frame = 0; frame < frames; frame++) {
      const currentVariance = dataVariance + sigma2 * p.T * (1 - frame / frames);
      const nextVariance = dataVariance + sigma2 * p.T * (1 - (frame + 1) / frames);
      const ratio = nextVariance / currentVariance;
      const innovationScale = Math.sqrt(sigma2 * dt * ratio);
      const offset = frame * count, next = offset + count;
      for (let j = 0; j < count; j++) {
        reverse[next + j] = p.m + ratio * (reverse[offset + j] - p.m)
          + innovationScale * reverseNormal();
      }
    }

    return { forward, reverse, count, frames, seed, params };
  }

  root.GaussianModel = Object.freeze({
    normalGenerator, validate, forwardMoments, reverseMoments,
    score, scoreDrift, value, valueGradient, hjbDrift,
    expectedReward, density, simulate
  });
})(globalThis);
