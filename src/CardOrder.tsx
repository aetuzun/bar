import type { ReactNode } from "react";
import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, horizontalListSortingStrategy, rectSortingStrategy, verticalListSortingStrategy } from "@dnd-kit/sortable";

export function CardList({ order, visible, save, horizontal = false, grid = false, children }: {
  horizontal?: boolean; grid?: boolean; order: string[]; visible: string[]; save: (ids: string[]) => void; children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 280, tolerance: 7 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({active, over}) => {
    if (!over || active.id === over.id) return;
    const from = visible.indexOf(String(active.id)), to = visible.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    const moved = arrayMove(visible, from, to);
    let index = 0;
    save(order.map(id => visible.includes(id) ? moved[index++] : id));
  }}>
    <SortableContext items={visible} strategy={horizontal ? horizontalListSortingStrategy : grid ? rectSortingStrategy : verticalListSortingStrategy}>{children}</SortableContext>
  </DndContext>;
}

export function SortCard({ id, name, className, remove, open, children }: {
  id: string; name: string; className: string; remove: () => void; open?: () => void; children: ReactNode;
}) {
  const {setNodeRef, attributes, listeners, transform, transition, isDragging} = useSortable({id});
  const interactive = (target: EventTarget) => target instanceof Element && !!target.closest("button, a, input, select, textarea, dialog");
  return <article {...attributes} role="article" aria-label={"Reorder " + name}
    ref={setNodeRef} onKeyDown={event => {
      if (event.target === event.currentTarget) listeners?.onKeyDown?.(event);
    }} className={className + " sort-card"} data-dragging={isDragging}
    style={{transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined, transition}}
    onMouseDown={e => { if (!interactive(e.target)) listeners?.onMouseDown?.(e); }}
    onTouchStart={e => { if (!interactive(e.target)) listeners?.onTouchStart?.(e); }}
    onClick={e => { if (open && !interactive(e.target) && !(e.target as Element).closest("dialog")) open(); }}
    onDragStart={e => e.preventDefault()}>
    <button type="button" className="card-remove" aria-label={"Remove " + name} onClick={remove}>
      <span aria-hidden="true" />
    </button>
    {children}
  </article>;
}
