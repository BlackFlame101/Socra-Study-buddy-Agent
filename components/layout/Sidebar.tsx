"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Plus,
  FileText,
  MessageCircle,
  Settings,
  HelpCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Document, Session } from "@/types"

interface SidebarProps {
  courseName: string
  courseId: string
  documents: Document[]
  sessions: Session[]
  currentSessionId?: string
  onNewInquiry: () => void
}

export function Sidebar({
  courseName,
  courseId,
  documents,
  sessions,
  currentSessionId,
  onNewInquiry,
}: SidebarProps) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col border-r border-border/40 bg-card/30">
      {/* Course Header */}
      <div className="p-4 pb-2">
        <Link
          href={`/dashboard/course/${courseId}`}
          className="group flex items-center gap-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-tertiary/10">
            <FileText className="h-4 w-4 text-tertiary" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-wider truncate">
              {courseName}
            </h2>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Academic Year {new Date().getFullYear()}
            </p>
          </div>
        </Link>
      </div>

      {/* New Inquiry Button */}
      <div className="px-4 py-2">
        <Button
          onClick={onNewInquiry}
          className="w-full gap-2 bg-secondary/15 text-secondary hover:bg-secondary/25 border border-secondary/20"
          variant="outline"
        >
          <Plus className="h-4 w-4" />
          New Inquiry
        </Button>
      </div>

      <ScrollArea className="flex-1 px-4">
        {/* Resources Section */}
        <div className="py-3">
          <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
            Resources (PDFs)
          </h3>
          <div className="space-y-0.5">
            {documents.length === 0 ? (
              <p className="text-xs text-muted-foreground/60 py-2">
                No documents uploaded
              </p>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-tertiary/70" />
                  <span className="truncate text-xs">{doc.filename}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Inquiries Section */}
        <div className="py-3 border-t border-border/30">
          <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
            Recent Inquiries
          </h3>
          <div className="space-y-0.5">
            {sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground/60 py-2">
                No inquiries yet
              </p>
            ) : (
              sessions.slice(0, 10).map((session) => {
                const isActive = session.id === currentSessionId
                return (
                  <Link
                    key={session.id}
                    href={`/dashboard/course/${courseId}/inquiry/${session.id}`}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors ${
                      isActive
                        ? "bg-secondary/15 text-secondary font-medium"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <MessageCircle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? "text-secondary" : ""
                      }`}
                    />
                    <span className="truncate">{session.title || "Untitled"}</span>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </ScrollArea>

      {/* Bottom Links */}
      <div className="border-t border-border/30 p-4 space-y-0.5">
        <button
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          disabled
        >
          <Settings className="h-3.5 w-3.5" />
          Settings
        </button>
        <button
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          disabled
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Support
        </button>
      </div>
    </div>
  )
}
