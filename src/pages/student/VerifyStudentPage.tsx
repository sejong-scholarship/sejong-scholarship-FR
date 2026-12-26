import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { PortalPrefill } from '../../api/studentVerification';
import { judgmentsKey } from '../../api/judgments';
import { useAuth } from '../../auth/AuthContext';
import {
  buttonClass,
  linkButtonClass,
  subButtonClass,
} from '../../components/Field';
import { PageContent, PageHero } from '../../components/Page';
import checkIcon from '../../assets/icons/check-32-red.svg';
import mailIcon from '../../assets/icons/mail-32-red.svg';
import userIcon from '../../assets/icons/user-32-red.svg';
import { NoticeIcon } from '../auth/AuthParts';
import { PortalForm } from './PortalForm';
import { SjuEmailForm } from './SjuEmailForm';

type Method = 'portal' | 'email';

const METHOD_LABELS = { portal: '포털 인증', sju_email: '학교 메일 인증' };

function Card({
  icon,
  title,
  desc,
  selected,
  onSelect,
  buttonLabel,
  buttonClassName,
  children,
}: {
  icon: string;
  title: string;
  desc: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
  buttonLabel: string;
  buttonClassName: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-3.5 p-[18px] md:p-7"
    >
      <span className="flex size-10 items-center justify-center">
        <img src={icon} alt="" />
      </span>
      <h2 className="text-[18px] font-bold">{title}</h2>
      <p className="text-[14px] text-muted">{desc}</p>
      {selected ? (
        children
      ) : (
        <button type="button" className={buttonClassName} onClick={onSelect}>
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
    <>
      <PageHero
        title="재학생 인증"
        description={
          showMethods ? '두 가지 방법 중 하나로 인증해 주세요.' : undefined
        }
        width="narrow"
      />
      <PageContent width="narrow" className="flex flex-col gap-4 md:gap-5">
        {verification && (
          <div className="mx-auto flex w-full max-w-[520px] flex-col items-center gap-5 p-6 text-[15px] md:p-10">
            <NoticeIcon src={checkIcon} />
            <div role="status" className="text-center">
              <p className="font-bold">재학생 인증 완료</p>
              <p className="text-muted">
                {METHOD_LABELS[verification.method]} ·{' '}
                {new Date(verification.verifiedAt).toLocaleDateString('ko-KR')}
              </p>
            </div>
            <Link to="/profile" className={`${linkButtonClass} w-full`}>
              프로필로 가기
            </Link>
            {!redo && (
              <button
                type="button"
                className={`${subButtonClass} w-full`}
                onClick={() => setRedo(true)}
              >
                다시 인증하기
              </button>
            )}
          </div>
        )}
        {showMethods && (
          <div className="grid items-start gap-3.5 md:grid-cols-2 md:gap-4">
            <Card
              icon={userIcon}
              title="포털 인증"
              desc={
                <>
                  학번과 포털 비밀번호로 인증하고,{' '}
                  <span className="whitespace-nowrap">학과·학년을</span>{' '}
                  프로필에 자동으로 채웁니다. 비밀번호는 저장하지 않습니다.
                </>
              }
              selected={method === 'portal'}
              onSelect={() => setMethod('portal')}
              buttonLabel="포털로 인증하기"
              buttonClassName={buttonClass}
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
              icon={mailIcon}
              title="학교 메일 인증"
              desc={
                <>
                  @sju.ac.kr 주소로 받은 링크를 열어 인증합니다.{' '}
                  <span className="whitespace-nowrap">학과·학년은</span> 직접
                  입력합니다.
                </>
              }
              selected={method === 'email'}
              onSelect={() => setMethod('email')}
              buttonLabel="학교 메일로 인증하기"
              buttonClassName={subButtonClass}
            >
              {portalNote && (
                <p role="alert" className="text-[13px] text-brand">
                  {portalNote}
                </p>
              )}
              <SjuEmailForm onVerified={() => onVerified()} />
            </Card>
          </div>
        )}
        {!verification && (
          <p
            role="note"
            className="border-l-2 border-line px-3.5 py-3 text-[14px] font-medium text-muted"
          >
            프로필 입력과 맞춤 판정은 재학생 인증 후 쓸 수 있습니다. 인증 전에도
            공고 목록은 볼 수 있습니다.
          </p>
        )}
        {user && (
          <p className="text-[13px] text-muted">로그인한 계정: {user.email}</p>
        )}
      </PageContent>
    </>
  );
}
