// 자동 생성 파일입니다. 직접 고치지 마세요.
// BE openapi.json이 바뀌면 `npm run api:types`로 다시 만듭니다.
export interface paths {
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["HealthController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/signup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-1 가입 (이미 있는 이메일이어도 같은 응답) */
        post: operations["AuthController_signup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/verify-email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-2 메일 인증 (링크의 token + 가입 때 정한 비밀번호) */
        post: operations["AuthController_verifyEmail"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/resend-verification": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-3 인증 메일 재발송 (항상 같은 응답) */
        post: operations["AuthController_resend"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-4 로그인 (refresh 쿠키 설정) */
        post: operations["AuthController_login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-5 access 재발급 (refresh 쿠키 교체) */
        post: operations["AuthController_refresh"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** AUTH-6 로그아웃 (refresh 폐기·쿠키 삭제) */
        post: operations["AuthController_logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ME-1 내 계정 */
        get: operations["MeController_get"];
        put?: never;
        post?: never;
        /** ME-4 탈퇴 (비밀번호 확인, 개인정보 즉시 삭제) */
        delete: operations["MeController_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ME-2 내 프로필 (client_only 제외) */
        get: operations["MeController_getProfile"];
        /** ME-3 프로필 저장 (전체 교체) */
        put: operations["MeController_putProfile"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/student-verification/portal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * STU-1 포털 인증 (학번 + 포털 비밀번호)
         * @description 포털 비밀번호는 이 요청 안에서만 쓰고 저장·로그 출력하지 않는다. 학번은 HMAC-SHA256 해시로만 저장. 응답의 prefill로 프로필 폼을 미리 채운다. 요청 제한: 사용자 10분 5회 · 학번 10분 3회 · IP 10분 20회 (실패도 차감).
         */
        post: operations["StudentVerificationController_verifyByPortal"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/student-verification/email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** STU-2 학교 메일(@sju.ac.kr) 인증 링크 요청 (항상 같은 응답) */
        post: operations["StudentVerificationController_requestEmail"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/student-verification/email/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** STU-3 학교 메일 인증 확인 */
        post: operations["StudentVerificationController_confirmEmail"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/scholarships": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** SCH-1 게시된 장학 공고 목록 */
        get: operations["ScholarshipsController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/scholarships/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** SCH-2 공고 상세 (구조화 레코드 포함) */
        get: operations["ScholarshipsController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/judgments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * JDG-1 게시 공고 전체에 대한 내 맞춤 판정 (서버 저장 프로필 기준)
         * @description 목록은 경량 응답이다: 조건은 path·type·state·criteria 만, selfChecks·unparsed 는 개수만 내리고 근거·사유 문장은 JDG-2 에서만 준다. 소득분위·특수자격은 서버가 모르므로 `client_side` 조건으로 남기고 `criteria`(최종학년·5년제 반영 실효 기준값)를 함께 내린다. any_of 는 묶음 행 뒤에 멤버 행이 이어지며, 프론트는 any_of 를 항상 멤버 행으로 재합성한다. 중복수혜는 4주차 (그 전에는 수혜 내역이 있고 allowed 가 아닌 중복 규칙이 있으면 eligible 을 check_needed 로 낮춘다).
         */
        get: operations["JudgmentsController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/judgments/{scholarshipId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** JDG-2 공고 하나에 대한 내 맞춤 판정 */
        get: operations["JudgmentsController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me/calendar.ics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * CAL-1 선택한 공고의 마감 일정을 .ics 파일로
         * @description 게시된 공고만 넣고 나머지 id 는 조용히 건너뛴다 (건너뛴 수는 `X-Skipped-Count` 헤더). 공고 하나 = 일정 단계(`end` 있는 것)마다 VEVENT 하나, 마감 단계에만 알림 2개(3일 전·당일 09:00 KST). 소득분위·특수자격 판정은 서버가 모르므로 id 목록은 FR 이 최종 판정으로 고른다.
         */
        post: operations["CalendarController_export"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** ADM-0 관리자 로그인 (아이디·비밀번호 → 관리자 JWT) */
        post: operations["AdminAuthController_login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-0b 로그인한 관리자 확인 */
        get: operations["AdminAuthController_me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-runs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-3 실행 기록 (최신순) */
        get: operations["CollectionRunsController_list"];
        put?: never;
        /** ADM-2 수집 요청 (지금 수집) */
        post: operations["CollectionRunsController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-runs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-4 실행 하나 */
        get: operations["CollectionRunsController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-runs/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** ADM-5 취소 (queued → cancelled, running → cancelRequested) */
        post: operations["CollectionRunsController_cancel"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-runs/{id}/logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-L1 수집 실행 로그 (after 이후 줄) */
        get: operations["CollectionRunsController_logs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-schedules": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-6 자동 실행 설정 목록 */
        get: operations["CollectionSchedulesController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/collection-schedules/{source}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** ADM-7 자동 실행 설정 수정 */
        put: operations["CollectionSchedulesController_update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-runs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-S2 구조화 실행 목록 (최신순) */
        get: operations["StructuringRunsController_list"];
        put?: never;
        /** ADM-S1 구조화 요청 (예상 비용 계산 요청) */
        post: operations["StructuringRunsController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-runs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-S3 구조화 실행 하나 */
        get: operations["StructuringRunsController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-runs/{id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** ADM-S4 승인 (awaiting_approval → queued) */
        post: operations["StructuringRunsController_approve"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-runs/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** ADM-S5 취소 (estimating·awaiting_approval·queued → cancelled, running → cancelRequested) */
        post: operations["StructuringRunsController_cancel"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-runs/{id}/logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-S6 구조화 실행 로그 (after 이후 줄) */
        get: operations["StructuringRunsController_logs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/structuring-summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-S7 공고 상태 요약 + 누적 구조화 비용 */
        get: operations["StructuringRunsController_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/notices": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADN-2 공고 목록 (최근 게시일순) */
        get: operations["NoticesController_list"];
        put?: never;
        /** ADN-1 공고 수동 등록 (본문 + PDF 최대 3개) */
        post: operations["NoticesController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/notices/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADN-3 공고 상세 + 구조화 버전 목록 */
        get: operations["NoticesController_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/notices/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** ADN-4 게시·숨김 상태 변경 */
        patch: operations["NoticesController_updateStatus"];
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        HealthStatusDto: {
            /** @enum {string} */
            status: "ok" | "error";
            /** @enum {string} */
            db: "up" | "down";
        };
        SignupDto: {
            /**
             * @description 아무 메일 (도메인 제한 없음)
             * @example student@example.com
             */
            email: string;
            /** @description 10자 이상, 72바이트 이하, 이메일과 달라야 함 */
            password: string;
        };
        AcceptedDto: {
            /** @example 요청을 받았습니다. 메일함을 확인해 주세요 */
            message: string;
            /** @description 메일 링크 확인이 필요한지. 서버 설정(EMAIL_VERIFICATION_ENABLED) 값이라 계정과 무관하게 같다. false면 바로 처리됨 */
            verificationRequired: boolean;
        };
        ErrorResponseDto: {
            /** @example 404 */
            statusCode: number;
            /**
             * @description VALIDATION_FAILED · NOT_FOUND · RUN_IN_PROGRESS · RUN_FINISHED 등 (docs tech/api/00-common.md)
             * @example NOT_FOUND
             */
            code: string;
            /** @example Cannot GET /admin/session */
            message: string;
        };
        VerifyEmailDto: {
            /** @description 인증 링크의 token */
            token: string;
            /** @description 가입할 때 정한 비밀번호 */
            password: string;
        };
        ResendVerificationDto: {
            /** @example student@sju.ac.kr */
            email: string;
        };
        LoginDto: {
            /** @example student@sju.ac.kr */
            email: string;
            password: string;
        };
        AccessTokenDto: {
            /** @description access JWT (Authorization: Bearer) */
            accessToken: string;
            /**
             * @description 유효 시간(초)
             * @example 900
             */
            expiresIn: number;
        };
        StudentVerificationDto: {
            /** @enum {string} */
            method: "portal" | "sju_email";
            /** Format: date-time */
            verifiedAt: string;
        };
        MeDto: {
            /** Format: uuid */
            id: string;
            /** @example student@sju.ac.kr */
            email: string;
            /** Format: date-time */
            createdAt: string;
            /** @description 재학생 인증 상태. 인증 전이면 null (PRD-008) */
            studentVerification: components["schemas"]["StudentVerificationDto"] | null;
        };
        ProfileDataDto: {
            /** @enum {string} */
            enrollment_status: "enrolled" | "on_leave" | "graduating" | "exceeded_term";
            grade_level: number;
            departments: string[];
            terms: Record<string, never>[];
            receipts: Record<string, never>[];
        };
        DeleteMeDto: {
            /** @description 탈퇴 확인용 현재 비밀번호 */
            password: string;
        };
        PortalVerifyDto: {
            /**
             * @description 학번 (숫자 6~12자리). 해시로만 저장
             * @example 21000000
             */
            studentId: string;
            /** @description 포털 비밀번호. 이 요청 안에서만 쓰고 저장·로그 출력하지 않는다 */
            password: string;
        };
        PortalPrefillDto: {
            /** @description 학과 코드. 포털 학과명을 못 찾으면 빈 배열 */
            departments: string[];
            gradeLevel?: number;
            /**
             * @description 프로필 enrollment_status
             * @enum {string}
             */
            enrollmentStatus?: "enrolled" | "on_leave";
        };
        PortalVerifiedDto: {
            /** @enum {string} */
            method: "portal";
            /** Format: date-time */
            verifiedAt: string;
            prefill: components["schemas"]["PortalPrefillDto"];
        };
        SjuEmailDto: {
            /**
             * @description @sju.ac.kr 주소만
             * @example student@sju.ac.kr
             */
            sjuEmail: string;
        };
        ConfirmSjuEmailDto: {
            /** @description 인증 링크의 token */
            token: string;
        };
        ScholarshipSummaryDto: {
            /**
             * Format: uuid
             * @description notices.id
             */
            id: string;
            name: string;
            organization: string | null;
            /** @enum {string|null} */
            category: "internal" | "external_recommended" | "external_direct" | null;
            /** @enum {string|null} */
            applyRoute: "school" | "institution" | "both" | null;
            /**
             * Format: date-time
             * @description 가장 이른 마감 단계(is_deadline)의 end. 날짜만 있으면 그날 23:59:59 KST. 없으면 null
             */
            deadline: string | null;
            /** @example 300만원 */
            amountSummary: string | null;
            url: string | null;
            /** Format: date-time */
            postedAt: string | null;
        };
        ScholarshipListDto: {
            items: components["schemas"]["ScholarshipSummaryDto"][];
            total: number;
            page: number;
            limit: number;
        };
        ScholarshipAttachmentDto: {
            name: string;
            /** @enum {string} */
            kind: "pdf" | "hwp" | "hwpx" | "other";
        };
        ScholarshipDetailDto: {
            /**
             * Format: uuid
             * @description notices.id
             */
            id: string;
            name: string;
            organization: string | null;
            /** @enum {string|null} */
            category: "internal" | "external_recommended" | "external_direct" | null;
            /** @enum {string|null} */
            applyRoute: "school" | "institution" | "both" | null;
            /**
             * Format: date-time
             * @description 가장 이른 마감 단계(is_deadline)의 end. 날짜만 있으면 그날 23:59:59 KST. 없으면 null
             */
            deadline: string | null;
            /** @example 300만원 */
            amountSummary: string | null;
            url: string | null;
            /** Format: date-time */
            postedAt: string | null;
            /** @description 자격요건 스키마 v1 레코드 전체 (근거 포함) */
            record: {
                [key: string]: unknown;
            };
            bodyText: string;
            attachments: components["schemas"]["ScholarshipAttachmentDto"][];
        };
        ConditionSummaryDto: {
            /** @example conditions[3].any_of[0][1] */
            path: string;
            /** @example gpa */
            type: string;
            /** @enum {string} */
            state: "met" | "unmet" | "unknown" | "client_side";
            /** @description client_side 조건의 실효 기준값 (그 외 조건의 기준값은 JDG-2) */
            criteria?: {
                [key: string]: unknown;
            };
        };
        DuplicateSummaryDto: {
            /** @enum {string} */
            result: "ok" | "reduced" | "conflict" | "unknown";
            /** @description 이미 받는 장학금 쪽 영향 개수 (목록은 개수만, 내용은 JDG-2) */
            affectsExistingCount: number;
        };
        TrackSummaryDto: {
            track: number;
            name?: string;
            /** @enum {string} */
            result: "eligible" | "check_needed" | "ineligible" | "needs_client";
            duplicate: components["schemas"]["DuplicateSummaryDto"];
        };
        JudgmentSummaryDto: {
            /**
             * Format: uuid
             * @description notices.id
             */
            scholarshipId: string;
            /** @enum {string} */
            result: "eligible" | "check_needed" | "ineligible" | "needs_client";
            /** @description 근거 문장(reason·evidence)이 없는 경량 조건 목록. any_of 묶음 행 뒤에 멤버 행이 이어진다. 프론트는 any_of 를 항상 멤버 행으로 다시 합성한다. */
            conditions: components["schemas"]["ConditionSummaryDto"][];
            /** @description self_checks 개수 (문장은 JDG-2) */
            selfChecksCount: number;
            /** @description unparsed 개수 (문장은 JDG-2) */
            unparsedCount: number;
            /** @description track_selection = one_of 일 때만 */
            byTrack?: components["schemas"]["TrackSummaryDto"][];
            duplicate: components["schemas"]["DuplicateSummaryDto"];
            deadlinePassed: boolean;
        };
        JudgmentListDto: {
            /**
             * Format: date-time
             * @description 판정에 쓴 프로필의 마지막 저장 시각
             */
            profileUpdatedAt: string;
            /** @description 경량 판정. 근거·사유 문장은 JDG-2 */
            items: components["schemas"]["JudgmentSummaryDto"][];
        };
        EvidenceDto: {
            /** @description 공고 원문의 정확한 부분 문자열 */
            quote: string;
            /** @description 출처 필드 (body · 첨부파일명 · CSV 컬럼명) */
            source_field?: string;
        };
        ConditionJudgmentDto: {
            /** @example conditions[3].any_of[0][1] */
            path: string;
            /**
             * @description 조건 타입. OR 묶음 자체는 any_of. 묶음 행의 state 는 멤버 상태의 합성이라 멤버에 unknown 과 client_side 가 섞이면 client_side 가 된다. 프론트는 any_of 를 항상 멤버 행(path 가 `.any_of[g][k]` 인 행)으로 다시 합성한다.
             * @example gpa
             */
            type: string;
            /**
             * @description unknown 이면 확정하지 않은 것(→ check_needed). 직전·직직전 학기는 대상 학기에서 바로 앞 정규학기부터 거슬러 올라가며 휴학만 건너뛰고, 행이 없거나 성적이 빈 학기를 만나면 unknown
             * @enum {string}
             */
            state: "met" | "unmet" | "unknown" | "client_side";
            /**
             * @description 학생용 한 줄 사유
             * @example 직전학기(2026-1) 평점 3.2 < 기준 3.5
             */
            reason: string;
            evidence: components["schemas"]["EvidenceDto"] | null;
            /**
             * @description 레코드 조건의 기준값 (evidence 제외, 최종학년·5년제 override 반영한 실효값). 예: gpa {term, min, scale}, income {basis, max}. client_side 조건은 브라우저가 이 값으로 최종 판정한다. 여부를 몰라 기준이 갈려 unknown 인 조건에는 없다.
             * @example {
             *       "basis": "kosaf_bracket",
             *       "max": 8
             *     }
             */
            criteria?: {
                [key: string]: unknown;
            };
        };
        TextWithEvidenceDto: {
            text: string;
            evidence: components["schemas"]["EvidenceDto"] | null;
        };
        DuplicateReasonDto: {
            /**
             * @description 규칙 타입 (규칙이 없으면 none)
             * @example tuition_cap_difference
             */
            rule: string;
            /** @enum {string} */
            effect: "ok" | "reduced" | "conflict" | "unknown";
            /** @description 학생용 한 줄 사유 */
            text: string;
            evidence: components["schemas"]["EvidenceDto"] | null;
        };
        AffectsExistingDto: {
            receiptName: string;
            /** Format: uuid */
            scholarshipId: string;
            /** @enum {string} */
            effect: "canceled" | "reduced" | "unknown";
            /** @description reduced 일 때 줄어든 예상 금액 (모르면 null) */
            expectedAmountKrw?: number | null;
            text: string;
            evidence: components["schemas"]["EvidenceDto"] | null;
        };
        DuplicateDto: {
            /**
             * @description 지원하려는 공고 쪽 결과. conflict → 최종 ineligible, unknown → check_needed. reduced·affectsExisting 은 판정을 바꾸지 않고 경고로만 쓴다.
             * @enum {string}
             */
            result: "ok" | "reduced" | "conflict" | "unknown";
            /** @description reduced 일 때 예상 금액 (등록금을 모르면 null = 줄어들 수 있음) */
            expectedAmountKrw?: number | null;
            /** @description reduced 일 때 원래 금액 */
            originalAmountKrw?: number | null;
            /** @description 이 공고의 규칙별 근거 */
            reasons: components["schemas"]["DuplicateReasonDto"][];
            /** @description 이미 받는 장학금(서비스 공고) 쪽 영향 */
            affectsExisting: components["schemas"]["AffectsExistingDto"][];
        };
        TrackJudgmentDto: {
            /** @description tracks 배열 인덱스 */
            track: number;
            name?: string;
            /** @enum {string} */
            result: "eligible" | "check_needed" | "ineligible" | "needs_client";
            /** @description 중복수혜(conflict·unknown)가 이 유형의 result 를 정한 경우의 사유 */
            reason?: string;
            duplicate: components["schemas"]["DuplicateDto"];
        };
        JudgmentDto: {
            /**
             * Format: uuid
             * @description notices.id
             */
            scholarshipId: string;
            /**
             * @description needs_client = client_side 조건이 남아 브라우저가 최종 판정
             * @enum {string}
             */
            result: "eligible" | "check_needed" | "ineligible" | "needs_client";
            conditions: components["schemas"]["ConditionJudgmentDto"][];
            selfChecks: components["schemas"]["TextWithEvidenceDto"][];
            unparsed: components["schemas"]["TextWithEvidenceDto"][];
            /** @description track_selection = one_of 일 때만 */
            byTrack?: components["schemas"]["TrackJudgmentDto"][];
            /** @description 대표 유형의 중복수혜 판정 (one_of 는 가장 좋은 결과의 유형) */
            duplicate: components["schemas"]["DuplicateDto"];
            deadlinePassed: boolean;
        };
        ExportCalendarDto: {
            /** @description .ics 에 넣을 공고 id (notices.id). 중복은 하나로 본다. 게시되지 않았거나 없는 id 는 조용히 건너뛴다. */
            scholarshipIds: string[];
        };
        AdminLoginDto: {
            username: string;
            /** Format: password */
            password: string;
        };
        AdminLoginResponseDto: {
            /** @description 관리자 JWT (HS256, aud=admin, 8시간) */
            accessToken: string;
            /**
             * @description 초
             * @example 28800
             */
            expiresIn: number;
            username: string;
        };
        AdminMeDto: {
            username: string;
        };
        CollectionOptionsDto: {
            /** @description 목록 페이지 수 */
            maxPages?: number;
            /**
             * @description 이 날짜 이후 공고만 (YYYY-MM-DD)
             * @example 2026-12-01
             */
            since?: string;
            /** @description 새 공고만 */
            onlyNew?: boolean;
            /** @description 첨부파일 수집 요청. 실제로 받을지는 워커 SEJONG_ATTACHMENTS_ENABLED가 결정 (ADR-009) */
            attachments?: boolean;
        };
        CreateCollectionRunDto: {
            /**
             * @example sejong_board
             * @enum {string}
             */
            source: "sejong_board" | "kosaf_api";
            /**
             * @deprecated
             * @description 더 이상 쓰지 않음 (무시됨). 요청자는 로그인한 관리자 아이디로 기록된다
             */
            requestedBy?: string;
            options?: components["schemas"]["CollectionOptionsDto"];
        };
        /** @enum {string} */
        CollectionRunTrigger: "manual" | "schedule";
        /** @enum {string} */
        CollectionRunStatus: "queued" | "running" | "succeeded" | "failed" | "cancelled";
        CollectionRunDto: {
            /** Format: uuid */
            id: string;
            /** @example sejong_board */
            source: string;
            trigger: components["schemas"]["CollectionRunTrigger"];
            requestedBy: string | null;
            status: components["schemas"]["CollectionRunStatus"];
            options: components["schemas"]["CollectionOptionsDto"];
            cancelRequested: boolean;
            /** Format: date-time */
            requestedAt: string;
            /** Format: date-time */
            startedAt: string | null;
            /** Format: date-time */
            finishedAt: string | null;
            /** Format: date-time */
            heartbeatAt: string | null;
            /** @description 워커 식별자 (호스트명-PID) */
            workerId: string | null;
            /** @description { phase: "listing"|"fetching"|"saving", listed, processed, total?, current? } */
            progress: {
                [key: string]: unknown;
            } | null;
            /** @description pipeline RunResult: { counts: {new, changed, unchanged, skipped, failed}, listed, warnings[], errors[], attachments_enabled, cancelled, dry_run } */
            result: {
                [key: string]: unknown;
            } | null;
            /** @description 실패 사유 한 줄 */
            error: string | null;
            /** @description queued인데 10분 넘게 대기 또는 running인데 heartbeat가 2분 넘게 없음 (워커가 꺼졌을 가능성) */
            stale: boolean;
        };
        RunInProgressErrorDto: {
            /** @example 404 */
            statusCode: number;
            /**
             * @description VALIDATION_FAILED · NOT_FOUND · RUN_IN_PROGRESS · RUN_FINISHED 등 (docs tech/api/00-common.md)
             * @example RUN_IN_PROGRESS
             */
            code: string;
            /** @example Cannot GET /admin/session */
            message: string;
            /** @description 이미 대기·실행 중인 실행 */
            run: components["schemas"]["CollectionRunDto"];
        };
        RunLogLineDto: {
            /** @description 실행마다 1부터 */
            seq: number;
            /** Format: date-time */
            at: string;
            /** @enum {string} */
            level: "info" | "warn" | "error";
            message: string;
        };
        RunLogsDto: {
            /** @description seq 오름차순 */
            items: components["schemas"]["RunLogLineDto"][];
            /** @description 마지막 줄의 seq. 줄이 없으면 요청한 after, after도 없으면 null */
            nextAfter: number | null;
            /** @description 실행이 끝났고(succeeded·failed·cancelled) 더 줄 로그가 없으면 true */
            done: boolean;
        };
        CollectionScheduleDto: {
            /** @example sejong_board */
            source: string;
            enabled: boolean;
            /**
             * @description HH:MM (Asia/Seoul)
             * @example [
             *       "07:00",
             *       "19:00"
             *     ]
             */
            times: string[];
            options: components["schemas"]["CollectionOptionsDto"];
            /**
             * Format: date-time
             * @description 마지막 자동 요청 슬롯
             */
            lastEnqueuedAt: string | null;
            /** Format: date-time */
            updatedAt: string;
        };
        UpdateCollectionScheduleDto: {
            enabled: boolean;
            /**
             * @description HH:MM 24시간 (Asia/Seoul), 1~6개, 중복 불가
             * @example [
             *       "07:00",
             *       "19:00"
             *     ]
             */
            times: string[];
            /** @description 생략하면 기존 값 유지 */
            options?: components["schemas"]["CollectionOptionsDto"];
        };
        CreateStructuringRunDto: {
            /**
             * @description 생략하면 전체 출처
             * @enum {string}
             */
            source?: "sejong_board" | "kosaf_api" | "manual";
            /** @default 50 */
            limit: number;
            /**
             * @description Batch API (50% 할인, 최대 24시간)
             * @default false
             */
            batch: boolean;
            /**
             * @description 실패한 공고도 다시 대상에 포함
             * @default false
             */
            retryFailed: boolean;
        };
        /** @enum {string} */
        StructuringRunStatus: "estimating" | "awaiting_approval" | "queued" | "running" | "succeeded" | "failed" | "cancelled";
        StructuringOptionsDto: {
            /** @enum {string} */
            source?: "sejong_board" | "kosaf_api" | "manual";
            limit: number;
            batch: boolean;
            retryFailed: boolean;
        };
        StructuringRunDto: {
            /** Format: uuid */
            id: string;
            trigger: components["schemas"]["CollectionRunTrigger"];
            requestedBy: string | null;
            status: components["schemas"]["StructuringRunStatus"];
            options: components["schemas"]["StructuringOptionsDto"];
            /** @description 워커가 쓴 예상 비용: { targets, excluded, mode, model, inputTokens, outputTokens, estCostUsd, worstCostUsd, limitUsd, allowed, mock } */
            estimate: {
                [key: string]: unknown;
            } | null;
            /** Format: date-time */
            estimatedAt: string | null;
            approvedBy: string | null;
            /** Format: date-time */
            approvedAt: string | null;
            cancelRequested: boolean;
            /** Format: date-time */
            requestedAt: string;
            /** Format: date-time */
            startedAt: string | null;
            /** Format: date-time */
            finishedAt: string | null;
            /** Format: date-time */
            heartbeatAt: string | null;
            /** @description 호스트명-PID */
            workerId: string | null;
            /** @description { phase: "estimating"|"submitting"|"waiting_batch"|"structuring"|"saving", processed, total, batchId? } */
            progress: {
                [key: string]: unknown;
            } | null;
            /** @description { counts, failedReasons, usage, costUsd, batchId, quotesTotal, quotesFailed, unparsedMoved, mock, cancelled } */
            result: {
                [key: string]: unknown;
            } | null;
            /** @description 실패 사유 한 줄 */
            error: string | null;
            /**
             * Format: date-time
             * @description estimatedAt + 60분. 이 시각이 지나면 승인은 409 ESTIMATE_STALE
             */
            approveExpiresAt: string | null;
        };
        StructuringRunActiveErrorDto: {
            /** @example 404 */
            statusCode: number;
            /**
             * @description VALIDATION_FAILED · NOT_FOUND · RUN_IN_PROGRESS · RUN_FINISHED 등 (docs tech/api/00-common.md)
             * @example STRUCTURING_RUN_ACTIVE
             */
            code: string;
            /** @example Cannot GET /admin/session */
            message: string;
            run?: components["schemas"]["StructuringRunDto"];
        };
        StructuringRunListDto: {
            /** @description 최신순 */
            items: components["schemas"]["StructuringRunDto"][];
        };
        NoticeCountsDto: {
            collected: number;
            failed: number;
            published: number;
            hidden: number;
        };
        NoticeTotalsDto: {
            collected: number;
            failed: number;
            published: number;
            hidden: number;
            structured: number;
        };
        StructuringSummaryDto: {
            notices: components["schemas"]["NoticeTotalsDto"];
            /** @description 출처별 공고 수 (키: sejong_board · kosaf_api · manual 등) */
            bySource: {
                [key: string]: components["schemas"]["NoticeCountsDto"];
            };
            /** @description 구조화 실행 result.costUsd 합 (mock 제외) */
            totalCostUsd: number;
        };
        CreateNoticeFormDto: {
            title: string;
            organization?: string;
            /** @description 원문 주소 (http/https) */
            url?: string;
            /** @description 공고 본문 텍스트 */
            bodyText: string;
            /** @description PDF 최대 3개, 각 20MB. 텍스트만 추출해 저장하고 원본은 저장하지 않는다 */
            files?: string[];
        };
        NoticeAttachmentDto: {
            name: string;
            /** @enum {string} */
            kind: "pdf" | "hwp" | "hwpx" | "other";
            url?: string;
            /** @description 추출한 텍스트 */
            text?: string;
            skipped_reason?: string;
        };
        NoticeDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            source: "sejong_board" | "kosaf_api" | "manual";
            sourceId: string;
            url: string | null;
            title: string;
            organization: string | null;
            /** Format: date-time */
            postedAt: string | null;
            /** @enum {string} */
            noticeType: "application" | "result" | "payment" | "other";
            /** @enum {string} */
            status: "collected" | "structured" | "failed" | "published" | "hidden";
            statusReason: string | null;
            needsReview: boolean;
            /** Format: uuid */
            currentRecordId: string | null;
            /** Format: date-time */
            updatedAt: string;
            bodyText: string;
            attachments: components["schemas"]["NoticeAttachmentDto"][];
            /** Format: date-time */
            firstSeenAt: string;
            /** Format: date-time */
            fetchedAt: string;
        };
        NoticeSummaryDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            source: "sejong_board" | "kosaf_api" | "manual";
            sourceId: string;
            url: string | null;
            title: string;
            organization: string | null;
            /** Format: date-time */
            postedAt: string | null;
            /** @enum {string} */
            noticeType: "application" | "result" | "payment" | "other";
            /** @enum {string} */
            status: "collected" | "structured" | "failed" | "published" | "hidden";
            statusReason: string | null;
            needsReview: boolean;
            /** Format: uuid */
            currentRecordId: string | null;
            /** Format: date-time */
            updatedAt: string;
        };
        NoticeListDto: {
            items: components["schemas"]["NoticeSummaryDto"][];
            total: number;
            page: number;
            limit: number;
        };
        ScholarshipRecordVersionDto: {
            /** Format: uuid */
            id: string;
            version: number;
            record: {
                [key: string]: unknown;
            };
            /** @enum {string} */
            structuredBy: "llm" | "admin";
            model: string | null;
            createdBy: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        NoticeDetailDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            source: "sejong_board" | "kosaf_api" | "manual";
            sourceId: string;
            url: string | null;
            title: string;
            organization: string | null;
            /** Format: date-time */
            postedAt: string | null;
            /** @enum {string} */
            noticeType: "application" | "result" | "payment" | "other";
            /** @enum {string} */
            status: "collected" | "structured" | "failed" | "published" | "hidden";
            statusReason: string | null;
            needsReview: boolean;
            /** Format: uuid */
            currentRecordId: string | null;
            /** Format: date-time */
            updatedAt: string;
            bodyText: string;
            attachments: components["schemas"]["NoticeAttachmentDto"][];
            /** Format: date-time */
            firstSeenAt: string;
            /** Format: date-time */
            fetchedAt: string;
            /** @description 구조화 버전 (최신 버전이 먼저) */
            records: components["schemas"]["ScholarshipRecordVersionDto"][];
        };
        UpdateNoticeStatusDto: {
            /** @enum {string} */
            status: "published" | "hidden";
            reason?: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    HealthController_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 서버와 DB 정상 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthStatusDto"];
                };
            };
            /** @description DB 연결 실패 */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthStatusDto"];
                };
            };
        };
    };
    AuthController_signup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignupDto"];
            };
        };
        responses: {
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AcceptedDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AuthController_verifyEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VerifyEmailDto"];
            };
        };
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description VALIDATION_FAILED · TOKEN_INVALID (없음·만료·사용됨 구분 안 함) · PASSWORD_MISMATCH (토큰은 소모하지 않음) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED (토큰당 10분 10회, IP당 10분 50회) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AuthController_resend: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ResendVerificationDto"];
            };
        };
        responses: {
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AcceptedDto"];
                };
            };
            /** @description RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AuthController_login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccessTokenDto"];
                };
            };
            /** @description INVALID_CREDENTIALS */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description EMAIL_NOT_VERIFIED */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AuthController_refresh: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccessTokenDto"];
                };
            };
            /** @description REFRESH_INVALID */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AuthController_logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    MeController_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    MeController_delete: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeleteMeDto"];
            };
        };
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED (사용자당 10분 10회) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    MeController_getProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileDataDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description 저장된 프로필 없음 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    MeController_putProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ProfileDataDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileDataDto"];
                };
            };
            /** @description VALIDATION_FAILED · SENSITIVE_FIELD_REJECTED (client_only 포함) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STUDENT_NOT_VERIFIED (재학생 인증 전) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StudentVerificationController_verifyByPortal: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PortalVerifyDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PortalVerifiedDto"];
                };
            };
            /** @description VALIDATION_FAILED · PORTAL_AUTH_FAILED (포털 로그인 실패) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description NOT_ENROLLED (재학·휴학 아님) · PORTAL_ACCOUNT_LOCKED (포털 계정 잠김, 해당 학번 24시간 차단) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STUDENT_ID_IN_USE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description PORTAL_UNAVAILABLE (포털 장애·응답 이상·PORTAL_AUTH_ENABLED=false) */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StudentVerificationController_requestEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SjuEmailDto"];
            };
        };
        responses: {
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AcceptedDto"];
                };
            };
            /** @description VALIDATION_FAILED (@sju.ac.kr 주소가 아님) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StudentVerificationController_confirmEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfirmSjuEmailDto"];
            };
        };
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description VALIDATION_FAILED · TOKEN_INVALID (없음·만료·사용됨·남의 토큰 구분 안 함) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description SJU_EMAIL_IN_USE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    ScholarshipsController_list: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
                category?: "internal" | "external_recommended" | "external_direct";
                applyRoute?: "school" | "institution" | "both";
                /** @description open: 마감이 지나지 않았거나 마감이 없는 공고 */
                deadline?: "open" | "all";
                /** @description deadline: 마감 임박순 (마감 없는 공고는 뒤), recent: 게시일 최신순 */
                sort?: "deadline" | "recent";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScholarshipListDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    ScholarshipsController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description notices.id */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScholarshipDetailDto"];
                };
            };
            /** @description 게시되지 않았거나 없음 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    JudgmentsController_list: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JudgmentListDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STUDENT_NOT_VERIFIED (재학생 인증 전) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description PROFILE_NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED (JDG-1·2 합산 사용자당 1분 60회) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    JudgmentsController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description notices.id */
                scholarshipId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JudgmentDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STUDENT_NOT_VERIFIED (재학생 인증 전) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description PROFILE_NOT_FOUND · NOT_FOUND (게시되지 않았거나 없는 공고) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED (JDG-1·2 합산 사용자당 1분 60회) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CalendarController_export: {
        parameters: {
            query?: never;
            header?: {
                /** @description text/calendar */
                Accept?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ExportCalendarDto"];
            };
        };
        responses: {
            /** @description iCalendar 파일 (UTF-8) */
            200: {
                headers: {
                    /** @description attachment; filename="sejong-scholarships.ics" */
                    "Content-Disposition"?: string;
                    /** @description 게시되지 않았거나 없어서 건너뛴 id 수 */
                    "X-Skipped-Count"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "text/calendar": string;
                };
            };
            /** @description VALIDATION_FAILED (uuid 배열 1~200) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STUDENT_NOT_VERIFIED (재학생 인증 전) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AdminAuthController_login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdminLoginDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminLoginResponseDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description INVALID_CREDENTIALS */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description 관리자 설정(env)이 없음 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RATE_LIMITED — IP당 10분 5회 실패, 전체 10분 50회 실패 */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    AdminAuthController_me: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminMeDto"];
                };
            };
            /** @description UNAUTHORIZED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionRunsController_list: {
        parameters: {
            query?: {
                source?: "sejong_board" | "kosaf_api";
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionRunDto"][];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionRunsController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateCollectionRunDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionRunDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RUN_IN_PROGRESS — 같은 출처가 대기·실행 중 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RunInProgressErrorDto"];
                };
            };
        };
    };
    CollectionRunsController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionRunDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionRunsController_cancel: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionRunDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description RUN_FINISHED — 이미 끝난 실행 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionRunsController_logs: {
        parameters: {
            query?: {
                /** @description 이 seq 이후(초과)의 줄만. 생략하면 처음부터 */
                after?: number;
                limit?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RunLogsDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionSchedulesController_list: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionScheduleDto"][];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 없는 source) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    CollectionSchedulesController_update: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                source: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCollectionScheduleDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CollectionScheduleDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 없는 source) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_list: {
        parameters: {
            query?: {
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunListDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateStructuringRunDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description STRUCTURING_RUN_ACTIVE — 진행 중인 구조화 실행이 있음 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunActiveErrorDto"];
                };
            };
        };
    };
    StructuringRunsController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_approve: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description INVALID_STATUS(승인 대기가 아님) · ESTIMATE_NOT_ALLOWED(allowed=false) · ESTIMATE_STALE(예상 후 60분 경과) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_cancel: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringRunDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description INVALID_STATUS — 이미 끝난 실행 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_logs: {
        parameters: {
            query?: {
                /** @description 이 seq 이후(초과)의 줄만. 생략하면 처음부터 */
                after?: number;
                limit?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RunLogsDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    StructuringRunsController_summary: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StructuringSummaryDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    NoticesController_list: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
                status?: "collected" | "structured" | "failed" | "published" | "hidden";
                source?: "sejong_board" | "kosaf_api" | "manual";
                /** @description 제목 검색 (부분 일치, 대소문자 무시) */
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoticeListDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    NoticesController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["CreateNoticeFormDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoticeDto"];
                };
            };
            /** @description VALIDATION_FAILED · FILE_REJECTED (PDF가 아님·크기·개수 초과) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    NoticesController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoticeDetailDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    NoticesController_updateStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateNoticeStatusDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoticeDto"];
                };
            };
            /** @description VALIDATION_FAILED */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description UNAUTHORIZED — 관리자 JWT가 아니거나 만료됨 (학생 토큰 포함) */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Authorization 헤더 없음 (또는 리소스 없음) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description NO_RECORD — published인데 구조화 결과가 없음 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
}
