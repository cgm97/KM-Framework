import { Router } from 'express';
import * as apiController from '@api/api.controller';
import validate from '@middlewares/Validate.middleware';
import {LoginUserSchema} from './api.schema';

const router = Router();

// 최종 경로: POST /api/login 입력값 검증
router.post('/login', validate(LoginUserSchema), apiController.login);

export default router;
