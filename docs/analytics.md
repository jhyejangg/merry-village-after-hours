# 방문 통계 (GA4·UTM)

측정 ID는 `G-6EZX3901X3`. 코드는 `cloudflare/ga4-snippet.html`에 있고, `tools/build_cloudflare.py`가 게임과 초대장에 넣는다.
Cloudflare 버전만 기록한다. Claude 아티팩트 버전과 localhost는 기록하지 않는다.

## 채널별로 올릴 링크

| 올릴 곳 | 링크 |
| --- | --- |
| 스레드 글 | https://merry-village.merry-village.workers.dev/invite?utm_source=threads&utm_medium=social&utm_campaign=xmas_party&utm_content=post |
| 스레드 프로필 | https://merry-village.merry-village.workers.dev/invite?utm_source=threads&utm_medium=social&utm_campaign=xmas_party&utm_content=profile |
| 인스타그램 스토리 | https://merry-village.merry-village.workers.dev/invite?utm_source=instagram&utm_medium=social&utm_campaign=xmas_party&utm_content=story |
| 인스타그램 릴스 | https://merry-village.merry-village.workers.dev/invite?utm_source=instagram&utm_medium=social&utm_campaign=xmas_party&utm_content=reels |
| X | https://merry-village.merry-village.workers.dev/invite?utm_source=x&utm_medium=social&utm_campaign=xmas_party |
| 커뮤니티 | https://merry-village.merry-village.workers.dev/invite?utm_source=community&utm_medium=social&utm_campaign=xmas_party |
| 카카오톡 | https://merry-village.merry-village.workers.dev/invite?utm_source=kakaotalk&utm_medium=message&utm_campaign=xmas_party |
| 바이브차트 | https://merry-village.merry-village.workers.dev/?utm_source=vibechart&utm_medium=referral&utm_campaign=xmas_party |
| 바이브코드 | https://merry-village.merry-village.workers.dev/?utm_source=vibecode&utm_medium=referral&utm_campaign=xmas_party |

게임의 공유 링크와 초대장의 링크 복사에는 `utm_source=friend&utm_medium=invite`가 자동으로 붙는다.

## 기록하는 행동

| 이벤트 | 뜻 |
| --- | --- |
| page_view | 페이지를 열었다 (자동) |
| invite_envelope_open | 초대장 페이지에서 봉투를 열었다 |
| invite_enter_click | 초대장 페이지에서 입장하기를 눌렀다 |
| invitation_open | 게임 첫 화면에서 초대장 열기를 눌렀다 |
| cake_decorate_start | 케이크 꾸미기를 시작했다 |
| party_enter | 파티에 실제로 들어갔다 |
| candle_send / heart_send / slice_send | 초, 하트, 한 조각을 실제로 건넸다 |
| chat_send | 채팅(말풍선)을 보냈다. 직접 입력과 빠른 문구 버튼 모두. 내용은 보내지 않는다 |
| photo_complete | 기념사진이 생겼다 |
| club_visit | 2층 클럽에 갔다 |
| dance_click / music_change | 춤을 골랐다(dance 값은 춤 번호) / 음악을 바꿨다 |
| house_tour_select | 가고 싶은 곳을 골랐다 (spot 값) |
| invite_open / invite_link_copy / invite_card_create | 공유 창 열기 / 링크 복사 / 초대장 이미지 만들기 |
| card_download | 카드 저장을 눌렀다 |
| train_ride | 트리 기차에 실제로 올라탔다 |
| guestbook_open / guestbook_write | 방명록 열기 / 방명록 붙이기 |
| tower_enter / tower_top | 왁뿌 타워에 들어갔다 / 정상에 도착했다 |
| tower_time | 타워에 머문 시간. tower_seconds(초)를 나눠 보내니 **모두 더해서** 본다. 다른 앱·탭을 보는 동안은 뺀다 |
| party_leave | 처음 화면으로 나갔다 |

## GA4에 등록할 것 (관리 > 맞춤 정의)

등록한 뒤의 데이터부터 보고서에 나온다.

| 종류 | 이름 | 이벤트 매개변수 | 범위·단위 |
| --- | --- | --- | --- |
| 맞춤 측정기준 | 가고 싶은 곳 | `spot` | 이벤트 |
| 맞춤 측정기준 | 춤 번호 | `dance` | 이벤트 |
| 맞춤 측정항목 | 타워 체류 시간 | `tower_seconds` | 이벤트, 단위 초 |

- 기능별 사용률 = 그 이벤트의 총 사용자 ÷ `party_enter`의 총 사용자
- 타워 평균 체류 시간 = `tower_seconds` 합계 ÷ `tower_enter` 이벤트 수

## 동시 접속자와 떠난 장소 (GA4가 아니라 우리 서버)

https://merry-village.merry-village.workers.dev/stats (엑셀용: `/stats.csv`). 비밀번호가 없어 주소를 아는 사람은 볼 수 있다. 숫자만 있고 닉네임·채팅은 없다.

- 동시 접속자: 게임 페이지를 열어 둔 사람 수(초대장만 본 사람은 제외)의 시간별 최댓값. 모든 방을 더하고, 한 사람이 창을 여러 개 열어도 한 명으로 센다.
- 떠난 장소: 연결이 끊길 때 마지막으로 있던 곳. 같은 창이 다시 연결되면 떠난 기록을 지운다. 90일 동안 보관한다.
- `?room=gatest`로 시작하는 방은 시험용이라 이 통계에서 뺀다 (GA4에는 기록된다).
- 촛대리 상점은 2026-12-23에 없앴다. 그 전에 기록된 "촛대리 상점" 이탈만 통계에 남아 있을 수 있다.
- 코드: `cloudflare/src/stats.js`, `worker.js`의 "접속 통계" 부분

## 확인하는 법

주소에 `ga_debug=1`을 붙여 열고(예: `/invite?ga_debug=1`) GA4 관리 > DebugView 또는 보고서 > 실시간을 본다.
게임의 버튼 이름(`data-do`)이나 안내 문구("하트를 보냈어!" 등)를 바꾸면 `ga4-snippet.html`도 함께 고친다.

## 상점이 있던 버전 (보관용)

https://merry-village-shop.merry-village.workers.dev (초대장은 `/invite`)

- 촛대리 상점을 없애기 직전(커밋 `99a4ac6`)의 게임이다. 접속자·방명록은 본 게임과 따로이고, GA4로는 보내지 않는다.
- 다시 올리려면 그 커밋에서 빌드한 뒤 `wrangler.jsonc`의 name을 `merry-village-shop`으로 바꿔 배포한다. GA4 코드가 기록하지 않게 막는 것도 잊지 않는다.
