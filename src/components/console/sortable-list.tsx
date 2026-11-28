"use client";

import { GripVertical } from "lucide-react";
import { Children, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { reorderItemsAction } from "@/server/console/actions/order";
import { cn } from "@/lib/utils";

/**
 * Drag-and-drop ordering for a server-rendered list. Children line up with `ids`; the new order
 * is shown at once and saved when the item is dropped (reverted if saving fails). The arrow
 * buttons inside each item stay for keyboard and touch.
 */
export function SortableList({
  hackathonId,
  kind,
  ids,
  children,
  className,
}: {
  hackathonId: string;
  kind: "prize";
  ids: string[];
  children: ReactNode;
  className?: string;
}) {
  const items = Children.toArray(children);
  const byId = new Map(ids.map((id, i) => [id, items[i]]));
  const [order, setOrder] = useState(ids);
  const [dragging, setDragging] = useState<string | null>(null);
  // Only the grip starts a drag, so text in an open editor can still be selected.
  const [armed, setArmed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const before = useRef(ids);
  const key = ids.join("|");

  // The server's order wins whenever it changes (an arrow move, an add or a remove).
  useEffect(() => {
    setOrder(key.split("|").filter(Boolean));
  }, [key]);

  const moveOver = (overId: string) => {
    if (!dragging || dragging === overId) return;
    setOrder((o) => {
      const next = o.filter((id) => id !== dragging);
      next.splice(o.indexOf(overId), 0, dragging);
      return next;
    });
  };

  const drop = () => {
    const next = order;
    setDragging(null);
    if (next.join("|") === before.current.join("|")) return;
    const previous = before.current;
    before.current = next;
    start(async () => {
      const result = await reorderItemsAction({ hackathonId, kind, ids: next });
      if (result.error) {
        setError(result.error);
        setOrder(previous);
        before.current = previous;
      } else setError(null);
    });
  };

  return (
    <div>
      <ul className={className} aria-busy={saving || undefined}>
        {order.map((id) => (
          <li
            key={id}
            draggable={armed === id}
            onDragStart={(e) => {
              before.current = order;
              setDragging(id);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              moveOver(id);
            }}
            onDrop={(e) => {
              e.preventDefault();
              drop();
            }}
            onDragEnd={() => {
              setArmed(null);
              if (dragging) drop();
            }}
            className={cn(
              "group/sort relative flex items-stretch gap-1 transition-opacity",
              dragging === id && "opacity-40",
            )}
          >
            <span
              aria-hidden="true"
              title="Drag to reorder"
              onPointerDown={() => setArmed(id)}
              onPointerUp={() => setArmed(null)}
              className="text-subtle group-hover/sort:text-paper grid w-5 shrink-0 cursor-grab place-items-center active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </span>
            <div className="min-w-0 flex-1">{byId.get(id)}</div>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-2 text-xs text-red-400">{error}</p> : null}
      <p className="text-subtle mt-2 text-xs">
        Drag prizes to reorder them, or use the arrows. The page shows them in this order.
      </p>
    </div>
  );
}
