const express = require('express');
const apiService = require('@api/api.service.js');

exports.login = async (req, res, next) => {
    try {
        // 1. 요청 데이터 추출
        const { email, password } = req.body;

        // 2. 비즈니스 로직은 서비스에 위임
        const output = await apiService.login("email", "password");
        console.log(process.env.NODE_ENV)
        // 3. 표준 레이아웃으로 응답 반환
        res.success(output, '로그인에 성공했습니다.');
    } catch (error) {
        next(error); // 에러 핸들러로 전달
    }
};