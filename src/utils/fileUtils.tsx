import { saveAs } from "file-saver";

export const saveMarkdown = (content: string) => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    saveAs(blob, "document.md");
};

export const importMarkdown = (fileInputRef: any, setMarkdown: any) => {
    fileInputRef.current?.click();
    fileInputRef.current.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => setMarkdown(ev.target?.result as string);
        reader.readAsText(file);
    };
};
