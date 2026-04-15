import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LogOut, Plus } from "lucide-react"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="font-serif text-xl italic font-medium">
            Socra
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {user.email}
            </span>
            <form action="/api/auth/signout" method="POST">
              <Button variant="ghost" size="sm" type="submit">
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-3xl font-medium mb-2">
              Welcome back{user.user_metadata?.full_name ? `, ${user.user_metadata.full_name}` : ""}
            </h1>
            <p className="text-muted-foreground">
              Continue your journey of inquiry.
            </p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Course
          </Button>
        </div>

        {/* Empty State */}
        <div className="rounded-2xl border border-dashed border-border/50 bg-card/30 p-12 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mb-4">
            <Plus className="h-6 w-6 text-secondary" />
          </div>
          <h2 className="font-serif text-xl font-medium mb-2">
            No courses yet
          </h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Create your first course to start uploading materials and begin
            your Socratic dialogue journey.
          </p>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Course
          </Button>
        </div>
      </main>
    </div>
  )
}
