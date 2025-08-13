"use client"

import { useDocumentStore } from "@/stores/documentStore"

export function PreviewRenderer() {
  const { document } = useDocumentStore()

  if (!document) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-500 dark:text-slate-400">No document to preview</p>
      </div>
    )
  }

  return (
    <div className="prose prose-slate dark:prose-invert max-w-none">
      <div dangerouslySetInnerHTML={{ __html: document.htmlContent }} />
    </div>
  )
}
