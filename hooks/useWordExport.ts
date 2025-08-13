"use client"

import { useState, useCallback } from "react"
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from "docx"
import saveAs from "file-saver"
import type { ProcessedDocument } from "@/stores/documentStore"
import type { ExportSettings } from "@/components/document/ExportOptions"

// Comprehensive text sanitization for Word document compatibility
function sanitizeTextForWord(text: string): string {
  if (!text) return ""
  
  return text
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove null characters and BOM
    .replace(/\u0000/g, '')
    .replace(/\uFEFF/g, '')
    // Remove zero-width characters that can corrupt Word docs
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    // Remove control characters except tabs and newlines
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Fix common problematic characters
    .replace(/[\u2018\u2019]/g, "'") // Smart quotes to regular quotes
    .replace(/[\u201C\u201D]/g, '"') // Smart double quotes
    .replace(/\u2013/g, '-') // En dash
    .replace(/\u2014/g, '--') // Em dash
    .replace(/\u2026/g, '...') // Ellipsis
    // Ensure valid UTF-8 encoding
    .normalize('NFC')
    .trim()
}

export function useWordExport() {
  const [isExporting, setIsExporting] = useState(false)

  const exportToWord = useCallback(async (document: ProcessedDocument, settings: ExportSettings) => {
    setIsExporting(true)

    try {
      console.log("🔍 Starting Word export - testing different approaches...")
      
      // Try multiple approaches to create a valid Word document
      let doc: Document
      
      try {
        // Create document with actual content
        console.log("📝 Creating document with full content...")
        
        const sanitizedDocument = {
          ...document,
          originalContent: sanitizeTextForWord(document.originalContent || ""),
          sections: document.sections?.map(section => ({
            ...section,
            content: sanitizeTextForWord(section.content || ""),
            htmlContent: sanitizeTextForWord(section.htmlContent || section.content || "")
          })) || []
        }
        
        // Use the convertToWordElements function for complete document structure
        console.log("📄 Processing document sections with proper conversion:", sanitizedDocument.sections.length)
        const children = await convertToWordElements(sanitizedDocument, settings)
        
        // Fallback if no content
        if (children.length === 0) {
          children.push(
            new Paragraph({
              children: [new TextRun("Document content not available")],
            })
          )
        }
        
        doc = new Document({
          creator: settings.author || "MD Converter",
          title: settings.title || "Untitled Document",
          numbering: {
            config: [
              {
                reference: "default-numbering",
                levels: [
                  {
                    level: 0,
                    format: "decimal",
                    text: "%1.",
                    alignment: "left",
                    style: {
                      paragraph: {
                        indent: { left: 720, hanging: 360 },
                      },
                    },
                  },
                  {
                    level: 1,
                    format: "decimal",
                    text: "%1.%2.",
                    alignment: "left",
                    style: {
                      paragraph: {
                        indent: { left: 1440, hanging: 360 },
                      },
                    },
                  },
                ],
              },
            ],
          },
          sections: [
            {
              children: children,
            },
          ],
        })
        console.log("✅ Full document created successfully with", children.length, "elements")
        
      } catch (error) {
        console.error("❌ Full document creation failed:", error)
        
        // Fallback to minimal document
        console.log("📝 Falling back to minimal document...")
        doc = new Document({
          creator: settings.author || "MD Converter",
          title: settings.title || "Untitled Document",
          numbering: {
            config: [
              {
                reference: "default-numbering",
                levels: [
                  {
                    level: 0,
                    format: "decimal",
                    text: "%1.",
                    alignment: "left",
                    style: {
                      paragraph: {
                        indent: { left: 720, hanging: 360 },
                      },
                    },
                  },
                ],
              },
            ],
          },
          sections: [
            {
              children: [
                new Paragraph({
                  children: [new TextRun("Error creating document with content. Fallback document.")],
                }),
              ],
            },
          ],
        })
        console.log("✅ Fallback document created successfully")
      }

      console.log("📦 Converting to blob...")
      
      // Try different blob creation methods
      let blob: Blob
      try {
        blob = await Packer.toBlob(doc)
        console.log("✅ Packer.toBlob() successful")
      } catch (error) {
        console.error("❌ Packer.toBlob() failed:", error)
        
        // Alternative: try buffer approach
        console.log("📦 Trying buffer approach...")
        const buffer = await Packer.toBuffer(doc)
        blob = new Blob([new Uint8Array(buffer)], { 
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
        })
        console.log("✅ Buffer approach successful")
      }
      
      console.log("📊 Blob info:")
      console.log("- Size:", blob.size, "bytes")
      console.log("- Type:", blob.type)
      
      if (!blob || blob.size === 0) {
        throw new Error("Failed to generate Word document - invalid blob")
      }
      
      // Test if blob is valid by reading first few bytes
      const arrayBuffer = await blob.slice(0, 100).arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)
      console.log("📄 First 10 bytes:", Array.from(uint8Array.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join(' '))
      
      // Check for ZIP signature (Word documents are ZIP files)
      const isZip = uint8Array[0] === 0x50 && uint8Array[1] === 0x4B
      console.log("📁 Is ZIP format:", isZip)
      
      if (!isZip) {
        throw new Error("Generated file is not a valid ZIP/DOCX format")
      }
      
      // Generate proper filename from document title
      const baseFilename = settings.title 
        ? settings.title
            .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_") // Remove invalid filename characters
            .replace(/\s+/g, "_") // Replace spaces with underscores
            .replace(/_+/g, "_") // Remove multiple underscores
            .replace(/^_|_$/g, "") // Remove leading/trailing underscores
            .toLowerCase()
        : "document"
      
      const filename = `${baseFilename}.docx`
      console.log("💾 Saving as:", filename)
      
      // Use different download method
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = filename
      a.style.display = 'none'
      window.document.body.appendChild(a)
      a.click()
      window.document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      console.log("✅ Word document downloaded successfully!")
      
    } catch (error) {
      console.error("❌ Word export error:", error)
      console.error("Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : "No stack trace",
        name: error instanceof Error ? error.name : "Unknown"
      })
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
        children: [
          new TextRun({
            text: settings.title,
            bold: true,
            size: 28,
          }),
        ],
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
  htmlContent?: string; // Optional field with fallback to content
  level?: number;
}

async function convertSectionToWordElements(section: DocumentSection): Promise<(Paragraph | Table)[]> {
  const elements: (Paragraph | Table)[] = []

  switch (section.type) {
    case "heading":
      const headingText = extractTextFromHtml(section.htmlContent || section.content) || section.content.replace(/^#{1,6}\s+/, "").trim()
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
      const paragraphText = extractTextFromHtml(section.htmlContent || section.content) || section.content
      if (paragraphText.trim()) {
        // Split paragraphs by double newlines
        const paragraphs = paragraphText.split(/\n\s*\n/).filter((p) => p.trim())
        for (const para of paragraphs) {
          if (para.trim()) {
            elements.push(
              new Paragraph({
                children: parseInlineFormattingFromHtml(section.htmlContent || section.content, para.trim()),
                spacing: { after: 120 },
              }),
            )
          }
        }
      }
      break

    case "list":
      const listItems = parseListFromHtml(section.htmlContent || section.content)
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
        extractCodeFromHtml(section.htmlContent || section.content) ||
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
      const tableElement = parseTableFromHtml(section.htmlContent || section.content)
      if (tableElement) {
        elements.push(tableElement)
      }
      break

    case "blockquote":
      const quoteText = extractTextFromHtml(section.htmlContent || section.content) || section.content.replace(/^>\s*/gm, "").trim()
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
      const defaultText = extractTextFromHtml(section.htmlContent || section.content) || section.content
      if (defaultText.trim()) {
        const paragraphs = defaultText.split(/\n\s*\n/).filter((p) => p.trim())
        for (const para of paragraphs) {
          if (para.trim()) {
            elements.push(
              new Paragraph({
                children: parseInlineFormattingFromHtml(section.htmlContent || section.content, para.trim()),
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

  // More robust regex for markdown formatting - fixed escaping and patterns
  const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((.+?)\)|~~(.+?)~~)/g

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
