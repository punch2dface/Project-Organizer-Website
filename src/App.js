import { useState, useEffect, useMemo } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  arrayMove
} from "@dnd-kit/sortable";

import ProjectCard from "./ProjectCard";
import "./App.css";

const DEFAULT_COLOR = "#ffffff";
const CATEGORY_OPTIONS = ["Work", "Personal", "School"];

/**
 * Returns a stable project shape for new cards.
 */
function createProject({title, color, category}){
  return{
    id: crypto.randomUUID(),
    title,
    description: "",
    color,
    category
  };
}

function App() {

  // Load saved projects once on initial render.
  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem("projects");
    return saved ? JSON.parse(saved) : [];
  });

  // Form state for creating a new project.
  const [title, setTitle] = useState("");
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [category, setCategory] = useState("");

  // UI state for modals and editing modes.
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  // Toolbar state for search and filtering
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("");

  // Resolve the curently selected project from its id.
  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  // Derive the visible list from search and category filters.
  const filteredProjects = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    
    return projects.filter((project) => {
      const projectTitle = (project.title || "").toLowerCase();
      const projectDescription = (project.description || "").toLowerCase();
      const projectCategory = project.category || "";

      const matchesSearch =
        normalizedSearch === "" ||
        projectTitle.includes(normalizedSearch) ||
        projectDescription.includes(normalizedSearch);

      const matchesCategory =
        selectedCategoryFilter === "" ||
        projectCategory === selectedCategoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [projects, searchTerm, selectedCategoryFilter]);
  
  // Persist project changes to localStorage.
  useEffect(() => {
    localStorage.setItem("projects", JSON.stringify(projects));
  }, [projects]);

  // Ensure older saved projects receive ids after schema changes.
  useEffect(() => {
    const needsIds = projects.some((project) => !project.id);

    if(!needsIds) return;

    setProjects((prevProjects) =>
      prevProjects.map((project) => ({
        ...project,
        id: project.id || crypto.randomUUID()
      }))
    );
  }, [projects]);
  
  // Close active modals with the Escape key.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;

      closeCreateModal();
      closeDetailModal();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  /**
   * Shared helper to update exactly one project by id.
   */
  const updateProjectById = (projectId, updater) => {
    setProjects((prevProjects) =>
      prevProjects.map((project) => 
        project.id === projectId ? updater(project) : project
      )
    );
  };

  const resetCreateForm = () => {
    setTitle("");
    setColor(DEFAULT_COLOR);
    setCategory("");
  };

  const closeCreateModal = () => {
    setIsModalOpen(false);
  };

  const closeDetailModal = () => {
    setSelectedProjectId(null);
    setIsEditingDetails(false);
    setIsEditingDescription(false);
  };

  const openProjectDetails = (projectId) => {
    setSelectedProjectId(projectId);
    setIsEditingDetails(false);
    setIsEditingDescription(false);
  };

  const addProject = () => {
    if (!title.trim()) return false;

    const newProject =  createProject({
      title: title.trim(),
      color,
      category
    });

    setProjects((prevProjects) => [...prevProjects, newProject]);
    resetCreateForm();

    return true;
  };

  const deleteProject = (idToDelete) => {
    setProjects((prevProjects) => 
      prevProjects.filter((project) => project.id !== idToDelete)
    );

    if (selectedProjectId === idToDelete) {
      closeDetailModal();
    }
  };

  // Reorder visible cards after a drag operation completes.
  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;

    setProjects((currentProjects) => {
      const oldIndex = currentProjects.findIndex(
        (project) => project.id === active.id
      );

      const newIndex = currentProjects.findIndex(
        (project) => project.id === over.id
      );

      return arrayMove(currentProjects, oldIndex, newIndex);
    });
  };

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1>Project Organizer</h1>
          <p>Organize your ideas in a clean workspace.</p>
        </header>
        <div className="toolbar">
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="toolbar-input"
          />

          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="toolbar-select"
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {projects.length === 0 ? (
          <div className="empty-state">
            <h2>No projects yet</h2>
            <p>Click the + button to create your first project.</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="empty-state">
            <h2>No matching projects</h2>
            <p>Try a different search term or category filter</p>
          </div>
        ) : (
          <DndContext 
            collisionDetection={closestCenter} 
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredProjects.map((project) => project.id)}
              strategy={rectSortingStrategy}
            >
              <div className="project-grid">
                {filteredProjects.map((project) => (
                  <ProjectCard
                      key={project.id}
                      id={project.id}
                      title={project.title}
                      description={project.description}
                      color={project.color}
                      category={project.category}
                      onClick={() => openProjectDetails(project.id)}
                      onDelete={() => deleteProject(project.id)}
                    />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {isModalOpen && (
          <div className="modal-overlay" onClick={closeCreateModal}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <h2>Create Project</h2>

              <input
                type="text"
                placeholder="Project Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="modal-input"
              />

              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value)} 
                className="modal-input">
                  <option value="">Select Category</option>
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
              </select>

              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="color-input"
              />

              <div className="modal-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    const created = addProject();
                    if (created) closeCreateModal();
                  }}
                >
                  Create
                </button>

                <button
                  className="secondary-button"
                  onClick={closeCreateModal}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedProject && (
          <div className="modal-overlay" onClick={closeDetailModal}>
            <div
              className="detail-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="detail-modal-header">
                {isEditingDetails ? (
                  <input
                    type="text"
                    value={selectedProject.title}
                    onChange={(e) => {
                      updateProjectById(selectedProject.id, (project) => ({
                        ...project, 
                        title: e.target.value
                      }));
                    }}
                    className="modal-input"
                    placeholder="Project Title"
                  />
                ) : (
                  <div className="detail-title-row">
                    <h2 className="detail-title">{selectedProject.title}</h2>
                    <div
                      className="detail-color-preview"
                      style={{
                        backgroundColor:
                          selectedProject.color || DEFAULT_COLOR
                      }}
                    />
                  </div>
                )}

                <button
                  className="secondary-button"
                  onClick={() => setIsEditingDetails((prev) => !prev)}
                >
                  {isEditingDetails ? "Done" : "Edit"}
                </button>
              </div>

              <div className="detail-meta-row">
                {isEditingDetails ? (
                  <>
                    <select
                      value={selectedProject.category}
                      onChange={(e) => {
                        updateProjectById(selectedProject.id, (project) => ({
                          ...project, category: e.target.value
                        }));
                      }}
                      className="modal-input"
                    >
                      <option value="">Select Category</option>
                      {CATEGORY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>

                    <input
                      type="color"
                      value={selectedProject.color || DEFAULT_COLOR}
                      onChange={(e) => {
                        updateProjectById(selectedProject.id, (project) => ({
                          ...project, 
                          color: e.target.value
                        }));
                      }}
                      className="color-input"
                    />
                  </>
                ) : (
                  <div className="detail-info-display">
                    <small className="detail-category">
                      {selectedProject.category || "Uncategorized"}
                    </small>
                  </div>
                )}
              </div>

              {!isEditingDetails && (
                isEditingDescription ? (
                  <textarea
                    value={selectedProject.description}
                    onChange={(e) => {
                      updateProjectById(selectedProject.id, (project) => ({
                        ...project,
                        description: e.target.value
                      }));
                    }}
                    rows="12"
                    className="detail-textarea"
                    placeholder="Write your project details here..."
                    autoFocus
                    onBlur={() => setIsEditingDescription(false)}
                  />
                ) : (
                  <div
                    className="detail-description-display"
                    onClick={() => setIsEditingDescription(true)}
                    title="Click to edit description"
                  >
                    {selectedProject.description
                      ? selectedProject.description
                      : "Click here to add project details..."}
                  </div>
                ))}

              <div className="modal-actions">
                <button
                  className="secondary-button"
                  onClick={closeDetailModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setIsModalOpen(true)}
          className="floating-add-button"
          aria-label="Create project"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default App;