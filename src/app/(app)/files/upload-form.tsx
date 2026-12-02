"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { FormMessage } from "@/components/ui";
import { describeUpload, uploadEach } from "@/components/upload";

export function UploadForm() {
  const [message, setMessage] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const submit = () =>
    start(async () => {
      const files = Array.from(inputRef.current?.files ?? []);
      if (files.length === 0) {
        setMessage({ ok: false, message: "Choose at least one file." });
        return;
      }
      const result = await uploadEach(files);
      setMessage(describeUpload(result, false));
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FormMessage state={message} />
      <div className="field">
        <label htmlFor="upload">Upload files</label>
        <input
          ref={inputRef}
          id="upload"
          name="files"
          type="file"
          multiple
          accept=".csv,.txt,.md,.markdown,.json,text/csv,text/plain,text/markdown,application/json"
          aria-describedby="upload-hint"
        />
        <span id="upload-hint" className="hint">
          CSV, TXT, Markdown or JSON, up to 4 MB each. Files are checked by their content before they are stored.
        </span>
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
