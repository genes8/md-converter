"use client"

import { useState, useCallback } from "react"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkHtml from "remark-html"
import type { ProcessedDocument, DocumentMetadata } from "@/stores/documentStore"

export function useMarkdownProcessor() {
  const [isProcessing, setIsProcessing] = useState(false)

  const processMarkdown = useCallback(
    async (content: string, options: { title?: string } = {}): Promise<ProcessedDocument> => {
      setIsProcessing(true)

      try {
        // Process markdown to HTML
        const processor = unified().use(remarkParse).use(remarkGfm).use(remarkHtml)

        const result = await processor.process(content)
        const htmlContent = String(result)

        // Extract metadata
        const metadata = extractMetadata(content)

        // Generate table of contents
        const tableOfContents = generateTableOfContents(content)

        // Create sections (now async)
        const sections = await createSections(content)

        const processedDocument: ProcessedDocument = {
          id: crypto.randomUUID(),
          originalContent: content,
          processedContent: content,
          htmlContent,
          sections,
          metadata: {
            ...metadata,
            title: options.title || extractTitle(content) || "Untitled Document",
          },
          tableOfContents,
          createdAt: new Date(),
          updatedAt: new Date(),
        }

        return processedDocument
      } finally {
        setIsProcessing(false)
      }
    },
    [],
  )

  return {
    processMarkdown,
    isProcessing,
  }
}

function extractMetadata(content: string): Omit<DocumentMetadata, "title"> {
  const words = content.trim().split(/\s+/).length
  const characters = content.length
  const readingTime = Math.ceil(words / 200) // Average reading speed

  // Count different elements
  const headingCount = (content.match(/^#{1,6}\s/gm) || []).length
  const listCount = (content.match(/^[\s]*[-*+]\s/gm) || []).length + (content.match(/^[\s]*\d+\.\s/gm) || []).length
  const codeBlockCount = (content.match(/```/g) || []).length / 2
  const tableCount = (content.match(/^\|.*\|$/gm) || []).length > 0 ? 1 : 0
  const linkCount = (content.match(/\[.*?\]$$.*?$$/g) || []).length

  return {
    wordCount: words,
    characterCount: characters,
    readingTime,
    headingCount,
    listCount,
    codeBlockCount: Math.floor(codeBlockCount),
    tableCount,
    linkCount,
  }
}

function extractTitle(content: string): string | undefined {
  const firstHeading = content.match(/^#\s+(.+)$/m)
  return firstHeading ? firstHeading[1].trim() : undefined
}

function generateTableOfContents(content: string) {
  const headings = content.match(/^(#{1,6})\s+(.+)$/gm) || []

  return headings
    .map((heading, index) => {
      const match = heading.match(/^(#{1,6})\s+(.+)$/)
      if (!match) return null

      const level = match[1].length
      const title = match[2].trim()
      const anchor = `heading-${index}`

      return {
        id: `toc-${index}`,
        title,
        level,
        anchor,
      }
    })
    .filter(Boolean) as Array<{
    id: string
    title: string
    level: number
    anchor: string
  }>
}

async function createSections(content: string) {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkHtml)

  // Split content by headings first to ensure we don't lose any content
  const sections: Array<{
    id: string
    type: "heading" | "paragraph" | "list" | "code" | "table" | "blockquote"
    level?: number
    content: string
    htmlContent: string
  }> = []

  // Split by headings to create major sections
  const headingSplit = content.split(/(?=^#{1,6}\s)/m)
  let sectionIndex = 0

  for (const chunk of headingSplit) {
    if (!chunk.trim()) continue

    const lines = chunk.trim().split("\n")
    const firstLine = lines[0]

    // Check if this chunk starts with a heading
    const headingMatch = firstLine.match(/^(#{1,6})\s+(.+)$/)

    if (headingMatch) {
      const level = headingMatch[1].length
      const headingContent = firstLine

      // Add the heading as its own section
      const headingHtml = await processor.process(headingContent)
      sections.push({
        id: `section-${sectionIndex++}`,
        type: "heading",
        level,
        content: headingContent,
        htmlContent: String(headingHtml),
      })

      // Process the rest of the content under this heading
      const remainingLines = lines.slice(1)
      if (remainingLines.length > 0) {
        const remainingContent = remainingLines.join("\n").trim()
        if (remainingContent) {
          await processContentBlock(remainingContent, sections, sectionIndex, processor)
          sectionIndex = sections.length
        }
      }
    } else {
      // This is content without a heading (probably at the beginning)
      await processContentBlock(chunk.trim(), sections, sectionIndex, processor)
      sectionIndex = sections.length
    }
  }

  return sections
}

// Helper function to process a block of content and split it into appropriate sections
async function processContentBlock(content: string, sections: Array<any>, startIndex: number, processor: any) {
  const lines = content.split("\n")
  let currentSection = ""
  let currentType: "paragraph" | "list" | "code" | "table" | "blockquote" = "paragraph"
  let sectionIndex = startIndex
  let inCodeBlock = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.match(/^```/)) {
      // Handle code blocks
      if (!inCodeBlock) {
        // Starting code block - save previous section if exists
        if (currentSection.trim()) {
          const htmlResult = await processor.process(currentSection.trim())
          sections.push({
            id: `section-${sectionIndex++}`,
            type: currentType,
            content: currentSection.trim(),
            htmlContent: String(htmlResult),
          })
        }
        currentSection = line
        inCodeBlock = true
        currentType = "code"
      } else {
        // Ending code block
        currentSection += "\n" + line
        const htmlResult = await processor.process(currentSection.trim())
        sections.push({
          id: `section-${sectionIndex++}`,
          type: "code",
          content: currentSection.trim(),
          htmlContent: String(htmlResult),
        })
        currentSection = ""
        inCodeBlock = false
        currentType = "paragraph"
      }
    } else if (inCodeBlock) {
      currentSection += "\n" + line
    } else if (line.match(/^[\s]*[-*+]\s/) || line.match(/^[\s]*\d+\.\s/)) {
      // Handle list items
      if (currentType !== "list" && currentSection.trim()) {
        const htmlResult = await processor.process(currentSection.trim())
        sections.push({
          id: `section-${sectionIndex++}`,
          type: currentType,
          content: currentSection.trim(),
          htmlContent: String(htmlResult),
        })
        currentSection = ""
      }
      currentSection += (currentSection ? "\n" : "") + line
      currentType = "list"
    } else if (line.match(/^\|.*\|$/)) {
      // Handle table rows
      if (currentType !== "table" && currentSection.trim()) {
        const htmlResult = await processor.process(currentSection.trim())
        sections.push({
          id: `section-${sectionIndex++}`,
          type: currentType,
          content: currentSection.trim(),
          htmlContent: String(htmlResult),
        })
        currentSection = ""
      }
      currentSection += (currentSection ? "\n" : "") + line
      currentType = "table"
    } else if (line.match(/^>\s/)) {
      // Handle blockquotes
      if (currentType !== "blockquote" && currentSection.trim()) {
        const htmlResult = await processor.process(currentSection.trim())
        sections.push({
          id: `section-${sectionIndex++}`,
          type: currentType,
          content: currentSection.trim(),
          htmlContent: String(htmlResult),
        })
        currentSection = ""
      }
      currentSection += (currentSection ? "\n" : "") + line
      currentType = "blockquote"
    } else {
      // Regular paragraph content
      if (currentType !== "paragraph" && currentSection.trim()) {
        const htmlResult = await processor.process(currentSection.trim())
        sections.push({
          id: `section-${sectionIndex++}`,
          type: currentType,
          content: currentSection.trim(),
          htmlContent: String(htmlResult),
        })
        currentSection = ""
      }
      currentSection += (currentSection ? "\n" : "") + line
      currentType = "paragraph"
    }
  }

  // Add final section if there's remaining content
  if (currentSection.trim()) {
    const htmlResult = await processor.process(currentSection.trim())
    sections.push({
      id: `section-${sectionIndex}`,
      type: currentType,
      content: currentSection.trim(),
      htmlContent: String(htmlResult),
    })
  }
}
