# 웹 푸시 알림 설정 가이드

시간대 러닝 알림(선택한 시각 30분 전)을 실제로 보내기 위한 1회성 설정입니다. 비용은 들지 않습니다.
코드는 `feat/web-push-reminder` 브랜치에 있습니다. **아래 설정을 마치기 전에는 알림이 가지 않습니다.**

## 구조

```
앱(서비스 워커 public/sw.js) ── 권한 요청·구독 ──▶ Supabase (push_subscriptions, reminders)
GitHub Actions(15분마다) ──▶ Vercel /api/push-dispatch ──▶ 발송 시각이 된 예약을 web-push로 전송
알림 클릭 ──▶ 앱이 /?hour=18&source=push 로 열리고 그 시각이 선택됨
```

## 1. VAPID 키 만들기 (한 번만)

```bash
npx web-push generate-vapid-keys
```

- 출력된 Public Key·Private Key를 안전한 곳에 보관합니다. **다시 만들면 기존에 구독한 기기가 모두 무효가 됩니다.**
- Private Key는 저장소·채팅에 붙여 넣지 않습니다.

## 2. Supabase

1. SQL 편집기에서 `supabase/migrations/0005_push_reminders.sql`을 실행합니다. (테이블 2개와 RLS 정책이 만들어집니다.)
2. Project Settings → API에서 **service_role** 키를 복사합니다. (anon 키와 다릅니다. 노출되면 모든 데이터가 열리므로 서버에만 둡니다.)

## 3. Vercel 환경변수 (Production·Preview 모두)

| 이름 | 값 |
|---|---|
| `VITE_VAPID_PUBLIC_KEY` | VAPID Public Key (앱 빌드에 들어갑니다) |
| `VAPID_PUBLIC_KEY` | 같은 Public Key |
| `VAPID_PRIVATE_KEY` | VAPID Private Key |
| `VAPID_SUBJECT` | 연락 주소. `mailto:본인메일` 또는 `https://runners-fit.vercel.app` (localhost 금지) |
| `SUPABASE_SERVICE_ROLE_KEY` | 2단계에서 복사한 service_role 키 |
| `PUSH_DISPATCH_SECRET` | 임의의 긴 문자열 (예: `openssl rand -hex 32`) |

환경변수를 추가한 뒤에는 **재배포**해야 적용됩니다.

## 4. GitHub 시크릿

저장소 Settings → Secrets and variables → Actions에 `PUSH_DISPATCH_SECRET`을 Vercel과 **같은 값**으로 등록합니다.
워크플로(`.github/workflows/push-dispatch.yml`)가 15분마다 발송 API를 호출합니다.

## 5. 동작 확인

1. Actions 탭 → push-dispatch → Run workflow로 수동 실행합니다. 응답이 `{"sent":0,...}`이면 연결은 정상입니다. (401이면 비밀값 불일치, 500 `server_not_configured`면 환경변수 누락)
2. 실기기에서 홈의 알림 버튼을 눌러 권한을 허용하고, 30분 뒤 시각을 골라 예약합니다.
   - Android Chrome: 설치 없이 가능합니다.
   - iPhone: Safari에서 공유 → "홈 화면에 추가"로 설치한 앱에서만 가능합니다. (iOS 16.4 이상)
3. 발송 시각이 지난 뒤 Actions를 수동 실행하면 알림이 옵니다. 알림을 눌러 해당 시각이 선택되는지 확인합니다.

## 알아 둘 점

- **정밀도**: 15분 간격이고 GitHub 예약 실행이 지연될 수 있어, 알림이 몇 분 늦을 수 있습니다. 앱 문구도 그렇게 안내합니다.
- **중단 위험**: 공개 저장소는 60일 동안 활동이 없으면 예약 실행이 꺼질 수 있습니다. 알림이 멈추면 Actions 탭에서 워크플로를 다시 켜 주세요.
- **익명 로그인**: 앱을 삭제했다가 다시 설치하면 사용자 id가 바뀌어 예약이 사라집니다.
- **만료 구독**: 푸시 서비스가 구독이 없어졌다고(404·410) 응답하면 서버가 자동으로 지웁니다.
- **이미 지난 예약**: 발송 시각에서 2시간이 넘게 지난 예약은 보내지 않고 만료 처리합니다.
