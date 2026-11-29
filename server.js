require('module-alias/register');
const loggerFilter = require('@middlewares/loggerFilter');
const responseHandler = require('@middlewares/response.middleware');
const errorHandler = require('@middlewares/errorHandler.middleware');
const indexRoutes = require('@routes/index.routes');
const config = require('@config');
const express = require('express');

// const cors = require('cors');
const app = express();
const port = process.env.port;
app.use(express.json());

// Logger filter
app.use(loggerFilter);
app.use(responseHandler);

app.get('/', (req, res) => {
  res.send('Hello World!');
});

// 비즈니스 routes
app.use(indexRoutes);

// 없는 경로(404)를 errorHandler로 넘기는 미들웨어
app.use((req, res, next) => {
  const err = new Error(`요청하신 경로(${req.originalUrl})를 찾을 수 없습니다.`);
  err.statusCode = 404;
  err.code = 'NOT_FOUND';
  err.isOperational = true;
  next(err);
});

// Exception 처리
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});