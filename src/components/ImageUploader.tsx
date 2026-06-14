"use client";

import Image from "next/image";
import {
  ChangeEvent,
  DragEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  ALLOWED_IMAGE_TYPES,
  formatMegabytes,
  MAX_IMAGE_SIZE_BYTES,
  MAX_TOTAL_IMAGE_SIZE_BYTES,
  MAX_UPLOAD_COUNT,
} from "@/lib/uploadLimits";

type ImageUploaderProps = {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
};

type Preview = {
  file: File;
  url: string;
};

function fileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

export function ImageUploader({
  files,
  onChange,
  disabled = false,
}: ImageUploaderProps) {
  const inputId = useId();
  const [previews, setPreviews] = useState<Preview[]>([]);
  const previewsRef = useRef<Preview[]>([]);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((preview) =>
        URL.revokeObjectURL(preview.url),
      );
    };
  }, []);

  function updatePreviews(nextPreviews: Preview[]) {
    previewsRef.current = nextPreviews;
    setPreviews(nextPreviews);
  }

  function addFiles(incomingFiles: File[]) {
    const invalidFile = incomingFiles.find(
      (file) => !ALLOWED_IMAGE_TYPES.has(file.type),
    );

    if (invalidFile) {
      setValidationError("Use JPG, JPEG, PNG, or WebP images only.");
      return;
    }

    const oversizedFile = incomingFiles.find(
      (file) => file.size > MAX_IMAGE_SIZE_BYTES,
    );

    if (oversizedFile) {
      setValidationError(
        `Each image must be ${formatMegabytes(MAX_IMAGE_SIZE_BYTES)} or smaller.`,
      );
      return;
    }

    const existingKeys = new Set(files.map(fileKey));
    const uniqueFiles = incomingFiles.filter((file) => {
      const key = fileKey(file);

      if (existingKeys.has(key)) {
        return false;
      }

      existingKeys.add(key);
      return true;
    });
    const nextFiles = [...files, ...uniqueFiles];

    if (nextFiles.length > MAX_UPLOAD_COUNT) {
      setValidationError(`You can upload up to ${MAX_UPLOAD_COUNT} images.`);
      return;
    }

    const totalSize = nextFiles.reduce((sum, file) => sum + file.size, 0);

    if (totalSize > MAX_TOTAL_IMAGE_SIZE_BYTES) {
      setValidationError(
        `All images together must be ${formatMegabytes(
          MAX_TOTAL_IMAGE_SIZE_BYTES,
        )} or smaller.`,
      );
      return;
    }

    setValidationError("");
    updatePreviews([
      ...previews,
      ...uniqueFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    ]);
    onChange(nextFiles);
  }

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();

    if (!disabled) {
      addFiles(Array.from(event.dataTransfer.files));
    }
  }

  function removeFile(fileToRemove: File) {
    const targetKey = fileKey(fileToRemove);
    const previewToRemove = previews.find(
      (preview) => fileKey(preview.file) === targetKey,
    );

    if (previewToRemove) {
      URL.revokeObjectURL(previewToRemove.url);
    }

    updatePreviews(
      previews.filter((preview) => fileKey(preview.file) !== targetKey),
    );
    onChange(files.filter((file) => fileKey(file) !== targetKey));
    setValidationError("");
  }

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            Fridge photos <span className="text-slate-400">(optional)</span>
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add up to five clear images, or enter ingredients as text below.
          </p>
        </div>
        <span className="shrink-0 text-sm font-medium text-slate-500">
          {files.length}/{MAX_UPLOAD_COUNT}
        </span>
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className={`group flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
            : "border-emerald-200 bg-emerald-50/70 hover:border-emerald-400 hover:bg-emerald-50"
        }`}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-6"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5V6.75A1.75 1.75 0 0 1 4.75 5h14.5A1.75 1.75 0 0 1 21 6.75v10.5A1.75 1.75 0 0 1 19.25 19H7.5M3 16.5l4.2-4.2a1.5 1.5 0 0 1 2.12 0L12 15l2.7-2.7a1.5 1.5 0 0 1 2.12 0L21 16.48M3 16.5V19h4.5M16.5 9h.01"
            />
          </svg>
        </span>
        <span className="mt-4 font-semibold text-slate-900">
          Choose photos or drop them here
        </span>
        <span className="mt-1 text-sm text-slate-500">
          JPG, JPEG, PNG, or WebP. Max{" "}
          {formatMegabytes(MAX_IMAGE_SIZE_BYTES)} each.
        </span>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled}
          onChange={handleFileInput}
          className="sr-only"
        />
      </label>

      {validationError ? (
        <p className="mt-3 text-sm font-medium text-red-700" role="alert">
          {validationError}
        </p>
      ) : null}

      {previews.length > 0 ? (
        <ul
          className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5"
          aria-label="Selected fridge images"
        >
          {previews.map((preview) => (
            <li
              key={fileKey(preview.file)}
              className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200"
            >
              <Image
                src={preview.url}
                alt={`Preview of ${preview.file.name}`}
                fill
                unoptimized
                className="object-cover"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeFile(preview.file)}
                className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-slate-950/80 text-white shadow-sm transition hover:bg-slate-950 disabled:cursor-not-allowed"
                aria-label={`Remove ${preview.file.name}`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-4"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m6 6 12 12M18 6 6 18"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
