"use client";

/** Discourages casual right-click saving of portfolio images (watermarks are the real protection). */
export function Protected({ children }: { children: React.ReactNode }) {
  return (
    <div onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
      {children}
    </div>
  );
}
