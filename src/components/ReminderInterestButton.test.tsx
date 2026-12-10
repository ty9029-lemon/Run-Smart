import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ReminderStatus } from '../hooks/useHourReminder';
import ReminderInterestButton from './ReminderInterestButton';

/** 지정한 상태로 버튼 영역을 HTML 문자열로 그린다. */
function render(status: ReminderStatus): string {
  return renderToStaticMarkup(
    <ReminderInterestButton hourLabel="오후 6시" status={status} onRequest={() => {}} activity="running" />,
  );
}

describe('ReminderInterestButton', () => {
  it('아직 누르지 않았으면 선택한 시각이 들어간 버튼만 보여준다', () => {
    const html = render(null);
    expect(html).toContain('오후 6시 러닝 알림 받기');
    expect(html).toContain('<button');
    expect(html).not.toContain('role="status"');
  });

  it('예약에 성공하면 버튼 대신 안내를 보여준다', () => {
    const html = render('scheduled');
    expect(html).toContain('오후 6시 전에 알려드릴게요');
    expect(html).not.toContain('<button');
  });

  it('처리 중에는 버튼을 막고 안내를 보여준다', () => {
    const html = render('working');
    expect(html).toContain('disabled');
    expect(html).toContain('알림을 준비하고 있어요');
  });

  it('아이폰 브라우저 탭이면 홈 화면 추가를 안내하고 버튼은 남긴다', () => {
    const html = render('needs_install');
    expect(html).toContain('홈 화면에 추가');
    expect(html).toContain('<button');
  });

  it('권한이 꺼져 있으면 기기 설정을 안내한다', () => {
    expect(render('denied')).toContain('기기 설정');
  });

  it('인앱 브라우저면 다른 브라우저로 열도록 안내한다', () => {
    expect(render('in_app')).toContain('Safari나 Chrome');
  });
});
