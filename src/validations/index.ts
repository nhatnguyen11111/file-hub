import { z } from 'zod'

export const fileUploadSchema = z.object({
  title: z.string().min(1, 'Tên tài liệu không được để trống').max(200, 'Tên tài liệu quá dài'),
  description: z.string().max(1000, 'Mô tả quá dài').optional(),
  category_id: z.string().uuid('Danh mục không hợp lệ').optional().nullable(),
  folder_id: z.string().uuid('Thư mục không hợp lệ').optional().nullable(),
  keywords: z.string().optional(),
  visibility: z.enum(['public', 'private']),
  download_enabled: z.boolean(),
})

export const fileUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  category_id: z.string().uuid().optional().nullable(),
  folder_id: z.string().uuid().optional().nullable(),
  keywords: z.string().optional(),
  visibility: z.enum(['public', 'private']).optional(),
  download_enabled: z.boolean().optional(),
})

export const createCategorySchema = z.object({
  name: z.string().min(1, 'Tên danh mục không được để trống').max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Slug chỉ được chứa chữ cái thường, số và dấu gạch ngang'),
  description: z.string().max(500).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  parent_id: z.string().uuid().optional().nullable(),
  status: z.enum(['active', 'inactive']).optional(),
  sort_order: z.number().optional(),
})

export const createFolderSchema = z.object({
  name: z.string().min(1, 'Tên thư mục không được để trống').max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Slug không hợp lệ'),
  description: z.string().max(500).optional(),
  parent_id: z.string().uuid().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
})

export const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
})

export const systemSettingsSchema = z.object({
  setting_key: z.string().min(1),
  setting_value: z.string(),
})

export type FileUploadInput = z.infer<typeof fileUploadSchema>
export type FileUpdateInput = z.infer<typeof fileUpdateSchema>
export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type CreateFolderInput = z.infer<typeof createFolderSchema>
export type LoginInput = z.infer<typeof loginSchema>
