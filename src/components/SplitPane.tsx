"use client";

export default function SplitPane({ children }: any) {
    return (
        <div className="flex flex-1 overflow-hidden">
            {children}
        </div>
    );
}
