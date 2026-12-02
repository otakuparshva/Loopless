import type { Metadata } from "next";

import { listFiles } from "@/modules/file/service.server";
import { deleteFileAction } from "../actions";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Files" };

function size(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function FilesPage() {
  const files = await listFiles();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Files</h1>
          <p className="muted">Files are stored privately in your workspace. Only you can use them.</p>
        </div>
      </div>
      <div className="panel">
        <UploadForm />
      </div>
      {files.length === 0 ? (
        <p className="muted">No files yet.</p>
      ) : (
        <ul className="list">
          {files.map((file) => (
            <li key={file.id}>
              <div className="grow">
                <strong>{file.original_name}</strong>
                <div className="small muted">
                  {file.kind.toUpperCase()}, {size(file.size_bytes)}, uploaded {new Date(file.created_at).toLocaleString()}
                </div>
              </div>
              <form action={deleteFileAction}>
                <input type="hidden" name="fileId" value={file.id} />
                <button type="submit" className="btn btn-danger" aria-label={`Delete ${file.original_name}`}>
                  Delete
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <p className="small muted">Deleting a file removes it from storage. Tasks that already used it keep their reports.</p>
    </>
  );
}
