import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { judgmentsKey } from '../api/judgments';
import { fetchProfile, profileKey, saveProfile } from '../api/profile';
import { isNotVerifiedError } from '../api/studentVerification';
import { useAuth } from '../auth/AuthContext';
import { buttonClass, subButtonClass } from '../components/Field';
import { PageContent, PageHero } from '../components/Page';
import { ErrorState, LoadingState } from '../components/status';
import { loadClientOnly, saveClientOnly } from '../profile/client-only';
import {
  findDuplicateRegularTerm,
  findLimitExceeded,
  toClientOnly,
  toFormValues,
  toProfilePayload,
  type ProfileFormValues,
} from '../profile/form';
import { applyPrefill, readPrefill } from '../profile/prefill';
import type { Profile } from '../profile/types';
import { AcademicStep } from './profile/AcademicStep';
import { GradesStep } from './profile/GradesStep';
import { IncomeStep } from './profile/IncomeStep';
import { ReceiptsStep } from './profile/ReceiptsStep';
import { RegionStep } from './profile/RegionStep';
import { SavedView } from './profile/SavedView';
import { StepBars, StepSidebar } from './profile/StepNav';
import { LAST_STEP, STEPS, stepTitleId } from './profile/steps';
import { StorageWarning } from './profile/StorageWarning';

const DESCRIPTION = '입력한 조건으로 공고마다 지원 가능 여부를 판정합니다.';

function ProfileHero({ children }: { children?: ReactNode }) {
  return (
    <PageHero title="프로필">
      <p className="hidden text-[16px] text-hero-sub md:block">{DESCRIPTION}</p>
      {children}
    </PageHero>
  );
}

/** 저장 상한을 넘은 항목이 있는 단계 */
const limitStep = (message: string) =>
  message.startsWith('학과') ? 0 : message.startsWith('학기') ? 1 : 3;

const REVIEWING =
  '가져온 성적을 아직 반영하지 않았습니다. "확인하고 프로필에 반영"이나 "취소"를 눌러 주세요.';

type Notice = { step: number; text: string; error?: boolean };

function ProfileForm({
  initial,
  server,
  userId,
  prefillNotice,
}: {
  initial: ProfileFormValues;
  /** 포털 인증 직후 미리 채운 값이 있을 때의 안내 */
  prefillNotice?: string;
  /** 서버에 저장돼 있는 원본 (폼에 없는 필드를 보존하려고 병합에 쓴다) */
  server: Profile | null;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const form = useForm<ProfileFormValues>({ defaultValues: initial });
  const { handleSubmit, formState } = form;
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<Notice | undefined>(
    prefillNotice ? { step: 0, text: prefillNotice } : undefined,
  );
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [storageBlocked, setStorageBlocked] = useState(false);
  /** 검증을 통과한 단계. 저장된 프로필은 이미 통과한 값이다. */
  const [passed, setPassed] = useState(() => STEPS.map(() => server !== null));
  /** 가져온 성적을 아직 반영하지 않고 검토하는 중 */
  const [reviewing, setReviewing] = useState(false);

  const mutation = useMutation({
    mutationFn: saveProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKey, profile);
      // 프로필이 바뀌면 맞춤 판정을 다시 계산한다
      void queryClient.invalidateQueries({ queryKey: judgmentsKey });
    },
  });

  const goTo = (next: number) => {
    flushSync(() => setStep(next));
    document.getElementById(stepTitleId(next))?.focus();
  };

  const markPassed = (at: number, ok: boolean) =>
    setPassed((prev) => prev.map((v, i) => (i === at ? ok : v)));

  /** 단계 표시줄과 "이전"은 막지 않고 옮기되, 떠난 단계가 올바른지 기록한다 */
  const jumpTo = (next: number) => {
    // 저장 중에 옮기면 실패 안내를 놓친다
    if (mutation.isPending) return;
    const left = step;
    goTo(next);
    if (left !== next)
      void form.trigger(STEPS[left]?.fields).then((ok) => markPassed(left, ok));
  };

  const showReviewing = () => {
    setNotice({ step: 1, text: REVIEWING, error: true });
    goTo(1);
  };

  const onReviewing = useCallback((active: boolean) => {
    setReviewing(active);
    if (!active) setNotice((n) => (n?.text === REVIEWING ? undefined : n));
  }, []);

  const goNext = async () => {
    const ok = await form.trigger(STEPS[step]?.fields, { shouldFocus: true });
    markPassed(step, ok);
    if (!ok) return;
    if (step === 1 && reviewing) return showReviewing();
    goTo(step + 1);
  };

  const submit = handleSubmit(
    async (values) => {
      setNotice(undefined);
      if (reviewing) return showReviewing();
      const block = (at: number, text: string) => {
        setNotice({ step: at, text, error: true });
        goTo(at);
      };
      const over = findLimitExceeded(values);
      if (over) return block(limitStep(over), over);
      const dup = findDuplicateRegularTerm(values.terms);
      if (dup)
        return block(
          1,
          `${dup.year}학년도 ${dup.semester}학기 정규학기가 중복되었습니다. 계절학기라면 "정규학기" 체크를 해제하세요.`,
        );
      // 브라우저 전용 값은 서버 요청과 따로, 이 브라우저에만 저장한다.
      setStorageBlocked(!saveClientOnly(userId, toClientOnly(values)));
      try {
        await mutation.mutateAsync(toProfilePayload(values, server));
        flushSync(() => setSaved(true));
        document.getElementById('profile-saved-title')?.focus();
        // 포털에서 받아 온 값은 한 번만 쓴다. 남겨 두면 뒤로 왔을 때 저장한 값을 덮는다.
        if (prefillNotice) void navigate('.', { replace: true, state: null });
      } catch (err) {
        if (isNotVerifiedError(err)) {
          // 서버가 아직 인증 전이라고 하면 인증 화면으로 안내한다
          void refreshUser().catch(() => undefined);
          void navigate('/verify-student', {
            replace: true,
            state: { needed: true },
          });
          return;
        }
        setNotice({
          step: LAST_STEP,
          error: true,
          text:
            err instanceof Error && err.message
              ? `저장하지 못했습니다: ${err.message}`
              : '저장하지 못했습니다.',
        });
      }
    },
    (errors) => {
      const ok = STEPS.map((s) => !s.fields.some((f) => errors[f]));
      setPassed(ok);
      const at = ok.indexOf(false);
      const target = STEPS[at];
      if (!target) return;
      flushSync(() => setStep(at));
      // react-hook-form은 먼저 등록된(숨은 단계일 수 있는) 입력을 고르므로 이 단계로 좁힌다
      void form.trigger(target.fields, { shouldFocus: true });
    },
  );

  const edit = () => {
    setSaved(false);
    goTo(0);
  };

  return (
    <FormProvider {...form}>
      {saved ? (
        <>
          <PageHero
            title={
              // 아래 520px 본문과 왼쪽 끝을 맞춘다
              <span
                id="profile-saved-title"
                tabIndex={-1}
                className="block md:ml-[calc((min(1040px,100vw-48px)-520px)/2)]"
              >
                프로필을 저장했어요
              </span>
            }
          />
          <PageContent>
            <SavedView storageBlocked={storageBlocked} onEdit={edit} />
          </PageContent>
        </>
      ) : (
        <ProfileHero>
          <StepBars current={step} passed={passed} onSelect={jumpTo} />
        </ProfileHero>
      )}
      {/* 저장 완료 뒤에도 폼을 남겨 두어 "프로필 수정"에서 값이 유지된다 */}
      <div hidden={saved}>
        <PageContent className="md:flex md:gap-5">
          <StepSidebar current={step} passed={passed} onSelect={jumpTo} />
          <form
            noValidate
            className="flex min-w-0 flex-1 flex-col gap-5 p-[18px] md:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              // 앞 단계의 Enter는 "다음"과 같다
              if (step < LAST_STEP) void goNext();
              else void submit(e);
            }}
          >
            {/* 저장 중에 고친 값은 서버에 가지 않으므로 입력을 막는다 */}
            <div className="contents" inert={mutation.isPending}>
              <AcademicStep current={step} />
              <GradesStep
                current={step}
                onReviewing={onReviewing}
                onImported={() =>
                  setNotice({
                    step: 1,
                    text: '가져온 성적을 반영했습니다. 마지막 단계에서 "저장"을 눌러야 서버에 저장됩니다.',
                  })
                }
              />
              <RegionStep current={step} />
              <ReceiptsStep current={step} />
              <IncomeStep current={step} />
            </div>

            {notice?.step === step && (
              <p
                role="status"
                className={`border-l-2 px-3.5 py-3 ${notice.error ? 'border-brand text-brand' : 'border-line'}`}
              >
                {notice.text}
              </p>
            )}
            {!saved && storageBlocked && step === LAST_STEP && (
              <StorageWarning />
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                hidden={step === 0}
                disabled={mutation.isPending}
                className={subButtonClass}
                onClick={() => jumpTo(step - 1)}
              >
                이전
              </button>
              {step === 0 && (
                <Link
                  to="/verify-student"
                  className="text-[13px] text-muted underline"
                >
                  재학생 인증 정보
                </Link>
              )}
              {/* 두 버튼을 따로 두어야 "다음" 클릭이 저장 제출로 바뀌지 않는다 */}
              <button
                type="button"
                hidden={step === LAST_STEP}
                className={`${buttonClass} ml-auto`}
                onClick={() => void goNext()}
              >
                다음
              </button>
              <button
                type="submit"
                hidden={step !== LAST_STEP}
                disabled={formState.isSubmitting}
                className={`${buttonClass} ml-auto`}
              >
                {formState.isSubmitting ? '저장 중…' : '저장'}
              </button>
            </div>
          </form>
        </PageContent>
      </div>
    </FormProvider>
  );
}

function prefillMessage(
  prefill: ReturnType<typeof readPrefill>,
): string | undefined {
  if (!prefill) return undefined;
  const known = prefill.departments.length > 0;
  return known
    ? '포털 인증 정보로 학과·학년·재학 상태를 미리 채웠습니다. 확인한 뒤 마지막 단계에서 "저장"을 눌러야 서버에 저장됩니다.'
    : '포털에서 학과를 찾지 못했습니다. 주전공을 직접 선택하고, 채워진 나머지 값을 확인한 뒤 마지막 단계에서 "저장"을 누르세요.';
}

// PRD-004 프로필 입력. 소득분위·특수자격은 브라우저에만 저장하고 서버로 보내지 않는다.
export function ProfilePage() {
  const query = useQuery({ queryKey: profileKey, queryFn: fetchProfile });
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [clientOnly] = useState(() => loadClientOnly(userId));
  const location = useLocation();
  // 포털 인증 직후 라우터 state로 온 값. 처음 한 번만 읽는다.
  const [prefill] = useState(() => readPrefill(location.state));
  if (isNotVerifiedError(query.error))
    return <Navigate to="/verify-student" replace state={{ needed: true }} />;
  // 다시 불러오기가 실패해도 입력하던 폼을 지우지 않는다 (프로필 없음은 null)
  if (query.data !== undefined) {
    const base = toFormValues(query.data, clientOnly);
    return (
      <ProfileForm
        initial={prefill ? applyPrefill(base, prefill) : base}
        prefillNotice={prefillMessage(prefill)}
        server={query.data}
        userId={userId}
      />
    );
  }
  return (
    <>
      <ProfileHero />
      <PageContent>
        {query.isPending && <LoadingState />}
        {query.isError && (
          <ErrorState
            message="프로필을 불러오지 못했습니다."
            onRetry={() => void query.refetch()}
          />
        )}
      </PageContent>
    </>
  );
}
