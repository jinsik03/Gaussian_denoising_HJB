(function () {
  'use strict';

  const namespace = 'http://www.w3.org/1998/Math/MathML';

  // Native MathML with source TeX and readable labels. In the presentation,
  // forward time is t; reverse elapsed time is s = T - t.
  function formula(document, key) {
    const node = (tag, children = [], attributes = {}) => {
      const element = document.createElementNS(namespace, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      for (const child of children) element.append(typeof child === 'string' ? document.createTextNode(child) : child);
      return element;
    };
    const id = (text, attributes) => node('mi', [text], attributes);
    const num = (text) => node('mn', [String(text)]);
    const op = (text, attributes) => node('mo', [text], attributes);
    const row = (...children) => node('mrow', children);
    const sub = (base, index) => node('msub', [base, index]);
    const sup = (base, power) => node('msup', [base, power]);
    const frac = (top, bottom) => node('mfrac', [top, bottom]);
    const sqrt = (expression) => node('msqrt', [expression]);
    const square = (text) => sup(id(text), num(2));
    const paren = (...children) => row(op('('), ...children, op(')'));
    const bracket = (...children) => row(op('['), ...children, op(']'));
    const gap = () => node('mspace', [], { width: '1em' });
    const call = (name, argument) => row(typeof name === 'string' ? id(name) : name, paren(argument));
    const bar = (name) => node('mover', [id(name), op('¯', { stretchy: 'true' })], { accent: 'true' });
    const backwardNoise = () => node('mover', [id('w'), op('←', { stretchy: 'true' })], { accent: 'true' });
    const remaining = () => paren(id('T'), op('−'), id('s'));
    const denominator = () => row(square('a'), op('+'), square('σ'), remaining());
    const differential = (variable) => row(
      node('mspace', [], { width: '0.12em' }), id('d', { mathvariant: 'normal' }),
      typeof variable === 'string' ? id(variable) : variable
    );
    const partial = (index) => sub(id('V'), index.length === 1 ? id(index) : row(...[...index].map((letter) => id(letter))));
    const drift = (state = id('x')) => frac(row(square('σ'), paren(id('m'), op('−'), state)), denominator());
    const normal = (variance) => row(id('N', { mathvariant: 'script' }), paren(id('m'), op(','), variance));
    const timeState = () => paren(id('s'), op(','), id('x'));
    const gradient = (time, state) => row(
      sub(op('∇'), id('x')), id('log', { mathvariant: 'normal' }), sub(id('p'), time), paren(state)
    );
    const scoreGradient = () => row(square('σ'), gradient(row(id('T'), op('−'), id('s')), id('x')));
    const maximum = () => node('munder', [op('max', { movablelimits: 'true' }), id('u')]);
    const distanceSquared = () => sup(paren(id('x'), op('−'), id('m')), num(2));
    const coefficient = (name) => call(name, id('s'));
    const coefficientPrime = (name) => row(sup(id(name), op('′')), paren(id('s')));
    const logVarianceRatio = () => row(id('log', { mathvariant: 'normal' }), bracket(frac(denominator(), square('a'))));
    const lines = (...expressions) => node('mtable', expressions.map((expression) => node('mtr', [node('mtd', [expression])])), { columnalign: 'left', rowspacing: '0.6em' });

    const reverseTime = (clock = 's') => row(id('T'), op('−'), id(clock));
    const driftField = (state, time) => call('f', row(state, op(','), time));
    const diffusion = (time) => call('g', time);
    const diffusionSquared = (time) => sup(diffusion(time), num(2));
    const gradientValue = () => row(sub(op('∇'), id('x')), id('V'));
    const laplacian = (expression) => row(sub(op('Δ'), id('x')), expression);
    const divergence = (state, time) => row(sub(op('∇'), id('x')), op('·'), driftField(state, time));
    const normSquared = (expression) => sup(row(op('‖', { fence: 'true' }), expression, op('‖', { fence: 'true' })), num(2));
    const logDensity = (time, state) => row(id('log', { mathvariant: 'normal' }), sub(id('p'), time), paren(state));
    const supremum = () => node('munder', [op('sup', { movablelimits: 'true' }), id('u')]);
    const integral = (lower, upper) => node('msubsup', [op('∫'), lower, upper]);
    const generalDiffusionTerm = () => row(frac(diffusionSquared(reverseTime()), num(2)), laplacian(id('V')));
    const generalControlEnergy = (control, time) => frac(normSquared(control), row(num(2), diffusionSquared(time)));
    const continuation = (...children) => row(gap(), ...children);

    const controlFunction = (name, state, clock, control) => call(name, row(state, op(','), clock, op(','), control));
    const controlMaximum = () => node('munder', [op('max', { movablelimits: 'true' }), row(id('u'), op('∈'), id('U'))]);
    const stepTime = (clock, next = false) => sub(id(clock), next ? row(id('k'), op('+'), num(1)) : id('k'));
    const stepSize = () => row(id('Δ'), id('t'));
    const stepNoise = () => sub(id('ξ'), id('k'));
    const stepVariance = (next = false) => row(square('a'), op('+'), square('σ'), paren(id('T'), op('−'), stepTime('s', next)));
    const stepVarianceRatio = () => frac(stepVariance(true), stepVariance());

    const expressions = {
      forward: () => ({
        body: row(sub(id('p'), id('t')), op('='), normal(row(square('a'), op('+'), square('σ'), id('t')))),
        tex: String.raw`p_t=\mathcal{N}(m,a^2+\sigma^2t)`,
        label: 'p sub t is the normal distribution with mean m and variance a squared plus sigma squared times t.'
      }),
      forwardSde: () => ({
        body: row(differential(call('x', id('t'))), op('='), id('σ'), differential(call('w', id('t'))), op(','), gap(), call('x', num(0)), op('∼'), normal(square('a'))),
        tex: String.raw`dx(t)=\sigma\,dw(t),\qquad x(0)\sim\mathcal{N}(m,a^2)`,
        label: 'd x of t equals sigma times d w of t. x of zero follows a normal distribution with mean m and variance a squared.'
      }),
      reverseOriginal: () => ({
        body: row(
          differential(call(bar('x'), id('t'))), op('='), op('−'), square('σ'),
          gradient(id('t'), call(bar('x'), id('t'))), differential('t'), op('+'), id('σ'),
          differential(call(bar('w'), id('t'))), op(','), gap(), id('t'), op(':'), id('T'), op('→'), num(0)
        ),
        tex: String.raw`d\bar{x}(t)=-\sigma^2\nabla_x\log p_t(\bar{x}(t))\,dt+\sigma\,d\bar{w}(t),\qquad t:T\to0`,
        label: 'd x bar of t equals minus sigma squared times the x gradient of log p sub t evaluated at x bar of t, times d t, plus sigma times d w bar of t. Time t decreases from T to zero.'
      }),
      clockMapping: () => ({
        body: row(id('s'), op('='), id('T'), op('−'), id('t'), op(','), gap(), call('y', id('s')), op('='), call(bar('x'), row(id('T'), op('−'), id('s'))), op(','), gap(), id('s'), op(':'), num(0), op('→'), id('T')),
        tex: String.raw`s=T-t,\qquad y(s)=\bar{x}(T-s),\qquad s:0\to T`,
        label: 's equals T minus t. y of s equals x bar of T minus s. Time s increases from zero to T.'
      }),
      reverse: () => ({
        body: row(differential(call('y', id('s'))), op('='), square('σ'), gradient(row(id('T'), op('−'), id('s')), call('y', id('s'))), differential('s'), op('+'), id('σ'), differential(call(backwardNoise(), id('s')))),
        tex: String.raw`dy(s)=\sigma^2\nabla_x\log p_{T-s}(y(s))\,ds+\sigma\,d\overleftarrow{w}(s)`,
        label: 'd y of s equals sigma squared times the x gradient of log p sub T minus s evaluated at y of s, times d s, plus sigma times d left-arrow w of s. Time s increases from zero to T.'
      }),
      initial: () => ({
        body: row(call('y', num(0)), op('∼'), normal(row(square('a'), op('+'), square('σ'), id('T')))),
        tex: String.raw`y(0)\sim\mathcal{N}(m,a^2+\sigma^2T)`,
        label: 'y of zero follows a normal distribution with mean m and variance a squared plus sigma squared times T.'
      }),
      score: () => ({
        body: row(scoreGradient(), op('='), drift()),
        tex: String.raw`\sigma^2\nabla_x\log p_{T-s}(x)=\frac{\sigma^2(m-x)}{a^2+\sigma^2(T-s)}`,
        label: 'Sigma squared times the x gradient of log p sub T minus s at x equals sigma squared times m minus x divided by a squared plus sigma squared times T minus s.'
      }),
      controlled: () => ({
        body: row(differential(call('y', id('s'))), op('='), sub(id('u'), id('s')), differential('s'), op('+'), id('σ'), differential(call(backwardNoise(), id('s')))),
        tex: String.raw`dy(s)=u_s\,ds+\sigma\,d\overleftarrow{w}(s)`,
        label: 'd y of s equals the control u sub s times d s, plus sigma times d left-arrow w of s.'
      }),
      objective: () => ({
        body: lines(
          row(call('J', id('u')), op('='), id('E', { mathvariant: 'double-struck' }), bracket(
            op('−'), integral(num(0), id('T')), frac(node('msubsup', [id('u'), id('s'), num(2)]), num(2)), differential('s'), op('−'),
            frac(square('σ'), row(num(2), square('a'))), sup(paren(call('y', id('T')), op('−'), id('m')), num(2))
          )),
          row(maximum(), call('J', id('u')))
        ),
        tex: String.raw`\begin{gathered}J(u)=\mathbb{E}\!\left[-\int_{0}^{T}\frac{u_s^{2}}{2}\,ds-\frac{\sigma^{2}}{2a^{2}}(y(T)-m)^{2}\right],\\\max_{u}J(u).\end{gathered}`,
        label: 'J of u is the expected return: minus the integral from zero to T of u sub s squared over two d s, minus sigma squared over two a squared times the square of y of T minus m. The objective is to maximize J of u over controls u.'
      }),
      hjb: () => ({
        body: row(partial('s'), op('+'), frac(square('σ'), num(2)), partial('xx'), op('+'), maximum(), op('{'), id('u'), partial('x'), op('−'), frac(square('u'), num(2)), op('}'), op('='), num(0)),
        tex: String.raw`V_s+\frac{\sigma^2}{2}V_{xx}+\max_u\left\{uV_x-\frac{u^2}{2}\right\}=0`,
        label: 'V sub s plus sigma squared over two times V sub x x, plus the maximum over u of u times V sub x minus u squared over two, equals zero.'
      }),
      terminal: () => ({
        body: row(id('V'), paren(id('T'), op(','), id('x')), op('='), op('−'), frac(square('σ'), row(num(2), square('a'))), distanceSquared()),
        tex: String.raw`V(T,x)=-\frac{\sigma^2}{2a^2}(x-m)^2`,
        label: 'V of T and x equals minus sigma squared over two a squared times the square of x minus m.'
      }),
      optimal: () => ({
        body: row(sup(id('u'), op('∗')), op('='), partial('x')),
        tex: String.raw`u^*=V_x`,
        label: 'The optimal control u star equals V sub x.'
      }),
      reducedHjb: () => ({
        body: row(partial('s'), op('+'), frac(square('σ'), num(2)), partial('xx'), op('+'), frac(num(1), num(2)), sup(paren(partial('x')), num(2)), op('='), num(0)),
        tex: String.raw`V_s+\frac{\sigma^2}{2}V_{xx}+\frac{1}{2}(V_x)^2=0`,
        label: 'V sub s plus sigma squared over two times V sub x x, plus one half V sub x squared, equals zero.'
      }),
      ansatz: () => ({
        body: row(id('V'), timeState(), op('='), op('−'), frac(num(1), num(2)), coefficient('A'), distanceSquared(), op('+'), coefficient('C')),
        tex: String.raw`V(s,x)=-\frac{1}{2}A(s)(x-m)^2+C(s)`,
        label: 'V of s and x equals minus one half A of s times the square of x minus m, plus C of s. A and C are unknown functions of s.'
      }),
      ansatzSubstitution: () => ({
        body: row(frac(num(1), num(2)), paren(op('−'), coefficientPrime('A'), op('+'), sup(coefficient('A'), num(2))), distanceSquared(), op('+'), coefficientPrime('C'), op('−'), frac(row(square('σ'), coefficient('A')), num(2)), op('='), num(0)),
        tex: String.raw`\frac{1}{2}\bigl(-A'(s)+A(s)^2\bigr)(x-m)^2+C'(s)-\frac{\sigma^2A(s)}{2}=0`,
        label: 'One half times minus A prime of s plus A of s squared, times the square of x minus m, plus C prime of s minus sigma squared times A of s over two, equals zero.'
      }),
      coefficients: () => ({
        body: lines(
          row(coefficientPrime('A'), op('='), sup(coefficient('A'), num(2)), op(','), gap(), call('A', id('T')), op('='), frac(square('σ'), square('a'))),
          row(coefficientPrime('C'), op('='), frac(row(square('σ'), coefficient('A')), num(2)), op(','), gap(), call('C', id('T')), op('='), num(0))
        ),
        tex: String.raw`\begin{aligned}A'(s)&=A(s)^2,&A(T)&=\frac{\sigma^2}{a^2},\\C'(s)&=\frac{\sigma^2A(s)}{2},&C(T)&=0.\end{aligned}`,
        label: 'A prime of s equals A of s squared, with A of T equal to sigma squared over a squared. C prime of s equals sigma squared times A of s over two, with C of T equal to zero.'
      }),
      coefficientSolutions: () => ({
        body: lines(
          row(coefficient('A'), op('='), frac(square('σ'), denominator())),
          row(coefficient('C'), op('='), op('−'), frac(square('σ'), num(2)), logVarianceRatio())
        ),
        tex: String.raw`\begin{aligned}A(s)&=\frac{\sigma^2}{a^2+\sigma^2(T-s)},\\C(s)&=-\frac{\sigma^2}{2}\log\!\left[\frac{a^2+\sigma^2(T-s)}{a^2}\right].\end{aligned}`,
        label: 'A of s equals sigma squared divided by a squared plus sigma squared times T minus s. C of s equals minus sigma squared over two times the log of the ratio of a squared plus sigma squared times T minus s to a squared.'
      }),
      feedbackFromAnsatz: () => ({
        body: row(sup(id('u'), op('∗')), timeState(), op('='), partial('x'), timeState(), op('='), op('−'), coefficient('A'), paren(id('x'), op('−'), id('m')), op('='), drift()),
        tex: String.raw`u^*(s,x)=V_x(s,x)=-A(s)(x-m)=\frac{\sigma^2(m-x)}{a^2+\sigma^2(T-s)}`,
        label: 'The optimal control at s and x equals V sub x at s and x, equals minus A of s times x minus m, equals sigma squared times m minus x divided by a squared plus sigma squared times T minus s.'
      }),
      equality: () => ({
        body: row(sub(id('u'), id('score', { mathvariant: 'normal' })), timeState(), op('='), partial('x'), timeState(), op('='), drift()),
        tex: String.raw`u_{\mathrm{score}}(s,x)=V_x(s,x)=\frac{\sigma^2(m-x)}{a^2+\sigma^2(T-s)}`,
        label: 'The score drift at s and x equals V sub x at s and x, and equals sigma squared times m minus x divided by a squared plus sigma squared times T minus s.'
      }),
      value: () => ({
        body: row(id('V'), timeState(), op('='), op('−'), frac(row(square('σ'), distanceSquared()), row(num(2), paren(denominator()))), op('−'), frac(square('σ'), num(2)), logVarianceRatio()),
        tex: String.raw`V(s,x)=-\frac{\sigma^2(x-m)^2}{2(a^2+\sigma^2(T-s))}-\frac{\sigma^2}{2}\log\!\left[\frac{a^2+\sigma^2(T-s)}{a^2}\right]`,
        label: 'V of s and x equals minus sigma squared times the square of x minus m divided by two times the quantity a squared plus sigma squared times T minus s; then minus sigma squared over two times the log of the ratio of a squared plus sigma squared times T minus s to a squared.'
      }),
      generalForward: () => ({
        body: row(differential(call('x', id('t'))), op('='), driftField(call('x', id('t')), id('t')), differential('t'), op('+'), diffusion(id('t')), differential(call('w', id('t')))),
        tex: String.raw`dx(t)=f(x(t),t)\,dt+g(t)\,dw(t)`,
        label: 'The forward SDE: d x of t equals f evaluated at x of t and t, times d t, plus g of t times d w of t.'
      }),
      generalControl: () => ({
        body: row(differential(call('y', id('s'))), op('='), bracket(op('−'), driftField(call('y', id('s')), reverseTime()), op('+'), sub(id('u'), id('s'))), differential('s'), op('+'), diffusion(reverseTime()), differential(call(backwardNoise(), id('s')))),
        tex: String.raw`dy(s)=\bigl[-f(y(s),T-s)+u_s\bigr]\,ds+g(T-s)\,d\overleftarrow{w}(s)`,
        label: 'The controlled reverse-time process: d y of s equals minus f at y of s and T minus s plus control u sub s, times d s, plus g of T minus s times d left-arrow w of s.'
      }),
      generalReturn: () => ({
        body: lines(
          row(id('V'), timeState(), op('='), supremum(), id('E', { mathvariant: 'double-struck' }), op('[', { stretchy: 'false' }), logDensity(num(0), call('y', id('T')))),
          continuation(
            op('−'), integral(id('s'), id('T')),
            bracket(generalControlEnergy(sub(id('u'), id('r')), reverseTime('r')), op('+'), divergence(call('y', id('r')), reverseTime('r'))),
            differential('r'), op('|', { separator: 'true', stretchy: 'false' }), call('y', id('s')), op('='), id('x'), op(']', { stretchy: 'false' })
          )
        ),
        tex: String.raw`\begin{aligned}V(s,x)=\sup_{u}\mathbb{E}\Bigl[&\log p_{0}(y(T))\\&-\int_{s}^{T}\left\{\frac{\lVert u_r\rVert^{2}}{2g(T-r)^{2}}+\nabla_x\!\cdot f(y(r),T-r)\right\}\,dr\;\Bigm|\;y(s)=x\Bigr].\end{aligned}`,
        label: 'V of s and x is the supremum over controls u of the conditional expected return, given y of s equals x. The return is log p sub zero at y of T, minus the integral from s to T of the squared norm of u sub r divided by twice g of T minus r squared, plus the divergence with respect to x of f evaluated at y of r and T minus r, integrated with respect to r.'
      }),
      generalHjb: () => ({
        body: lines(
          row(partial('s'), op('−'), driftField(id('x'), reverseTime()), op('·'), gradientValue(), op('+'), generalDiffusionTerm(), op('−'), divergence(id('x'), reverseTime())),
          continuation(op('+'), maximum(), op('{'), id('u'), op('·'), gradientValue(), op('−'), generalControlEnergy(id('u'), reverseTime()), op('}'), op('='), num(0))
        ),
        tex: String.raw`\begin{aligned}&V_s-f(x,T-s)\cdot\nabla_xV+\frac{g(T-s)^{2}}{2}\Delta_xV-\nabla_x\!\cdot f(x,T-s)\\&\quad+\max_{u}\left\{u\cdot\nabla_xV-\frac{\lVert u\rVert^{2}}{2g(T-s)^{2}}\right\}=0.\end{aligned}`,
        label: 'The general HJB equation: V sub s minus f at x and T minus s dotted with the x gradient of V, plus one half g of T minus s squared times the x Laplacian of V, minus the x divergence of f at x and T minus s, plus the maximum over u of u dotted with the x gradient of V minus the squared norm of u divided by twice g of T minus s squared, equals zero.'
      }),
      generalTerminal: () => ({
        body: row(id('V'), paren(id('T'), op(','), id('x')), op('='), logDensity(num(0), id('x'))),
        tex: String.raw`V(T,x)=\log p_{0}(x)`,
        label: 'The terminal value V of T and x is log p sub zero at x.'
      }),
      generalValue: () => ({
        body: row(id('V'), timeState(), op('='), logDensity(reverseTime(), id('x'))),
        tex: String.raw`V(s,x)=\log p_{T-s}(x)`,
        label: 'The normalized value function V of s and x equals log p sub T minus s at x.'
      }),
      generalFeedback: () => ({
        body: row(sup(id('u'), op('∗')), timeState(), op('='), diffusionSquared(reverseTime()), sub(op('∇'), id('x')), id('V'), timeState(), op('='), diffusionSquared(reverseTime()), gradient(reverseTime(), id('x'))),
        tex: String.raw`u^{*}(s,x)=g(T-s)^{2}\nabla_xV(s,x)=g(T-s)^{2}\nabla_x\log p_{T-s}(x)`,
        label: 'The optimal feedback at s and x equals g of T minus s squared times the x gradient of V at s and x. This equals g of T minus s squared times the x gradient of log p sub T minus s at x.'
      }),
      generalFp: () => ({
        body: row(sub(op('∂'), id('t')), sub(id('p'), id('t')), paren(id('x')), op('='), op('−'), sub(op('∇'), id('x')), op('·'), bracket(driftField(id('x'), id('t')), sub(id('p'), id('t')), paren(id('x'))), op('+'), frac(diffusionSquared(id('t')), num(2)), laplacian(row(sub(id('p'), id('t')), paren(id('x'))))),
        tex: String.raw`\partial_t p_t(x)=-\nabla_x\cdot\bigl[f(x,t)p_t(x)\bigr]+\frac{g(t)^{2}}{2}\Delta_xp_t(x)`,
        label: 'The Fokker–Planck equation: the t derivative of p sub t at x equals minus the x divergence of f at x and t times p sub t at x, plus one half g of t squared times the x Laplacian of p sub t at x.'
      }),
      generalLogPde: () => ({
        body: lines(
          row(partial('s'), op('−'), driftField(id('x'), reverseTime()), op('·'), gradientValue(), op('+'), generalDiffusionTerm()),
          continuation(op('+'), frac(diffusionSquared(reverseTime()), num(2)), normSquared(gradientValue()), op('−'), divergence(id('x'), reverseTime()), op('='), num(0))
        ),
        tex: String.raw`\begin{aligned}&V_s-f(x,T-s)\cdot\nabla_xV+\frac{g(T-s)^{2}}{2}\Delta_xV\\&\quad+\frac{g(T-s)^{2}}{2}\lVert\nabla_xV\rVert^{2}-\nabla_x\!\cdot f(x,T-s)=0.\end{aligned}`,
        label: 'The log-density PDE: V sub s minus f at x and T minus s dotted with the x gradient of V, plus one half g of T minus s squared times the x Laplacian of V, plus one half g of T minus s squared times the squared norm of the x gradient of V, minus the x divergence of f at x and T minus s, equals zero.'
      }),
      generalReverse: () => ({
        body: lines(
          row(differential(call('y', id('s'))), op('='), bracket(op('−'), driftField(call('y', id('s')), reverseTime()), op('+'), diffusionSquared(reverseTime()), gradient(reverseTime(), call('y', id('s')))), differential('s')),
          continuation(op('+'), diffusion(reverseTime()), differential(call(backwardNoise(), id('s'))))
        ),
        tex: String.raw`\begin{aligned}dy(s)={}&\left[-f(y(s),T-s)+g(T-s)^{2}\nabla_x\log p_{T-s}(y(s))\right]\,ds\\&+g(T-s)\,d\overleftarrow{w}(s).\end{aligned}`,
        label: 'In increasing time s, d y of s equals minus f at y of s and T minus s plus g of T minus s squared times the x gradient of log p sub T minus s at y of s, all times d s. Add g of T minus s times d left-arrow w of s.'
      }),
      generalReverseOriginal: () => ({
        body: lines(
          row(differential(call(bar('x'), id('t'))), op('='), bracket(driftField(call(bar('x'), id('t')), id('t')), op('−'), diffusionSquared(id('t')), gradient(id('t'), call(bar('x'), id('t')))), differential('t')),
          continuation(op('+'), diffusion(id('t')), differential(call(bar('w'), id('t'))), op(','), gap(), id('t'), op(':'), id('T'), op('→'), num(0))
        ),
        tex: String.raw`\begin{aligned}d\bar{x}(t)={}&\left[f(\bar{x}(t),t)-g(t)^{2}\nabla_x\log p_t(\bar{x}(t))\right]\,dt\\&+g(t)\,d\bar{w}(t),\qquad t:T\to0.\end{aligned}`,
        label: 'In decreasing time t, d x bar of t equals f at x bar of t and t minus g of t squared times the x gradient of log p sub t at x bar of t, all times d t. Add g of t times d w bar of t. Time t decreases from T to zero.'
      }),
      gaussianNormalization: () => ({
        body: row(sub(id('V'), id('Gaussian', { mathvariant: 'normal' })), timeState(), op('='), square('σ'), id('V'), timeState(), op('+'), frac(square('σ'), num(2)), id('log', { mathvariant: 'normal' }), paren(num(2), id('π'), square('a'))),
        tex: String.raw`V_{\mathrm{Gaussian}}(s,x)=\sigma^{2}V(s,x)+\frac{\sigma^{2}}{2}\log(2\pi a^{2})`,
        label: 'The Gaussian example value function at s and x equals sigma squared times the normalized value V of s and x, plus sigma squared over two times log of two pi a squared.'
      }),
      implementationEuler: () => ({
        body: row(
          call('y', row(id('s'), op('+'), stepSize())), op('≈'), call('y', id('s')), op('+'),
          sub(id('u'), id('s')), stepSize(), op('+'), id('σ'), sqrt(stepSize()), id('ξ')
        ),
        tex: String.raw`y(s+\Delta t)\approx y(s)+u_s\,\Delta t+\sigma\sqrt{\Delta t}\,\xi`,
        label: 'One Euler–Maruyama step approximates y at s plus delta t by y at s plus the current control u sub s times delta t, plus sigma times the square root of delta t times a fresh standard normal xi.'
      }),
      implementationForward: () => ({
        body: row(
          call('x', stepTime('t', true)), op('='), call('x', stepTime('t')),
          op('+'), id('σ'), sqrt(stepSize()), stepNoise()
        ),
        tex: String.raw`x(t_{k+1})=x(t_k)+\sigma\sqrt{\Delta t}\,\xi_k`,
        label: 'The implemented forward update: x at t sub k plus one equals x at t sub k plus sigma times the square root of delta t times xi sub k. For constant-coefficient Brownian motion, this Euler–Maruyama update samples the exact transition.'
      }),
      implementationReverse: () => ({
        body: lines(
          row(call('y', stepTime('s', true)), op('='), id('m'), op('+'), stepVarianceRatio(), paren(call('y', stepTime('s')), op('−'), id('m'))),
          continuation(op('+'), id('σ'), sqrt(row(stepSize(), stepVarianceRatio())), stepNoise())
        ),
        tex: String.raw`\begin{aligned}&y(s_{k+1})=m+\frac{a^2+\sigma^2(T-s_{k+1})}{a^2+\sigma^2(T-s_k)}\bigl(y(s_k)-m\bigr)\\&\quad+\sigma\sqrt{\Delta t\,\frac{a^2+\sigma^2(T-s_{k+1})}{a^2+\sigma^2(T-s_k)}}\,\xi_k.\end{aligned}`,
        label: 'The implemented exact reverse transition: y at s sub k plus one equals m plus the ratio of a squared plus sigma squared times T minus s sub k plus one to a squared plus sigma squared times T minus s sub k, times y at s sub k minus m. Add sigma times the square root of delta t times that same ratio, times a fresh standard normal xi sub k.'
      }),
      controlFrameworkDynamics: () => ({
        body: lines(
          row(differential(call('y', id('τ'))), op('='), controlFunction('f', call('y', id('τ')), id('τ'), sub(id('u'), id('τ'))), differential('τ'), op('+'), controlFunction('g', call('y', id('τ')), id('τ'), sub(id('u'), id('τ'))), differential(call('w', id('τ')))),
          row(call('y', id('s')), op('='), id('x'))
        ),
        tex: String.raw`\begin{aligned}dy(\tau)&=f(y(\tau),\tau,u_{\tau})\,d\tau+g(y(\tau),\tau,u_{\tau})\,dw(\tau),\\y(s)&=x.\end{aligned}`,
        label: 'The scalar controlled dynamics: d y of tau equals f evaluated at y of tau, tau, and u sub tau, times d tau, plus g evaluated at the same state, time, and control, times d w of tau. The initial condition at time s is y of s equals x.'
      }),
      controlFrameworkReturn: () => ({
        body: row(
          id('J'), paren(id('s'), op(','), id('x'), op(';'), id('u')), op('='), id('E', { mathvariant: 'double-struck' }),
          op('[', { fence: 'true', stretchy: 'true' }),
          integral(id('s'), id('T')), controlFunction('r', call('y', id('τ')), id('τ'), sub(id('u'), id('τ'))), differential('τ'),
          op('+'), call('Φ', call('y', id('T'))),
          op('|', { separator: 'true', stretchy: 'true' }), call('y', id('s')), op('='), id('x'), op(']', { fence: 'true', stretchy: 'true' })
        ),
        tex: String.raw`J(s,x;u)=\mathbb{E}\!\left[\int_{s}^{T}r(y(\tau),\tau,u_{\tau})\,d\tau+\Phi(y(T))\;\middle|\;y(s)=x\right]`,
        label: 'J of s, x, and control u is the conditional expectation, given y of s equals x, of the integral from s to T of the running reward r evaluated at y of tau, tau, and u sub tau, integrated with respect to tau, plus the terminal reward capital Phi at y of T.'
      }),
      controlFrameworkValue: () => ({
        body: row(id('V'), timeState(), op('='), maximum(), id('J'), paren(id('s'), op(','), id('x'), op(';'), id('u'))),
        tex: String.raw`V(s,x)=\max_{u}J(s,x;u)`,
        label: 'V of s and x is the maximum of J of s, x, and u over admissible controls u. Attainment of the maximum is assumed.'
      }),
      controlFrameworkHjb: () => ({
        body: lines(
          row(partial('s'), op('+'), controlMaximum(), op('{', { fence: 'true' }),
            controlFunction('f', id('x'), id('s'), id('u')), partial('x'), op('+'),
            frac(sup(controlFunction('g', id('x'), id('s'), id('u')), num(2)), num(2)), partial('xx'), op('+'),
            controlFunction('r', id('x'), id('s'), id('u')), op('}', { fence: 'true' }), op('='), num(0)),
          row(id('V'), paren(id('T'), op(','), id('x')), op('='), call('Φ', id('x')))
        ),
        tex: String.raw`\begin{aligned}&V_s+\max_{u\in U}\left\{f(x,s,u)V_x+\frac{g(x,s,u)^{2}}{2}V_{xx}+r(x,s,u)\right\}=0,\\&V(T,x)=\Phi(x).\end{aligned}`,
        label: 'The scalar HJB equation: V sub s plus the maximum over u in U of f at x, s, and u times V sub x, plus g at x, s, and u squared over two times V sub x x, plus the running reward r at x, s, and u, equals zero. The terminal condition is V of T and x equals capital Phi of x.'
      }),
      controlFrameworkSpecialization: () => ({
        body: lines(
          row(controlFunction('f', id('x'), id('s'), id('u')), op('='), id('u'), op(','), gap(), controlFunction('g', id('x'), id('s'), id('u')), op('='), id('σ')),
          row(controlFunction('r', id('x'), id('s'), id('u')), op('='), op('−'), frac(square('u'), num(2)), op(','), gap(), call('Φ', id('x')), op('='), op('−'), frac(row(square('σ'), distanceSquared()), row(num(2), square('a')))),
          row(id('U'), op('='), id('R', { mathvariant: 'double-struck' }))
        ),
        tex: String.raw`\begin{aligned}f(x,s,u)&=u,&g(x,s,u)&=\sigma,\\r(x,s,u)&=-\frac{u^{2}}{2},&\Phi(x)&=-\frac{\sigma^{2}(x-m)^{2}}{2a^{2}},\\U&=\mathbb{R}.\end{aligned}`,
        label: 'For the Gaussian example, the drift coefficient f at x, s, and u is u, and the diffusion coefficient g is sigma. The running reward r is minus u squared over two. The terminal reward capital Phi of x is minus sigma squared times the square of x minus m divided by two a squared. The control set U is the real numbers.'
      })
    };

    if (!Object.hasOwn(expressions, key)) return null;
    const expression = expressions[key]();
    return node('math', [node('semantics', [
      expression.body,
      node('annotation', [expression.tex], { encoding: 'application/x-tex' })
    ])], { display: 'block', 'aria-label': expression.label });
  }

  function renderAll(root = document) {
    const targets = [];
    if (root.matches && root.matches('[data-equation]')) targets.push(root);
    targets.push(...root.querySelectorAll('[data-equation]'));
    for (const target of targets) {
      const rendered = formula(target.ownerDocument, target.getAttribute('data-equation'));
      if (rendered) target.replaceChildren(rendered);
    }
  }

  window.GaussianEquations = Object.freeze({ renderAll });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => renderAll(), { once: true });
  else renderAll();
})();
