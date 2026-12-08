# Gaussian Denoising through Stochastic Control

**Jinsik Kim · Seoul National University**

Topics in System Software: Mathematical Principles of Diffusion Models, Fall 2026

1차원 Gaussian denoising을 score-based reverse SDE와 stochastic control의 두 관점에서 살펴보는 interactive visualization입니다. Diffusion 수업에서 배운 reverse dynamics를 Advanced Financial Mathematics의 reward maximization과 Hamilton–Jacobi–Bellman (HJB) equation으로 다시 풀고, 두 접근이 같은 drift를 주는 과정을 설명합니다.

## 사용법

1. **Noise 추가:** 재생하거나 시간 슬라이더를 움직여 Gaussian 분포가 넓어지는 모습을 봅니다.
2. **Score로 복원:** noisy distribution에서 원래 데이터 분포로 돌아오는 과정을 살펴봅니다.
3. **HJB로 다시 보기:** 같은 시간과 sample을 유지한 채 optimal control과 score drift를 비교합니다. 상태 x를 바꾸거나 두 drift를 각각 표시할 수 있습니다.

데이터의 표준편차 a, diffusion coefficient σ, 평균 m, 전체 시간 T를 조절할 수 있습니다. **새 표본 생성**은 parameter를 유지하면서 random sample을 다시 뽑습니다. 곡선은 분석적 Gaussian density이고, histogram은 600개 sample의 분포입니다. Histogram과 곡선의 작은 차이는 유한한 sample 수에서 생깁니다.

## 수학적 배경

데이터 분포는 N(m,a²)이며 a>0, σ>0, T>0입니다. 강의의 forward SDE에서 f=0, g(t)≡σ를 사용합니다. 상수 σ는 diffusion coefficient이며, 누적 noise standard deviation과 구분합니다.

```math
dx(t)=\sigma\,dw(t),\qquad x(0)\sim\mathcal N(m,a^2),\qquad p_t=\mathcal N(m,a^2+\sigma^2t).
```

Forward time t는 0→T로 흐릅니다. 강의의 reverse-time 표기에서는 같은 t가 T→0으로 흐르므로, reverse SDE에는 −σ²∇ₓlog pₜ가 나타납니다.

```math
d\bar x(t)=-\sigma^2\nabla_x\log p_t(\bar x(t))\,dt+\sigma\,d\bar w(t),\qquad \bar x(T)\sim p_T.
```

증가하는 sampling clock s=T−t와 y(s)=x̄(T−s)를 사용하면 dt=−ds이므로 drift의 부호가 바뀝니다. Score의 정의가 바뀌는 것은 아닙니다. 1차원에서 ∇ₓ=∂ₓ입니다.

```math
dy(s)=\sigma^2\nabla_x\log p_{T-s}(y(s))\,ds+\sigma\,d\overleftarrow w(s),\qquad s:0\to T.
```

같은 initial law y(0)∼N(m,a²+σ²T)에서 drift를 control로 선택하고 다음 expected reward를 최대화합니다.

```math
dy(s)=u_s\,ds+\sigma\,d\overleftarrow w(s),\qquad J(u)=\mathbb E\left[-\frac12\int_0^T u_s^2\,ds-\frac{\sigma^2}{2a^2}(y(T)-m)^2\right].
```

첫 항은 control effort에 대한 negative reward이고, terminal reward는 target Gaussian의 log-density에 맞춘 quadratic입니다. Value function V(s,x)는 현재 시간과 상태에서 얻을 수 있는 남은 expected reward의 supremum입니다. 적절한 regularity, admissibility, integrability 조건 아래 HJB는

```math
V_s+\frac{\sigma^2}{2}V_{xx}+\max_u\left\{uV_x-\frac12u^2\right\}=0,\qquad V(T,x)=-\frac{\sigma^2}{2a^2}(x-m)^2
```

이며, 최대화하는 control은 u*=Vₓ입니다. Quadratic ansatz V(s,x)=−A(s)(x−m)²/2+C(s)를 대입하면 A′=A², C′=σ²A/2를 얻습니다. Terminal condition으로 두 coefficient를 정하면

```math
u^*(s,x)=V_x(s,x)=\frac{\sigma^2(m-x)}{a^2+\sigma^2(T-s)}=\sigma^2\nabla_x\log p_{T-s}(x).
```

사이트에는 ansatz, coefficient 비교, 해를 구하는 과정을 순서대로 제공합니다.

## 관찰과 해석

- **분포의 중심은 유지되고 폭이 바뀝니다.** Forward variance는 a²+σ²t, reverse variance는 a²+σ²(T−s)입니다. 복원 마지막에는 원래 variance a²로 돌아옵니다.
- **Noise가 있어도 분포를 복원할 수 있습니다.** Reverse SDE의 Brownian noise는 계속 작용하지만, 중심으로 당기는 drift가 분산을 줄입니다.
- **Score와 HJB는 같은 dynamics를 줍니다.** 같은 초기 분포와 diffusion coefficient에서 drift가 일치하므로 process law도 같습니다. 화면의 두 drift는 서로 다른 수식으로 계산하며, 분포는 하나의 공통 sample chain으로 표시합니다.
- **분포 복원은 개별 sample의 원상복구와 다릅니다.** Reverse 과정에는 새로운 noise를 사용하므로 forward trajectory를 그대로 되짚지 않습니다. 모든 입자를 평균 m에 모으는 것도 목표가 아닙니다.
- **a=0은 별도의 singular limit입니다.** 이때 Brownian bridge drift가 나타나지만 expected control energy가 발산하므로, 이 실험은 a>0을 사용합니다.

## 구현

HTML, CSS, JavaScript와 Canvas API로 구현한 static website입니다. 모든 sample과 통계는 브라우저 안에서 계산합니다. 외부 runtime library, CDN, API, 로그인, 모델 학습은 사용하지 않습니다. 수식은 로컬 `equations.js`가 native MathML로 렌더링하며 TeX annotation을 포함합니다.

Forward Brownian increments와 reverse linear Gaussian SDE의 **exact Gaussian transition**으로 600개의 sample을 생성합니다. Forward endpoint를 reverse initial sample로 복사하고, reverse innovations는 별도 random stream에서 생성합니다. 따라서 time frame 수에 따른 SDE 이산화 오차 없이 각 frame의 분포를 계산합니다. 화면에는 240개의 time interval을 사용합니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 수학 설명과 interactive 화면 |
| `style.css` | 반응형 레이아웃 |
| `model.js` | Gaussian moments, score, value, reward와 sample 생성 |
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

검증 항목은 HJB residual과 terminal condition, score/HJB drift의 일치, expected reward, forward/reverse moments, conditional innovation variance, endpoint sample의 연속성과 seed 재현성입니다.

## GitHub Pages 배포

1. `gaussian-denoising-github-pages.zip`을 해제합니다.
2. GitHub에서 이 사이트를 담을 **public repository**를 만듭니다. 저장소 이름은 자유롭게 정합니다.
3. 저장소의 **Add file → Upload files**에서 해제한 파일들을 올리고 `main` branch에 commit합니다. `index.html`이 저장소 최상위에 있어야 합니다. ZIP 자체나 ZIP을 감싼 폴더를 올리지 않습니다. `.nojekyll`도 포함합니다.
4. **Settings → Pages → Build and deployment**에서 **Source: Deploy from a branch**, **Branch: main**, **Folder: /(root)**를 선택하고 **Save**합니다.
5. 배포가 끝나면 Pages 설정에 표시된 사이트 주소를 엽니다. 로그아웃 상태에서도 화면과 수식, 재생, parameter 변경, Source·README 링크가 동작하는지 확인합니다.

이 배포용 ZIP에는 필요한 runtime 파일과 `.nojekyll`이 들어 있어 별도 build command가 필요 없습니다. 개발 저장소의 `dist/` 폴더를 그대로 `main` 아래에 올리는 방식과는 구별해야 합니다. GitHub Pages의 branch publishing에서 이 안내는 `main / (root)`를 사용합니다.

개발 소스를 수정한 뒤 배포 ZIP을 다시 만들려면 개발용 source 폴더에서 실행합니다. Python 표준 라이브러리만 사용하며 source ZIP도 함께 갱신합니다.

```sh
python3 scripts/export_github_pages.py --output output/gaussian-denoising-github-pages.zip
```

## 참고문헌

- Course lecture, *Lecture 3 — Score SDE Framework*, PDF pp. 63–65 (slides 57–59/84): reverse-time SDE와 sampling clock 표기.
- Lai et al., *The Principles of Diffusion Models*. [arXiv:2510.21890](https://arxiv.org/abs/2510.21890).
- Song et al., *Score-Based Generative Modeling through Stochastic Differential Equations*, ICLR 2021. [arXiv:2011.13456](https://arxiv.org/abs/2011.13456).
- Berner, Richter, Ullrich, *An optimal control perspective on diffusion-based generative modeling*, TMLR 2024. [arXiv:2211.01364](https://arxiv.org/abs/2211.01364).
- GitHub Docs, [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 및 [Adding a file to a repository](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).

페이지 구성 참고: [Value Forcing](https://chongyi-zheng.github.io/value-forcing/)
