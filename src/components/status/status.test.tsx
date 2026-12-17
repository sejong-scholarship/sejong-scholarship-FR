import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

describe('ErrorState', () => {
  it('재시도 버튼을 누르면 onRetry를 한 번 부른다', async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState message="목록을 불러오지 못했습니다" onRetry={onRetry} />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      '목록을 불러오지 못했습니다',
    );
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('onRetry가 없으면 재시도 버튼을 보여주지 않는다', () => {
    render(<ErrorState message="실패" />);
    expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull();
  });
});

describe('LoadingState', () => {
  it('status 역할로 로딩 문구를 알린다', () => {
    render(<LoadingState />);
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
  });
});

describe('EmptyState', () => {
  it('제목과 설명을 보여준다', () => {
    render(
      <EmptyState
        title="공고가 없습니다"
        description="프로필을 입력해 보세요"
      />,
    );
    expect(screen.getByText('공고가 없습니다')).toBeInTheDocument();
    expect(screen.getByText('프로필을 입력해 보세요')).toBeInTheDocument();
  });
});
