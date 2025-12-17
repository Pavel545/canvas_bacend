import axios from 'axios';
import { GenerationRequest } from '../types/generation';
import dotenv from 'dotenv';
dotenv.config();

export class AIService {
  private readonly apiKey: string;
  private readonly apiUrl = 'https://api.mistral.ai/v1/chat/completions';

  constructor() {
    this.apiKey = process.env.MISTRAL_API_KEY || '';
    if (!this.apiKey) {
      console.warn('⚠️ MISTRAL_API_KEY не найден в .env файле');
    }
    console.log('🤖 AI Service initialized');
  }

  async generateWebsite(request: GenerationRequest): Promise<{
    html: string;
    css: string;
    pages: Array<{
      name: string;
      html: string;
      css?: string;
    }>;
  }> {
    console.log('=== AI GENERATION START ===');
    console.log('API Key exists:', !!this.apiKey);
    
    try {
      if (!this.apiKey) {
        console.log('📋 Using fallback (no API key)');
        return this.getGrapesJSTemplate(request);
      }

      console.log(`🎨 Generating ${request.style} website: ${request.projectName}`);
      const prompt = this.buildGrapesJSPrompt(request);
      
      const response = await axios.post(
        this.apiUrl,
        {
          model: 'mistral-tiny',
          messages: [
            {
              role: 'system',
              content: `ТЫ СОЗДАЕШЬ КОНТЕНТ ДЛЯ GRAPESJS РЕДАКТОРА.
              
              ВАЖНЫЕ ПРАВИЛА:
              1. Возвращай ТОЛЬКО содержимое внутри <body> тега
              2. НЕ включай <!DOCTYPE>, <html>, <head>, <style>
              3. Bootstrap 5 УЖЕ ПОДКЛЮЧЕН в редакторе
              4. Font Awesome 6 УЖЕ ПОДКЛЮЧЕН
              5. CSS должен содержать ТОЛЬКО кастомные стили
              6. Используй семантические HTML5 теги
              7. Учитывай стиль: ${request.style}
              8. Формат ответа - строго JSON
              
              Формат ответа (JSON):
              {
                "html": "<section>...только содержимое body...</section>",
                "css": "/* кастомные стили */ .my-class { color: red; }",
                "pages": [{"name": "Главная", "html": "<div>контент</div>"}]
              }`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 4000,
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 240000
        }
      );

      const aiResponse = response.data.choices[0]?.message?.content;
      
      if (!aiResponse) {
        console.log('⚠️ Empty AI response, using template');
        return this.getGrapesJSTemplate(request);
      }

      console.log('📦 AI Response received');
      const result = this.parseAndValidateAIResponse(aiResponse, request);
      
      // Корректируем HTML для GrapesJS
      result.html = this.prepareForGrapesJS(result.html);
      result.css = this.prepareCSS(result.css);
      
      // Формируем страницы
      result.pages = this.preparePages(result, request);
      
      return result;

    } catch (error: any) {
      console.error('❌ AI Generation Error:', error.message);
      return this.getGrapesJSTemplate(request);
    }
  }

  private buildGrapesJSPrompt(request: GenerationRequest): string {
    const styleDescriptions: Record<string, string> = {
      'modern': 'СОВРЕМЕННЫЙ: градиенты, тени, анимации, круглые элементы',
      'corporate': 'КОРПОРАТИВНЫЙ: строгий, профессиональный, много белого пространства',
      'creative': 'КРЕАТИВНЫЙ: яркие цвета, нестандартные формы, визуальные эффекты',
      'minimalist': 'МИНИМАЛИЗМ: максимум белого пространства, минимум элементов',
      'elegant': 'ЭЛЕГАНТНЫЙ: премиальный вид, темные оттенки, шрифты с засечками'
    };

    const featuresMap: Record<string, string> = {
      'header': 'навигационная панель с логотипом и меню',
      'hero': 'герой-секция с крупным заголовком и кнопками CTA',
      'services': 'секция услуг в виде карточек (3-4 карточки в ряд)',
      'portfolio': 'галерея работ в сетке',
      'contact': 'контактная форма',
      'footer': 'подвал сайта с копирайтом',
      'gallery': 'сетка изображений',
      'testimonials': 'отзывы в карусели',
      'blog': 'список постов блога',
      'faq': 'аккордеон с вопросами'
    };

    const styleDesc = styleDescriptions[request.style] || 'СОВРЕМЕННЫЙ';
    
    const selectedFeatures = request.includeFeatures
      .map(f => featuresMap[f] || f)
      .join(', ');

    return `Создай HTML-структуру для сайта "${request.projectName}"

ТЕМА/ОПИСАНИЕ: ${request.description}
СТИЛЬ: ${styleDesc}
ЭЛЕМЕНТЫ ДЛЯ ВКЛЮЧЕНИЯ: ${selectedFeatures}
КОЛИЧЕСТВО СТРАНИЦ: ${request.pages}

ВАЖНЫЕ ТРЕБОВАНИЯ:
1. Используй только Bootstrap 5 классы (не добавляй Bootstrap файлы)
2. Все CSS стили пиши отдельно в поле "css"
3. HTML должен быть внутри <body> (без внешних оберток)
4. Используй Font Awesome иконки через классы (fas, fab, etc.)
5. Структура должна быть адаптивной (responsive)

ДЛЯ GRAPESJS РЕДАКТОРА:
- Весь HTML должен быть внутри тега <body>
- CSS стили отдельно
- Не используй inline-стили
- Используй Bootstrap grid system (container, row, col-*)

СТИЛЕВЫЕ РЕКОМЕНДАЦИИ для "${request.style}":
${this.getStyleSpecificInstructions(request.style)}

Пример использования Bootstrap:
<div class="container">
  <div class="row">
    <div class="col-md-6">Левая колонка</div>
    <div class="col-md-6">Правая колонка</div>
  </div>
</div>

Пример иконок Font Awesome:
<i class="fas fa-home"></i> - дом
<i class="fas fa-phone"></i> - телефон
<i class="fas fa-envelope"></i> - почта

Сгенерируй структуру и верни в JSON формате как указано в system prompt.`;
  }

  private getStyleSpecificInstructions(style: string): string {
    const instructions: Record<string, string> = {
      'modern': 'Используй: rounded-3, shadow-lg, gradient фоны, hover эффекты, плавные анимации',
      'corporate': 'Используй: чистые линии, много padding, строгие шрифты, минималистичные элементы',
      'creative': 'Используй: нестандартные формы, яркие акценты, градиенты, анимации, необычные layout',
      'minimalist': 'Используй: минимум элементов, много whitespace, тонкие границы, чистые шрифты',
      'elegant': 'Используй: темные тона, золотые акценты, шрифты с засечками, плавные переходы'
    };
    return instructions[style] || instructions.modern;
  }

  private parseAndValidateAIResponse(response: string, request: GenerationRequest): any {
    try {
      // Очищаем ответ от markdown кодов
      let cleanResponse = response
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();
      
      // Парсим JSON
      const parsed = JSON.parse(cleanResponse);
      
      // Валидируем структуру
      if (!parsed.html || typeof parsed.html !== 'string') {
        throw new Error('HTML не найден в ответе');
      }
      
      return {
        html: parsed.html || '',
        css: parsed.css || this.generateMinimalCSS(),
        pages: this.validatePages(parsed.pages, parsed.html)
      };
      
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      throw new Error('Invalid AI response format');
    }
  }

  private validatePages(pages: any, defaultHtml: string): Array<{name: string, html: string}> {
    if (!Array.isArray(pages) || pages.length === 0) {
      return [{
        name: 'Главная',
        html: defaultHtml
      }];
    }
    
    return pages.slice(0, 3).map((page: any, index: number) => ({
      name: page.name || `Страница ${index + 1}`,
      html: page.html || defaultHtml
    }));
  }

  private prepareForGrapesJS(html: string): string {
    // Убеждаемся, что HTML готов для GrapesJS
    let prepared = html.trim();
    
    // Убираем внешние обертки если есть
    prepared = prepared
      .replace(/^<!DOCTYPE[^>]*>/i, '')
      .replace(/<html[^>]*>/gi, '')
      .replace(/<\/html>/gi, '')
      .replace(/<head>[\s\S]*?<\/head>/gi, '')
      .replace(/<body[^>]*>/gi, '')
      .replace(/<\/body>/gi, '')
      .trim();
    
    // Если после очистки пусто, добавляем базовую структуру
    if (!prepared || prepared === '<body></body>') {
      prepared = `<section class="container py-5">
        <h1>Добро пожаловать</h1>
        <p>Начните редактирование</p>
      </section>`;
    }
    
    // Обеспечиваем валидность HTML
    return this.ensureValidHTML(prepared);
  }

  private ensureValidHTML(html: string): string {
    // Простая проверка на наличие основных тегов
    if (!html.includes('<')) {
      return `<div class="container">${html}</div>`;
    }
    
    return html;
  }

  private prepareCSS(css: string): string {
    // Очищаем и форматируем CSS
    let cleaned = css.trim();
    
    // Убираем теги style если есть
    cleaned = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    
    // Добавляем базовые стили если пусто
    if (!cleaned || cleaned.length < 10) {
      return this.generateMinimalCSS();
    }
    
    return cleaned;
  }

  private preparePages(result: any, request: GenerationRequest): Array<{name: string, html: string}> {
    const pages: Array<{name: string, html: string}> = [];
    
    // Главная страница
    pages.push({
      name: 'Главная',
      html: result.html
    });
    
    // Дополнительные страницы
    for (let i = 1; i < Math.min(request.pages, 4); i++) {
      const pageName = this.getPageName(i);
      pages.push({
        name: pageName,
        html: this.generatePageContent(pageName, request)
      });
    }
    
    return pages;
  }

  private getPageName(index: number): string {
    const names = ['О нас', 'Услуги', 'Контакты', 'Галерея', 'Блог'];
    return names[index - 1] || `Страница ${index}`;
  }

  private generatePageContent(pageName: string, request: GenerationRequest): string {
    const baseHTML = this.getGrapesJSTemplate(request).html;
    
    switch(pageName.toLowerCase()) {
      case 'о нас':
        return `<section class="container py-5">
          <div class="row">
            <div class="col-lg-8 mx-auto">
              <h1 class="display-4 mb-4">О ${request.projectName}</h1>
              <p class="lead">${request.description}</p>
              <div class="row mt-5">
                <div class="col-md-4">
                  <div class="text-center p-4">
                    <i class="fas fa-rocket fa-3x text-primary mb-3"></i>
                    <h3>Наша миссия</h3>
                    <p>Предоставлять лучшие услуги для наших клиентов</p>
                  </div>
                </div>
                <div class="col-md-4">
                  <div class="text-center p-4">
                    <i class="fas fa-users fa-3x text-primary mb-3"></i>
                    <h3>Наша команда</h3>
                    <p>Профессионалы с многолетним опытом</p>
                  </div>
                </div>
                <div class="col-md-4">
                  <div class="text-center p-4">
                    <i class="fas fa-award fa-3x text-primary mb-3"></i>
                    <h3>Наши достижения</h3>
                    <p>Более 1000 довольных клиентов</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>`;
        
      case 'услуги':
        return `<section class="container py-5">
          <h1 class="display-4 text-center mb-5">Наши услуги</h1>
          <div class="row g-4">
            <div class="col-md-4">
              <div class="card h-100 border-0 shadow">
                <div class="card-body p-4">
                  <i class="fas fa-paint-brush fa-2x text-primary mb-3"></i>
                  <h3>Дизайн</h3>
                  <p>Профессиональный дизайн сайтов и интерфейсов</p>
                </div>
              </div>
            </div>
            <div class="col-md-4">
              <div class="card h-100 border-0 shadow">
                <div class="card-body p-4">
                  <i class="fas fa-code fa-2x text-primary mb-3"></i>
                  <h3>Разработка</h3>
                  <p>Создание современных веб-приложений</p>
                </div>
              </div>
            </div>
            <div class="col-md-4">
              <div class="card h-100 border-0 shadow">
                <div class="card-body p-4">
                  <i class="fas fa-chart-line fa-2x text-primary mb-3"></i>
                  <h3>SEO</h3>
                  <p>Продвижение сайтов в поисковых системах</p>
                </div>
              </div>
            </div>
          </div>
        </section>`;
        
      default:
        return `<section class="container py-5">
          <h1 class="display-4 mb-4">${pageName}</h1>
          <p>Содержание страницы "${pageName}"</p>
          ${baseHTML}
        </section>`;
    }
  }

  private generateMinimalCSS(): string {
    return `/* Custom CSS for GrapesJS */
:root {
  --primary-color: #007bff;
  --secondary-color: #6c757d;
  --success-color: #28a745;
}

.custom-gradient {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.hover-lift {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.hover-lift:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0,0,0,0.1);
}

.text-shadow {
  text-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.rounded-lg {
  border-radius: 20px;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .display-4 {
    font-size: 2.5rem;
  }
  .lead {
    font-size: 1.1rem;
  }
}`;
  }

  private getGrapesJSTemplate(request: GenerationRequest): {
    html: string;
    css: string;
    pages: Array<{
      name: string;
      html: string;
      css?: string;
    }>;
  } {
    console.log('🎨 Using enhanced GrapesJS template');
    
    const html = this.generateGrapesJSBodyContent(request);
    const css = this.generateGrapesJSCSS(request.style);
    
    return {
      html,
      css,
      pages: [{
        name: 'Главная',
        html
      }]
    };
  }

  private generateGrapesJSBodyContent(request: GenerationRequest): string {
    // Генерируем структуру, соответствующую примеру data из Page модели
    return `<nav class="navbar navbar-expand-lg navbar-dark bg-dark">
    <div class="container">
        <a class="navbar-brand fw-bold" href="#">
            <i class="fas fa-rocket me-2"></i>
            ${request.projectName}
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarNav">
            <ul class="navbar-nav ms-auto">
                <li class="nav-item">
                    <a class="nav-link active" href="#">Главная</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="#">О нас</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="#">Услуги</a>
                </li>
                <li class="nav-link" href="#">Контакты</a>
                </li>
            </ul>
        </div>
    </div>
</nav>

<section class="py-5 bg-primary text-white">
    <div class="container py-5">
        <div class="row align-items-center">
            <div class="col-lg-6">
                <h1 class="display-4 fw-bold mb-4">${request.projectName}</h1>
                <p class="lead mb-4">${request.description}</p>
                <div class="d-flex flex-wrap gap-3">
                    <button class="btn btn-light btn-lg px-4">
                        <i class="fas fa-play me-2"></i>
                        Начать
                    </button>
                    <button class="btn btn-outline-light btn-lg px-4">
                        <i class="fas fa-info-circle me-2"></i>
                        Подробнее
                    </button>
                </div>
            </div>
            <div class="col-lg-6 mt-4 mt-lg-0">
                <div class="bg-white rounded shadow-lg p-3">
                    <div class="placeholder-glow">
                        <div class="placeholder col-12" style="height: 300px;"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="py-5">
    <div class="container py-5">
        <h2 class="text-center display-5 fw-bold mb-5">Наши преимущества</h2>
        <div class="row g-4">
            <div class="col-md-4">
                <div class="card h-100 border-0 shadow-sm hover-lift">
                    <div class="card-body text-center p-4">
                        <div class="display-4 text-primary mb-3">
                            <i class="fas fa-bolt"></i>
                        </div>
                        <h4 class="card-title fw-bold">Быстро</h4>
                        <p class="card-text">Высокая скорость работы и отклика</p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card h-100 border-0 shadow-sm hover-lift">
                    <div class="card-body text-center p-4">
                        <div class="display-4 text-primary mb-3">
                            <i class="fas fa-shield-alt"></i>
                        </div>
                        <h4 class="card-title fw-bold">Надежно</h4>
                        <p class="card-text">Гарантия качества и безопасности</p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card h-100 border-0 shadow-sm hover-lift">
                    <div class="card-body text-center p-4">
                        <div class="display-4 text-primary mb-3">
                            <i class="fas fa-handshake"></i>
                        </div>
                        <h4 class="card-title fw-bold">Поддержка</h4>
                        <p class="card-text">Круглосуточная техническая поддержка</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="py-5 bg-light">
    <div class="container py-5">
        <div class="row">
            <div class="col-lg-8 mx-auto">
                <h2 class="text-center display-5 fw-bold mb-5">Свяжитесь с нами</h2>
                <form class="p-4 border rounded shadow-sm bg-white">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label fw-bold">Имя</label>
                                <input type="text" class="form-control" placeholder="Ваше имя">
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label fw-bold">Email</label>
                                <input type="email" class="form-control" placeholder="email@example.com">
                            </div>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold">Сообщение</label>
                        <textarea class="form-control" rows="4" placeholder="Ваше сообщение..."></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary btn-lg w-100 py-3">
                        <i class="fas fa-paper-plane me-2"></i>
                        Отправить сообщение
                    </button>
                </form>
            </div>
        </div>
    </div>
</section>

<footer class="bg-dark text-white py-4">
    <div class="container">
        <div class="row align-items-center">
            <div class="col-md-6">
                <h5 class="fw-bold mb-3">
                    <i class="fas fa-rocket me-2"></i>
                    ${request.projectName}
                </h5>
                <p class="mb-0 small">© ${new Date().getFullYear()} Все права защищены</p>
            </div>
            <div class="col-md-6 text-md-end">
                <div class="d-flex justify-content-md-end gap-3">
                    <a href="#" class="text-white"><i class="fab fa-telegram fa-lg"></i></a>
                    <a href="#" class="text-white"><i class="fab fa-vk fa-lg"></i></a>
                    <a href="#" class="text-white"><i class="fab fa-whatsapp fa-lg"></i></a>
                </div>
            </div>
        </div>
    </div>
</footer>`;
  }

  private generateGrapesJSCSS(style: string): string {
    const baseCSS = `/* Base styles for GrapesJS */
* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  line-height: 1.6;
  color: #333;
}

/* Custom utility classes */
.rounded-lg {
  border-radius: 20px;
}

.shadow-soft {
  box-shadow: 0 5px 15px rgba(0,0,0,0.08);
}

/* Responsive images */
.img-fluid {
  max-width: 100%;
  height: auto;
}

/* Form styling */
.form-control:focus {
  border-color: #86b7fe;
  box-shadow: 0 0 0 0.25rem rgba(13,110,253,.25);
}`;

    const styleCSS: Record<string, string> = {
      'modern': `
/* Modern style additions */
.modern-gradient {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.card-hover {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.card-hover:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 40px rgba(0,0,0,0.12);
}`,

      'corporate': `
/* Corporate style additions */
.corporate-border {
  border-left: 4px solid #1e40af;
  padding-left: 20px;
}

.corporate-card {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  transition: border-color 0.3s ease;
}

.corporate-card:hover {
  border-color: #1e40af;
}`,

      'creative': `
/* Creative style additions */
.creative-bg {
  background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1);
  background-size: 400% 400%;
  animation: gradientShift 15s ease infinite;
}

@keyframes gradientShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

.creative-shadow {
  box-shadow: 0 10px 30px rgba(0,0,0,0.15);
}`,

      'minimalist': `
/* Minimalist style additions */
.minimalist-card {
  border: 1px solid #e5e5e5;
  background: transparent;
  transition: border-color 0.3s ease;
}

.minimalist-card:hover {
  border-color: #999;
}

.minimalist-border {
  border-bottom: 2px solid #000;
  width: 60px;
  margin: 20px auto;
}`,

      'elegant': `
/* Elegant style additions */
.elegant-bg {
  background-color: #1a1a1a;
  color: #fff;
}

.text-gold {
  color: #d4af37;
}

.border-gold {
  border-color: #d4af37;
}

.elegant-card {
  background: rgba(255,255,255,0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255,255,255,0.1);
}`
    };

    return baseCSS + (styleCSS[style] || styleCSS.modern);
  }
}

export const aiService = new AIService();