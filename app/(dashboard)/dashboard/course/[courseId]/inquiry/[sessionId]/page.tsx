"use client"

import { useEffect, useState, useCallback, useMemo, lazy, Suspense } from "react"
import { useParams, useRouter } from "next/navigation"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Menu, PanelRightClose, PanelRightOpen, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Sidebar } from "@/components/layout/Sidebar"
import { SettingsDialog } from "@/components/settings/SettingsDialog"
import { UploadModal } from "@/components/documents/UploadModal"
import { useUserSettings } from "@/hooks/useUserSettings"
import { toast } from "sonner"
import type { Course, Document, Session } from "@/types"

const ChatPanel = lazy(() =>
  import("@/components/chat/ChatPanel").then((m) => ({ default: m.ChatPanel }))
)
const ContextPanel = lazy(() =>
  import("@/components/context-panel/ContextPanel").then((m) => ({ default: m.ContextPanel }))
)

function ChatPanelFallback() {
  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border/40 px-6 py-3">
        <Skeleton className="h-6 w-64" />
      </div>
      <div className="flex-1 flex items-center justify-center">
        <Skeleton className="h-16 w-16 rounded-2xl" />
      </div>
    </div>
  )
}

function ContextPanelFallback() {
  return (
    <div className="border-l border-border/40 bg-card/20 h-full p-4 space-y-6">
      <Skeleton className="h-3 w-32" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-20 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-3 w-32 mt-4" />
      <Skeleton className="h-20 w-full rounded-xl" />
    </div>
  )
}

export default function InquiryPage() {
  const params = useParams<{ courseId: string; sessionId: string }>()
  const router = useRouter()
  const { courseId, sessionId } = params

  const [course, setCourse] = useState<Course | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionTitle, setSessionTitle] = useState("New Inquiry")
  const [messagesLoading, setMessagesLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)

  useEffect(() => {
    const lg = window.matchMedia("(min-width: 1024px)")
    const xl = window.matchMedia("(min-width: 1280px)")
    setSidebarOpen(lg.matches)
    setContextOpen(xl.matches)
  }, [])
  const [input, setInput] = useState("")

  const [keyTerms, setKeyTerms] = useState<string[]>([])
  const [suggestedReadings, setSuggestedReadings] = useState<
    { documentName: string; pageNumber: number; section: string; chapter?: string }[]
  >([])
  const [contextLoading, setContextLoading] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)

  const { getActiveConfig, quotaExceeded, setQuotaExceeded } = useUserSettings()
  const activeConfig = getActiveConfig()

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          courseId,
          sessionId,
          ...activeConfig,
        },
      }),
    [courseId, sessionId, activeConfig.apiKey, activeConfig.provider, activeConfig.model]
  )

  const { messages, sendMessage, status, setMessages, error, regenerate } = useChat({
    transport,
    onError: (err) => {
      const msg = err.message?.toLowerCase() ?? ""
      if (msg.includes("quota") || msg.includes("429") || msg.includes("rate")) {
        setQuotaExceeded(true)
        toast.error("API quota reached", {
          description: "Configure your own API key in Settings to continue.",
          action: {
            label: "Open Settings",
            onClick: () => setSettingsOpen(true),
          },
        })
      } else {
        toast.error("Failed to get response", {
          description: err.message,
        })
      }
    },
  })

  // Fetch course, documents, and sessions
  useEffect(() => {
    async function fetchData() {
      try {
        const [coursesRes, docsRes, sessionsRes] = await Promise.all([
          fetch("/api/courses"),
          fetch(`/api/documents/${courseId}`),
          fetch(`/api/sessions/${courseId}`),
        ])

        if (coursesRes.ok) {
          const courses = await coursesRes.json()
          const found = courses.find((c: Course) => c.id === courseId)
          if (found) setCourse(found)
          else {
            router.push("/dashboard")
            return
          }
        }

        if (docsRes.ok) setDocuments(await docsRes.json())
        if (sessionsRes.ok) setSessions(await sessionsRes.json())
      } catch {
        toast.error("Failed to load course data")
      }
    }
    fetchData()
  }, [courseId, router])

  // Load existing messages for this session
  useEffect(() => {
    async function loadMessages() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}/messages`)
        if (res.ok) {
          const dbMessages = await res.json()
          if (dbMessages.length > 0) {
            setMessages(
              dbMessages.map(
                (m: { id: string; role: string; content: string }) => ({
                  id: m.id,
                  role: m.role as "user" | "assistant",
                  parts: [{ type: "text" as const, text: m.content }],
                })
              )
            )
          }
        }

        const sessionsRes = await fetch(`/api/sessions/${courseId}`)
        if (sessionsRes.ok) {
          const allSessions = await sessionsRes.json()
          const current = allSessions.find(
            (s: Session) => s.id === sessionId
          )
          if (current?.title) setSessionTitle(current.title)
          setSessions(allSessions)
        }
      } catch {
        // Session might be new
      } finally {
        setMessagesLoading(false)
      }
    }
    loadMessages()
  }, [sessionId, courseId, setMessages])

  // Update context panel when messages change
  const updateContext = useCallback(async () => {
    if (messages.length < 2) return

    const simpleMessages = messages.map((m) => ({
      role: m.role,
      content: m.parts
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join(""),
    }))

    setContextLoading(true)
    try {
      const res = await fetch("/api/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: simpleMessages,
          courseId,
          ...getActiveConfig(),
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.keyTerms?.length) setKeyTerms(data.keyTerms)
        if (data.suggestedReadings?.length)
          setSuggestedReadings(data.suggestedReadings)
      } else {
        const data = await res.json().catch(() => null)
        if (data?.code === "QUOTA_EXCEEDED") {
          setQuotaExceeded(true)
        }
      }
    } catch {
      // Context is non-critical
    } finally {
      setContextLoading(false)
    }
  }, [messages, courseId, getActiveConfig, setQuotaExceeded])

  useEffect(() => {
    if (status === "ready" && messages.length >= 2) {
      updateContext()
      if (quotaExceeded) setQuotaExceeded(false)
    }
  }, [status, messages.length, updateContext, quotaExceeded, setQuotaExceeded])

  const handleSendMessage = () => {
    if (!input.trim()) return
    const text = input
    setInput("")
    sendMessage({ text })
  }

  const handleNewInquiry = async () => {
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, title: "New Inquiry" }),
      })
      if (res.ok) {
        const session = await res.json()
        router.push(`/dashboard/course/${courseId}/inquiry/${session.id}`)
      }
    } catch {
      toast.error("Failed to create inquiry")
    }
  }

  const handleRenameSession = async (sid: string, newTitle: string) => {
    try {
      const res = await fetch(`/api/sessions/update/${sid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      })
      if (res.ok) {
        setSessions((prev) =>
          prev.map((s) => (s.id === sid ? { ...s, title: newTitle } : s))
        )
        if (sid === sessionId) setSessionTitle(newTitle)
        toast.success("Inquiry renamed")
      }
    } catch {
      toast.error("Failed to rename inquiry")
    }
  }

  const refreshDocuments = async () => {
    try {
      const res = await fetch(`/api/documents/${courseId}`)
      if (res.ok) setDocuments(await res.json())
    } catch { /* non-critical */ }
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Mobile sidebar toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed bottom-4 left-4 z-50 lg:hidden h-10 w-10 rounded-full bg-card border border-border/50 shadow-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <Menu className="h-4 w-4" />
      </Button>

      {/* Left Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-14 left-0 z-40 w-64 transition-transform duration-200 lg:relative lg:inset-y-0 lg:translate-x-0 lg:w-64 shrink-0`}
      >
        <Sidebar
          courseName={course?.name || "Loading..."}
          courseId={courseId}
          documents={documents}
          sessions={sessions}
          currentSessionId={sessionId}
          onNewInquiry={handleNewInquiry}
          onSettingsOpen={() => setSettingsOpen(true)}
          onRenameSession={handleRenameSession}
        />
      </aside>

      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Center Chat Panel */}
      <main className="flex-1 min-w-0">
        <Suspense fallback={<ChatPanelFallback />}>
          <ChatPanel
            sessionTitle={sessionTitle}
            messages={messages}
            input={input}
            status={status}
            messagesLoading={messagesLoading}
            error={error}
            onInputChange={setInput}
            onSubmit={handleSendMessage}
            onRetry={regenerate}
            onAttach={() => setUploadOpen(true)}
          />
        </Suspense>
      </main>

      {/* Context panel toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed bottom-4 right-4 z-50 xl:hidden h-10 w-10 rounded-full bg-card border border-border/50 shadow-lg"
        onClick={() => setContextOpen(!contextOpen)}
      >
        {contextOpen ? (
          <PanelRightClose className="h-4 w-4" />
        ) : (
          <PanelRightOpen className="h-4 w-4" />
        )}
      </Button>

      {/* Right Context Panel */}
      <aside
        className={`${
          contextOpen ? "translate-x-0" : "translate-x-full"
        } fixed inset-y-14 right-0 z-40 w-72 transition-transform duration-200 xl:relative xl:inset-y-0 xl:translate-x-0 xl:w-72 shrink-0`}
      >
        <Suspense fallback={<ContextPanelFallback />}>
          <ContextPanel
            keyTerms={keyTerms}
            suggestedReadings={suggestedReadings}
            isLoading={contextLoading}
          />
        </Suspense>
      </aside>

      {/* Context panel overlay on mobile */}
      {contextOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm xl:hidden"
          onClick={() => setContextOpen(false)}
        />
      )}

      {/* Quota exceeded banner */}
      {quotaExceeded && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-amber-500/30 bg-amber-500/10 backdrop-blur-sm px-4 py-3">
          <div className="container mx-auto max-w-4xl flex items-center justify-between gap-4">
            <p className="text-sm text-amber-200">
              The default API quota has been reached. Add your own API key to continue learning.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 border-amber-500/50 text-amber-200 hover:bg-amber-500/20"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="h-3.5 w-3.5 mr-1.5" />
              Open Settings
            </Button>
          </div>
        </div>
      )}

      <UploadModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        courseId={courseId}
        onUploadComplete={refreshDocuments}
      />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  )
}
