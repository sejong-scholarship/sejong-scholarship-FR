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
    "/admin/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** ADM-1 관리자 키 확인 */
        get: operations["AdminSessionController_check"];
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
            source: "sejong_board";
            /** @description 요청한 관리자 이름 (자유 입력) */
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
    AdminSessionController_check: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 키가 맞음 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 키가 없거나 틀림 */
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
                source?: "sejong_board";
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
            /** @description 관리자 키가 없거나 틀림 (또는 리소스 없음) */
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
            /** @description 관리자 키가 없거나 틀림 (또는 리소스 없음) */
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
            /** @description 관리자 키가 없거나 틀림 (또는 리소스 없음) */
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
            /** @description 관리자 키가 없거나 틀림 (또는 리소스 없음) */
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
            /** @description 관리자 키가 없거나 틀림 (또는 없는 source) */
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
            /** @description 관리자 키가 없거나 틀림 (또는 없는 source) */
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
}
