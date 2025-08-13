"use client"

import { useDocumentStore } from "@/stores/documentStore"
import { ScrollArea } from "@/components/ui/scroll-area"

export function TableOfContents() {
  const { document } = useDocumentStore()

  if (!document || document.tableOfContents.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">No headings found</p>
      </div>
    )
  }

  const scrollToHeading = (anchor: string) => {
    const element = document.getElementById(anchor)
    if (element) {
      element.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <ScrollArea className="h-[300px]">
      <nav className="space-y-1">
        {document.tableOfContents.map((item) => (
          <button
            key={item.id}
            onClick={() => scrollToHeading(item.anchor)}
            className={`block w-full text-left text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors ${
              item.level === 1
                ? "font-medium text-slate-900 dark:text-slate-100"
                : item.level === 2
                  ? "pl-3 text-slate-700 dark:text-slate-300"
                  : "pl-6 text-slate-600 dark:text-slate-400"
            }`}
          >
            {item.title}
          </button>
        ))}
      </nav>
    </ScrollArea>
  )
}
