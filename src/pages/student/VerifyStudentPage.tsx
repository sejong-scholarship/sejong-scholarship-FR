import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { PortalPrefill } from '../../api/studentVerification';
import { judgmentsKey } from '../../api/judgments';
import { useAuth } from '../../auth/AuthContext';
import { subButtonClass } from '../../components/Field';
import { PortalForm } from './PortalForm';
import { SjuEmailForm } from './SjuEmailForm';

type Method = 'portal' | 'email';

const METHOD_LABELS = { portal: '포털 인증', sju_email: '학교 메일 인증' };

function Card({
  title,
  desc,
  selected,
  onSelect,
  buttonLabel,
  children,
}: {
  title: string;
  desc: string;
  selected: boolean;
  onSelect: () => void;
  buttonLabel: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`rounded border p-4 ${selected ? 'border-gray-900' : 'border-gray-300'}`}
    >
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 text-sm text-gray-600">{desc}</p>
      {selected ? (
        children
      ) : (
        <button type="button" className={subButtonClass} onClick={onSelect}>
          {buttonLabel}
        </button>
      )}
    </section>
  );
}

export function VerifyStudentPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  const needed = (location.state as { needed?: boolean } | null)?.needed;
  const [method, setMethod] = useState<Method | null>(null);
  const [redo, setRedo] = useState(false);
  const [portalNote, setPortalNote] = useState<string>();
  const [portalLocked, setPortalLocked] = useState(false);

  const verification = user?.studentVerification ?? null;
  const showMethods = !verification || redo;

  const onVerified = async (prefill?: PortalPrefill) => {
    await refreshUser();
    void queryClient.invalidateQueries({ queryKey: judgmentsKey });
    // 프로필 폼에 미리 채우도록 라우터 state로만 넘긴다 (스토리지 사용 안 함)
    void navigate('/profile', prefill ? { state: { prefill } } : undefined);
  };

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-bold">재학생 인증</h1>
      {verification ? (
        <div role="status" className="rounded bg-green-50 p-3 text-sm">
          <p className="font-medium text-green-900">재학생 인증 완료</p>
          <p className="text-green-900">
            {METHOD_LABELS[verification.method]} ·{' '}
            {new Date(verification.verifiedAt).toLocaleDateString('ko-KR')}
          </p>
          <div className="mt-2 flex gap-3">
            <Link to="/profile" className="underline">
              프로필로 가기
            </Link>
            {!redo && (
              <button
                type="button"
                className="underline"
                onClick={() => setRedo(true)}
              >
                다시 인증하기
              </button>
            )}
          </div>
        </div>
      ) : (
        <p
          role="note"
          className="rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
        >
          {needed
            ? '프로필 입력과 맞춤 판정은 재학생 인증 후 쓸 수 있습니다. '
            : ''}
          아래 두 방법 중 하나로 재학생 인증을 마치면 맞춤 판정을 사용할 수
          있습니다. 인증 전에도 공고 목록은 볼 수 있습니다.
        </p>
      )}
      {showMethods && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card
            title="포털 인증"
            desc="학번과 포털 비밀번호로 인증하고, 학과·학년을 프로필에 자동으로 채웁니다."
            selected={method === 'portal'}
            onSelect={() => setMethod('portal')}
            buttonLabel="포털로 인증하기 선택"
          >
            <PortalForm
              onVerified={(p) => void onVerified(p)}
              locked={portalLocked}
              onUnavailable={({ message, locked }) => {
                setPortalNote(message);
                if (locked) setPortalLocked(true);
                setMethod('email');
              }}
            />
          </Card>
          <Card
            title="학교 메일 인증"
            desc="@sju.ac.kr 주소로 인증합니다. 메일을 받으면 링크를 여세요. 학과·학년은 직접 입력합니다."
            selected={method === 'email'}
            onSelect={() => setMethod('email')}
            buttonLabel="학교 메일로 인증하기 선택"
          >
            {portalNote && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                {portalNote}
              </p>
            )}
            <SjuEmailForm onVerified={() => onVerified()} />
          </Card>
        </div>
      )}
    </section>
  );
}
