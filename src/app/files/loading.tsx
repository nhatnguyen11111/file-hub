export default function FilesLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-20 border-b border-border bg-background/90" />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6 animate-pulse">
          <aside className="lg:w-64 flex-shrink-0">
            <div className="p-5 rounded-xl bg-card border border-border space-y-3">
              <div className="h-5 w-28 bg-muted rounded" />
              <div className="h-10 w-full bg-muted rounded-lg" />
              <div className="h-10 w-full bg-muted rounded-lg" />
            </div>
          </aside>
          <div className="flex-1 space-y-4">
            <div className="flex items-center justify-between mb-6">
              <div className="space-y-2">
                <div className="h-7 w-44 bg-muted rounded" />
                <div className="h-4 w-20 bg-muted rounded" />
              </div>
              <div className="h-10 w-64 bg-muted rounded-lg" />
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 rounded-xl bg-card border border-border flex gap-5">
                <div className="w-14 h-14 rounded-xl bg-muted shrink-0" />
                <div className="flex-1 space-y-3">
                  <div className="h-5 w-1/2 bg-muted rounded" />
                  <div className="flex gap-2">
                    <div className="h-6 w-20 bg-muted rounded-md" />
                    <div className="h-6 w-14 bg-muted rounded-md" />
                    <div className="h-6 w-20 bg-muted rounded-md" />
                  </div>
                  <div className="flex gap-3 pt-1">
                    <div className="h-9 w-28 bg-muted rounded-lg" />
                    <div className="h-9 w-28 bg-muted rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
