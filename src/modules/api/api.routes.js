const express = require('express');
const router = express.Router();
const apiController = require('@api/api.controller');

// 최종 경로: POST /api/login
router.get('/login', apiController.login);

module.exports = router;