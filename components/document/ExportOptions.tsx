"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useDocumentStore } from "@/stores/documentStore"
import { useWordExport } from "@/hooks/useWordExport"
import { useGoogleDocsExport } from "@/hooks/useGoogleDocsExport"
import { GoogleAuthButton } from "./GoogleAuthButton"
import { Download, FileText, AlertCircle, CheckCircle, Loader2 } from "lucide-react"

export interface ExportSettings {
  title: string
  author: string
  pageSize: "A4" | "Letter"
  fontSize: number
  fontFamily: string
  includeTableOfContents: boolean
  includePageNumbers: boolean
  headerText?: string
  footerText?: string
}

export default function ExportOptions() {
  const { document } = useDocumentStore()
  const { exportToWord, isExporting: isExportingWord } = useWordExport()
  const { exportToGoogleDocs, isExporting: isExportingDocs } = useGoogleDocsExport()

  const [settings, setSettings] = useState<ExportSettings>({
    title: document?.metadata.title || "Untitled Document",
    author: "",
    pageSize: "A4",
    fontSize: 11,
    fontFamily: "Calibri",
    includeTableOfContents: true,
    includePageNumbers: true,
    headerText: "",
    footerText: "",
  })

  const [exportStatus, setExportStatus] = useState<{
    type: "success" | "error" | null
    message: string
  }>({ type: null, message: "" })

  const handleWordExport = async () => {
    if (!document) return

    try {
      setExportStatus({ type: null, message: "" })
      await exportToWord(document, settings)
      setExportStatus({
        type: "success",
        message: "Word document exported successfully!",
      })
    } catch (error) {
      setExportStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to export Word document",
      })
    }
  }

  const handleGoogleDocsExport = async () => {
    if (!document) return

    try {
      setExportStatus({ type: null, message: "" })
      const docUrl = await exportToGoogleDocs(document, settings)
      setExportStatus({
        type: "success",
        message: "Document exported to Google Docs successfully!",
      })
      // Optionally open the document
      window.open(docUrl, "_blank")
    } catch (error) {
      setExportStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to export to Google Docs",
      })
    }
  }

  if (!document) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-slate-500 dark:text-slate-400">Upload a document to see export options</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Export Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <FileText className="w-5 h-5" />
            <span>Export Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Document Title</Label>
              <Input
                id="title"
                value={settings.title}
                onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                placeholder="Enter document title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="author">Author</Label>
              <Input
                id="author"
                value={settings.author}
                onChange={(e) => setSettings({ ...settings, author: e.target.value })}
                placeholder="Enter author name"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Page Size</Label>
              <Select
                value={settings.pageSize}
                onValueChange={(value: "A4" | "Letter") => setSettings({ ...settings, pageSize: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A4">A4</SelectItem>
                  <SelectItem value="Letter">Letter</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Font Size</Label>
              <Select
                value={settings.fontSize.toString()}
                onValueChange={(value) => setSettings({ ...settings, fontSize: Number.parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10pt</SelectItem>
                  <SelectItem value="11">11pt</SelectItem>
                  <SelectItem value="12">12pt</SelectItem>
                  <SelectItem value="14">14pt</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Font Family</Label>
              <Select
                value={settings.fontFamily}
                onValueChange={(value) => setSettings({ ...settings, fontFamily: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Calibri">Calibri</SelectItem>
                  <SelectItem value="Arial">Arial</SelectItem>
                  <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                  <SelectItem value="Georgia">Georgia</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="toc"
                checked={settings.includeTableOfContents}
                onCheckedChange={(checked) => setSettings({ ...settings, includeTableOfContents: checked as boolean })}
              />
              <Label htmlFor="toc">Include Table of Contents</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="pageNumbers"
                checked={settings.includePageNumbers}
                onCheckedChange={(checked) => setSettings({ ...settings, includePageNumbers: checked as boolean })}
              />
              <Label htmlFor="pageNumbers">Include Page Numbers</Label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="header">Header Text (Optional)</Label>
              <Input
                id="header"
                value={settings.headerText || ""}
                onChange={(e) => setSettings({ ...settings, headerText: e.target.value })}
                placeholder="Header text"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="footer">Footer Text (Optional)</Label>
              <Input
                id="footer"
                value={settings.footerText || ""}
                onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
                placeholder="Footer text"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Export Document</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Word Export */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h4 className="font-medium">Microsoft Word</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Export as .docx file</p>
              </div>
            </div>
            <Button
              onClick={handleWordExport}
              disabled={isExportingWord}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isExportingWord ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export to Word
                </>
              )}
            </Button>
          </div>

          <Separator />

          {/* Google Docs Export */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-green-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
                </svg>
              </div>
              <div>
                <h4 className="font-medium">Google Docs</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400">Export directly to Google Docs</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <GoogleAuthButton />
              <Button onClick={handleGoogleDocsExport} disabled={isExportingDocs} variant="outline">
                {isExportingDocs ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  "Export to Docs"
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Messages */}
      {exportStatus.type && (
        <Alert
          className={
            exportStatus.type === "error"
              ? "border-red-200 dark:border-red-800"
              : "border-green-200 dark:border-green-800"
          }
        >
          {exportStatus.type === "error" ? (
            <AlertCircle className="h-4 w-4 text-red-600" />
          ) : (
            <CheckCircle className="h-4 w-4 text-green-600" />
          )}
          <AlertDescription
            className={
              exportStatus.type === "error" ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"
            }
          >
            {exportStatus.message}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
