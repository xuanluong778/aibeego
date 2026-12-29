'use client';

import { useState, type ReactNode } from 'react';

export function LandingPageTemplateSlotGroup({
  id,
  title,
  defaultOpen,
  status,
  children,
}: {
  id: string;
  title: string;
  defaultOpen: boolean;
  status: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!title) return <>{children}</>;
  return (
    <details
      className="lp-template-ai-box-group"
      data-template-box={id}
      open={open}
      onToggle={(event) => {
        if (event.target === event.currentTarget) setOpen(event.currentTarget.open);
      }}
    >
      <summary>
        <span>{title}</span>
        <small>{status}</small>
      </summary>
      <div>{children}</div>
    </details>
  );
}
