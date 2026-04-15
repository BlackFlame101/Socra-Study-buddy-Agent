"use client"

import { Waypoints } from "lucide-react"

export function KnowledgeGraph() {
  return (
    <div>
      <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">
        Knowledge Graph
      </h3>
      <div className="rounded-xl border border-border/50 bg-card/50 p-6 flex flex-col items-center justify-center min-h-[140px]">
        <div className="relative mb-3">
          <div className="absolute inset-0 rounded-full bg-secondary/10 animate-ping opacity-20" />
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10">
            <Waypoints className="h-5 w-5 text-secondary" />
          </div>
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Synthesizing Insight
        </p>
        <p className="text-[10px] text-muted-foreground/50 mt-1">
          Coming in a future update
        </p>
      </div>
    </div>
  )
}
