const winston = require('winston');
const path = require('path');
const fs = require('fs');

// logs 폴더가 없으면 생성
const logDirectory = path.join(process.cwd(), 'logs');
// const logDirectory = path.join(__dirname, './logs');
if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory);
}

// 현재 날짜를 "yyyyMMdd" 형식으로 가져오는 함수
const getDateString = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');  // 1월은 0부터 시작하므로 +1
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
};

// 커스텀 로그 포맷 정의 (method, url이 없을 때도 깔끔하게 출력되도록 보완)
const customFormat = winston.format.printf((info) => {
    const { timestamp, level, method, url, message } = info;

    // Winston 내부 splat 심볼까지 안전하게 데이터 추출
    const splat = info[Symbol.for('splat')];
    const rawData = info.data || (splat && splat[0] && splat[0].data);

    // 데이터가 실제로 존재하는지 확인 (null, undefined, 빈 객체 {}, 빈 배열 [] 제외)
    let cleanData = null;
    if (rawData && typeof rawData === 'object') {
        // query, params, body 중 비어있는({}) 항목은 제거하고 알맹이만 남김
        const filtered = Object.entries(rawData).reduce((acc, [key, val]) => {
            if (val !== undefined && val !== null && !(typeof val === 'object' && Object.keys(val).length === 0)) {
                acc[key] = val;
            }
            return acc;
        }, {});

        if (Object.keys(filtered).length > 0) {
            cleanData = filtered;
        }
    } else if (rawData) {
        cleanData = rawData;
    }

    const reqInfo = method && url ? `${method} ${url} ` : '';

    // 데이터가 있을 때만 2칸 들여쓰기로 예쁘게 포맷팅, 없으면 빈 문자열
    const dataStr = cleanData
        ? `\n${JSON.stringify(cleanData, null, 2)}`
        : '';

    return `[${timestamp}] ${level.toUpperCase()} ${reqInfo}${message}${dataStr}`;
});

const logger = winston.createLogger({
    level: 'info',  // 로그 레벨 설정 (기본값 'info')
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), // 타임스탬프 설정
        winston.format.splat(),
        customFormat  // 커스텀 로그 포맷 적용
    ),
    transports: [
        new winston.transports.Console(),  // 콘솔 출력
        new winston.transports.File({
            filename: path.join(logDirectory, `app_${getDateString()}.log`),  // 동적으로 날짜가 포함된 파일 이름
            maxsize: 100000000,  // 파일 크기 제한 (예시: 100MB)
            maxFiles: 30         // 최대 파일 개수 (예시: 최대 30일 파일 보관)
        })
    ]
});

module.exports = logger;