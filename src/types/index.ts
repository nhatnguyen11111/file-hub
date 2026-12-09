export type FileVisibility = "public" | "private";
export type FileStatus = "active" | "archived" | "deleted";
export type AdminRole = "super_admin" | "admin";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
  status: "active" | "inactive";
  sort_order: number;
  parent_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parent_id?: string | null;
  category_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface FileVersion {
  id: string;
  file_id: string;
  version_number: number;
  storage_key: string;
  filename: string;
  mime_type: string;
  size: number;
  change_note?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface FileItem {
  id: string;
  title: string;
  description?: string | null;
  original_filename: string;
  storage_key: string;
  mime_type: string;
  extension: string;
  size: number;
  category_id?: string | null;
  folder_id?: string | null;
  current_version_id?: string | null;
  visibility: FileVisibility;
  download_enabled: boolean;
  download_count: number;
  status: FileStatus;
  deleted_at?: string | null;
  created_at: string;
  updated_at: string;
  versions?: FileVersion[];
  category?: Category | null;
  folder?: Folder | null;
}

export interface DownloadLog {
  id: string;
  file_id: string;
  version_id?: string | null;
  downloaded_at: string;
  status: "success" | "failed";
  ip_address?: string | null;
  user_agent?: string | null;
  anonymous_session_id?: string | null;
}

export interface ActivityLog {
  id: string;
  admin_id?: string | null;
  action: string;
  target_type: "file" | "category" | "folder" | "version" | "setting";
  target_id: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  admin_email?: string | null;
}

export interface SystemSetting {
  id: string;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface UploadFileInput {
  title: string;
  description?: string;
  category_id?: string;
  folder_id?: string;
  keywords?: string[];
  visibility: FileVisibility;
  download_enabled: boolean;
  file: File;
}

export interface UpdateFileInput {
  title?: string;
  description?: string;
  category_id?: string;
  folder_id?: string;
  keywords?: string[];
  visibility?: FileVisibility;
  download_enabled?: boolean;
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color?: string;
  parent_id?: string;
  status?: "active" | "inactive";
  sort_order?: number;
}

export interface CreateFolderInput {
  name: string;
  slug: string;
  description?: string;
  parent_id?: string;
  category_id?: string;
}

export interface FileStats {
  total_files: number;
  total_categories: number;
  total_size: number;
  total_downloads: number;
  files_this_month: number;
  recent_files: FileItem[];
  recent_activity: ActivityLog[];
  downloads_by_day: Array<{ date: string; count: number }>;
  top_files: Array<FileItem & { download_count: number }>;
  files_by_extension: Array<{ extension: string; count: number; size: number }>;
}
