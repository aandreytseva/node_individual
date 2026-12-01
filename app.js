require('dotenv').config();

const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const session = require('express-session');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { sequelize } = require('./models');
const seed = require('./config/seed');
const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/authRoutes');
const carRoutes = require('./routes/carRoutes');
const brandRoutes = require('./routes/brandRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// Секрет сессии берётся только из .env
if (!process.env.SESSION_SECRET) {
  console.error('Не задан SESSION_SECRET в файле .env (см. пример в README.md)');
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.set('io', io); // доступ к Socket.IO из контроллеров: req.app.get('io')

// Шаблонизатор EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Статические файлы (CSS, клиентский JS)
app.use(express.static(path.join(__dirname, 'public')));

// Логирование Morgan: метод, URL, статус и время выполнения — в терминал и в файл
const logsDir = path.join(__dirname, 'logs');
fs.mkdirSync(logsDir, { recursive: true });
const logStream = fs.createWriteStream(path.join(logsDir, 'requests.log'), { flags: 'a' });
const LOG_FORMAT = ':method :url | :status | :response-time[0] ms';
app.use(morgan(LOG_FORMAT));
app.use(morgan(`[:date[iso]] ${LOG_FORMAT}`, { stream: logStream }));

// Разбор данных форм
app.use(express.urlencoded({ extended: false }));

// Сессии
app.use(session({
  name: 'autosalon.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 2 // 2 часа
  }
}));

// Данные, доступные во всех шаблонах
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.isAdmin = Boolean(req.session.user && req.session.user.role === 'admin');
  res.locals.currentPath = req.path;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

// Функции форматирования для EJS
app.locals.formatPrice = (value) => `${Number(value).toLocaleString('ru-RU', { maximumFractionDigits: 0 })} €`;
app.locals.formatNumber = (value) => Number(value).toLocaleString('ru-RU', { maximumFractionDigits: 0 });
app.locals.formatDate = (value) => (value
  ? new Date(value).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })
  : '—');
app.locals.statusClass = (status) => ({
  'В наличии': 'available',
  Забронирован: 'reserved',
  Продан: 'sold'
}[status] || 'other');

// Маршруты
app.use('/', indexRoutes);
app.use('/', authRoutes);
app.use('/cars', carRoutes);
app.use('/brands', brandRoutes);

// 404 и централизованная обработка ошибок — строго после маршрутов
app.use(notFound);
app.use(errorHandler);

// Socket.IO: подключение клиентов
io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Подключение к PostgreSQL установлено');
    await sequelize.sync();
    await seed();
    server.listen(PORT, () => {
      console.log(`Сервер запущен: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Не удалось запустить приложение:', err.message);
    console.error('Проверьте, что PostgreSQL запущен, база данных создана, а параметры в .env указаны верно.');
    process.exit(1);
  }
}

start();
