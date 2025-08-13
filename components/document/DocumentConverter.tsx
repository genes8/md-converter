"use client"

import { Button } from "@/components/ui/button"
import { useDocumentStore } from "@/stores/documentStore"
import DocumentUpload from "@/components/document/DocumentUpload"
import DocumentPreview from "@/components/document/DocumentPreview"
import ExportOptions from "@/components/document/ExportOptions"
import { X } from "lucide-react"

export function DocumentConverter() {
  const { document, clearDocument } = useDocumentStore()

  return (
    <div className="space-y-8">
      {/* Progress Indicator */}
      <div className="flex items-center justify-center space-x-4 mb-8">
        <div className="flex items-center space-x-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              !document ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300"
            }`}
          >
            1
          </div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Upload</span>
        </div>
        <div className={`w-12 h-0.5 ${document ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"}`} />
        <div className="flex items-center space-x-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              document ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
            }`}
          >
            2
          </div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Preview</span>
        </div>
        <div className={`w-12 h-0.5 ${document ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"}`} />
        <div className="flex items-center space-x-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              document ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
            }`}
          >
            3
          </div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Export</span>
        </div>
      </div>

      {!document ? (
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-4">
              Convert Markdown to Professional Documents
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              Transform your LLM-generated content from ChatGPT, Claude, or Gemini into polished Word documents and
              Google Docs with professional formatting.
            </p>
          </div>
          <DocumentUpload />
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Document Preview</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={clearDocument}
                className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 bg-transparent"
              >
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
            <DocumentPreview />
          </div>
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Export Options</h3>
            <ExportOptions />
          </div>
        </div>
      )}
    </div>
  )
}
