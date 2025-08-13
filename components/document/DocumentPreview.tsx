"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDocumentStore } from "@/stores/documentStore"
import { PreviewRenderer } from "./PreviewRenderer"
import { TableOfContents } from "./TableOfContents"
import { DocumentStats } from "./DocumentStats"
import { Eye, Code, BarChart3 } from "lucide-react"

export default function DocumentPreview() {
  const { document } = useDocumentStore()

  if (!document) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-slate-500 dark:text-slate-400">No document to preview</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="preview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="preview" className="flex items-center space-x-2">
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </TabsTrigger>
          <TabsTrigger value="source" className="flex items-center space-x-2">
            <Code className="w-4 h-4" />
            <span>Source</span>
          </TabsTrigger>
          <TabsTrigger value="analysis" className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4" />
            <span>Analysis</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="space-y-4">
          <div className="grid lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Table of Contents</CardTitle>
                </CardHeader>
                <CardContent>
                  <TableOfContents />
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-3">
              <Card>
                <CardContent className="p-0">
                  <ScrollArea className="h-[600px]">
                    <div className="p-8">
                      <PreviewRenderer />
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="source">
          <Card>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <pre className="p-6 text-sm bg-slate-50 dark:bg-slate-900 overflow-x-auto">
                  <code>{document.originalContent}</code>
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis">
          <DocumentStats />
        </TabsContent>
      </Tabs>
    </div>
  )
}
