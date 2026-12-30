import { Router } from 'express';
import * as apiController from '@api/api.controller';
import validate from '@middlewares/Validate.middleware';
import {authenticate,requireRoles} from '@middlewares/Auth.middleware';
import {LoginUserSchema} from './api.schema';

const router = Router();

// 최종 경로: POST /api/login 입력값 검증
router.post('/login', validate(LoginUserSchema), apiController.login);

router.get('/user', authenticate, requireRoles("정직원1"), apiController.selectMylnfo);

export default router;
