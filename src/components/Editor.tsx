"use client";

export default function Editor({ markdown, setMarkdown }: any) {
    return (
        <div className="w-1/2 h-full flex flex-col">
            {/* Editor Header */}
            <div className="flex-shrink-0 px-3 py-2 border-b bg-background/50 border-r-1">
                <h3 className="text-sm font-medium text-muted-foreground">Editor</h3>
            </div>

            {/* Editor Content */}
            <div className="flex-1 p-3">
                <textarea
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    className="editor-textarea w-full h-full p-4 rounded-xl border focus:outline-none font-mono text-sm resize-none bg-white dark:bg-zinc-900 dark:text-zinc-100 shadow-inner transition-colors duration-200"
                />
            </div>
        </div>
    );
}
