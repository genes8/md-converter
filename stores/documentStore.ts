import { create } from "zustand"

export interface DocumentMetadata {
  title?: string
  author?: string
  wordCount: number
  characterCount: number
  readingTime: number
  headingCount: number
  listCount: number
  codeBlockCount: number
  tableCount: number
  linkCount: number
}

export interface ProcessedDocument {
  id: string
  originalContent: string
  processedContent: string
  htmlContent: string
  sections: Array<{
    id: string
    type: "heading" | "paragraph" | "list" | "code" | "table" | "blockquote"
    level?: number
    content: string
    htmlContent: string
  }>
  metadata: DocumentMetadata
  tableOfContents: Array<{
    id: string
    title: string
    level: number
    anchor: string
  }>
  createdAt: Date
  updatedAt: Date
}

interface DocumentStore {
  document: ProcessedDocument | null
  isProcessing: boolean
  error: string | null
  setDocument: (document: ProcessedDocument | null) => void
  setProcessing: (processing: boolean) => void
  setError: (error: string | null) => void
  clearDocument: () => void
  updateMetadata: (metadata: Partial<DocumentMetadata>) => void
}

export const useDocumentStore = create<DocumentStore>((set, get) => ({
  document: null,
  isProcessing: false,
  error: null,

  setDocument: (document) => set({ document, error: null }),

  setProcessing: (isProcessing) => set({ isProcessing }),

  setError: (error) => set({ error, isProcessing: false }),

  clearDocument: () =>
    set({
      document: null,
      error: null,
      isProcessing: false,
    }),

  updateMetadata: (metadata) => {
    const { document } = get()
    if (document) {
      set({
        document: {
          ...document,
          metadata: { ...document.metadata, ...metadata },
          updatedAt: new Date(),
        },
      })
    }
  },
}))
