"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Plus, Upload, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DocumentList } from "@/components/documents/DocumentList"
import { UploadModal } from "@/components/documents/UploadModal"
import { toast } from "sonner"
import type { Course, Document } from "@/types"
import Link from "next/link"

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>()
  const router = useRouter()
  const courseId = params.courseId

  const [course, setCourse] = useState<Course | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [loadingCourse, setLoadingCourse] = useState(true)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [creatingSession, setCreatingSession] = useState(false)

  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true)
    try {
      const res = await fetch(`/api/documents/${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setDocuments(data)
      }
    } catch {
      toast.error("Failed to load documents")
    } finally {
      setLoadingDocs(false)
    }
  }, [courseId])

  useEffect(() => {
    async function fetchCourse() {
      try {
        const res = await fetch(`/api/courses`)
        if (res.ok) {
          const courses = await res.json()
          const found = courses.find(
            (c: Course & { documents: unknown }) => c.id === courseId
          )
          if (found) {
            setCourse(found)
          } else {
            router.push("/dashboard")
            return
          }
        }
      } catch {
        toast.error("Failed to load course")
      } finally {
        setLoadingCourse(false)
      }
    }

    fetchCourse()
    fetchDocuments()
  }, [courseId, router, fetchDocuments])

  const handleNewInquiry = async () => {
    setCreatingSession(true)
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, title: "New Inquiry" }),
      })
      if (!res.ok) throw new Error()
      const session = await res.json()
      router.push(`/dashboard/course/${courseId}/inquiry/${session.id}`)
    } catch {
      toast.error("Failed to create inquiry")
      setCreatingSession(false)
    }
  }

  const handleDeleteDocument = async (id: string) => {
    const doc = documents.find((d) => d.id === id)
    try {
      const res = await fetch(`/api/documents/delete/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error()
      setDocuments((prev) => prev.filter((d) => d.id !== id))
      toast.success("Document deleted", {
        description: doc
          ? `"${doc.filename}" has been removed.`
          : "Document removed.",
      })
    } catch {
      toast.error("Failed to delete document")
    }
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
      {/* Back navigation */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to courses
      </Link>

      {/* Course Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          {loadingCourse ? (
            <>
              <Skeleton className="h-9 w-64 mb-2" />
              <Skeleton className="h-5 w-40" />
            </>
          ) : (
            <>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium mb-2 tracking-tight">
                {course?.name}
              </h1>
              {course?.description && (
                <p className="text-muted-foreground text-sm sm:text-base">
                  {course.description}
                </p>
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setUploadOpen(true)}
          >
            <Upload className="h-4 w-4" />
            Upload PDF
          </Button>
          <Button
            className="gap-2"
            disabled={documents.length === 0 || creatingSession}
            onClick={handleNewInquiry}
          >
            <MessageSquare className="h-4 w-4" />
            {creatingSession ? "Creating..." : "New Inquiry"}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Documents Section */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="uppercase text-xs tracking-widest font-medium text-muted-foreground">
              Resources (PDFs)
            </h2>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setUploadOpen(true)}
            >
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </div>
          <DocumentList
            documents={documents}
            loading={loadingDocs}
            onDelete={handleDeleteDocument}
          />
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div>
            <h2 className="uppercase text-xs tracking-widest font-medium text-muted-foreground mb-3">
              Course Stats
            </h2>
            <div className="rounded-xl border border-border/50 bg-card/40 p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Documents</span>
                <span className="font-medium">{documents.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total pages</span>
                <span className="font-medium">
                  {documents.reduce(
                    (sum, d) => sum + (d.page_count ?? 0),
                    0
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">
                  {course?.created_at
                    ? new Date(course.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "—"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h2 className="uppercase text-xs tracking-widest font-medium text-muted-foreground mb-3">
              Quick Start
            </h2>
            <div className="rounded-xl border border-border/50 bg-card/40 p-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Upload your course PDFs, then start a new inquiry to begin a
                Socratic dialogue. The tutor will reference your specific
                materials.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <UploadModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        courseId={courseId}
        onUploadComplete={fetchDocuments}
      />
    </div>
  )
}
