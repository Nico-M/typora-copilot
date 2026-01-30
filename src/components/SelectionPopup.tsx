import { render } from "preact";
import type { FC } from "preact/compat";
import { useEffect, useRef } from "preact/hooks";

import { pendingContexts } from "@/client/chat";

import "./SelectionPopup.scss";

interface SelectionPopupProps {
  x: number;
  y: number;
  selectedText: string;
  mode?: "add" | "copy";
  onClose: () => void;
}

const SelectionPopup: FC<SelectionPopupProps> = ({ mode = "add", onClose, selectedText, x, y }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Basic positioning to keep it on screen
    const width = containerRef.current?.getBoundingClientRect().width || 0;
    const height = containerRef.current?.getBoundingClientRect().height || 0;

    let left = x;
    let top = y - height - 10; // Default: above

    // Flip to bottom if not enough space
    if (top < 0) {
      top = y + 20;
    }

    // Keep horizontally within bounds
    if (left + width > window.innerWidth) {
      left = window.innerWidth - width - 10;
    }

    if (containerRef.current) {
      containerRef.current.style.left = `${left}px`;
      containerRef.current.style.top = `${top}px`;
    }
  }, [x, y]);

  const handleAdd = () => {
    pendingContexts.value = [...pendingContexts.value, selectedText];
    onClose();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(selectedText);
    onClose();
  };

  return (
    <div ref={containerRef} className="selection-popup">
      {mode === "add" ?
        <button onClick={handleAdd} className="add-context-btn">
          <span>@</span> Add to Chat
        </button>
      : <button
          onClick={() => {
            void handleCopy();
          }}
          className="copy-btn">
          <span className="copy-icon">📋</span> Copy
        </button>
      }
    </div>
  );
};

let activeContainer: HTMLDivElement | null = null;

export const removeSelectionPopup = () => {
  if (activeContainer) {
    render(null, activeContainer);
    activeContainer.remove();
    activeContainer = null;
  }
};

export const attachSelectionPopup = (selectedText: string, mode: "add" | "copy" = "add") => {
  removeSelectionPopup();

  // Use range to get more accurate position
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return () => {};

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  // If rect is invalid (e.g. collapsed), fallback
  const x = rect.left + rect.width / 2;
  const y = rect.top;

  activeContainer = document.createElement("div");
  document.body.appendChild(activeContainer);

  const cleanup = () => {
    removeSelectionPopup();
  };

  render(
    <SelectionPopup x={x} y={y} selectedText={selectedText} mode={mode} onClose={cleanup} />,
    activeContainer,
  );

  return cleanup;
};
