import { Router, Request, Response } from 'express';
import { Project } from '../models/Project';
import { Page } from '../models/Page';
import { aiService } from '../services/aiService';
import { GenerationRequest } from '../types/generation';



const router = Router();

// Получить все проекты
router.get('/', async (req: Request, res: Response) => {
    try {
        const projects = await Project.findAll({
            order: [['createdAt', 'DESC']],
            include: [{
                model: Page,
                attributes: ['id', 'name']
            }]
        });
        res.json(projects);
    } catch (error: any) {
        console.error('Error getting projects:', error);
        res.status(500).json({ error: 'Ошибка при получении проектов' });
    }
});

// Создать проект
router.post('/create', async (req: Request, res: Response) => {
    const { name, description } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Название проекта обязательно' });
    }

    try {
        const project = await Project.create({
            name,
            description: description || null
        });
        res.json(project);
    } catch (error: any) {
        console.error('Error creating project:', error);
        res.status(500).json({ error: 'Ошибка при создании проекта' });
    }
});

// Получить проект по ID
router.get('/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const project = await Project.findByPk(parseInt(id), {
            include: [Page]
        });
        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }
        res.json(project);
    } catch (error: any) {
        console.error('Error getting project:', error);
        res.status(500).json({ error: 'Ошибка при получении проекта' });
    }
});

// Обновить проект
router.put('/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Название проекта обязательно' });
    }

    try {
        const project = await Project.findByPk(parseInt(id));
        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        await project.update({
            name,
            description: description || null,
            updatedAt: new Date()
        });

        res.json(project);
    } catch (error: any) {
        console.error('Error updating project:', error);
        res.status(500).json({ error: 'Ошибка при обновлении проекта' });
    }
});

// Удалить проект
router.delete('/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const project = await Project.findByPk(parseInt(id));
        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        await Page.destroy({ where: { projectId: parseInt(id) } });
        await project.destroy();

        res.json({ success: true, message: 'Проект удален' });
    } catch (error: any) {
        console.error('Error deleting project:', error);
        res.status(500).json({ error: 'Ошибка при удалении проекта' });
    }
});

// AI генерация проекта
router.post('/generate', async (req: Request, res: Response) => {
    try {
        const {
            description,
            projectName,
            pages: pageCount,
            style,
            includeFeatures
        } = req.body as GenerationRequest;

      
// В начале файла добавь логирование
console.log('==================== GENERATION REQUEST ====================');
console.log('Project:', projectName);
console.log('Style:', style);
console.log('Features:', includeFeatures);
console.log('Description:', description.substring(0, 100) + '...');
console.log('============================================================');

        if (!description || !projectName) {
            return res.status(400).json({
                success: false,
                error: 'Описание и название проекта обязательны'
            });
        }

        console.log('🚀 Starting AI generation for:', projectName);

        // Генерация контента через AI
        const aiResult = await aiService.generateWebsite({
            description,
            projectName,
            pages: pageCount || 3,
            style: style || 'modern',
            includeFeatures: includeFeatures || ['header', 'hero', 'footer']
        });

        // Создаём проект
        const project = await Project.create({
            name: projectName,
            description: `Сгенерированный AI сайт: ${description.substring(0, 100)}...`,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        console.log(`✅ Project created with ID: ${project.id}`);

        // Создаём страницы
        const createdPages = [];

        for (let i = 0; i < Math.min(aiResult.pages.length, pageCount); i++) {
            const pageData = aiResult.pages[i];
            const isMainPage = i === 0;

            const page = await Page.create({
                name: pageData.name || (isMainPage ? 'Главная' : `Страница ${i + 1}`),
                projectId: project.id,
                data: {
                    html: isMainPage ? aiResult.html : pageData.html,
                    css: aiResult.css,
                    savedAt: new Date().toISOString()
                },
                createdAt: new Date(),
                updatedAt: new Date()
            });

            createdPages.push({
                id: page.id,
                name: page.name,
                isMain: isMainPage
            });
        }

        // Дополнительные страницы если нужно
        if (aiResult.pages.length < pageCount) {
            const additionalPages = ['О нас', 'Услуги', 'Контакты'];

            for (let i = aiResult.pages.length; i < pageCount; i++) {
                const pageName = additionalPages[i - aiResult.pages.length] || `Страница ${i + 1}`;

                const page = await Page.create({
                    name: pageName,
                    projectId: project.id,
                    data: {
                        html: `<div class="container py-5"><h1>${pageName}</h1><p>Содержимое страницы</p></div>`,
                        css: aiResult.css,
                        savedAt: new Date().toISOString()
                    },
                    createdAt: new Date(),
                    updatedAt: new Date()
                });

                createdPages.push({
                    id: page.id,
                    name: page.name,
                    isMain: false
                });
            }
        }

        console.log(`✨ Generation complete! Created ${createdPages.length} pages`);

        res.json({
            success: true,
            message: 'Проект успешно сгенерирован',
            data: {
                projectId: project.id,
                pages: createdPages
            }
        });

    } catch (error: any) {
    console.error('🔥 Generation failed completely:', error);
    res.status(500).json({
      success: false,
      error: 'Полная ошибка генерации',
      fallbackUsed: true
    });
  }
});

export default router;