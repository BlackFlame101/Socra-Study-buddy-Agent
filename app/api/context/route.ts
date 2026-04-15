import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { retrieveContext } from "@/lib/ai/rag"
import { extractKeyTerms, extractSuggestedReadings } from "@/lib/ai/extract-terms"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { messages, courseId } = await request.json()

  if (!courseId || !messages?.length) {
    return NextResponse.json({ error: "Missing courseId or messages" }, { status: 400 })
  }

  const lastUserMessage = [...messages]
    .reverse()
    .find((m: { role: string }) => m.role === "user")

  const [keyTerms, ragMatches] = await Promise.all([
    extractKeyTerms(messages),
    lastUserMessage
      ? retrieveContext(lastUserMessage.content, courseId, 4)
      : Promise.resolve([]),
  ])

  const suggestedReadings = await extractSuggestedReadings(
    messages,
    ragMatches.map((m) => ({
      filename: m.filename,
      page_number: m.page_number,
      content: m.content,
    }))
  )

  return NextResponse.json({
    keyTerms,
    suggestedReadings,
  })
}
