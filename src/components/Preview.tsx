"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Preview({ markdown, previewRef }: any) {
    return (
        <div className="w-1/2 h-full flex flex-col">
            {/* Preview Header */}
            <div className="flex-shrink-0 px-3 py-2 border-b bg-background/50">
                <h3 className="text-sm font-medium text-muted-foreground">Preview</h3>
            </div>

            {/* Preview Content */}
            <div
                ref={previewRef}
                id="preview"
                className="flex-1 p-4 overflow-auto prose dark:prose-invert max-w-none"
            >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
            </div>
        </div>
    );
}