import { Router, Request, Response } from 'express';
import { Page } from '../models/Page';

const router = Router();

// Создать страницу
router.post('/:projectId/pages/create', async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const { name } = req.body;
  
  try {
    const page = await Page.create({
      name: name || 'Новая страница',
      projectId: parseInt(projectId),
      data: {},
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    res.json({
      success: true,
      data: {
        id: page.id,
        name: page.name,
        projectId: page.projectId,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        data: page.data
      }
    });
  } catch (error: any) {
    console.error('Error creating page:', error);
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при создании страницы' 
    });
  }
});

// Получить страницу
router.get('/:projectId/pages/:pageId', async (req: Request, res: Response) => {
  const { projectId, pageId } = req.params;
  
  try {
    const page = await Page.findOne({
      where: {
        id: parseInt(pageId),
        projectId: parseInt(projectId)
      }
    });
    
    if (!page) {
      return res.status(404).json({ 
        success: false,
        error: 'Страница не найдена' 
      });
    }
    
    res.json({
      success: true,
      data: {
        id: page.id,
        name: page.name,
        projectId: page.projectId,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        data: page.data || {}
      }
    });
  } catch (error: any) {
    console.error('Error getting page:', error);
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при загрузке страницы' 
    });
  }
});

// Сохранить страницу
router.post('/:projectId/pages/:pageId/save', async (req: Request, res: Response) => {
  const { projectId, pageId } = req.params;
  const { data } = req.body;
  
  console.log('Saving page:', { projectId, pageId });
  
  try {
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ 
        success: false,
        error: 'Некорректные данные для сохранения' 
      });
    }
    
    const page = await Page.findOne({
      where: {
        id: parseInt(pageId),
        projectId: parseInt(projectId)
      }
    });
    
    if (!page) {
      return res.status(404).json({ 
        success: false,
        error: 'Страница не найдена' 
      });
    }
    
    const [updated] = await Page.update(
      { 
        data: data,
        updatedAt: new Date() 
      }, 
      { 
        where: { 
          id: parseInt(pageId),
          projectId: parseInt(projectId)
        } 
      }
    );
    
    if (updated === 0) {
      return res.status(500).json({ 
        success: false,
        error: 'Не удалось обновить страницу' 
      });
    }
    
    const updatedPage = await Page.findByPk(parseInt(pageId));
    
    if (!updatedPage) {
      return res.status(404).json({ 
        success: false,
        error: 'Обновленная страница не найдена' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Данные успешно сохранены',
      data: {
        id: updatedPage.id,
        name: updatedPage.name,
        projectId: updatedPage.projectId,
        createdAt: updatedPage.createdAt,
        updatedAt: updatedPage.updatedAt,
        data: updatedPage.data
      }
    });
    
  } catch (error: any) {
    console.error('Error saving page:', error);
    
    if (error.message?.includes('request entity too large') || error.type === 'entity.too.large') {
      return res.status(413).json({ 
        success: false,
        error: 'Размер данных слишком большой' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при сохранении страницы',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Получить все страницы проекта
router.get('/:projectId/pages', async (req: Request, res: Response) => {
  const { projectId } = req.params;
  
  try {
    const pages = await Page.findAll({
      where: {
        projectId: parseInt(projectId)
      },
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: pages.map(page => ({
        id: page.id,
        name: page.name,
        projectId: page.projectId,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        data: page.data || {}
      }))
    });
  } catch (error: any) {
    console.error('Error getting pages:', error);
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при получении страниц' 
    });
  }
});

// Обновить название страницы
router.put('/pages/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name } = req.body;
  
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ 
      success: false,
      error: 'Название страницы обязательно' 
    });
  }
  
  try {
    const page = await Page.findByPk(parseInt(id));
    if (!page) {
      return res.status(404).json({ 
        success: false,
        error: 'Страница не найдена' 
      });
    }
    
    await page.update({
      name: name.trim(),
      updatedAt: new Date()
    });
    
    res.json({
      success: true,
      data: {
        id: page.id,
        name: page.name,
        projectId: page.projectId,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        data: page.data || {}
      }
    });
  } catch (error: any) {
    console.error('Error updating page:', error);
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при обновлении страницы' 
    });
  }
});

// Удалить страницу
router.delete('/pages/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  try {
    const page = await Page.findByPk(parseInt(id));
    if (!page) {
      return res.status(404).json({ 
        success: false,
        error: 'Страница не найдена' 
      });
    }
    
    await page.destroy();
    
    res.json({
      success: true,
      message: 'Страница успешно удалена',
      deletedPageId: parseInt(id)
    });
  } catch (error: any) {
    console.error('Error deleting page:', error);
    res.status(500).json({ 
      success: false,
      error: 'Ошибка при удалении страницы' 
    });
  }
});

export default router;