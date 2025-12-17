// Убедись что типы строгие
export type StyleType = 'modern' | 'corporate' | 'creative' | 'minimalist' | 'elegant';
export type FeatureType = 'header' | 'hero' | 'services' | 'portfolio' | 'contact' | 'footer' | 'gallery' | 'testimonials' | 'blog' | 'faq';

export interface GenerationRequest {
  description: string;
  projectName: string;
  pages: number;
  style: StyleType;
  includeFeatures: FeatureType[];
}

export interface GenerationResponse {
  success: boolean;
  message: string;
  data?: {
    projectId: number;
    pages: Array<{
      id: number;
      name: string;
      isMain: boolean;
    }>;
  };
  error?: string;
}