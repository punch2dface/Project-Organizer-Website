import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import "./ProjectCard.css";

function ProjectCard({
    id,
    title,
    description,
    color,
    category,
    onClick,
    onDelete
}) {

    // Enable drag-and-drop sorting for each project card.
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    // Apply drag animation and elevate the active card above its neighbors.
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 1000 : "auto",
        position: "relative",
        opacity: isDragging ? 0.95 : 1,
        boxShadow: isDragging
            ? "0 20px 40px rgba(0, 0, 0, 0.18)"
            : undefined
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            onClick={onClick}
            className="project-card"
        >
            <div
                className="project-card-accent"
                style={{ backgroundColor: color || "#111827" }}
            />

            <div className="project-card-content">
                <div className="project-card-top-row">
                    <h2 className="project-card-title">{title}</h2>

                    {/* Drag handle keeps card click-to-open separate from drag behavior. */}
                    <button
                        type="button"
                        className="drag-handle"
                        onClick={(e) => e.stopPropagation()}
                        {...attributes}
                        {...listeners}
                        aria-label={`Reorder ${title}`}
                    >
                        ⋮⋮
                    </button>
                </div>

                <p className="project-card-description">
                    {description || "No description yet."}
                </p>
            </div>

            <div className="project-card-footer">
                <small className="project-card-category">
                    {category || "Uncategorized"}
                </small>

                <button
                    type="button"
                    className="delete-button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete();
                    }}
                >
                    Delete
                </button>
            </div>
        </div>
    );
}

export default ProjectCard;