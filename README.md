# KM Framework for Node.js (Express 5 + TypeScript)

Express 5 기반의 **모듈형(Domain-Driven) 아키텍처**와 실무 표준 기능(로깅 필터, 공통 응답 래퍼, 전역 예외 처리, 절대 경로 별칭, 환경별 설정 분리)이 통합된 TypeScript 백엔드 프레임워크입니다.

> **목표**: 웹과 모바일 앱을 동시에 지원하는 견고한 단일 Node.js (TypeScript) 백엔드 프레임워크 구성

## 📚 Documentation
[![Notion Docs](https://shields.io)](https://pentagonal-motion-f1a.notion.site/KM-Framework-42b33458b2ca802bb992d5fbe753c234?pvs=73)

---

## 📦 1. 설치 및 초기 세팅

> Docker 추가 예정
```bash
# 1. 프로젝트 초기화
npm init -y

# 2. 핵심 런타임 의존성 설치 (필수)
npm install express@5 winston dotenv cors

# 3. TypeScript 및 개발용 의존성 설치 (필수)
npm install -D typescript @types/node @types/express @types/cors tsx cross-env tsc-alias

# 4. TypeScript 설정 파일 생성 (생략 가능)
npx tsc --init
npm i zod


```
*(참고: TypeScript 전환 후에는 `module-alias` 대신 `tsconfig.json`의 `paths`와 `tsx`, `tsc-alias`를 사용합니다.)*

---

## 📂 2. 프로젝트 폴더 구조

```text
src/
├── config/                 # 환경변수(.env) 로드 및 앱 전역 설정 (@config)
├── core/                   # Core 인프라 및 공통 모듈 (@core/*)
│   ├── errors/             # 커스텀 에러 클래스 (AppError.ts) (@errors/*)
│   ├── logger/             # Winston 로거 및 HTTP 로깅 필터 (Logger.ts, LoggerFilter.ts) (@logger/*)
│   ├── middlewares/        # 공통 미들웨어 (응답 포맷, 전역 에러 핸들러) (@middlewares/*)
│   └── types/              # Express 타입 확장 및 전역(global) 타입 선언 (.d.ts)
├── modules/                # 도메인별 비즈니스 로직 모듈 (@modules/*)
│   └── api/                # API 컨트롤러, 서비스, 레포지토리, DTO (@api/*)
├── routes/                 # 전체 API 라우팅 통합 관리 (index.routes.ts) (@routes/*)
├── utils/                  # 공통 유틸리티 및 헬퍼 함수 (@utils/*)
└── server.ts               # Express 서버 진입점 및 전역 객체(AppError, logger) 초기화
```

---

## 🛠 3. 핵심 기능 및 사용 가이드

### ① 환경별 설정 로더 (`@config`)
`NODE_ENV` 값(`local`, `dev`, `prd`)에 따라 `src/config/.env.{NODE_ENV}` 파일을 자동으로 로드합니다.

### ② 도메인 모듈 구조 (`src/modules/*`) *(TypeScript 전환 진행 중)*
각 기능(도메인)별로 `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`를 한 폴더에 모아 개발자 간 작업 영역을 격리합니다.

* **라우터 (`*.routes.ts`)**: URL 경로와 컨트롤러 매핑만 담당
* **컨트롤러 (`*.controller.ts`)**: `req` 데이터 추출 및 검증 후 서비스 호출 및 `res.success()` 반환
* **서비스 (`*.service.ts`)**: `req`, `res` 없이 순수 비즈니스 로직 수행 및 예외 시 `throw new AppError()`

### ③ 전역 HTTP 로깅 필터 (`LoggerFilter.ts`)
모든 요청(`query`, `params`, `body`)과 응답(`statusCode`, 소요 시간, 반환 데이터)을 가로채어 콘솔 및 `logs/app_YYYYMMDD.log`에 정렬하여 기록합니다. (전역 `logger` 객체로 어디서든 `import` 없이 호출 가능)

### ④ 표준 API 응답 포맷 (`response.middleware.ts`)
모든 컨트롤러에서 별도 `import` 없이 `res.success()`와 `res.fail()`을 호출하여 일관된 JSON 레이아웃으로 응답합니다.

### ⑤ 표준 Error 포맷 & 전역 예외 처리 (`AppError.ts` & `errorHandler.middleware.ts`)
Express 5 네이티브 비동기 에러 처리를 통해 서비스단에서 `throw new AppError(...)`만 던지면 `try-catch`나 `next(err)` 없이도 `errorHandler`가 자동으로 포착하여 로그 기록 및 `res.fail` 응답을 처리합니다.

**표준 응답 JSON 포맷 예시:**
```typescript
// 성공 응답
res.success({ msg: 'Hello World!', env: config.env });
{
    "success": true,
    "message": "정상적으로 처리되었습니다.",
    "data": {
        "msg": "Hello World!",
        "env": "local"
    },
    "timestamp": "2026-12-03T13:10:23.719Z",
    "traceId": "14e5dbc9-af97-43be-bd60-7ce18762957c"
}
```
```typescript
// 실패 응답
res.fail('요청하신 경로(/api/login1)를 찾을 수 없습니다.', 404, 'NOT_FOUND');
{
    "success": false,
    "code": "NOT_FOUND",
    "message": "요청하신 경로(/api/login1)를 찾을 수 없습니다.",
    "data": null,
    "timestamp": "2026-11-29T13:44:44.189Z",
    "traceId": "2905c6eb-a7cc-4ae9-b9ba-87635855c51c"
}
```
### ⑥ 서버 진입점 및 미들웨어 파이프라인 (`src/server.ts`)
모든 HTTP 요청은 아래 6단계 파이프라인을 순서대로 거쳐 일관된 로깅, 응답 포맷, 예외 처리를 보장합니다.

1. **요청 파싱 (`express.json`)**: JSON 요청 본문(Body) 파싱
2. **로깅 & 응답 래퍼 (`loggerFilter`, `responseHandler`)**: 요청/응답 로깅 및 `res.success()`, `res.fail()` 메서드 주입
3. **비즈니스 라우터 (`indexRoutes`)**: `/api` 하위 도메인별 라우터 연결
4. **404 Not Found 핸들러**: 정의되지 않은 경로 요청 시 `AppError(404)` 생성 후 에러 핸들러로 전달
5. **전역 예외 핸들러 (`errorHandler`)**: 모든 동기/비동기 에러를 포착해 로그 기록 후 표준 실패 JSON 반환

```typescript
// src/server.ts 핵심 파이프라인 요약
app.use(requestHandler); // requestContext -> RequestContextHolder(Spring)
app.use(express.json());
app.use(loggerFilter);
app.use(responseHandler);

app.use(indexRoutes); // 비즈니스 API

app.use((req, res, next) => {
  next(new AppError(`요청하신 경로(${req.originalUrl})를 찾을 수 없습니다.`, 404, 'NOT_FOUND'));
});
app.use(errorHandler);
```

---

## ▶️ 4. 실행 명령어 (`package.json`)

```json
{
  "scripts": {
    "local": "cross-env NODE_ENV=local tsx watch src/server.ts",
    "dev": "cross-env NODE_ENV=dev tsx watch src/server.ts",
    "build": "tsc && tsc-alias",
    "prd": "cross-env NODE_ENV=prd node dist/server.js"
  }
}
```

```bash
# 로컬 환경 실행 (src/config/.env.local 로드 + 파일 변경 시 자동 재시작)
npm run local

# 개발 서버 환경 실행 (src/config/.env.dev 로드)
npm run dev

# 운영 서버 빌드 및 실행 (src/config/.env.prd 로드)
npm run build && npm run prd
```