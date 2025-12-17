import { AIService } from './src/services/aiService';

const testAI = async () => {
  const aiService = new AIService();
  
  console.log('=== TESTING AI SERVICE ===');
  console.log('API Key in env:', !!process.env.MISTRAL_API_KEY);
  console.log('AI Service key:', !!aiService['apiKey']);
  
  const request = {
    description: 'Тестовый сайт',
    projectName: 'Тест',
    pages: 1,
    style: 'modern' as const,
    includeFeatures: ['header', 'hero'] as const
  };
  
  try {
    console.log('\n=== TRYING TO GENERATE ===');
    const result = await aiService.generateWebsite(request);
    console.log('Success! HTML length:', result.html.length);
    console.log('CSS length:', result.css.length);
  } catch (error: any) {
    console.error('Test failed:', error.message);
  }
};

testAI();