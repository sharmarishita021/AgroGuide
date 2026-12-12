import React from "react";

// Upload box + OpenCV status pill
export default function LeafUploader({ onUpload, cvReady, hasImage }) {
  return (
    <div className="leaf-uploader">
      <label className={hasImage ? "leaf-dropzone leaf-dropzone--small" : "leaf-dropzone"}>
        <span className="leaf-dropzone__icon" aria-hidden="true">🍃</span>
        <span className="leaf-dropzone__title">
          {hasImage ? "Choose a different image" : "Click to choose a leaf photo"}
        </span>
        <span className="leaf-dropzone__hint">JPG or PNG, a clear close-up works best</span>
        <input
          className="leaf-dropzone__input"
          type="file"
          accept="image/*"
          onChange={onUpload}
        />
      </label>

      <p className={cvReady ? "leaf-status leaf-status--ready" : "leaf-status"}>
        <span className="leaf-status__dot" aria-hidden="true" />
        {cvReady ? "OpenCV is ready" : "Loading OpenCV..."}
      </p>
    </div>
  );
}
