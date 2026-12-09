# Gaussian Denoising through Stochastic Control

**Jinsik Kim · Seoul National University**

Topics in System Software: Mathematical Principles of Diffusion Models, Fall 2026

- **GitHub Pages:** [https://jinsik03.github.io/Gaussian_denoising_HJB/](https://jinsik03.github.io/Gaussian_denoising_HJB/)
- **GitHub repository:** [https://github.com/jinsik03/Gaussian_denoising_HJB](https://github.com/jinsik03/Gaussian_denoising_HJB)

1차원 Gaussian denoising을 score-based reverse SDE와 stochastic control의 두 관점에서 살펴보는 interactive visualization입니다. Diffusion 수업에서 배운 reverse dynamics를 Advanced Financial Mathematics의 expected return maximization과 Hamilton–Jacobi–Bellman (HJB) equation으로 다시 풀고, 두 접근이 같은 drift를 주는 과정을 설명합니다.

## 사용법

1. **Noise 추가:** 재생하거나 시간 슬라이더를 움직여 Gaussian 분포가 넓어지는 모습을 봅니다.
2. **Score로 복원:** noisy distribution에서 원래 데이터 분포로 돌아오는 과정을 살펴봅니다.
3. **HJB로 다시 보기:** 같은 시간과 sample을 유지한 채 optimal control과 score drift를 비교합니다. 상태 x를 바꾸거나 두 drift를 각각 표시할 수 있습니다.

데이터의 표준편차 a, diffusion coefficient σ, 평균 m, 전체 시간 T를 조절할 수 있습니다. **새 표본 생성**은 parameter를 유지하면서 random sample을 다시 뽑습니다. 곡선은 분석적 Gaussian density이고, histogram은 600개 sample의 분포입니다. Histogram과 곡선의 작은 차이는 유한한 sample 수에서 생깁니다.

## 수학적 배경

데이터 분포는 N(m,a²)이며 a>0, σ>0, T>0입니다. 강의의 forward SDE에서 f=0, g(t)≡σ를 사용합니다. σ는 단위 시간당 noise의 크기를 정하는 diffusion coefficient입니다. 시간 t까지 누적된 noise의 표준편차는 σ√t입니다.

```math
dx(t)=\sigma\,dw(t),\qquad x(0)\sim\mathcal N(m,a^2),\qquad p_t=\mathcal N(m,a^2+\sigma^2t).
```

Forward time t는 0→T로 흐릅니다. 강의의 reverse-time 표기에서는 같은 t가 T→0으로 흐르므로, reverse SDE에는 −σ²∇ₓlog pₜ가 나타납니다.

```math
d\bar x(t)=-\sigma^2\nabla_x\log p_t(\bar x(t))\,dt+\sigma\,d\bar w(t),\qquad \bar x(T)\sim p_T.
```

증가하는 sampling clock s=T−t와 y(s)=x̄(T−s)를 사용하면 dt=−ds이므로 drift의 부호가 바뀝니다. Score는 두 시간 표기에서 모두 ∇ₓlog pₜ로 정의됩니다. 1차원에서 ∇ₓ=∂ₓ입니다.

```math
dy(s)=\sigma^2\nabla_x\log p_{T-s}(y(s))\,ds+\sigma\,d\overleftarrow w(s),\qquad s:0\to T.
```

같은 initial law y(0)∼N(m,a²+σ²T)에서 drift를 control로 선택하고 다음 expected return을 최대화합니다.

```math
\mathrm{d}y(s)=u_s\,\mathrm{d}s+\sigma\,\mathrm{d}\overleftarrow{w}(s).
```

```math
J(u)=\mathbb{E}\left[
-\int_{0}^{T}\frac{u_s^{2}}{2}\,\mathrm{d}s
-\frac{\sigma^{2}}{2a^{2}}\bigl(y(T)-m\bigr)^{2}
\right],
\qquad \max_{u}J(u).
```

시간에 걸쳐 누적한 running reward와 terminal reward의 합이 **return**입니다. 이 문제는 그 기댓값 J(u)를 최대화하는 **expected return maximization**입니다.

첫 항은 control effort에 대한 negative reward이고, terminal reward는 target Gaussian의 log-density에 맞춘 quadratic입니다. 이 expected return의 최댓값을 HJB equation으로 구합니다.

### HJB equation과 value function

**Hamilton–Jacobi–Bellman (HJB) equation은 continuous-time Bellman optimality equation입니다.** Value function V(s,x)는 현재 시간 s, 상태 x에서 앞으로 얻을 수 있는 최대 expected return입니다. Dynamic programming에서는 짧은 구간의 reward와 이후에 얻을 수 있는 최대 expected return을 합해 현재 control을 선택합니다. 이 관계를 시간과 상태에 대한 미분방정식으로 쓰면 HJB가 됩니다.

### 일반적인 expected return maximization 문제

**1차원 controlled diffusion**에서 f와 g는 각각 drift와 diffusion coefficient입니다. **Running reward는 r, terminal reward는 Φ**로 씁니다. s는 현재 시간, τ는 s부터 T까지 증가하는 시간 변수이며, w는 Brownian motion입니다.

```math
\begin{gathered}
\mathrm{d}y(\tau)=f(y(\tau),\tau,u_\tau)\,\mathrm{d}\tau
+g(y(\tau),\tau,u_\tau)\,\mathrm{d}w(\tau),\\
y(s)=x.
\end{gathered}
```

Control u의 expected return과 value function을 다음과 같이 둡니다. Admissible control은 현재까지의 정보만 사용하고, SDE와 expected return이 잘 정의되도록 하는 허용 가능한 control입니다. 아래에서는 최댓값이 달성되는 경우를 다룹니다.

```math
J(s,x;u)=\mathbb E\left[
\int_s^T r(y(\tau),\tau,u_\tau)\,\mathrm{d}\tau
+\Phi(y(T))\;\middle|\;y(s)=x
\right].
```

```math
V(s,x)=\max_u J(s,x;u).
```

### 정리 — Expected return maximization과 HJB

Controlled SDE의 well-posedness와 dynamic programming 원리가 성립하고, 필요한 smoothness·growth·integrability 조건 및 admissible maximizing feedback의 존재를 가정합니다. 그러면 **expected return maximization 문제는 다음 HJB와 terminal condition을 풀고, 중괄호를 최대화하는 control을 선택하는 문제와 동치입니다.**

```math
V_s+\max_{u\in U}\left\{
 f(x,s,u)V_x
+\frac{g(x,s,u)^2}{2}V_{xx}
+r(x,s,u)\right\}=0.
```

```math
V(T,x)=\Phi(x).
```

U는 각 시점에서 허용되는 control 값의 집합입니다. 이 관계는 다음 두 방향을 포함합니다.

1. **최적화 문제에서 HJB로:** Value function이 충분히 smooth하면 HJB와 terminal condition을 만족합니다.
2. **HJB에서 최적화 문제로:** HJB의 classical solution이 필요한 growth·integrability 조건을 만족하고, 중괄호의 최댓값을 달성하는 feedback이 admissible하면, 그 해는 value function이고 해당 feedback은 optimal control입니다.

여기서 classical solution은 s에 대해 한 번, x에 대해 두 번 연속 미분 가능하고 terminal time까지 연속인 해입니다. Integrability 조건은 Itô formula의 기댓값과 terminal limit를 정당화하는 조건이며, 특히 stochastic integral의 기댓값이 0이어야 합니다. Dynamic programming은 첫 번째 방향을, verification theorem은 두 번째 방향을 뒷받침합니다. 참고: Björk, *Equilibrium Theory in Continuous Time*, §1.3, Theorems 1.3.1–1.3.2.

### 우리 Gaussian 문제에 대입하기

Gaussian 문제의 계수, reward, control 집합은 다음과 같습니다.

```math
\begin{gathered}
f(x,s,u)=u,\qquad g(x,s,u)=\sigma,\qquad U=\mathbb R,\\
r(x,s,u)=-\frac{u^2}{2},\qquad
\Phi(x)=-\frac{\sigma^2}{2a^2}(x-m)^2.
\end{gathered}
```

Diffusion 항은 control과 무관하므로 max 밖으로 옮길 수 있습니다. 이를 대입한 HJB와 terminal condition은 다음과 같습니다.

```math
\begin{gathered}
V_s+\frac{\sigma^2}{2}V_{xx}+\max_u\left\{uV_x-\frac{1}{2}u^2\right\}=0,\\
V(T,x)=-\frac{\sigma^2}{2a^2}(x-m)^2.
\end{gathered}
```

중괄호를 최대화하는 control은 u*=Vₓ입니다. Quadratic ansatz V(s,x)=−A(s)(x−m)²/2+C(s)를 대입하면 A′=A², C′=σ²A/2를 얻습니다. Terminal condition으로 두 coefficient를 정하면

```math
u^*(s,x)=V_x(s,x)=\frac{\sigma^2(m-x)}{a^2+\sigma^2(T-s)}=\sigma^2\nabla_x\log p_{T-s}(x).
```

사이트에는 ansatz, coefficient 비교, 해를 구하는 과정을 순서대로 제공합니다.

## 관찰과 해석

- **분포의 중심은 유지되고 폭이 바뀝니다.** Forward variance는 a²+σ²t, reverse variance는 a²+σ²(T−s)입니다. 복원 마지막에는 원래 variance a²로 돌아옵니다.
- **Reverse drift는 Brownian noise와 함께 작용하며 분산을 줄입니다.** 중심으로 당기는 drift의 효과가 noise로 인한 분산 증가보다 커서, 원래 데이터 분포의 폭을 복원합니다.
- **Score와 HJB는 같은 dynamics를 줍니다.** 같은 초기 분포와 diffusion coefficient에서 drift가 일치하므로 process law도 같습니다. 화면의 두 drift는 서로 다른 수식으로 계산하며, 분포는 하나의 공통 sample chain으로 표시합니다.
- **Reverse 과정은 데이터의 분포를 복원합니다.** 각 sample은 새로운 noise를 받아 움직이고, 마지막에는 평균 m, 분산 a²인 분포를 이룹니다.
- **이 실험은 a>0을 사용합니다.** a=0으로 보내는 singular limit에서는 Brownian bridge drift가 나타나고 expected control energy가 발산합니다.

## Beyond Gaussian: 일반 reverse SDE와 HJB

Gaussian 예제의 quadratic value function은 더 일반적인 **log-density value function**의 특수한 경우입니다. 이제 x(t)는 d차원이고, forward dynamics는 다음과 같다고 둡니다. g(t)>0은 시간에만 의존하는 scalar diffusion coefficient입니다.

```math
\mathrm{d}x(t)=f(x(t),t)\,\mathrm{d}t+g(t)\,\mathrm{d}w(t),
\qquad x(0)\sim p_0.
```

s=T−t로 시간을 바꾸고, reference drift −f에 control u를 더합니다. 전체 reverse process를 복원하려면 y(0)∼p_T에서 시작합니다.

```math
\mathrm{d}y(s)=\bigl[-f(y(s),T-s)+u_s\bigr]\,\mathrm{d}s
+g(T-s)\,\mathrm{d}\overleftarrow{w}(s).
```

일반식에서는 diffusion 크기에 맞춰 control energy를 정규화합니다. 현재 y(s)=x에서 시작하는 optimal expected return을 V(s,x)로 정의합니다.

```math
\begin{aligned}
V(s,x)=\sup_u\;\mathbb{E}\Bigg[&\log p_0(y(T))\\
&-\int_s^T\left(
\frac{\lVert u_r\rVert^2}{2g(T-r)^2}
+\nabla_x\!\cdot f(y(r),T-r)
\right)\mathrm{d}r
\;\Bigg|\;y(s)=x\Bigg].
\end{aligned}
```

여기서 ∇ₓ·f는 f의 **공간 변수에 대한 divergence**입니다. Drift가 확률밀도를 압축하거나 팽창시키는 효과를 반영합니다. 이 divergence 보정은 양수 또는 음수가 될 수 있으며, state-dependent drift의 공간적 변화를 반영합니다. ∇ₓ·f가 시간에만 의존하면 control 선택과 무관한 항이 됩니다.

이 control 문제의 HJB와 terminal condition은 다음과 같습니다. ∇ₓ는 gradient, Δₓ는 Laplacian이며, 1차원에서는 각각 ∂ₓ, ∂ₓₓ입니다.

```math
\begin{aligned}
&V_s-f(x,T-s)\cdot\nabla_x V
+\frac{g(T-s)^2}{2}\Delta_x V
-\nabla_x\!\cdot f(x,T-s)\\
&\quad+\max_u\left\{
 u\cdot\nabla_x V-\frac{\lVert u\rVert^2}{2g(T-s)^2}
\right\}=0.
\end{aligned}
```

```math
V(T,x)=\log p_0(x).
```

**Log-density와 HJB의 연결.** Forward density는 Fokker–Planck equation을 만족합니다.

```math
\partial_t p_t(x)
=-\nabla_x\!\cdot\bigl(f(x,t)p_t(x)\bigr)
+\frac{g(t)^2}{2}\Delta_x p_t(x).
```

이 density로 다음 함수를 정의합니다.

```math
V(s,x)=\log p_{T-s}(x).
```

s=T−t로 시간을 바꾸고 log-density를 미분하면 다음 식을 얻습니다.

```math
\begin{aligned}
&V_s-f(x,T-s)\cdot\nabla_x V
+\frac{g(T-s)^2}{2}\Delta_x V\\
&\quad+\frac{g(T-s)^2}{2}\lVert\nabla_x V\rVert^2
-\nabla_x\!\cdot f(x,T-s)=0.
\end{aligned}
```

이 식은 HJB의 u에 대한 최대화를 수행한 식과 같습니다. p_t>0, 충분한 smoothness, SDE의 well-posedness 및 적절한 integrability·admissibility 조건 아래 이 V가 value function이며, 최적 control은

```math
u^*(s,x)=g(T-s)^2\nabla_x V(s,x)
=g(T-s)^2\nabla_x\log p_{T-s}(x)
```

입니다. 이를 controlled dynamics에 대입하면

```math
\begin{aligned}
&\mathrm{d}y(s)=\bigl[-f(y(s),T-s)
+g(T-s)^2\nabla_x\log p_{T-s}(y(s))\bigr]\,\mathrm{d}s\\
&\quad+g(T-s)\,\mathrm{d}\overleftarrow{w}(s)
\end{aligned}
```

를 얻습니다. 원래 감소하는 시간 t로 돌아가면 강의의 **일반 reverse-time SDE**입니다.

```math
\begin{aligned}
&\mathrm{d}\bar{x}(t)=\bigl[f(\bar{x}(t),t)
-g(t)^2\nabla_x\log p_t(\bar{x}(t))\bigr]\,\mathrm{d}t\\
&\quad+g(t)\,\mathrm{d}\bar{w}(t),
\qquad t:T\to0.
\end{aligned}
```

앞의 1차원 Gaussian 예제에서는 f=0, g=σ입니다. **앞서 구한 value function은 이 절의 V에 σ²를 곱하고 σ² log(2πa²)/2를 더한 값**입니다. Objective의 양의 상수배와 control에 무관한 상수는 optimizer를 바꾸지 않으므로, 두 정규화는 같은 optimal drift를 줍니다. 여기서의 일반화는 g(t)가 공간에 의존하지 않는 경우이며, state-dependent diffusion에는 추가 항이 필요합니다. 이 log-density–HJB 연결은 Berner et al. (2024), §2.1–2.2의 관점을 return maximization 표기로 쓴 것입니다.

## Takeaway

- **Diffusion 수업의 score와 Advanced Financial Mathematics의 value gradient가 같은 reverse drift를 줍니다.** Gaussian 예제에서는 HJB를 직접 풀어 u*=Vₓ=σ²∇ₓlog pₜ를 확인했습니다. 일반 reverse SDE에서도 log-density를 value function으로 두어 같은 연결을 얻습니다.
- **Denoising을 control energy와 terminal penalty의 합을 최소화하는 문제로 볼 수 있습니다.** Control energy는 drift를 가하는 비용이고, terminal penalty는 마지막 상태가 target Gaussian의 중심에서 벗어나는 정도를 반영합니다. 일반 drift에서는 밀도의 압축과 팽창을 나타내는 divergence 보정이 더해집니다.
- **이 Gaussian 최적과정은 Schrödinger bridge로도 해석할 수 있습니다.** 시작·종료 분포를 고정하면, 같은 초기분포와 diffusion coefficient를 갖는 Brownian reference에 대한 path-space KL은 expected control energy에 비례합니다. 종료 분포가 같으면 expected terminal reward도 같으므로, 여기서 구한 최적과정은 두 분포를 연결하는 과정 중 energy를 최소화합니다. Schrödinger bridge는 diffusion을 포함하는 수송 문제이며, 시작·종료 분포를 고정한 적절한 small-noise limit에서 dynamic optimal transport로 이어집니다.

교재의 **§7.2.1**은 dynamic OT, **§7.2.3**은 Schrödinger bridge와 stochastic control, **§7.3.3**은 small-noise limit를 다룹니다. **Appendix C.2**의 Girsanov’s theorem은 path-space KL과 control energy를 연결하는 도구입니다.

## 구현

HTML, CSS, JavaScript와 Canvas API로 구현한 static website입니다. 모든 sample과 통계는 브라우저 안에서 계산하며, 실행에 필요한 파일은 배포 폴더에 포함되어 있습니다. 수식은 로컬 `equations.js`가 native MathML로 렌더링하며 TeX annotation을 포함합니다.

### 시간 격자와 Euler–Maruyama step

각 parameter 설정에서 600개 sample을 만들고, 시간 구간 [0,T]를 240등분합니다. Step size는 Δt=T/240이고, forward time과 sampling clock의 격자점은 각각 tₖ=kΔt, sₖ=kΔt입니다. 시작 시점을 포함한 241개 시점의 sample을 `Float64Array`에 저장합니다.

Euler–Maruyama는 한 step 동안 drift와 diffusion coefficient를 현재 값으로 고정하는 수치 근사입니다. Brownian increment는 평균 0, 분산 Δt인 Gaussian이므로, controlled SDE의 한 step은 다음과 같이 근사합니다.

```math
y(s+\Delta t)\approx y(s)+u_s\Delta t
+\sigma\sqrt{\Delta t}\,\xi,
\qquad \xi\sim\mathcal N(0,1).
```

Noise의 크기는 step size의 제곱근에 비례합니다. 아래 갱신식의 ξₖ는 각 sample과 step에서 새로 생성하는 표준정규 난수입니다.

### Forward: Euler–Maruyama 형태의 정확한 갱신

초기 sample은 N(m,a²)에서 뽑습니다. Forward SDE는 drift가 0이고 diffusion coefficient가 상수 σ이므로 다음 Euler–Maruyama step이 정확한 Brownian transition과 일치합니다.

```math
x(t_{k+1})=x(t_k)+\sigma\sqrt{\Delta t}\,\xi_k.
```

`model.js`의 `forwardScale`은 σ√Δt이며, 이전 sample에 `forwardScale * forwardNormal()`을 더합니다. 각 격자점의 이론적 분포는 N(m,a²+σ²tₖ)입니다.

### Reverse: exact Gaussian transition

Reverse drift는 σ²(m−y)/(a²+σ²(T−s))입니다. 이 linear SDE의 조건부 분포를 직접 계산할 수 있으므로, 현재 구현은 다음 **exact Gaussian transition**으로 sample을 갱신합니다.

```math
\begin{aligned}
&y(s_{k+1})=m+
\frac{a^2+\sigma^2(T-s_{k+1})}{a^2+\sigma^2(T-s_k)}
\bigl(y(s_k)-m\bigr)\\
&\quad+\sigma\sqrt{\Delta t\,
\frac{a^2+\sigma^2(T-s_{k+1})}{a^2+\sigma^2(T-s_k)}}\,\xi_k.
\end{aligned}
```

코드에서는 분산의 비율을 `ratio = nextVariance / currentVariance`로 계산하고, `m + ratio * (현재 sample - m)`에 `sqrt(sigma² * Δt * ratio)`를 표준편차로 갖는 noise를 더합니다.

이 예제에서 Euler–Maruyama와 exact transition의 조건부 평균은 같습니다. 한 step의 조건부 분산은 Euler–Maruyama에서 σ²Δt, exact transition에서 σ²Δt×`ratio`입니다. 현재 구현은 이 정확한 분산을 사용해 격자점에서의 분포를 보존합니다. 240이라는 설정은 표시할 시점의 수를 정하며, 격자 사이의 연속 경로는 별도로 계산하지 않습니다.

### 난수 생성과 재생

- **표준정규 난수:** Seed가 있는 uniform 난수 생성기에 Box–Muller transform을 적용합니다. 기본 seed는 42이며, 같은 parameter와 seed로 다시 계산하면 같은 sample을 얻습니다.
- **Forward와 reverse 연결:** Forward의 마지막 sample 배열을 reverse의 첫 배열로 복사합니다. Reverse noise는 seed에 `0x9E3779B9`를 XOR한 별도 난수 stream에서 생성합니다. Forward noise와 reverse innovation은 각각 새로 생성하며, 두 과정은 연결 시점의 sample을 공유합니다.
- **Parameter와 재생:** Parameter를 바꾸면 현재 seed로 전체 sample 배열을 다시 계산합니다. **새 표본 생성**은 seed를 1 증가시킵니다. 재생과 시간 슬라이더는 저장된 배열에서 해당 시점의 sample을 읽습니다.
- **Score와 HJB 비교:** 두 화면은 하나의 reverse sample 배열을 공유합니다. Drift 그래프에서는 `scoreDrift`와 `hjbDrift`를 각각 계산해 비교합니다.

### Density와 histogram

곡선은 해당 시점의 평균과 분산을 대입한 분석적 Gaussian density입니다. 화면에 표시되는 평균과 표준편차도 분석식의 값입니다. Histogram은 600개 sample을 bin에 나누고 각 bin의 높이를 **표본 수 / (600 × bin width)**로 계산합니다. Bin 수는 표시 범위와 a에 따라 36~120개로 정합니다. 가로축은 m을 중심으로 forward 마지막 분포의 표준편차의 4.2배까지 표시하며, 그 밖의 sample은 그래프에서 생략합니다.

Histogram과 이론 곡선의 차이에는 유한한 sample 수와 binning의 영향이 포함됩니다. 위의 정확한 transition은 격자점에서 SDE의 시간 이산화 오차를 없애며, 실제 계산에는 난수 생성과 부동소수점 연산의 정밀도가 적용됩니다.

### 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 수학 설명과 interactive 화면 |
| `style.css` | 반응형 레이아웃 |
| `model.js` | Gaussian moments, score, value, expected return과 sample 생성 |
| `app.js` | Parameter controls, 재생, density/histogram과 drift 차트 |
| `equations.js` | MathML 수식 |
| `icon.svg` | 사이트 아이콘 |
| `gaussian-denoising-source.zip` | 테스트와 packaging scripts를 포함한 개발용 전체 소스 |

배포용 ZIP에서는 위 파일들이 **최상위 폴더에 바로** 들어 있습니다. 개발용 source ZIP에서는 runtime 파일이 `dist/`에 있고, `tests/`와 `scripts/`가 함께 들어 있습니다.

## 로컬 실행과 검증

배포용 ZIP을 해제한 뒤 `index.html`을 최신 브라우저로 열면 실행됩니다. 별도의 설치나 build는 필요 없습니다. 선택적으로 Python이 있다면 배포 파일이 있는 폴더에서 다음 정적 서버를 사용할 수 있습니다.

```sh
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. 개발용 source ZIP에서는 프로젝트 폴더에서 `python3 -m http.server --directory dist 8000`을 사용합니다.

개발용 source ZIP에는 Node 내장 test runner로 실행하는 수학 모델 검증이 포함되어 있습니다.

```sh
node --test tests/model.test.mjs
```

검증 항목은 HJB residual과 terminal condition, score/HJB drift의 일치, expected return, forward/reverse moments, conditional innovation variance, endpoint sample의 연속성과 seed 재현성입니다.

## GitHub Pages 배포

1. `gaussian-denoising-github-pages.zip`을 해제합니다.
2. GitHub에서 이 사이트를 담을 **public repository**를 만듭니다. 저장소 이름은 자유롭게 정합니다.
3. 저장소의 **Add file → Upload files**에서 해제한 파일들을 올리고 `main` branch에 commit합니다. `index.html`이 저장소 최상위에 있어야 합니다. ZIP 자체나 ZIP을 감싼 폴더를 올리지 않습니다. `.nojekyll`도 포함합니다.
4. **Settings → Pages → Build and deployment**에서 **Source: Deploy from a branch**, **Branch: main**, **Folder: /(root)**를 선택하고 **Save**합니다.
5. 배포가 끝나면 Pages 설정에 표시된 사이트 주소를 엽니다. 로그아웃 상태에서도 화면과 수식, 재생, parameter 변경, Source·README 링크가 동작하는지 확인합니다.

배포용 ZIP의 runtime 파일과 `.nojekyll`을 저장소 최상위에 올리고 `main / (root)`를 publishing source로 선택하면 됩니다.

개발 소스를 수정한 뒤 배포 ZIP을 다시 만들려면 개발용 source 폴더에서 실행합니다. Python 표준 라이브러리만 사용하며 source ZIP도 함께 갱신합니다.

```sh
python3 scripts/export_github_pages.py --output output/gaussian-denoising-github-pages.zip
```

## 참고문헌

- Tomas Björk, *Equilibrium Theory in Continuous Time* (2012), §1.3, Theorems 1.3.1–1.3.2: HJB와 verification theorem. [Lecture notes](https://www.math.kth.se/matstat/fofu/Equilibrium%20Course%20Lecture%20Notes.pdf#page=19).
- Course lecture, *Lecture 3 — Score SDE Framework*, PDF pp. 63–65 (slides 57–59/84): reverse-time SDE와 sampling clock 표기.
- Lai et al., *The Principles of Diffusion Models*, v3 (2026), §§7.2–7.4 및 Appendix C.2. [arXiv:2510.21890](https://arxiv.org/abs/2510.21890).
- Song et al., *Score-Based Generative Modeling through Stochastic Differential Equations*, ICLR 2021. [arXiv:2011.13456](https://arxiv.org/abs/2011.13456).
- Berner, Richter, Ullrich, *An optimal control perspective on diffusion-based generative modeling*, TMLR 2024. [arXiv:2211.01364](https://arxiv.org/abs/2211.01364), 특히 §§2.1–2.2.
- GitHub Docs, [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 및 [Adding a file to a repository](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).
