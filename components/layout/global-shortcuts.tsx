"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Kbd } from "@/components/common/page";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { setCommandOpen, setShortcutsOpen, useUi } from "@/lib/ui-store";

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["N"], label: "New meeting from notes" },
  { keys: ["⌘", "K"], label: "Search tasks and meetings" },
  { keys: ["/"], label: "Search" },
  { keys: ["⌘", "↵"], label: "Extract action items (on New meeting)" },
  { keys: ["Esc"], label: "Close panel or dialog" },
  { keys: ["?"], label: "Show keyboard shortcuts" },
];

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

export function GlobalShortcuts() {
  const router = useRouter();
  const open = useUi((s) => s.shortcutsOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      // Ignore when a dialog/sheet already has focus.
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "/") {
        e.preventDefault();
        setCommandOpen(true);
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        router.push("/new");
      } else if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <Dialog open={open} onOpenChange={setShortcutsOpen}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Move faster without the mouse.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y text-sm">
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between py-2">
              <span>{s.label}</span>
              <span className="flex gap-1">
                {s.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
