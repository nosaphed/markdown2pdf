"use client";
import { Button } from "@/components/ui/button";
import { export2PDF } from "@/utils/pdfUtils";

export default function MenuBar({
    fileInputRef,
    darkMode,
    setDarkMode,
    autosave,
    setAutosave,
    onImport,
    onSave,
    onExport,
}: any) {
    return (
        <div className="flex items-center justify-between p-3 border-b bg-white dark:bg-zinc-800 shadow-sm">
            <div className="flex gap-2">
                <Button variant="outline" onClick={onImport}>Import</Button>
                <Button variant="outline" onClick={onSave}>Save</Button>
                <Button onClick={onExport}>Simpan ke PDF</Button>
                <input type="file" accept=".md" ref={fileInputRef} className="hidden" />
            </div>

            <div className="flex gap-3 items-center">
                <label className="flex items-center gap-2 cursor-pointer">
                    🌙
                    <input
                        type="checkbox"
                        checked={darkMode}
                        onChange={() => setDarkMode(!darkMode)}
                    />
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                    🔄 Autosave
                    <input
                        type="checkbox"
                        checked={autosave}
                        onChange={() => setAutosave(!autosave)}
                    />
                </label>
            </div>
        </div>
    );
}
