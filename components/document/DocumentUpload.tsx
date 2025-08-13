"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, FileText, Clipboard, AlertCircle, CheckCircle } from "lucide-react"
import { useDocumentStore } from "@/stores/documentStore"
import { useMarkdownProcessor } from "@/hooks/useMarkdownProcessor"
import { validateFile, validateMarkdownContent, sanitizeContent } from "@/utils/validation"

export default function DocumentUpload() {
  const [pastedContent, setPastedContent] = useState("")
  const [uploadStatus, setUploadStatus] = useState<{
    type: "success" | "error" | null
    message: string
  }>({ type: null, message: "" })

  const { setDocument, setProcessing, setError } = useDocumentStore()
  const { processMarkdown } = useMarkdownProcessor()

  const processContent = useCallback(
    async (content: string, filename?: string) => {
      try {
        setProcessing(true)
        setUploadStatus({ type: null, message: "" })

        // Validate content
        const validation = validateMarkdownContent(content)
        if (!validation.isValid) {
          throw new Error(validation.error || "Invalid content")
        }

        // Process markdown
        const processedDoc = await processMarkdown(content, {
          title: filename?.replace(/\.[^/.]+$/, "") || "Untitled Document",
        })

        setDocument(processedDoc)
        setUploadStatus({
          type: "success",
          message: `Document processed successfully! ${processedDoc.metadata.wordCount} words, ${processedDoc.metadata.headingCount} headings.`,
        })

        // Clear paste content if it was used
        if (pastedContent) {
          setPastedContent("")
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to process document"
        setError(message)
        setUploadStatus({ type: "error", message })
      } finally {
        setProcessing(false)
      }
    },
    [processMarkdown, setDocument, setProcessing, setError, pastedContent],
  )

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0]
      if (!file) return

      const validation = validateFile(file)
      if (!validation.isValid) {
        setUploadStatus({ type: "error", message: validation.error || "Invalid file" })
        return
      }

      try {
        const content = await file.text()
        // Normalize line endings and clean content for file uploads
        const normalizedContent = sanitizeContent(content)
        
        await processContent(normalizedContent, file.name)
      } catch {
        setUploadStatus({ type: "error", message: "Failed to read file content" })
      }
    },
    [processContent],
  )

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      "text/markdown": [".md", ".markdown"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const handlePasteSubmit = () => {
    if (pastedContent.trim()) {
      processContent(pastedContent.trim())
    }
  }

  return (
    <div className="space-y-6">
      {/* File Upload */}
      <Card className="border-2 border-dashed transition-colors duration-200 hover:border-blue-300 dark:hover:border-blue-600">
        <CardContent className="p-8">
          <div
            {...getRootProps()}
            className={`text-center cursor-pointer transition-colors duration-200 ${
              isDragActive ? (isDragReject ? "text-red-600" : "text-blue-600") : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center space-y-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  isDragActive
                    ? isDragReject
                      ? "bg-red-100 dark:bg-red-900/20"
                      : "bg-blue-100 dark:bg-blue-900/20"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                {isDragActive ? (
                  <Upload className={`w-8 h-8 ${isDragReject ? "text-red-600" : "text-blue-600"}`} />
                ) : (
                  <FileText className="w-8 h-8 text-slate-600 dark:text-slate-400" />
                )}
              </div>
              <div>
                <p className="text-lg font-medium mb-2">
                  {isDragActive
                    ? isDragReject
                      ? "File type not supported"
                      : "Drop your file here"
                    : "Drag & drop your markdown file"}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  Supports .md, .markdown, and .txt files up to 10MB
                </p>
                <Button variant="outline" size="sm">
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200 dark:border-slate-700" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
            or paste your content
          </span>
        </div>
      </div>

      {/* Paste Content */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
              <Clipboard className="w-5 h-5" />
              <span className="font-medium">Paste Markdown Content</span>
            </div>
            <Textarea
              placeholder="Paste your markdown content from ChatGPT, Claude, Gemini, or any other source..."
              value={pastedContent}
              onChange={(e) => setPastedContent(e.target.value)}
              className="min-h-[200px] resize-none"
            />
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {pastedContent.length > 0 && `${pastedContent.length} characters`}
              </p>
              <Button
                onClick={handlePasteSubmit}
                disabled={!pastedContent.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Process Content
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Messages */}
      {uploadStatus.type && (
        <Alert
          className={
            uploadStatus.type === "error"
              ? "border-red-200 dark:border-red-800"
              : "border-green-200 dark:border-green-800"
          }
        >
          {uploadStatus.type === "error" ? (
            <AlertCircle className="h-4 w-4 text-red-600" />
          ) : (
            <CheckCircle className="h-4 w-4 text-green-600" />
          )}
          <AlertDescription
            className={
              uploadStatus.type === "error" ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"
            }
          >
            {uploadStatus.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Tips */}
      <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
        <CardContent className="p-4">
          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Tips for best results:</h4>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>• Use standard markdown formatting (headers, lists, bold, italic)</li>
            <li>• Include a clear document title as the first heading</li>
            <li>• Structure content with proper heading hierarchy (H1, H2, H3)</li>
            <li>• Tables and code blocks are fully supported</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
