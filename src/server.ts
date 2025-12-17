import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Sequelize } from 'sequelize-typescript';
import routes from './routes';
import { Project } from './models/Project';
import { Page } from './models/Page';

// Загрузка переменных окружения
dotenv.config();

const app = express();
const PORT = process.env.PORT;

// Проверка API ключа
if (!process.env.MISTRAL_API_KEY) {
  console.warn('⚠️ MISTRAL_API_KEY не найден в .env файле');
  console.warn('AI генерация будет использовать шаблоны');
}

// Настройка Sequelize
const sequelize = new Sequelize(
  process.env.DATABASE_URL || 'postgres://postgres:qw12as12zx34@localhost:5432/convas_db',
  {
    dialect: 'postgres',
    models: [Project, Page],
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  }
);

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'], // React dev servers
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// API Routes
app.use('/api', routes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('❌ Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Внутренняя ошибка сервера',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

// 404 handler
app.use('*', (req: express.Request, res: express.Response) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

// Синхронизация БД и запуск сервера
sequelize.sync({ alter: true })
  .then(() => {
    console.log('✅ Database synchronized');
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📡 API available at: http://localhost:${PORT}/api`);
      console.log(`🤖 AI generation: ${process.env.MISTRAL_API_KEY ? 'enabled' : 'disabled (templates only)'}`);
    });
  })
  .catch((error: any) => {
    console.error('❌ Database synchronization failed:', error);
    process.exit(1);
  });