# 별사이

생일을 넣으면 사주를 어려운 한자 대신 **3D 별자리와 쉬운 말**로 보여 주는 웹 앱입니다. 가운데에 내 별이 뜨고, 아는 사람을 더하면 가까이 두면 좋은 사람은 가까운 별로, 거리를 두면 좋은 사람은 먼 별로 떠오릅니다.

- 바로 보기: https://cobenef3d.github.io/byeolsai/ (GitHub Pages)
- 만들던 곳의 주소: https://claude.ai/artifact/M51kCpWb7jA8gZMz1JmZVP
- 이어서 작업하는 사람과 AI는 **[AGENTS.md](AGENTS.md)** 를 먼저 읽어 주세요.

## 무엇을 볼 수 있나

| 화면 | 내용 |
|---|---|
| 한눈에 | 나를 가운데 둔 별 지도. 사람을 더하고, 누르면 두 사람의 풀이를 읽는다 |
| 오늘 | 오늘부터 이레의 운세, 시간대, 함께하면 좋은 사람 |
| 나 | 여덟 글자, 성격, 관계, 일과 돈, 다섯 가지 힘, 타고난 별. 맨 아래에서 내 정보 고치기와 백업 |
| 흐름 | 태어난 해부터 90년의 그래프, 열두 달, 10년마다 바뀌는 큰 흐름 |
| 오늘의 짝 | 날마다 바뀌는 잘 맞는 유형. 상황별, 기질별, 띠별로도 본다 |

## 실행하기

빌드가 없습니다. 폴더를 그대로 웹 서버로 열면 됩니다. (`index.html`을 두 번 눌러 여는 방식은 3D 모듈을 불러올 수 없어 안 됩니다.)

```sh
python3 -m http.server 8000
# http://localhost:8000
```

정적 파일뿐이라 GitHub Pages, Netlify, Cloudflare Pages 어디에나 폴더째 올리면 됩니다. 3D 도구와 글꼴도 들어 있어 바깥에서 받아 오는 것이 없습니다.

## 개인정보

서버가 없습니다. 입력한 생일과 사람들은 그 브라우저의 `localStorage`에만 저장됩니다. 브라우저 기록을 지우면 사라지므로 **나 → 백업**에서 코드를 복사해 두고, 다른 기기에서는 첫 화면의 "백업해 둔 코드가 있어요"로 불러옵니다. 백업 코드는 암호화되어 있지 않습니다.

## 검사

앱 실행에는 필요 없고, 고칠 때만 씁니다. 처음 한 번 `npm install`을 하고, 브라우저 검사는 `npx playwright install chromium`도 필요합니다.

```sh
node tests/text.cjs          # 글이 비거나 되풀이되지 않는지 (몇 초)
node tests/engine.cjs        # 만세력 계산이 공개 라이브러리와 맞는지
node tests/walk.cjs m form   # 진짜 브라우저로 눌러 보기
```

## 출처와 사용 조건

- 3D: [three.js](https://threejs.org) 0.170.0 (MIT, `lib/three/LICENSE.txt`)
- 글꼴: IBM Plex Sans KR, Hahmlet, Noto Serif KR을 줄여 이름을 바꾼 것 (SIL OFL 1.1, `fonts/LICENSE.txt`)
- 음력 표: korean-lunar-calendar 0.4.0 (MIT, Jinil Lee)에서 1899~2050년만 옮김
- 이 저장소 자체의 사용 조건은 아직 정하지 않았습니다.

사주는 오래된 해석 전통이며 과학적 예측이 아닙니다. 앱의 점수는 전통 규칙을 숫자로 옮긴 것입니다.
