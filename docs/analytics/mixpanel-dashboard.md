# Mixpanel 대시보드 구성 가이드

Run-Smart에서 수집 중인 이벤트를 한눈에 보기 위한 Mixpanel 보드(Board) 구성 방법입니다.
Mixpanel 화면에서 직접 만들며, 별도 코드 변경은 필요하지 않습니다.

- 보드 이름: **Run-Smart**
- 구성(2026-10-12 UT 개편): 핵심 퍼널 / 결정까지 걸린 시간 / 체감 피드백 / 재방문 리텐션 / 온보딩 전환
- 가설: 유저는 러닝을 할지 말지와 어떻게 입을지 한눈에 파악하고, 앱에 만족하며, 재방문한다.
- 운영 도메인: `runners-fit.vercel.app`
- 요금제: 무료 플랜 (저장 리포트 **사용자당 5개** 제한, 아래 "2. 현재 보드 구성" 참고)

> 이벤트는 Amplitude와 Mixpanel 양쪽으로 전송됩니다. 이 문서는 Mixpanel 기준입니다.

---

## 1. 이벤트 사전

코드 기준 위치는 `src/lib/analytics.ts`(`ANALYTICS_EVENTS`)와 `src/constants/analytics.ts`(`CTA_IDS`)입니다.

| 이벤트 | 발생 시점 | 속성 |
|---|---|---|
| `[Auto] Page View` (`$mp_web_page_view`) | 페이지 경로가 바뀔 때 (자동 수집) | Mixpanel 기본 속성 (`$current_url` 등) |
| `cta_clicked` | 핵심 버튼 클릭 | `cta`: `onboarding_start` / `location_allow` / `location_settings` / `settings_save` / `hour_reminder` (`location_allow`는 아래 주석, `hour_reminder`는 10장 참고). `hour_reminder`에는 `activity`, `hour`(선택한 시각 0~23), `score`, `isTomorrow`가 함께 붙음 (2026-10-22 추가) |
| `push_permission_result` | 알림 버튼을 눌러 권한·환경을 확인했을 때 (2026-12-10 추가) | `result`: `granted`(허용) / `denied`(거부) / `failed`(구독 실패) / `needs_install`(iPhone 브라우저 탭) / `in_app`(인앱 브라우저) / `unsupported`(미지원 브라우저) |
| `reminder_scheduled` | 알림 예약이 서버에 저장됐을 때 | `activity`, `hour`, `score`, `isTomorrow`, `leadMinutes`(30) |
| `push_opened` | 푸시 알림을 눌러 앱이 열렸을 때 (주소의 `source=push`) | `hour`(알림이 가리킨 시각) |
| `onboarding_completed` | 온보딩 완료 | `activityCount`, `timeSlotCount`, `constraintCount`, `useCurrentLocation` |
| `settings_saved` | 설정 저장 성공 | `coldLevel`, `heatLevel`, `activityCount`, `timeSlotCount`, `constraintCount`, `useCurrentLocation` |
| `decision_made` | 가기 선택 (홈의 '안 가기' 버튼 제거 후 `skip`은 새로 발생하지 않고 Mixpanel의 과거 데이터에만 남음) | `decision`(`go`), `activity`, `score`, `isChange`(오늘 같은 활동으로 이미 결정한 적이 있으면 `true`), `timeToDecisionMs`(결과 화면이 준비된 뒤 결정까지 걸린 시간(ms). 재결정(`isChange=true`)에는 붙지 않으며 2026-10-12 추가) |
| `decision_cancelled` | 출발 토스트의 '실행 취소' 또는 홈의 '출발 취소'로 오늘 결정을 취소 | `decision`(취소한 결정), `activity` |
| `activity_ended` | 홈의 타이머 버튼을 누르고 종료 확인 팝업에서 '종료하기'를 눌러 활동을 종료 | `activity`, `durationSec`(활동 시간, 초) |
| `activity_end_dismissed` | 종료 확인 팝업에서 '계속하기'(또는 ESC·바깥 탭)로 종료를 취소 | `activity` |
| `run_score_viewed` | 활동·점수가 바뀌어 결과가 보일 때 | `activity`, `score`, `warningLevel`, `condition` |
| `activity_changed` | 활동 칩 변경 | `from`, `to` |
| `feedback_submitted` | 운동 후 체감 피드백 제출 | `feedback`(`cold`/`good`/`hot`), `activity`, `feelsLike`, `source`(`sheet`: 종료 직후 바텀 시트 / `card`: 홈 상단 카드 / `history`: 기록 화면에서 직접 남김, 시트 도입 이후 추가) |
| `feedback_sheet_dismissed` | 종료 직후 피드백 바텀 시트를 답하지 않고 닫음 (이후 앱 재방문 시 상단 카드가 다시 묻는다) | `activity` |
| `history_opened` | 기록 화면 진입 | - |
| `history_entry_viewed` | 기록 항목 열람 | `daysAgo`, `decision`, `activity` |
| `outfit_viewed` | 복장 패널이 50% 이상 1초 이상 화면에 보였을 때 (마운트당 1회, 2026-10-12 추가) | `source`(`home`/`history`), `activity`, `itemCount` |
| `hourly_forecast_scrolled` | 시간대별 예보 스크롤 | `maxHour` |
| `app_review_shown` | 재방문 시 앱 만족도 팝업이 열렸을 때 | `entryCount`(출발 기록 수) |
| `app_review_submitted` | 별점(과 메시지)을 제출해 저장에 성공했을 때 | `rating`(1~5), `hasMessage`(메시지 작성 여부), `entryCount`. **메시지 본문은 분석 도구로 보내지 않음** |
| `app_review_dismissed` | 팝업을 응답 없이 닫았을 때 | `dismissCount`(누적 닫은 횟수) |
| `data_load_failed` | 날씨·가이드 로딩 실패 | `reason` 등 |
| `section_viewed` | 개선 요소가 50% 이상 1초 이상 화면에 보였을 때 (마운트당 1회, 2026-10-23 추가) | `section`: `best_time`(베스트 시간 카드) / `ai_guide`(홈 AI 가이드 문단, 불러오기에 성공했을 때만) / `score_reason`(점수 카드의 감점 이유 줄) / `score_delta`(선택한 시각의 점수 차이 줄) / `outfit_reason`(복장 근거 줄) / `distance_hint`(기록의 거리 추가 안내 배너) / `hour_reminder`("N시 러닝 알림 받기" 버튼, 아직 누르지 않은 상태에서만. `cta_clicked`(`cta=hour_reminder`)의 분모). `screen`: `home` / `history`. `ai_guide`에는 `activity`도 붙음 |
| `theme_changed` | 설정에서 테마 칩을 눌러 미리보기를 바꿀 때 (2026-10-23 추가) | `theme`(`system`/`light`/`dark`), `screen`(`settings`) |
| `theme_saved` | 설정 저장 때 확정되는 테마 (2026-10-23 추가) | `theme`, `changed`(이번 저장에서 테마를 바꿨는지) |
| `constraint_toggled` | 제약사항 체크박스를 눌렀을 때 (2026-10-23 추가) | `constraint`, `checked`(토글 후 상태), `screen`(`onboarding`/`settings`) |
| `time_slot_toggled` | 활동 시간대 칩을 눌렀을 때 (2026-10-23 추가) | `slot`, `checked`(토글 후 상태), `screen`(`onboarding`/`settings`) |
| `feedback_sheet_opened` | 종료 직후 피드백 바텀 시트가 열렸을 때. `feedback_submitted`(`source=sheet`)·`feedback_sheet_dismissed`·`feedback_skipped`의 분모 (2026-10-23 추가) | `activity` |
| `onboarding_step_viewed` | 온보딩 단계가 보일 때 (2026-10-23 추가) | `step`(`activity`/`offset`/`constraint`/`location`), `stepIndex`(0부터), `direction`(`forward`/`back`) |
| `onboarding_step_completed` | 온보딩에서 [다음]/[시작하기]로 단계를 마칠 때 (2026-10-23 추가) | `step`, `stepIndex`, `durationSec`(그 단계에 머문 시간) |
| `activity_disabled_clicked` | 준비 중인 활동 칩을 눌렀을 때 | `activity`, `screen`(`home`/`settings`/`onboarding`) |
| `score_reason_sheet_opened` | 점수 카드의 "왜 이 점수예요?"로 근거 시트를 열었을 때 | `activity`, `score`, `topFactor` |
| `tab_clicked` | 하단 탭을 눌렀을 때 | `tab` |
| `history_recommendation_opened` | 기록에서 그날의 AI 가이드·복장을 펼쳤을 때 | `activity`, `daysAgo` |
| `history_entry_edited` | 기록 ⋮ 메뉴에서 거리·복장을 고쳐 저장했을 때 | `activity`, `hasDistance`, `hasActualOutfit` |
| `history_entry_deleted` | 기록 ⋮ 메뉴에서 기록을 지웠을 때 | `activity`, `daysAgo` |
| `feedback_skipped` | 피드백 시트·카드에서 '저장 안 할래요'로 기록을 지웠을 때 | `activity`, `source` |

> 2차 UT(`appVersion=1.1`)의 개선 확인용 이벤트는 위 `section_viewed`~`onboarding_step_completed` 8종입니다. 노출(`section_viewed`)은 클릭이 없는 요소의 분모로 쓰고, 사용률은 기존 이벤트와 비교합니다. 예: `score_reason` 노출 대비 `score_reason_sheet_opened`, `feedback_sheet_opened` 대비 `feedback_submitted`(`source=sheet`). 베스트 시간 카드와 거리 안내 배너는 누르는 UI가 아니라 클릭 이벤트가 없습니다.

속성 이름은 camelCase이며, 위치·좌표 같은 개인정보는 수집하지 않습니다.
`useCurrentLocation`은 "현재 위치로 날씨 보기" 선호(true/false)일 뿐 좌표가 아닙니다.

### UT 참가자 코드 (`participantId`)

UT 참가자별로 이벤트를 구분하기 위해, URL에 참가자 코드를 붙여 접속하게 합니다.

```
https://runners-fit.vercel.app/?pid=P01
```

- 코드는 Mixpanel에서는 **모든 이벤트의 `participantId` 속성**(super property)으로,
  Amplitude에서는 **사용자 속성 `participantId`** 로 저장됩니다. 사용자 ID는 바꾸지 않습니다.
- 한 번 접속하면 브라우저에 저장되어, 이후 `?pid=` 없이 들어와도 같은 코드로 기록됩니다.
  다른 코드로 접속하면 새 코드로 덮어씁니다.
- 영문·숫자·`-`·`_`, 최대 32자만 허용합니다. 이름·이메일 같은 개인정보는 코드로 쓰지 마세요.
  (`P01`, `ut-02` 형태 권장. 허용 형식이 아니면 무시됩니다.)
- 참가자별로 보려면 Mixpanel은 `participantId`로 Breakdown/Filter,
  Amplitude는 User Lookup 또는 `participantId`로 세그먼트를 만듭니다.
- 참가자 코드와 실제 사람의 대응표는 이 저장소 밖(UT 운영 문서)에서 별도로 관리하세요.
- 2026-10-12 이후 발생한 이벤트부터 붙습니다.

### 유입 채널 속성 (`utmSource`, `utmMedium`, `utmCampaign`)

SNS 게시글 링크의 `utm` 파라미터로 어느 채널에서 왔는지 구분합니다.

```
https://runners-fit.vercel.app/?utm_source=threads&utm_campaign=ut1
https://runners-fit.vercel.app/?utm_source=x&utm_campaign=ut1
https://runners-fit.vercel.app/?utm_source=instagram&utm_campaign=ut1
```

- **첫 접속의 값만 유지**합니다 (first-touch). 이후 다른 링크로 들어와도 처음 채널이 남습니다.
  Mixpanel은 모든 이벤트의 속성, Amplitude는 사용자 속성(`setOnce`)으로 저장됩니다.
- SDK 자동 수집(`utm_source` 등)은 신규 사용자가 `/onboarding`으로 리다이렉트되면서 쿼리가 사라지면
  Amplitude에서 놓치는 것이 확인되어, 초기화 시점에 직접 읽어 따로 저장합니다.
  마지막 방문 기준 값은 기존 `utm_source` 속성(Mixpanel)을 보세요.
- 영문·숫자·`-`·`_`·`.`, 최대 64자만 허용하며 그 외 값은 무시됩니다.
- 채널 값은 소문자로 통일하세요 (`x`, `threads`, `instagram`, `kakao`, `community`).
- 2026-10-12 이후 발생한 이벤트부터 붙습니다.

### 분석 데이터 버전 (`appVersion`)

1차 UT와 2차 UT 데이터를 나눠 보기 위한 속성입니다. 이벤트 이름과 기존 속성은 바꾸지 않았습니다.

| 값 | 의미 |
|---|---|
| (속성 없음) | 1차 UT 이전·기간의 이벤트 (`1.0`에 해당) |
| `1.1` | 2차 UT 준비 배포(2026-10-22 이후) 이벤트 |

- Mixpanel에서는 모든 이벤트의 속성, Amplitude에서는 사용자 속성(`gp:appVersion`)으로 저장됩니다.
- 2차만 보려면 `appVersion` **is** `1.1`, 1차를 보려면 `appVersion` **is not set**(또는 기간)으로 거릅니다.
- 이 속성이 배포되기 전의 이벤트에는 값이 없고, 나중에 채울 수 없습니다.
- 값은 배포마다 바뀌지 않습니다. 비교 기준이 달라지는 개선을 낼 때만 `ANALYTICS_APP_VERSION`(`src/constants/analytics.ts`)을 올립니다.

### 접속 호스트 속성 (`hostname`)

개발(`localhost`)·미리보기·운영 트래픽을 구분하기 위한 속성입니다.
Amplitude는 이벤트에 접속 도메인이 따로 없어, 이 속성이 없으면 개발 중 접속을 걸러낼 수 없습니다.

| 값 | 의미 |
|---|---|
| `runners-fit.vercel.app` | 운영 |
| `localhost` | 로컬 개발·테스트 |
| 그 외 `*.vercel.app` | 미리보기(Preview) 배포 |

- Mixpanel에서는 모든 이벤트의 속성, Amplitude에서는 사용자 속성으로 저장됩니다.
  (Mixpanel에는 자동 속성 `current_domain`, `$current_url`도 있어 기존 방식으로도 구분할 수 있습니다.)
- **운영 데이터만 보려면** `hostname` **is** `runners-fit.vercel.app` 필터를 겁니다.
  개발 접속만 빼려면 `hostname` **is not** `localhost`를 걸되, 이 속성이 붙기 전의 이벤트는 값이 없어 포함됩니다.
- 이 속성이 배포된 이후의 이벤트부터 붙습니다.

### 인앱 브라우저 속성 (`isInAppBrowser`, `inAppBrowserName`)

SNS·메신저 앱 안의 웹뷰로 열린 접속을 구분하기 위한 속성입니다.
인앱 브라우저는 일반 브라우저와 저장소가 분리되어 있어 같은 사람이 매번 새 사용자로 잡힐 수 있고,
그만큼 **재방문율이 실제보다 낮게** 나옵니다. 재방문 지표는 인앱 접속을 분리해서 보세요.

| 속성 | 값 | 설명 |
|---|---|---|
| `isInAppBrowser` | `true` / `false` | 앱 안의 웹뷰로 열렸는지 |
| `inAppBrowserName` | `instagram`, `threads`, `x`, `facebook`, `kakaotalk`, `naver`, `line`, `band`, `daum`, `tiktok`, `webview`, `none` | 앱 이름. 앱을 특정하지 못한 웹뷰는 `webview`, 일반 브라우저는 `none` |

- Mixpanel에서는 모든 이벤트의 속성(super property), Amplitude에서는 사용자 속성으로 저장됩니다.
- User-Agent 기반 판별이라 앱 업데이트로 달라질 수 있습니다. 분석용 세그먼트로만 쓰세요.
- **X(트위터)의 iOS 인앱 브라우저는 일반 Safari와 User-Agent가 같아 구분되지 않을 수 있습니다.**
  채널 구분은 링크의 `utm_source`(예: `x`, `threads`)를 기준으로 하고, 이 속성은 보조로 쓰세요.
- 새 사용자의 첫 `[Auto] Page View`부터 붙습니다. (2026-10-12 이후)
- 재방문율 비교 예: `isInAppBrowser`가 `false`인 사용자만 Retention, 또는 `inAppBrowserName`별 Breakdown.

#### 페이지뷰 수집 방식 변경 (2026-10-12)

Mixpanel 자동 페이지뷰 수집은 초기화 시점에 발생해 사용자 속성이 빠지므로 끄고,
속성을 등록한 뒤 경로(pathname)가 바뀔 때마다 앱이 직접 `$mp_web_page_view`를 기록합니다.
이벤트 이름과 표시명(`[Auto] Page View`)은 그대로입니다. 쿼리·해시만 바뀐 경우는 기록하지 않습니다.
온보딩을 마치지 않은 신규 사용자는 `/` → `/onboarding` 리다이렉트로 페이지뷰가 2건 기록됩니다.

### `location_allow` 발생 시점 변경 (2026-10-11 배포)

| 시기 | 발생 시점 |
|---|---|
| 변경 전 | 온보딩의 [위치 허용하기] 버튼 클릭 |
| 변경 후 | 온보딩 [시작하기]를 눌렀을 때 현재 위치 사용이 켜져 있을 때, 또는 설정에서 현재 위치 사용을 OFF → ON으로 바꿀 때 |

배포 전후 수치를 직접 비교하지 마세요. 의미가 달라졌습니다.

---

## 2. 보드 구성 (UT용, 2026-10-12 개편)

가설 "한눈에 파악 → 만족 → 재방문"을 검증하도록 5개 리포트를 구성합니다.
무료 플랜의 저장 한도(5개)에 맞춘 구성이며, 아래 "공통 필터"를 모든 리포트에 적용합니다.

### 성공 기준 (최소 표본: 신규 방문자 30명, 피드백 20건. 미만이면 판단 보류)

| # | 기준 | 확인 리포트 |
|---|---|---|
| 1 | 첫 세션 결정 도달 ≥ 70% | 리포트 1 |
| 2 | 결정 전 옷차림 확인 ≥ 70% | 리포트 1 |
| 3 | 체감 피드백 `good` ≥ 60% | 리포트 3 |
| 4 | 첫 결정 후 7일 내 재방문 ≥ 20% | 리포트 4 |

성공 기준은 **합계**로 판단하고, 채널별 비교는 참고용입니다. 표본이 작아 채널별로 나누면 판단 보류가 됩니다.

### 공통 필터 (모든 리포트)

| 필터 | 이유 |
|---|---|
| `utmCampaign` **is not** `ut0` | 게시 전 테스트 접속 제외 |
| `participantId` **is not** `P00` | 테스트 참가자 제외 |
| `hostname` **is** `runners-fit.vercel.app` | 로컬·Preview·호스트 속성이 없던 시기의 개발 데이터 제외 |
| 기간: `2026-10-13` 이후 | 이 프로젝트 시간대는 한국 시간이 아니고 하루가 한국 시간 오후 4시에 시작하므로, 오후 4시 이후에 게시해야 `Oct 13`으로 집계됨 |

호스트 필터가 게시 전 데이터를 대부분 제외하며, 남는 것은 `ut0` 없이 운영에 접속한 소수 이벤트입니다.

### 리포트 5개

| # | 리포트 | 유형 | 설정 |
|---|---|---|---|
| 1 | 핵심 퍼널 | Funnels | 1단계 `run_score_viewed` → 2단계 `outfit_viewed` → 3단계 `decision_made`, 전환 창 1일, 집계 Uniques |
| 2 | 결정까지 걸린 시간 | Insights | 이벤트 `decision_made`, 필터 `isChange` is `false`, 지표 **Median of** `timeToDecisionMs`, 차트 Line (일 단위) |
| 3 | 체감 피드백 분포 | Insights | 이벤트 `feedback_submitted`, 지표 **Total Events**, Breakdown `feedback`, 차트 Bar |
| 4 | 재방문 리텐션 | Retention | 시작·복귀 이벤트 모두 `decision_made`, 일(Day) 단위 (7일 내 재방문 기준) |
| 5 | 온보딩 전환 | Funnels | 1단계 `[Auto] Page View` → 2단계 `cta_clicked`(`cta` is `onboarding_start`) → 3단계 `onboarding_completed`, 전환 창 1일 |

리포트 설명:

- **1. 핵심 퍼널**: "한눈에 파악"의 핵심. 결과를 본 사용자 중 옷차림을 확인하고 결정까지 간 비율입니다.
  오래 걸리거나 중간에서 이탈하면 홈 정보 위계를 의심합니다.
- **2. 결정까지 걸린 시간**: 짧을수록 한눈에 파악했다는 신호입니다. 평균보다 **중앙값**을 봅니다.
  앱을 백그라운드로 두었다가 돌아온 경우 값이 매우 크게 나옵니다. 재결정(`isChange=true`)은 값이 붙지 않습니다.
- **3. 체감 피드백**: `good` 비율이 성공 기준 3번입니다. `cold`/`hot` 쏠림은 옷차림 추천 보정이 필요하다는 신호입니다.
- **4. 재방문 리텐션**: 인앱 브라우저(인스타그램·카카오톡 등)는 저장소가 분리되어 같은 사람이 새 사용자로 잡혀 낮게 나올 수 있습니다.
  `isInAppBrowser`로 분리해서 비교하세요.
- **5. 온보딩 전환**: SNS 유입의 첫 관문입니다. `isInAppBrowser`·`utmSource`로 Breakdown 하면 채널·환경별 이탈을 볼 수 있습니다.

### 이전 보드에서 내린 리포트

| 이전 리포트 | 내린 이유 |
|---|---|
| 일별 방문자 | UT에서는 규모보다 전환·재방문이 핵심. 필요하면 3장의 일회성 조회로 확인 |
| 가기 / 안 가기 비율 | 홈의 '안 가기' 제거로 새 `skip`이 없어 의미가 없음 |
| 추위·더위 민감도 분포 | 가설 검증과 직접 관련이 없음. 필요하면 3장에서 일회성 조회 |

한계:
- 온보딩 중간 단계(다음 버튼)는 이벤트가 없어 단계별 이탈은 볼 수 없습니다.
  필요하면 단계 이벤트(`onboarding_step_viewed` 등) 추가를 별도로 진행합니다.
- 민감도는 1~5단계(3이 보통)입니다. 숫자 속성이라 Breakdown 시 구간으로 묶이면
  **Group by → Individual values**(개별 값)로 바꿔 보세요.

### 보드 새로 만들기

1. Mixpanel 왼쪽 위 **Create New → Board**를 선택합니다.
2. 이름을 `Run-Smart`로 정합니다.
3. 위 표의 리포트를 하나씩 만들어 보드에 추가합니다. (리포트 화면 오른쪽 위 **Save**에서 보드 선택)
4. 기존 리포트(일별 방문자, 가기/안 가기, 추위·더위)는 저장 한도 확보를 위해 삭제하거나 새 보드로 옮깁니다.
5. 보드 상단 **Filter**에 공통 필터를 적용합니다.

---

## 3. 저장 한도를 넘는 추가 분석

무료 플랜은 저장 리포트가 5개까지입니다. 아래 분석은 저장하지 않고 **Insights 등에서 일회성으로 조회**하세요.
(저장하려면 기존 리포트를 지우거나 요금제를 올려야 합니다.)

| 분석 | 유형 | 설정 |
|---|---|---|
| 채널별 사용자 | Insights | 이벤트 `run_score_viewed`, 지표 **Uniques**, Breakdown `utmSource`, 차트 Bar |
| 인앱 vs 일반 브라우저 | Insights | 이벤트 `run_score_viewed`, 지표 **Uniques**, Breakdown `inAppBrowserName` |
| 옷차림 확인률 | Insights (Formula) | `A = outfit_viewed`(필터 `source` is `home`) Uniques, `B = run_score_viewed` Uniques, 수식 `A / B` |
| 결정 취소 비율 | Insights (Formula) | `A = decision_cancelled`, `B = decision_made`, 수식 `A / B` |
| 탐색 행동 | Insights | 이벤트 `activity_changed`, `hourly_forecast_scrolled`, 지표 **Average per user** |
| 데이터 로딩 실패율 | Insights (Formula) | `A = data_load_failed`, `B = run_score_viewed`, 수식 `A / B` |
| 주간 결정 횟수 | Insights | 이벤트 `decision_made`, 지표 **Frequency per user**, 주 단위 |
| 활동별·점수 구간별 결정 | Insights | `decision_made`, Breakdown `activity` 또는 `score`(숫자 구간) |
| 앱 만족도 응답률 | Funnels | `app_review_shown` → `app_review_submitted`, 전환 창 1일 (제출 이벤트는 첫 수신 후 목록에 나타남) |
| 별점 분포 | Insights | `app_review_submitted`, **Total Events**, Breakdown `rating`, 차트 Bar |
| 평균 별점 | Insights | `app_review_submitted`, 지표 **Average of** `rating`, 차트 Line (주 단위 권장) |
| 메시지 작성 비율 | Insights | `app_review_submitted`, **Total Events**, Breakdown `hasMessage`, 차트 Pie |
| 저점수(1~3점) 비율 | Insights (Formula) | `A = app_review_submitted`(필터 `rating` ≤ 3), `B = app_review_submitted`, 수식 `A / B` |
| 팝업 닫기 비율 | Insights (Formula) | `A = app_review_dismissed`, `B = app_review_shown`, 수식 `A / B` |
| 페이지별 조회수 | Insights | `[Auto] Page View`, **Total Events**, Breakdown `$current_url`, 차트 Bar |
| 민감도 분포 | Insights | `settings_saved`, **Total Events**, Breakdown `coldLevel` 또는 `heatLevel` |
| 참가자 개별 흐름 | Insights | 필터 `participantId` is `P01`, 이벤트 전체 |
| 알림 수요 클릭률 | Insights (Formula) | `A = cta_clicked`(필터 `cta` is `hour_reminder`) Uniques, `B = run_score_viewed` Uniques, 수식 `A / B` (10장 참고) |
| 알림 수요 시간대·점수 | Insights | `cta_clicked`(필터 `cta` is `hour_reminder`), **Total Events**, Breakdown `hour` 또는 `score`(숫자 구간) |

---

## 4. 배치 권장 순서

위에서 아래로 읽는 흐름이 되도록 배치합니다.

1. 온보딩 전환 (유입 → 활성화)
2. 핵심 퍼널 (한눈에 파악)
3. 결정까지 걸린 시간 (한눈에 파악의 속도)
4. 체감 피드백 분포 (만족)
5. 재방문 리텐션 (재방문)

---

## 5. 운영 데이터만 보기

Preview 배포에서 발생한 이벤트도 같은 프로젝트에 쌓입니다. 운영 데이터만 보려면
보드 상단 **Filter**에서 `$current_url`이 `runners-fit.vercel.app`을 **포함(contains)** 하도록 설정하세요.

주의:
- `$current_url`은 Mixpanel 브라우저 SDK가 모든 이벤트에 붙이는 기본 속성입니다.
  필터 후 일부 리포트의 데이터가 사라지면 그 리포트는 보드 필터 대신 리포트 개별 설정으로 확인하세요.
- 수집은 배포 이후부터 시작됩니다. 그 이전 데이터는 없습니다.

### `isChange` 필터 (가기 / 안 가기)

가기 → 취소 → 안 가기처럼 하루에 결정을 바꿔도 이벤트는 누른 횟수만큼 쌓입니다.
하루 **최초 결정**만 집계하려면 `decision_made`에 필터 `isChange` is `false`를 겁니다.
바꾼 결정만 보려면 값을 `true`로 바꿉니다.

- `isChange`는 배포 이후 발생한 이벤트부터 붙습니다. 이전 이벤트는 필터에서 제외됩니다.
- 이력은 기기·브라우저 단위(`localStorage`)로 관리되어, 다른 기기에서는 각각 첫 결정으로 기록됩니다.

---

## 6. 자주 겪는 문제

| 증상 | 원인 | 해결 |
|---|---|---|
| 이벤트 선택 목록에 `All Events`만 보임, Lexicon에 우리 이벤트가 없음 | 새 이벤트가 카탈로그(Lexicon)에 올라오는 데 시간이 걸림 (데이터 수집은 정상) | 이벤트 이름을 직접 입력해 지정. Events 화면(실시간 목록)에서 수신 확인 |
| 리포트에서 `Page View`를 찾았는데 데이터가 없음 | 페이지뷰의 실제 이름은 `$mp_web_page_view`(표시명 `[Auto] Page View`) | 표시명 `[Auto] Page View`를 선택하거나 `$mp_web_page_view`를 직접 입력 |
| 보드 위젯이 "데이터 없음"인데 편집 화면에서는 보임 | 저장된 쿼리가 아직 갱신되지 않음 | 위젯을 열어 **Save**로 덮어쓰기, 보드에서 기간 `30D` 선택 후 새로고침 |
| Insights 지표에 `isChange`를 넣었더니 조건 선택이 안 나옴 | `isChange`를 지표(Metric)에 넣음 | Metric이 아니라 **Filter**의 `+`로 추가 |
| 필터의 속성 이름이 `is`로 표시됨 | 조건 이름을 속성 칸에 잘못 선택 | 속성을 `cta`처럼 올바른 속성으로 다시 선택 |
| 저장 시 "Saved Report Limit" 안내 | 무료 플랜 5개 한도 도달 | **Continue With Free Plan**을 선택하고 쓰지 않는 리포트·보드를 삭제 |
| `location_allow` 수치가 배포 전후로 크게 달라 보임 | 2026-10-11부터 발생 시점이 바뀜 ([위치 허용하기] 클릭 → [시작하기]/설정 ON 전환) | 배포일 이후 데이터만 비교하고, 이전 수치와 직접 비교하지 않기 |
| `onboarding_completed`에 `useCurrentLocation`이 없는 이벤트가 보임 | 속성은 2026-10-11 배포 이후 이벤트부터 붙음 | 기간을 배포일 이후로 좁혀 확인 |
| `onboarding_completed`에 `timeSlotCount`, `settings_saved`에 `useCurrentLocation`이 없는 이벤트가 보임 | 두 속성은 2026-10-20 배포 이후 이벤트부터 붙음 | 기간을 배포일 이후로 좁혀 확인 |
| Mixpanel Agent가 만든 보드의 위젯이 비어 있음 | 에이전트 초안의 쿼리가 완성되지 않음 | Events 또는 Insights에서 직접 만들어 보드에 추가 |

---

## 7. 공유와 구독

- **공유**: 보드 오른쪽 위 **Share**에서 링크를 복사하거나 프로젝트 멤버를 초대합니다.
- **정기 확인**: 보드 오른쪽 위 **Subscribe**에서 이메일 구독을 설정할 수 있습니다.

메뉴 이름은 Mixpanel 버전에 따라 다를 수 있습니다.

---

## 8. 검증 체크리스트

- [ ] 보드 필터에 `utmCampaign` ≠ `ut0`, `participantId` ≠ `P00`, `hostname` = `runners-fit.vercel.app`, 기간(`2026-10-13` 이후)이 적용되어 있는지
- [ ] 핵심 퍼널 1단계(`run_score_viewed`) 사용자 수가 Events 화면의 같은 이벤트 흐름과 맞는지
- [ ] `timeToDecisionMs`가 숫자로 들어오고, `isChange` is `false` 필터에서만 값이 있는지
- [ ] `feedback_submitted`의 `feedback` 값이 `cold`/`good`/`hot` 안에 있는지
- [ ] 운영 도메인 필터 적용 시 데이터가 사라지지 않는지
- [ ] 채널·인앱 비교를 할 때 표본이 최소 기준(신규 30명, 피드백 20건) 이상인지

---

## 9. 앱 만족도 팝업 (별점·메시지)

재방문한 사용자에게 별점(1~5)과 선택 메시지(최대 200자)를 묻는 팝업입니다. 성공 기준의 "만족" 가설을 직접 확인하는 데이터입니다.

| 항목 | 내용 |
|---|---|
| 노출 대상 | 이전 세션이 있던 재방문(마지막 활동 후 30분 이상) + 출발 기록 1건 이상 |
| 노출 시점 | 화면 진입 약 3초 뒤. 토스트·체감 피드백 카드가 떠 있으면 그 뒤 |
| 닫기 | "다음에 할게요" → 7일 쿨다운, 최대 2회 |
| 분석 이벤트 | `app_review_shown` / `app_review_submitted` / `app_review_dismissed` (1장 참고) |
| 저장 | Supabase `app_reviews` 테이블 (별점, 메시지, 출발 기록 수, 익명 사용자 ID) |

### 어디서 무엇을 보나

| 보고 싶은 것 | 위치 |
|---|---|
| 별점 분포, 평균, 응답률, 팝업 닫기 비율 | Mixpanel / Amplitude (3장의 일회성 조회) |
| 메시지 본문, 저점수 사유 | **Supabase** (`docs/analytics/app-review-queries.md`의 조회 쿼리) |

### 해석 주의

- **생존자 편향**: 재방문자만 묻기 때문에 첫 방문에서 떠난 사용자의 불만은 포함되지 않습니다. 별점은 "남은 사용자의 만족"으로 읽습니다.
- **낮은 응답률**: 닫을 수 있어 표본이 작을 수 있습니다. 평균보다 분포와 메시지를 중심으로 보고, 최소 20건 이상일 때 판단합니다.
- **인앱 브라우저**: 저장소가 분리되면 재방문으로 인식되지 않아 팝업이 안 뜰 수 있습니다. `inAppBrowserName`별로 응답률을 비교하세요.
- **메시지 개인정보**: 자유 입력이라 연락처 등이 적힐 수 있습니다. 외부로 공유할 때는 마스킹하세요.

---

## 10. 시간대 러닝 알림 수요 확인 (2026-10-22 배포)

홈의 시간대 차트에서 막대를 고르면 상세 타일 아래에 "○○ 러닝 알림 받기" 버튼이 뜹니다.
처음에는 알림 없이 수요만 재는 버튼이었고(2026-10-22), 2026-12-10 판정(아래 "판정 기록") 뒤 **실제 웹 푸시 알림 예약 버튼**으로 바뀌었습니다.
버튼을 누르면 선택한 시각 30분 전에 푸시 알림이 오도록 예약합니다. 설치·권한 상황에 따라 안내 문구가 나옵니다. 클릭률 지표(`cta_clicked`)는 그대로 이어지며, 해석은 아래 "알림 이후 지표"를 보세요.

| 항목 | 내용 |
|---|---|
| 이벤트 | `cta_clicked`, `cta` = `hour_reminder` |
| 속성 | `activity`, `hour`(선택한 시각 0~23), `score`(그 시각 점수), `isTomorrow` |
| 노출 | 시간대 차트가 보이는 홈 화면이면 항상 (선택한 시각이 있을 때). 전용 노출 이벤트는 없음 |
| 클릭률 | `hour_reminder` 클릭 사용자 ÷ `run_score_viewed` 사용자 (3장의 "알림 수요 클릭률") |

### 해석 주의

- **클릭은 관심이지 사용 의사가 아닙니다.** 알림이 실제로 오지 않는 상태의 클릭이라, 실제 알림이 생겼을 때의 사용률보다 높게 나올 수 있습니다.
  UT에서는 클릭한 참가자에게 "알림이 오면 쓰시겠어요? 어느 시간대에 받고 싶으세요?"를 함께 물어 보완하세요.
- **분모가 넓습니다.** 홈 화면을 본 사용자 전체가 분모라서, 스크롤하지 않아 버튼을 못 본 사용자도 포함됩니다. 클릭률이 낮게 나올 수 있습니다.
- **한 사용자가 여러 번 누를 수 있습니다.** 누른 뒤에는 버튼이 안내로 바뀌지만, 다른 시각을 고르거나 화면을 새로고침하면 다시 누를 수 있습니다. 이벤트 수(Total Events)가 아니라 사용자 수(Uniques)로 보세요.
- **판단 기준은 아래 "구축 판단 기준"에 정해 두었습니다.** 데이터를 보기 전에 확정한 값이니 결과를 본 뒤에 바꾸지 마세요.

### 구축 판단 기준 (2026-10-23 확정, 결과를 보기 전에 정함)

정할 당시 데이터는 알림 버튼 도입(10/21) 이후 클릭 사용자가 1차 0/5명, 2차 1/2명이었다. 표본이 너무 작아 기준을 정하는 데 쓰지 않았다.

구현은 단계적으로 간다. 수요가 보통이면 캘린더 내보내기(.ics)처럼 저렴한 방식을 먼저, 수요가 강하면 웹 푸시까지 검토한다.

**측정 정의**

| 항목 | 정의 |
|---|---|
| 대상 | 2차 참가자 (`utmCampaign = ut2`) |
| 분모 | 알림 버튼을 본 고유 사용자: `section_viewed`(`section = hour_reminder`). 10/23 09:40(KST) 수정 배포 이후 수집분만 |
| 분자 | 분모 중 `cta_clicked`(`cta = hour_reminder`)를 1번 이상 누른 고유 사용자 (이벤트 수가 아니라 사용자 수) |
| 설문 | 구글 폼 F7(원하는 시간대에 날씨가 좋아지면 알림을 받아보고 싶으신가요?). 긍정 = "꼭 받고 싶다" + "있으면 쓸 것 같다" |
| 최소 표본 | 버튼 노출 사용자 30명 이상, F7 응답 20건 이상. 못 미치면 판단을 보류하고 수집을 연장한다 |

**판단 규칙** (클릭률과 설문 F7을 **둘 다** 충족해야 한다)

| 결과 | 조건 | 조치 |
|---|---|---|
| 강함 | 클릭률 ≥ 30% **그리고** F7 "꼭 받고 싶다" ≥ 30% | .ics 내보내기를 만들고 웹 푸시도 이어서 검토 |
| 보통 | 클릭률 ≥ 15% **그리고** F7 긍정 ≥ 50% | .ics 내보내기를 먼저 구현, 웹 푸시는 보류 |
| 약함 | 위 두 단계의 조건 중 하나라도 못 채움 | 알림 구현 보류, 다른 우선순위 진행 |

- 두 지표가 서로 다른 단계를 가리키면 **낮은 쪽**을 따른다. (예: 클릭률은 강함, F7은 보통이면 보통)
- 기준값 "이상"이면 충족한다. 반올림하지 않는다.
- 클릭률 15%, 30%와 클릭은 관심 지표라 실제 사용보다 높게 나온다는 점을 감안해 정한 합의값이다. 정답이 있는 숫자가 아니다.
- **F7 기준값(보통 50%, 강함 30%)은 제안값이다.** 확정 전에 검토가 필요하다.
- 노출 30명 기준이면 15%는 4~5명이다. 표본이 작아 비율이 크게 흔들리므로 판단의 보조 도구로 쓰고, 경계에 걸리면 수집을 연장한다.

**판정 기록 (2026-12-10)**

| 항목 | 값 |
|---|---|
| ut2 클릭률 | 6/16 = 37.5% (노출 16명 < 최소 표본 30명) |
| F7 응답 | 유효 47건 (시트 2개 합산, 타임스탬프로 덮인 3행 제외). "꼭 받고 싶다" 18건(38.3%), 긍정 41건(87.2%) |
| 판정 | 두 지표 모두 "강함" 조건을 충족. ut2 수집이 끝나 표본을 더 늘릴 수 없어, 노출 최소 표본 미달을 감수하고 "강함"으로 판정 |
| 조치 | 푸시 알림 구현을 진행한다. (.ics 내보내기를 먼저 만들었다가 사용자 결정으로 되돌리고 푸시로 직행) |

- 노출 최소 표본(30명)을 채우지 못한 채 내린 판정이다. 클릭률은 한 명 차이로 기준선(30%)에 걸리는 수준이라 보조 지표로만 보고, 근거는 F7에 둔다.
- 설문 응답자(47명)와 Amplitude ut2 노출(16명)의 격차는 확인하지 못했다.

**판정 기록 (2026-12-10)**

| 항목 | 값 |
|---|---|
| ut2 클릭률 | 6/16 = 37.5% (노출 16명 < 최소 표본 30명) |
| F7 응답 | 유효 47건 (시트 2개 합산, 타임스탬프로 덮인 3행 제외). "꼭 받고 싶다" 18건(38.3%), 긍정 41건(87.2%) |
| 판정 | 두 지표 모두 "강함" 조건을 충족. ut2 수집이 끝나 표본을 더 늘릴 수 없어, 노출 최소 표본 미달을 감수하고 "강함"으로 판정 |
| 조치 | 웹 푸시 알림 구현을 진행한다. (.ics 내보내기·네이티브 앱은 검토 후 보류) |

- 노출 최소 표본(30명)을 채우지 못한 채 내린 판정이다. 클릭률은 한 명 차이로 기준선(30%)에 걸리는 수준이라 보조 지표로만 보고, 근거는 F7에 둔다.
- 설문 응답자(47명)와 Amplitude ut2 노출(16명)의 격차는 확인하지 못했다.

**알림 이후 지표 (2026-12-10 추가)**

- 퍼널: `section_viewed`(`hour_reminder`) → `cta_clicked`(`hour_reminder`) → `push_permission_result`(`granted`) → `reminder_scheduled` → `push_opened`.
- `push_permission_result`를 `result`로 나눠 보면 iPhone 브라우저 탭(`needs_install`)·인앱(`in_app`)에서 막히는 비율을 알 수 있다. 이 비율이 크면 홈 화면 설치 유도나 .ics 대체 수단을 검토한다.
- 알림이 실제로 도착했는지는 직접 알 수 없다. `reminder_scheduled` 대비 `push_opened`(알림을 눌러 연 비율)로 가늠한다.

**판단에는 쓰지 않지만 함께 볼 것**: 클릭한 시각(`hour`) 분포, 내일 시각 선택 비율(`isTomorrow`), 클릭 시점의 점수(`score`). 알림을 만들 때 어떤 시간대를 우선할지에 참고한다.

---

## 11. 2차 UT 신규 지표 판단 기준 (2026-10-23)

2차 참가자가 2명 안팎일 때, 데이터를 보지 않고 정한 기준이다. "1차 기준선"이 있는 값은 1차 데이터에서 가져왔고, 기준선이 없는 값은 합의용 임의값이라 정답이 아니다. 알림 버튼(`hour_reminder`)의 기준은 10장에 따로 있다. 이 기준은 머지된 시점에 확정으로 보고, 결과를 본 뒤에는 바꾸지 않는다.

### 공통 규칙
- 대상은 2차 참가자(`utmCampaign = ut2`)이고, 모든 비율은 이벤트 수가 아니라 **고유 사용자** 기준이다.
- 신규 이벤트는 10/23 08:49(KST) 이후 접속자만 집계된다. 알림 버튼 노출은 10/23 09:40(KST) 이후다.
- 최소 표본에 못 미치면 **판단을 보류**하고 수집을 연장한다. 표본이 작으면 한 명이 비율을 크게 흔든다.
- 기준을 넘지 못해도 코드를 바꾸기 전에 Session Replay와 설문 단답으로 원인을 확인한다. 숫자 하나로 개선 여부를 결론 내지 않는다.
- 지표가 여러 개라 우연히 기준을 넘는 항목이 생길 수 있다. 개별 수치는 방향으로 읽는다.

### 11.1 개선 요소가 눈에 띄는가 (Amplitude F1)
| 항목 | 정의 |
|---|---|
| 지표 | `section_viewed` 도달 고유 사용자 ÷ 홈 결과 확인(`run_score_viewed`) 고유 사용자 |
| 대상 | 홈 기본 요소 4개: `best_time`, `ai_guide`, `score_reason`, `outfit_reason`. 시각을 골라야 나오는 `score_delta`·`hour_reminder`와 기록 화면의 `distance_hint`는 제외 |
| 최소 표본 | 홈 결과 확인 30명 |

| 결과 | 도달률 | 조치 |
|---|---|---|
| 양호 | ≥ 70% | 유지 |
| 주의 | 50% 이상 70% 미만 | 위치·스크롤 깊이 점검 |
| 문제 | < 50% | 요소가 너무 아래에 있거나 눈에 띄지 않는 것으로 보고 배치 개선 |

### 11.2 점수 근거 안내가 이해를 돕는가 (Amplitude F2 + 설문 F1)
| 지표 | 정의 |
|---|---|
| 시트 열기율 | `section_viewed`(`score_reason`) 사용자 중 `score_reason_sheet_opened` 사용자 비율. 최소 표본: 노출 30명 |
| 이해도 | 설문 F1(점수가 왜 그렇게 나왔는지 알 수 있었나요?) 평균. 최소 표본: 응답 20건 |

판정은 **설문 F1이 우선**이다. 감점 이유가 카드에 한 줄로 보여서, 시트를 안 열어도 이해할 수 있기 때문이다.
| 결과 | 조건 |
|---|---|
| 성공 | F1 평균 ≥ 3.7 |
| 보통 | F1 평균 3.0 이상 3.7 미만 |
| 개선 필요 | F1 평균 < 3.0 |

열기율은 보조로 읽는다. ≥ 20%면 근거 시트가 쓰이는 것이고, < 10%인데 F1이 성공이면 한 줄 안내로 충분한 것이다. < 10%이면서 F1도 낮으면 버튼 발견성과 안내를 함께 고친다.

### 11.3 피드백 시트가 응답을 늘렸는가 (Amplitude E4·F4)
| 지표 | 1차 기준선 | 기준 |
|---|---|---|
| 결정 → 피드백 제출(7일) 전환율 (E4) | **6.7%** (45명 → 3명) | ≥ 15%면 개선(1차의 2배 이상), 10% 이상 15% 미만이면 소폭 개선, < 10%이면 효과 없음. 최소 표본: 결정 30명 |
| 시트 열림 → 제출 (F4) | 없음 | ≥ 40% 양호, 25% 이상 40% 미만 보통, < 25%이면 시트 항목 축소 검토. 최소 표본: 시트 열림 20명 |
| 닫기·건너뛰기 비율 | 없음 | (`feedback_sheet_dismissed` + `feedback_skipped`) ÷ `feedback_sheet_opened` ≤ 50% |

### 11.4 거리 안내 배너가 행동을 만드는가 (Amplitude F5)
| 항목 | 기준 |
|---|---|
| 지표 | `section_viewed`(`distance_hint`) 사용자 중 `history_entry_edited`(`hasDistance = true`) 사용자 비율 |
| 최소 표본 | 노출 20명 (거리 없는 기록을 열어야 보이므로 표본이 늦게 찰 수 있다) |
| 기준 | ≥ 10% 효과 있음, 5% 이상 10% 미만 약함, < 5%이면 문구·위치 재검토 |

### 11.5 온보딩 (Amplitude G1·G2, 2차 신규 이벤트만, 1차와 비교 불가)
| 항목 | 기준 |
|---|---|
| 완료율 | 첫 단계(`activity`)를 본 사용자 중 `onboarding_completed` ≥ 80% |
| 단계별 이탈 | 어느 단계든 이전 단계 대비 이탈 ≥ 20%면 그 단계를 수정 후보로 표시. 소요 시간(`durationSec`)은 참고만 하고 기준을 두지 않음 |
| 최소 표본 | 첫 단계를 본 신규 사용자 30명 |

### 11.6 설문 개선 확인 문항 (F2~F6)
| 문항 | 기준 (최소 표본: 응답 20건) |
|---|---|
| F2 복장 추천이 날씨에 맞았나, F4 추천 시간대가 맞았나, F5 기록 화면, F6 색상·글자 가독성 (1~5점) | 평균 ≥ 3.7 양호, 3.0 이상 3.7 미만 보통, < 3.0 개선 필요. 3.7은 1차 복장 도움(C3)의 최종 평균(약 3.7, 23건)이다 |
| F3 이미지와 AI 가이드 일치 | "일치했다" ≥ 70% |
| F7 알림 수요 | 10장 기준에 따름 |

### 11.7 비활성 활동 칩 클릭 (Amplitude H1, 확장 수요 신호)
| 항목 | 기준 |
|---|---|
| 지표 | 홈에서 비활성 칩(`activity_disabled_clicked`, `screen = home`)을 누른 사용자 ÷ 홈 결과 확인 사용자 |
| 1차 기준선 | **34.5%** (2026-10-13 16시 ~ 10-14 스냅샷, 홈 도달 55명 중 19명). 온보딩·설정 클릭이 섞인 40.6%와 70.9%는 쓰지 않는다 |
| 기준 | ≥ 30% 러닝 외 활동 확장 수요가 계속된다고 봄, 15% 이상 30% 미만 약해짐, < 15%이면 수요 약함 |
| 최소 표본 | 홈 결과 확인 30명 |

### 기준을 두지 않는 지표 (탐색용)
- 테마 확정 분포(G3), 제약사항 선택 분포(G4), 활동 시간대 선택 분포(G5): 선택 비율 자체가 좋고 나쁨을 말해 주지 않아 기준을 두지 않는다. 가독성은 설문 F6으로 본다. 다만 시간대에서 "항상 다름(`irregular`)"을 고른 비율이 높으면 시간대 기반 베스트 시간 카드의 개인화 효과가 작을 수 있으므로, 결과를 볼 때 따로 확인한다.
- 이렇게 "기준 없음"을 미리 적어 두는 것은, 결과를 본 뒤에 의미를 붙이는 것을 막기 위해서다.

