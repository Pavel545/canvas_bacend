import { Router } from 'express';
import projectsRoutes from './projects.routes';
import pagesRoutes from './pages.routes';
import axios from 'axios';

const router = Router();

// Подключаем роуты проектов
router.use('/projects', projectsRoutes);

// Подключаем роуты страниц (вложенные в проекты)
router.use('/projects', pagesRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    aiEnabled: !!process.env.MISTRAL_API_KEY
  });
});

// Test Mistral API endpoint
router.post('/test-mistral', async (req, res) => {
  try {
    const { prompt } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt обязателен' });
    }

    const response = await axios.post(
      'https://api.mistral.ai/v1/chat/completions',
      {
        model: "mistral-tiny",
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.MISTRAL_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    
    res.json({ success: true, response: response.data });
  } catch (error: any) {
    console.error('Mistral test error:', error);
    res.status(500).json({ 
      error: "Ошибка при запросе к Mistral API",
      details: error.response?.data || error.message
    });
  }
});

export default router;