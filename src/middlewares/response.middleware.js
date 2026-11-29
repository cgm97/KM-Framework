const responseHandler = (req, res, next) => {
    res.success = (data = null, message = '성공', statusCode = 200, code = 'SUCCESS') => {
        return res.status(statusCode).json({
            success: true,
            code,
            message,
            data,
            timestamp: new Date().toISOString(),
        });
    };

    res.fail = (message = '요청 처리 중 오류가 발생했습니다.', statusCode = 400, code = 'BAD_REQUEST', data = null) => {
        return res.status(statusCode).json({
            success: false,
            code,
            message,
            data,
            timestamp: new Date().toISOString(),
        });
    };

    next();
};

module.exports = responseHandler;