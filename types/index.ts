export interface Course {
  id: string
  user_id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  course_id: string
  filename: string
  storage_path: string
  page_count: number | null
  created_at: string
}

export interface Embedding {
  id: string
  document_id: string
  content: string
  embedding: number[]
  metadata: Record<string, unknown>
  page_number: number | null
  chunk_index: number | null
}

export interface Session {
  id: string
  course_id: string
  title: string | null
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  session_id: string
  role: "user" | "assistant"
  content: string
  metadata: Record<string, unknown>
  created_at: string
}

export interface KeyTerm {
  id: string
  session_id: string
  term: string
  created_at: string
}

export interface ContextData {
  keyTerms: string[]
  suggestedReadings: SuggestedReading[]
}

export interface SuggestedReading {
  documentId: string
  documentName: string
  pageNumber: number
  section: string
  relevance: number
}
