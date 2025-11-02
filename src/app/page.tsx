"use client";

import { useState, useEffect, useRef } from "react";
import Editor from "@/components/Editor";
import Preview from "@/components/Preview";
import MenuBar from "@/components/MenuBar";
import SplitPane from "@/components/SplitPane";
import { saveMarkdown, importMarkdown } from "@/utils/fileUtils";
import { export2PDF } from "@/utils/pdfUtils";

export default function Page() {
  const [markdown, setMarkdown] = useState("# Halo 👋\nTuliskan Markdown di sini...");
  const [darkMode, setDarkMode] = useState(false);
  const [autosave, setAutosave] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load saved content
  useEffect(() => {
    const saved = localStorage.getItem("markdown-content");
    if (saved) setMarkdown(saved);
  }, []);

  // Autosave feature
  useEffect(() => {
    if (autosave) {
      localStorage.setItem("markdown-content", markdown);
    }
  }, [markdown, autosave]);

  // Toggle dark mode
  useEffect(() => {
    document.body.className = darkMode ? "dark bg-zinc-900 text-zinc-100" : "bg-zinc-50 text-zinc-900";
  }, [darkMode]);

  return (
    <div className="flex flex-col h-screen">
      <MenuBar
        fileInputRef={fileInputRef}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        autosave={autosave}
        setAutosave={setAutosave}
        onImport={() => importMarkdown(fileInputRef, setMarkdown)}
        onSave={() => saveMarkdown(markdown)}
        onExport={() => export2PDF(markdown)}
      />
      <SplitPane>
        <Editor markdown={markdown} setMarkdown={setMarkdown} />
        <Preview markdown={markdown} previewRef={previewRef} />
      </SplitPane>
    </div>
  );
}
