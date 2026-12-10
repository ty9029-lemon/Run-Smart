import { describe, expect, it } from 'vitest';
import { urlBase64ToUint8Array } from './pushKeys';

describe('urlBase64ToUint8Array', () => {
  it('URL-safe 문자(-, _)를 표준 base64로 바꿔 해석한다', () => {
    // 바이트 [251, 255, 190] 은 표준 base64로 "+/++", URL-safe로 "-_--"
    expect(Array.from(urlBase64ToUint8Array('-_--'))).toEqual([251, 255, 190]);
  });

  it('패딩이 없어도 해석한다', () => {
    expect(Array.from(urlBase64ToUint8Array('SGk'))).toEqual([72, 105]); // "Hi"
  });

  it('빈 문자열은 빈 배열이다', () => {
    expect(urlBase64ToUint8Array('')).toHaveLength(0);
  });
});
