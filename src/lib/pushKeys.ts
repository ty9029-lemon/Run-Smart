/**
 * URL-safe base64 문자열(VAPID 공개키)을 구독에 쓰는 바이트 배열로 바꾼다.
 * @param base64 URL-safe base64 문자열 (패딩 없어도 됨)
 */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(normalized);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
