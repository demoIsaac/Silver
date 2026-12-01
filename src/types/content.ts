import type { BlogCategory, ContactSubject, GalleryCategory } from '../config/organization';

export type PostStatus = 'draft' | 'published' | 'scheduled';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  category: BlogCategory;
  tags: string[];
  author: string;
  authorRole: string;
  status: PostStatus;
  featured: boolean;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string;
  createdAt?: string;
  updatedAt?: string;
  isSeeded?: boolean;
}

export interface GalleryItem {
  id: string;
  imageUrl: string;
  thumbnailUrl: string;
  caption: string;
  category: GalleryCategory;
  location: string;
  eventDate: string;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  isSeeded?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: ContactSubject;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}
