"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { useDocumentStore } from "@/stores/documentStore"
import { FileText, Clock, Hash, List, Code, Table, Link } from "lucide-react"

export function DocumentStats() {
  const { document } = useDocumentStore()

  if (!document) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-slate-500 dark:text-slate-400">No document to analyze</p>
        </CardContent>
      </Card>
    )
  }

  const { metadata } = document

  const readabilityScore = Math.min(100, Math.max(0, 100 - (metadata.wordCount / 100) * 2))
  const structureScore = Math.min(100, metadata.headingCount * 20 + metadata.listCount * 10)
  const completenessScore = Math.min(
    100,
    (metadata.headingCount > 0 ? 25 : 0) +
      (metadata.wordCount > 100 ? 25 : 0) +
      (metadata.listCount > 0 ? 25 : 0) +
      (metadata.tableCount > 0 || metadata.codeBlockCount > 0 ? 25 : 0),
  )

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <FileText className="w-8 h-8 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold">{metadata.wordCount}</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Words</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold">{metadata.readingTime}</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Min Read</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Hash className="w-8 h-8 mx-auto mb-2 text-purple-600" />
            <div className="text-2xl font-bold">{metadata.headingCount}</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Headings</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{metadata.characterCount}</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Characters</div>
          </CardContent>
        </Card>
      </div>

      {/* Content Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Content Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2">
              <List className="w-4 h-4 text-slate-600" />
              <span className="text-sm">Lists: {metadata.listCount}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-slate-600" />
              <span className="text-sm">Code Blocks: {metadata.codeBlockCount}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Table className="w-4 h-4 text-slate-600" />
              <span className="text-sm">Tables: {metadata.tableCount}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Link className="w-4 h-4 text-slate-600" />
              <span className="text-sm">Links: {metadata.linkCount}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quality Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Document Quality</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium">Readability</span>
                <Badge
                  variant={readabilityScore > 70 ? "default" : readabilityScore > 40 ? "secondary" : "destructive"}
                >
                  {readabilityScore > 70 ? "Good" : readabilityScore > 40 ? "Fair" : "Needs Work"}
                </Badge>
              </div>
              <Progress value={readabilityScore} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium">Structure</span>
                <Badge variant={structureScore > 70 ? "default" : structureScore > 40 ? "secondary" : "destructive"}>
                  {structureScore > 70 ? "Well Structured" : structureScore > 40 ? "Fair" : "Needs Headers"}
                </Badge>
              </div>
              <Progress value={structureScore} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium">Completeness</span>
                <Badge
                  variant={completenessScore > 70 ? "default" : completenessScore > 40 ? "secondary" : "destructive"}
                >
                  {completenessScore > 70 ? "Complete" : completenessScore > 40 ? "Partial" : "Basic"}
                </Badge>
              </div>
              <Progress value={completenessScore} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export Readiness */}
      <Card>
        <CardHeader>
          <CardTitle>Export Readiness</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Has Title</span>
              <Badge variant={metadata.headingCount > 0 ? "default" : "secondary"}>
                {metadata.headingCount > 0 ? "✓" : "✗"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Sufficient Content</span>
              <Badge variant={metadata.wordCount > 100 ? "default" : "secondary"}>
                {metadata.wordCount > 100 ? "✓" : "✗"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Well Structured</span>
              <Badge variant={metadata.headingCount > 1 ? "default" : "secondary"}>
                {metadata.headingCount > 1 ? "✓" : "✗"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
