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
        body: row(maximum(), id('E', { mathvariant: 'double-struck' }), bracket(
          op('−'), frac(num(1), num(2)), node('msubsup', [op('∫'), num(0), id('T')]), node('msubsup', [id('u'), id('s'), num(2)]), differential('s'), op('−'),
          frac(square('σ'), row(num(2), square('a'))), sup(paren(call('y', id('T')), op('−'), id('m')), num(2))
        )),
        tex: String.raw`\max_u\mathbb{E}\!\left[-\frac12\int_0^T u_s^2\,ds-\frac{\sigma^2}{2a^2}(y(T)-m)^2\right]`,
        label: 'Maximize over u the expectation of minus one half the integral from zero to T of u sub s squared d s, minus sigma squared over two a squared times the square of y of T minus m.'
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
        tex: String.raw`V_s+\frac{\sigma^2}{2}V_{xx}+\frac12(V_x)^2=0`,
        label: 'V sub s plus sigma squared over two times V sub x x, plus one half V sub x squared, equals zero.'
      }),
      ansatz: () => ({
        body: row(id('V'), timeState(), op('='), op('−'), frac(num(1), num(2)), coefficient('A'), distanceSquared(), op('+'), coefficient('C')),
        tex: String.raw`V(s,x)=-\frac12A(s)(x-m)^2+C(s)`,
        label: 'V of s and x equals minus one half A of s times the square of x minus m, plus C of s. A and C are unknown functions of s.'
      }),
      ansatzSubstitution: () => ({
        body: row(frac(num(1), num(2)), paren(op('−'), coefficientPrime('A'), op('+'), sup(coefficient('A'), num(2))), distanceSquared(), op('+'), coefficientPrime('C'), op('−'), frac(row(square('σ'), coefficient('A')), num(2)), op('='), num(0)),
        tex: String.raw`\frac12\bigl(-A'(s)+A(s)^2\bigr)(x-m)^2+C'(s)-\frac{\sigma^2A(s)}{2}=0`,
        label: 'One half times minus A prime of s plus A of s squared, times the square of x minus m, plus C prime of s minus sigma squared times A of s over two, equals zero.'
      }),
      coefficients: () => ({
        body: lines(
          row(coefficientPrime('A'), op('='), sup(coefficient('A'), num(2)), op(','), gap(), call('A', id('T')), op('='), frac(square('σ'), square('a'))),
          row(coefficientPrime('C'), op('='), frac(row(square('σ'), coefficient('A')), num(2)), op(','), gap(), call('C', id('T')), op('='), num(0))
        ),
        tex: String.raw`\begin{aligned}A'(s)&=A(s)^2,&A(T)&=\frac{\sigma^2}{a^2},\\C'(s)&=\frac{\sigma^2A(s)}2,&C(T)&=0.\end{aligned}`,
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
