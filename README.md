# 메리빌리지 · Merry Village

케이크 캐릭터로 2층짜리 3D 집(1층 거실, 2층 클럽)을 돌아다니는 크리스마스 온라인 파티 게임입니다.
수업용 가상 서비스(2조 치킨맛케터)입니다.

- 원본: https://merry-village-after-hours.skan1915.chatgpt.site
- 수정판(Claude 아티팩트): https://claude.ai/artifact/QFvCHd9EDPjgWCifXm5GnC

## 수정판에서 추가한 기능

| 기능 | 내용 |
| --- | --- |
| 언어 선택 | 첫 화면에서 한국어 / English 선택. 이후 모든 화면이 선택한 언어로 나온다 |
| 동시 접속 | 같은 페이지를 연 사람들의 케이크 위치·춤·앉기·초·하트·한 조각·DJ 장르가 실시간으로 공유된다 |
| 말풍선 | 하단 "말하기" 버튼(PC는 Enter)으로 40자 이하 한 줄을 보내면 머리 위에 5초간 뜬다. 빠른 문구 4개, 2초 제한, 전화번호·링크·욕설 가림 |

실시간 동기화는 Claude 아티팩트의 `room` 기능(접속 중인 사람끼리 상태를 공유)을 쓴다.
그래서 claude.ai에 로그인하고 아티팩트를 공유받은 사람끼리만 함께 놀 수 있고,
그 밖의 환경에서는 원래처럼 혼자 모드(김생크림이 자동 응답)로 동작한다.

## 폴더 구성

```
index.html                         빌드 결과물. 이 파일이 아티팩트로 게시된다
original/merry-village-original.html  원본 사이트를 그대로 받은 파일 (수정하지 않는다)
tools/build.py                     원본에 패치를 적용해 index.html을 만드는 스크립트
tools/test-room-shim.js            로컬에서 탭 두 개로 동시 접속을 시험하는 가짜 room
tools/djbar.html                   2층 클럽 상단의 DJ 안내 바 (이재춘). 빌드할 때 페이지 끝에 그대로 붙는다
tools/dance.html                   2층 클럽의 큰 춤추기 버튼과 춤 6가지(통통·빙글빙글·살랑살랑·헤드뱅잉·바운스·로봇춤). 동작은 mvDancePose에서 고친다
tools/mobile.html                  휴대폰 조작: 화면 확대 막기, 아래에서 올라오는 메시지 창, 이동 조이스틱과 🗺️ 가고 싶은 곳 버튼
tools/train.html                   1층 트리 기차와 방명록(정해진 문구만). 빌드할 때 live/train.js·live/train.css도 만들어 아티팩트에 따로 올린다
tools/shop.html                    케이크 꾸미기 '스페셜' 탭(잠긴 프리미엄 스킨)과 1층 벽난로 옆 초 상점 NPC '촛대리'. 구매는 베타 안내만 뜬다
skins/                             프리미엄 스킨 그림 (두바이 초콜릿·오이·굴)
.github/workflows/build.yml       main에 합쳐질 때 index.html을 자동으로 빌드하는 GitHub Actions
```

원본은 three.js와 게임 코드가 한 HTML에 압축되어 있다. 직접 고치기 어려워서
`tools/build.py`가 원본 코드의 특정 문자열을 찾아 바꾸는 방식으로 패치한다.

## 수정하는 방법

1. `tools/build.py`를 고친다.
   - 멀티플레이·말풍선 코드: `MP = r'''...'''` 블록
   - 원본 코드에 끼워 넣는 지점: `app = sub(app, '찾을 문자열', '바꿀 문자열')` 줄들
     (찾을 문자열이 원본에 정확히 한 번 있어야 한다. 아니면 빌드가 멈춘다)
   - 영어 번역: `T = { '한국어': 'English', ... }` 사전. 한국어 문구를 추가했다면 여기에도 추가한다
     (빌드할 때 `Korean left in EN:`에 번역이 빠진 문구가 나온다. 금칙어 정규식은 남아 있어도 된다)
2. 빌드한다.
   ```bash
   python3 tools/build.py
   ```
3. 로컬에서 확인한다.
   ```bash
   python3 -m http.server 8765
   ```
   브라우저에서 http://localhost:8765 를 연다. 동시 접속을 시험하려면 탭 두 개를 열고,
   각 탭의 개발자 도구 콘솔에 `tools/test-room-shim.js` 내용을 붙여 넣은 뒤(언어 선택 전에) 입장한다.
4. 변경을 커밋하고 Pull Request를 연다. 아티팩트 게시는 저장소 관리자가 한다.

> `index.html`은 직접 고치지 않는다. 빌드할 때마다 새로 만들어져 직접 고친 내용이 사라진다.

### 웹에서 바로 고치기 (설치 없이)

간단한 문구 수정은 GitHub 웹에서 해도 된다.

1. 저장소에서 `tools/build.py`를 열고 연필 아이콘(Edit)을 누른다.
2. 고친 뒤 **Commit changes** → "Create a new branch"를 고르고 **Propose changes**를 누른다.
3. **Create pull request**로 PR을 연다.

빌드는 GitHub이 대신 한다(아래 자동 빌드).

### 자동 빌드 (GitHub Actions)

`.github/workflows/build.yml`이 `tools/build.py`나 `original/`이 바뀔 때 실행된다.

- **Pull Request**: 빌드가 되는지 검사한다. 실패하면 PR에 빨간 X가 뜨고, Actions 탭 로그에서 원인을 볼 수 있다
  (대개 `sub()`의 찾을 문자열이 원본에 없거나 여러 번 있는 경우).
- **main에 합쳐지면**: 빌드한 `index.html`을 main에 "자동 빌드" 커밋으로 올린다.
- Actions 탭의 "Build index.html" → **Run workflow**로 직접 실행할 수도 있다.

### 게임(아티팩트)에 반영

claude.ai 아티팩트는 GitHub과 자동으로 연결돼 있지 않다. main이 바뀌면 저장소 관리자가
최신 `index.html`을 같은 아티팩트에 다시 게시한다. 링크는 그대로라 새로고침하면 된다.

## 알려진 제약

- 아티팩트 안에서는 파일 내려받기가 막혀 있어 "사진 저장" 버튼이 동작하지 않는다. 사진을 길게 누르거나 화면을 캡처한다.
- 아티팩트 안에서는 페이지 주소를 알 수 없어 초대 QR 코드를 빼고, Claude 공유 버튼 안내로 바꿨다.
- 원본 엔진의 "최대 4명" 제한은 각자 브라우저 안의 엔진에만 걸린다. 실시간 room에는 인원 제한을 따로 두지 않았다.
