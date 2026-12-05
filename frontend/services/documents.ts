import type { UploadedDocument } from '@/types'
import { apiRequest } from './api'

/**
 * POST /api/documents/upload
 */
export async function uploadDocument(file: File): Promise<UploadedDocument> {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest<UploadedDocument>('/api/documents/upload', {
    method: 'POST',
    body: formData,
  })
}

/**
 * GET /api/documents
 */
export async function fetchDocuments(): Promise<UploadedDocument[]> {
  return apiRequest<UploadedDocument[]>('/api/documents', {
    method: 'GET',
  })
}

/**
 * DELETE /api/documents/{document_id}
 */
export async function deleteRemoteDocument(documentId: string): Promise<void> {
  return apiRequest<void>(`/api/documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  })
}
