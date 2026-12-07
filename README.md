# KM Framework for Node.js (Express 5 + TypeScript)

Express 5 기반의 **모듈형(Domain-Driven) 아키텍처**와 실무 표준 기능(로깅 필터, 공통 응답 래퍼, 전역 예외 처리, 절대 경로 별칭, 환경별 설정 분리)이 통합된 TypeScript 백엔드 프레임워크입니다.

> **KM-Framework는 TypeScript 기반의 명시적 설계(Explicit Design)를 지향합니다.**
> 
> 
> 런타임의 불확실성과 암묵적인 데이터 흐름을 배제하고, 모든 요청과 응답의 규격이 코드 레벨에서 명확하게 드러나는 구조를 추구합니다.
> 

**3대 핵심 지향점**

1. **명시적 계약 (Explicit Contract)**: Zod 스키마를 단일 진실 공급원(SSOT)으로 삼아, 입출력 데이터의 형태와 제약 조건을 숨김없이 코드로 명시합니다.
2. **명확한 책임 분리 (Clear Separation of Concerns)**: `Routes`(검증) → `Controller`(HTTP 중개) → `Service`(비즈니스 로직) 각 계층의 역할과 경계를 엄격히 구분합니다.
3. **종단간 타입 안전성 (End-to-End Type Safety)**: 미들웨어 검증부터 서비스 계층의 DTO(`AutoRequest`, `BodyDto`, `QueryDto` , `ParamsDto`)까지 별도의 타입 단언(`as`) 없이 컴파일 타임에 안전성을 보장합니다.

> **목표**: 웹과 모바일 앱을 동시에 지원하는 견고한 단일 Node.js (TypeScript) 백엔드 프레임워크 구성

## 📚 Documentation
[![Notion Docs](https://shields.io)](https://pentagonal-motion-f1a.notion.site/KM-Framework-42b33458b2ca802bb992d5fbe753c234?pvs=73)

---

## 📦 설치 및 초기 세팅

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