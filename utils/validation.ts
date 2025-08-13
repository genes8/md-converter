export interface ValidationResult {
  isValid: boolean
  error?: string
}

export function validateFile(file: File): ValidationResult {
  // Check file size (10MB limit)
  if (file.size > 10 * 1024 * 1024) {
    return {
      isValid: false,
      error: "File size must be less than 10MB",
    }
  }

  // Check file type
  const allowedTypes = [
    "text/markdown",
    "text/plain",
    "application/octet-stream", // Some .md files might be detected as this
  ]

  const allowedExtensions = [".md", ".markdown", ".txt"]
  const hasValidExtension = allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))

  if (!allowedTypes.includes(file.type) && !hasValidExtension) {
    return {
      isValid: false,
      error: "Only .md, .markdown, and .txt files are supported",
    }
  }

  return { isValid: true }
}

export function validateMarkdownContent(content: string): ValidationResult {
  // Check if content is empty
  if (!content.trim()) {
    return {
      isValid: false,
      error: "Content cannot be empty",
    }
  }

  // Check minimum content length
  if (content.trim().length < 10) {
    return {
      isValid: false,
      error: "Content is too short (minimum 10 characters)",
    }
  }

  // Check maximum content length (1MB)
  if (content.length > 1024 * 1024) {
    return {
      isValid: false,
      error: "Content is too large (maximum 1MB)",
    }
  }

  // Basic markdown validation - check for common patterns
  const hasMarkdownElements =
    content.includes("#") || // Headers
    content.includes("**") || // Bold
    content.includes("*") || // Italic/Lists
    content.includes("`") || // Code
    content.includes("[") || // Links
    content.includes("|") || // Tables
    content.includes(">") // Blockquotes

  if (!hasMarkdownElements && content.length > 100) {
    return {
      isValid: true,
      error: "Content appears to be plain text. Consider adding markdown formatting for better results.",
    }
  }

  return { isValid: true }
}

export function sanitizeContent(content: string): string {
  // Remove potentially harmful content while preserving markdown
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // Remove script tags
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "") // Remove iframe tags
    .replace(/javascript:/gi, "") // Remove javascript: protocols
    .replace(/\r\n/g, '\n') // Normalize Windows line endings
    .replace(/\r/g, '\n')   // Normalize Mac line endings
    .replace(/\u0000/g, '') // Remove null bytes that can corrupt Word docs
    .replace(/\uFEFF/g, '') // Remove Byte Order Mark (BOM)
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width characters
    .trim()
}
