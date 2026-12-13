import React from "react";

// Analyze + Reset buttons
export default function LeafActions({ onAnalyze, onReset, disabled, loading }) {
  return (
    <div className="leaf-actions">
      <button
        type="button"
        onClick={onAnalyze}
        disabled={disabled}
        className="leaf-btn leaf-btn--primary"
      >
        {loading ? "Processing..." : "Analyze Image"}
      </button>

      <button type="button" onClick={onReset} className="leaf-btn leaf-btn--ghost">
        Reset
      </button>
    </div>
  );
}