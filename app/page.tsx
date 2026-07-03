"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { defaultFiles, FileEntry } from "@/lib/data";

const simulateRename = (entries: FileEntry[], find: string, replace: string): FileEntry[] => {
  if (!find) return entries;
  try {
    const regex = new RegExp(find, "g");
    return entries.map((entry) => {
      const newName = entry.name.replace(regex, replace);
      return { ...entry, newName };
    });
  } catch {
    return entries.map((entry) => ({ ...entry, newName: "[Invalid Regex]" }));
  }
};

export default function Home() {
  const [files, setFiles] = useState<FileEntry[]>(defaultFiles);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [selectedExt, setSelectedExt] = useState("all");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const preview = simulateRename(files, find, replace);

  const extensions = Array.from(new Set(files.map((f) => f.ext))).sort();

  const filtered =
    selectedExt === "all"
      ? preview
      : preview.filter((f) => f.ext === selectedExt);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    const parsed: FileEntry[] = droppedFiles.map((f) => {
      const dot = f.name.lastIndexOf(".");
      const ext = dot === -1 ? "" : f.name.slice(dot + 1);
      return { name: f.name, ext: ext || "(no ext)", newName: f.name };
    });
    setFiles((prev) => [...prev, ...parsed]);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const parsed: FileEntry[] = selectedFiles.map((f) => {
      const dot = f.name.lastIndexOf(".");
      const ext = dot === -1 ? "" : f.name.slice(dot + 1);
      return { name: f.name, ext: ext || "(no ext)", newName: f.name };
    });
    setFiles((prev) => [...prev, ...parsed]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const clearFiles = () => {
    setFiles([]);
  };

  const resetExample = () => {
    setFiles(defaultFiles);
    setFind("");
    setReplace("");
    setSelectedExt("all");
  };

  const handleCopy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // fallback
    }
  };

  const handleApply = () => {
    const renamed = simulateRename(files, find, replace);
    if (window.confirm(`Apply renaming to ${renamed.length} files?`)) {
      setFiles(renamed);
      setFind("");
      setReplace("");
    }
  };

  const stats = {
    total: files.length,
    changed: preview.filter((f) => f.name !== f.newName).length,
    unchanged: preview.filter((f) => f.name === f.newName).length,
  };

  const hasDuplicates = () => {
    const names = preview.filter((f) => f.newName !== "[Invalid Regex]").map((f) => f.newName);
    return new Set(names).size !== names.length;
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (find && files.length > 0) handleApply();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [find, replace, files]);

  return (
    <main className="min-h-screen bg-slate-50 font-mono text-sm">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <header className="mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">
                Regex Renamer
              </h1>
              <p className="text-xs text-slate-500">
                Batch rename files using regex find-and-replace with live preview
              </p>
            </div>
          </div>
        </header>

        {/* Drop zone + file buttons */}
        <section
          className={`border-2 border-dashed rounded-lg p-4 mb-4 transition-colors ${
            dragging
              ? "border-indigo-400 bg-indigo-50"
              : "border-slate-200 bg-white"
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleInputChange}
              className="hidden"
            />
            <button
              onClick={handleFileSelect}
              className="px-4 py-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition text-xs font-medium"
            >
              + Add Files
            </button>
            <button
              onClick={resetExample}
              className="px-4 py-1.5 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition text-xs font-medium"
            >
              Load Example
            </button>
            <button
              onClick={clearFiles}
              className="px-4 py-1.5 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition text-xs font-medium"
            >
              Clear All
            </button>
            <span className="text-xs text-slate-400 ml-auto">
              {files.length} file{files.length !== 1 ? "s" : ""}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Drag &amp; drop files from your desktop, or click &quot;Add Files&quot;
          </p>
        </section>

        {/* Regex controls */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                Find (regex)
              </label>
              <input
                type="text"
                value={find}
                onChange={(e) => setFind(e.target.value)}
                placeholder="e.g. \\d{2}-|\\(.*?\\)"
                className="w-full border border-slate-200 rounded-md px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                Replace with
              </label>
              <input
                type="text"
                value={replace}
                onChange={(e) => setReplace(e.target.value)}
                placeholder="e.g. newprefix_"
                className="w-full border border-slate-200 rounded-md px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filter by extension */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Filter:
            </span>
            <button
              onClick={() => setSelectedExt("all")}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                selectedExt === "all"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            {extensions.map((ext) => (
              <button
                key={ext}
                onClick={() => setSelectedExt(ext)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                  selectedExt === ext
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                .{ext}
              </button>
            ))}
          </div>

          {/* Stats */}
          <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-500 mb-3">
            <span>
              Total: <strong className="text-slate-700">{stats.total}</strong>
            </span>
            <span>
              Changed:{" "}
              <strong className="text-indigo-600">{stats.changed}</strong>
            </span>
            <span>
              Unchanged:{" "}
              <strong className="text-slate-500">{stats.unchanged}</strong>
            </span>
            {hasDuplicates() && (
              <span className="text-red-500 font-bold">
                ⚠ Duplicate names detected!
              </span>
            )}
          </div>

          {/* Apply button */}
          <button
            onClick={handleApply}
            disabled={!find || files.length === 0}
            className={`px-5 py-2 rounded-md text-xs font-bold transition ${
              !find || files.length === 0
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-indigo-600 text-white hover:bg-indigo-700"
            }`}
          >
            Apply Rename {stats.changed > 0 && `(${stats.changed} files)`}
          </button>
          <span className="ml-3 text-[10px] text-slate-400">
            ⌘+Enter to apply
          </span>
        </section>

        {/* Preview grid */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              Preview ({filtered.length} file{filtered.length !== 1 ? "s" : ""})
            </span>
            <button
              onClick={() => {
                const log = preview
                  .filter((f) => f.name !== f.newName && f.newName !== "[Invalid Regex]")
                  .map((f) => `${f.name} → ${f.newName}`)
                  .join("\n");
                handleCopy(log, -1);
              }}
              className="text-[10px] px-2 py-1 bg-slate-200 rounded hover:bg-slate-300 transition"
              title="Copy rename log"
            >
              Copy Log
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] text-slate-400 uppercase tracking-wider">
                  <th className="text-left px-4 py-2 font-medium w-1/2">
                    Original
                  </th>
                  <th className="text-left px-4 py-2 font-medium w-1/2">
                    Renamed
                  </th>
                  <th className="w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-slate-400"
                    >
                      No files to preview. Add files or change filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry, idx) => {
                    const changed = entry.name !== entry.newName;
                    const isError = entry.newName === "[Invalid Regex]";
                    return (
                      <tr
                        key={`${entry.name}-${idx}`}
                        className={`border-t border-slate-100 hover:bg-slate-50 transition ${
                          changed ? "bg-indigo-50/30" : ""
                        }`}
                      >
                        <td className="px-4 py-2 text-xs text-slate-700 truncate max-w-0">
                          <span className="block truncate" title={entry.name}>
                            {entry.name}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-2 text-xs truncate max-w-0 ${
                            isError
                              ? "text-red-500"
                              : changed
                              ? "text-indigo-700 font-medium"
                              : "text-slate-400"
                          }`}
                        >
                          <span
                            className="block truncate"
                            title={entry.newName}
                          >
                            {entry.newName}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            onClick={() =>
                              handleCopy(entry.newName, idx)
                            }
                            className={`p-1 rounded transition ${
                              copiedIndex === idx
                                ? "text-green-500"
                                : "text-slate-400 hover:text-slate-600"
                            }`}
                            title="Copy new name"
                          >
                            {copiedIndex === idx ? (
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            ) : (
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
                                />
                              </svg>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
