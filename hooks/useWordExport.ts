"use client"

import { useState, useCallback } from "react"
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from "docx"
import saveAs from "file-saver"
import type { ProcessedDocument } from "@/stores/documentStore"
import type { ExportSettings } from "@/components/document/ExportOptions"

export function useWordExport() {
  const [isExporting, setIsExporting] = useState(false)

  const exportToWord = useCallback(async (document: ProcessedDocument, settings: ExportSettings) => {
    setIsExporting(true)

    try {
      // Sanitize document content before processing
      const sanitizedDocument = {
        ...document,
        originalContent: document.originalContent
          .replace(/\r\n/g, '\n')
          .replace(/\r/g, '\n')
          .replace(/\u0000/g, '')
          .replace(/\uFEFF/g, '')
          .replace(/[\u200B-\u200D\uFEFF]/g, ''),
        sections: document.sections.map(section => ({
          ...section,
          content: section.content
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n')
            .replace(/\u0000/g, '')
            .replace(/\uFEFF/g, '')
            .replace(/[\u200B-\u200D\uFEFF]/g, '')
        }))
      }

      const doc = new Document({
        sections: [
          {
            properties: {},
            children: await convertToWordElements(sanitizedDocument, settings),
          },
        ],
      })

      const blob = await Packer.toBlob(doc)
      
      // Validate blob before saving
      if (!blob || blob.size === 0) {
        throw new Error("Failed to generate Word document - empty file")
      }
      
      // Debug logging
      console.log("Document sections count:", sanitizedDocument.sections.length)
      console.log("Blob size:", blob.size)
      console.log("Document metadata:", sanitizedDocument.metadata)
      
      const filename = `${settings.title.replace(/[^a-z0-9\s]/gi, "_").toLowerCase()}.docx`
      saveAs(blob, filename)
    } catch (error) {
      console.error("Word export error:", error)
      throw error
    } finally {
      setIsExporting(false)
    }
  }, [])

  return {
    exportToWord,
    isExporting,
  }
}

async function convertToWordElements(
  document: ProcessedDocument,
  settings: ExportSettings,
): Promise<(Paragraph | Table)[]> {
  const elements: (Paragraph | Table)[] = []

  // Add title
  if (settings.title) {
    elements.push(
      new Paragraph({
        text: settings.title,
        heading: HeadingLevel.TITLE,
        spacing: { after: 400 },
      }),
    )
  }

  // Add author
  if (settings.author) {
    elements.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `By ${settings.author}`,
            italics: true,
          }),
        ],
        spacing: { after: 400 },
      }),
    )
  }

  // Process content sections using processed HTML content
  for (const section of document.sections) {
    const convertedElements = await convertSectionToWordElements(section)
    elements.push(...convertedElements)
  }

  return elements
}

interface DocumentSection {
  type: string;
  content: string;
  htmlContent: string; // Obavezno polje
  level?: number;
}

async function convertSectionToWordElements(section: DocumentSection): Promise<(Paragraph | Table)[]> {
  const elements: (Paragraph | Table)[] = []

  switch (section.type) {
    case "heading":
      const headingText = extractTextFromHtml(section.htmlContent) || section.content.replace(/^#{1,6}\s+/, "").trim()
      const level = section.level || 1

      elements.push(
        new Paragraph({
          children: parseInlineFormatting(headingText),
          heading:
            level === 1
              ? HeadingLevel.HEADING_1
              : level === 2
                ? HeadingLevel.HEADING_2
                : level === 3
                  ? HeadingLevel.HEADING_3
                  : level === 4
                    ? HeadingLevel.HEADING_4
                    : level === 5
                      ? HeadingLevel.HEADING_5
                      : HeadingLevel.HEADING_6,
          spacing: { before: 240, after: 120 },
        }),
      )
      break

    case "paragraph":
      const paragraphText = extractTextFromHtml(section.htmlContent) || section.content
      if (paragraphText.trim()) {
        // Split paragraphs by double newlines
        const paragraphs = paragraphText.split(/\n\s*\n/).filter((p) => p.trim())
        for (const para of paragraphs) {
          if (para.trim()) {
            elements.push(
              new Paragraph({
                children: parseInlineFormattingFromHtml(section.htmlContent, para.trim()),
                spacing: { after: 120 },
              }),
            )
          }
        }
      }
      break

    case "list":
      const listItems = parseListFromHtml(section.htmlContent)
      for (const item of listItems) {
        elements.push(
          new Paragraph({
            children: parseInlineFormatting(item.text),
            numbering: item.ordered
              ? {
                  reference: "default-numbering",
                  level: item.level,
                }
              : undefined,
            bullet: !item.ordered ? { level: item.level } : undefined,
            spacing: { after: 60 },
          }),
        )
      }
      break

    case "code":
      const codeContent =
        extractCodeFromHtml(section.htmlContent) ||
        section.content
          .replace(/^```[\w]*\n?/, "")
          .replace(/\n?```$/, "")
          .trim()

      elements.push(
        new Paragraph({
          children: [
            new TextRun({
              text: codeContent,
              font: "Courier New",
              size: 20,
            }),
          ],
          spacing: { before: 120, after: 120 },
        }),
      )
      break

    case "table":
      const tableElement = parseTableFromHtml(section.htmlContent)
      if (tableElement) {
        elements.push(tableElement)
      }
      break

    case "blockquote":
      const quoteText = extractTextFromHtml(section.htmlContent) || section.content.replace(/^>\s*/gm, "").trim()
      elements.push(
        new Paragraph({
          children: parseInlineFormatting(quoteText),
          spacing: { before: 120, after: 120 },
          indent: { left: 720 },
          border: {
            left: {
              color: "CCCCCC",
              space: 1,
              style: "single",
              size: 6,
            },
          },
        }),
      )
      break

    default:
      const defaultText = extractTextFromHtml(section.htmlContent) || section.content
      if (defaultText.trim()) {
        const paragraphs = defaultText.split(/\n\s*\n/).filter((p) => p.trim())
        for (const para of paragraphs) {
          if (para.trim()) {
            elements.push(
              new Paragraph({
                children: parseInlineFormattingFromHtml(section.htmlContent, para.trim()),
                spacing: { after: 120 },
              }),
            )
          }
        }
      }
  }

  return elements
}

function extractTextFromHtml(html: string): string {
  // Remove HTML tags and decode entities
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function extractCodeFromHtml(html: string): string {
  const codeMatch = html.match(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/)
  if (codeMatch) {
    return extractTextFromHtml(codeMatch[1])
  }
  return extractTextFromHtml(html)
}

function parseListFromHtml(html: string): Array<{ text: string; ordered: boolean; level: number }> {
  const items: Array<{ text: string; ordered: boolean; level: number }> = []

  // Parse ordered lists
  const olMatches = html.matchAll(/<ol[^>]*>([\s\S]*?)<\/ol>/g)
  for (const match of olMatches) {
    const liMatches = match[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)
    for (const liMatch of liMatches) {
      items.push({
        text: extractTextFromHtml(liMatch[1]),
        ordered: true,
        level: 0,
      })
    }
  }

  // Parse unordered lists
  const ulMatches = html.matchAll(/<ul[^>]*>([\s\S]*?)<\/ul>/g)
  for (const match of ulMatches) {
    const liMatches = match[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)
    for (const liMatch of liMatches) {
      items.push({
        text: extractTextFromHtml(liMatch[1]),
        ordered: false,
        level: 0,
      })
    }
  }

  return items
}

function parseTableFromHtml(html: string): Table | null {
  const tableMatch = html.match(/<table[^>]*>([\s\S]*?)<\/table>/)
  if (!tableMatch) return null

  const tableContent = tableMatch[1]
  const rows: string[][] = []

  // Parse table rows
  const trMatches = tableContent.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)
  for (const trMatch of trMatches) {
    const row: string[] = []
    const tdMatches = trMatch[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)
    for (const tdMatch of tdMatches) {
      row.push(extractTextFromHtml(tdMatch[1]))
    }
    if (row.length > 0) {
      rows.push(row)
    }
  }

  if (rows.length === 0) return null

  const tableRows: TableRow[] = rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              children: [new Paragraph({ children: parseInlineFormatting(cell) })],
              width: { size: 100 / row.length, type: WidthType.PERCENTAGE },
            }),
        ),
      }),
  )

  return new Table({
    rows: tableRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  })
}

function parseInlineFormattingFromHtml(html: string, fallbackText: string): TextRun[] {
  const runs: TextRun[] = []

  // Try to parse HTML formatting
  if (html.includes("<strong>") || html.includes("<em>") || html.includes("<code>")) {
    // Simple HTML parsing for inline formatting
    const parts = html.split(/(<\/?(?:strong|em|code)[^>]*>)/)
    let isBold = false
    let isItalic = false
    let isCode = false

    for (const part of parts) {
      if (part === "<strong>") {
        isBold = true
      } else if (part === "</strong>") {
        isBold = false
      } else if (part === "<em>") {
        isItalic = true
      } else if (part === "</em>") {
        isItalic = false
      } else if (part === "<code>") {
        isCode = true
      } else if (part === "</code>") {
        isCode = false
      } else if (part && !part.startsWith("<")) {
        const text = extractTextFromHtml(part)
        if (text) {
          runs.push(
            new TextRun({
              text,
              bold: isBold,
              italics: isItalic,
              font: isCode ? "Courier New" : undefined,
            }),
          )
        }
      }
    }
  }

  // Fallback to markdown parsing if HTML parsing didn't work
  if (runs.length === 0) {
    return parseInlineFormatting(fallbackText)
  }

  return runs
}

function parseInlineFormatting(text: string): TextRun[] {
  const runs: TextRun[] = []

  // More robust regex for markdown formatting
  const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]$$(.+?)$$|~~(.+?)~~)/g

  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      const beforeText = text.slice(lastIndex, match.index)
      if (beforeText) {
        runs.push(new TextRun({ text: beforeText }))
      }
    }

    // Handle the matched formatting
    if (match[1].startsWith("***") && match[1].endsWith("***")) {
      // Bold and italic
      runs.push(new TextRun({ text: match[2], bold: true, italics: true }))
    } else if (match[1].startsWith("**") && match[1].endsWith("**")) {
      // Bold
      runs.push(new TextRun({ text: match[3], bold: true }))
    } else if (match[1].startsWith("*") && match[1].endsWith("*")) {
      // Italic
      runs.push(new TextRun({ text: match[4], italics: true }))
    } else if (match[1].startsWith("`") && match[1].endsWith("`")) {
      // Inline code
      runs.push(new TextRun({ text: match[5], font: "Courier New" }))
    } else if (match[1].startsWith("[") && match[1].includes("](")) {
      // Links - just show the link text for now
      runs.push(new TextRun({ text: match[6], color: "0000FF", underline: {} }))
    } else if (match[1].startsWith("~~") && match[1].endsWith("~~")) {
      // Strikethrough
      runs.push(new TextRun({ text: match[8], strike: true }))
    }

    lastIndex = regex.lastIndex
  }

  // Add remaining text
  if (lastIndex < text.length) {
    const remainingText = text.slice(lastIndex)
    if (remainingText) {
      runs.push(new TextRun({ text: remainingText }))
    }
  }

  return runs.length > 0 ? runs : [new TextRun({ text })]
}
