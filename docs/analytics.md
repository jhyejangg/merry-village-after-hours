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
| party_leave | 처음 화면으로 나갔다 |

## 확인하는 법

주소에 `ga_debug=1`을 붙여 열고(예: `/invite?ga_debug=1`) GA4 관리 > DebugView 또는 보고서 > 실시간을 본다.
게임의 버튼 이름(`data-do`)이나 안내 문구("하트를 보냈어!" 등)를 바꾸면 `ga4-snippet.html`도 함께 고친다.
