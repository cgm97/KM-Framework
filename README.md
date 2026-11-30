# KM Framework for Node.js (Express 5)

Express 5 기반의 **모듈형(Domain-Driven) 아키텍처**와 실무 표준 기능(로깅 필터, 공통 응답 래퍼, 전역 예외 처리, 절대 경로 별칭, 환경별 설정 분리)이 통합된 백엔드 프레임워크입니다.

목표: 하나의 Node.js 프레임워크 구성
---

## 📦 1. 설치 및 초기 세팅

```bash
# 1. 프로젝트 초기화
npm init -y

# 2. 핵심 의존성 설치
npm install express@5 winston module-alias dotenv

# 3. 개발용 의존성 설치
npm install -D cross-env nodemon
```

### `package.json` 권장 설정
현재 폴더 트리에 맞춘 스크립트 및 경로 별칭(`_moduleAliases`) 설정입니다.

```json
{
  "name": "km-framework",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "local": "cross-env NODE_ENV=local nodemon index.js",
    "dev": "cross-env NODE_ENV=dev nodemon index.js",
    "prd": "cross-env NODE_ENV=prd node index.js"
  },
  "_moduleAliases": {
    "@": "src",
    "@config": "src/config",
    "@middlewares": "src/middlewares",
    "@routes": "src/routes",
    "@api": "src/modules/api"
  }
}
```

---

## 📂 2. 프로젝트 폴더 구조

```text
KM-Framework/
├── server.js                                 # 서버 진입점 (Entry Point)
├── package.json
├── logs/                                    # 일자별 로그 파일 자동 생성 (app_YYYYMMDD.log)
└── src/
    ├── config/                              # 환경별 설정 및 중앙 관리
    │   ├── index.js                         # NODE_ENV 기반 환경변수 자동 로더 (@config)
    │   ├── .env.local                       # 로컬 개발 환경 변수
    │   ├── .env.dev                         # 개발 서버 환경 변수
    │   └── .env.prd                         # 운영 서버 환경 변수
    ├── middlewares/                         # 전역 공통 미들웨어
    │   ├── logger.js                        # Winston 로거 설정
    │   ├── loggerFilter.js                  # 전체 HTTP 요청/응답 필터
    │   ├── response.middleware.js           # 표준 응답 래퍼 (res.success / res.fail)
    │   └── errorHandler.middleware.js       # 전역 예외 처리 핸들러
    ├── modules/                             # 도메인별 비즈니스 모듈 (충돌 방지 격리 구조)
    │   └── api/
    │       ├── api.routes.js                # API 도메인 엔드포인트 정의
    │       ├── api.controller.js            # HTTP 요청 파싱 및 응답 반환
    │       └── api.service.js               # 핵심 비즈니스 로직
    ├── routes/                              # 전체 모듈 라우터 집계 허브
    │   └── index.routes.js
    └── utils/                               # 공통 유틸리티 및 커스텀 에러 클래스

```

---

## 🛠 3. 핵심 기능 및 사용 가이드

### ① 환경별 설정 로더 (`@config`)
`NODE_ENV` 값(`local`, `dev`, `prd`)에 따라 `src/config/.env.{NODE_ENV}` 파일을 자동으로 로드합니다.

```javascript
// src/config/index.js
const path = require('path');
const dotenv = require('dotenv');

const env = process.env.NODE_ENV || 'local';
dotenv.config({ path: path.resolve(__dirname, `.env.${env}`) });

module.exports = {
  env,
  isLocal: env === 'local',
  isDev: env === 'dev',
  isPrd: env === 'prd',
  port: parseInt(process.env.PORT, 10) || 3000,
};
```

* **다른 파일에서 사용 시**:
  ```javascript
  const config = require('@config');
  console.log(config.env, config.port);
  ```

### ② 도메인 모듈 구조 (`src/modules/*`)
각 기능(도메인)별로 `*.routes.js`, `*.controller.js`, `*.service.js`를 한 폴더에 모아 개발자 간 작업 영역을 격리합니다.

* **라우터 (`api.routes.js`)**: URL 경로와 컨트롤러 매핑만 담당
* **컨트롤러 (`api.controller.js`)**: `req` 데이터 추출 후 서비스 호출 및 `res.success()` 반환
* **서비스 (`api.service.js`)**: `req`, `res` 없이 순수 비즈니스 로직 수행 및 예외 시 `throw new AppError()`

### ③ 전역 HTTP 로깅 필터 (`loggerFilter.js`)
모든 요청(`query`, `params`, `body`)과 응답(`statusCode`, 소요 시간, 반환 데이터)을 가로채어 콘솔 및 `logs/app_YYYYMMDD.log`에 예쁘게 정렬(Pretty)하여 기록합니다.

### ④ 표준 API 응답 포맷 (`response.middleware.js`)
모든 컨트롤러에서 별도 `require` 없이 `res.success()`와 `res.fail()`을 호출하여 일관된 JSON 레이아웃으로 응답합니다.

**응답 JSON 포맷 예시:**
```javascript
// 성공 응답
res.success(output, '로그인에 성공했습니다.');
```
```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "로그인에 성공했습니다.",
  "data": { "id": 1, "name": "홍길동" },
  "timestamp": "2026-11-29T13:37:00.000Z"
}
```
```javascript
// 실패 응답
res.fail('요청하신 경로(/api/login1)를 찾을 수 없습니다.', 400, 'BAD_REQUEST');
```
```json
{
    "success": false,
    "code": "NOT_FOUND",
    "message": "c",
    "data": null,
    "timestamp": "2026-11-29T13:44:44.189Z"
}
```

### ⑤ 전역 예외 처리 (`errorHandler.middleware.js` & Express 5)
Express 5 네이티브 비동기 에러 처리를 통해 서비스단에서 `throw`만 던지면 `try-catch`나 `next(err)` 없이도 `errorHandler`가 자동으로 포착하여 로그 기록 및 `res.fail` 응답을 처리합니다.

---

## ▶️ 4. 실행 명령어

```bash
# 로컬 환경 실행 (src/config/.env.local 로드)
npm run local

# 개발 서버 환경 실행 (src/config/.env.dev 로드)
npm run dev

# 운영 서버 환경 실행 (src/config/.env.prd 로드)
npm run prd
```
