let allProjects = []
let activeProject = null;
let ticketId = 1;
let editingId = null;

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let projectError = document.querySelector(".project-error");
let createProjectBtn = document.querySelector(".create-project");
let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let completionSummary = document.querySelector(".completion-summary");
let emptyState = document.querySelector(".empty-state");

let renameProjectBtn = document.querySelector(".rename-project-btn");
let deleteProjectBtn = document.querySelector(".delete-project-btn");
let searchInput = document.querySelector(".ticket-search");
let priorityFilter = document.querySelector(".priority-filter");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let modalHeading = document.querySelector("#modal-heading");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let titleInput = ticketInfo.querySelector("[name='title']");
let descInput = ticketInfo.querySelector("[name='description']");
let createTicketBtn = document.querySelector(".create-ticket");

let formError = document.querySelector(".ticket-form-error");
let titleError = document.querySelector(".title-error");
let descError = document.querySelector(".description-error");
let priorityError = document.querySelector(".priority-error");

let renameModalFlag = false;
let renameModal = document.querySelector(".rename-project-modal");
let renameForm = document.querySelector(".rename-project-form");
let renameInput = document.querySelector(".rename-project-input");
let renameError = document.querySelector(".rename-project-error");
let closeRenameBtn = document.querySelector(".close-rename-modal-btn");
let cancelRenameBtn = document.querySelector(".cancel-rename-btn");

// save to local storage
function saveData() {
    let data = {
        projects: allProjects,
        nextTicketId: ticketId
    };
    localStorage.setItem("taskManagerData", JSON.stringify(data));
}

// load from local storage
function loadData() {
    let saved = localStorage.getItem("taskManagerData");
    if (!saved) return;

    try {
        let data = JSON.parse(saved);
        if (data && Array.isArray(data.projects)) {
            allProjects = data.projects;
            // make sure old tickets without status work as pending
            allProjects.forEach((p) => {
                if (!Array.isArray(p.tickites)) {
                    p.tickites = Array.isArray(p.tickets) ? p.tickets : [];
                }
                p.tickites.forEach((t) => {
                    if (t.status !== "completed") {
                        t.status = "pending";
                    }
                });
            });
        }

        let maxId = 0;
        allProjects.forEach((p) => {
            p.tickites.forEach((t) => {
                if (t.id > maxId) {
                    maxId = t.id;
                }
            });
        });

        if (data && data.nextTicketId && data.nextTicketId > maxId) {
            ticketId = data.nextTicketId;
        } else {
            ticketId = maxId + 1;
        }
    } catch (err) {
        allProjects = [];
        ticketId = 1;
    }
}

// create
function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    saveData();
    return newProject;
}

// validate input
function validateInput(input, currentProject = null) {
    let name = input.trim();

    if (name === "") {
        return "Project name cannot be empty.";
    }
    if (name.length < 3) {
        return "Project name must be at least 3 characters.";
    }
    if (name.length > 30) {
        return "Project name must be 30 characters or fewer.";
    }

    for (let i = 0; i < allProjects.length; i++) {
        let p = allProjects[i];
        if (p !== currentProject && p.name.toLowerCase() === name.toLowerCase()) {
            return "A project with this name already exists.";
        }
    }

    return "";
}

// reset workspace to initial state
function resetWorkspace() {
    activeProject = null;
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    completionSummary.innerText = "";
    completionSummary.hidden = true;

    openModalBtn.disabled = true;
    renameProjectBtn.disabled = true;
    deleteProjectBtn.disabled = true;
    searchInput.value = "";
    searchInput.disabled = true;
    priorityFilter.value = "all";
    priorityFilter.disabled = true;

    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;

    let allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });
}

// create a project node
function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

// render projects
function renderProjects(name, project) {
    let projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.querySelector("button").addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

function refreshSidebar() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        let projectNode = createProjectNode(project.name);
        projectList.appendChild(projectNode);

        if (project === activeProject) {
            projectNode.classList.add("active-project");
            projectNode.querySelector("button").setAttribute("aria-pressed", "true");
        }

        projectNode.querySelector("button").addEventListener("click", () => {
            selectProject(project, projectNode);
        });
    });
}

function addProject() {
    let error = validateInput(projectNameInput.value);
    if (error !== "") {
        projectError.innerText = error;
        projectError.hidden = false;
        projectNameInput.setAttribute("aria-invalid", "true");
        return;
    }

    let projectName = projectNameInput.value.trim();
    let newProject = createProject(projectName);
    renderProjects(projectName, newProject);
    projectNameInput.value = "";
    projectError.innerText = "";
    projectError.hidden = true;
    projectNameInput.removeAttribute("aria-invalid");
}

createProjectBtn.addEventListener("click", () => {
    addProject();
});

projectNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        addProject();
    }
});

projectNameInput.addEventListener("input", () => {
    if (!projectError.hidden) {
        projectError.innerText = "";
        projectError.hidden = true;
        projectNameInput.removeAttribute("aria-invalid");
    }
});

// select the active project
function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;
    openModalBtn.disabled = false;
    renameProjectBtn.disabled = false;
    deleteProjectBtn.disabled = false;

    // reset search and filter when switching projects
    searchInput.value = "";
    searchInput.disabled = false;
    priorityFilter.value = "all";
    priorityFilter.disabled = false;

    let allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });

    projectNode.classList.add("active-project");
    projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    renderTickets();
}

// clear ticket modal errors
function clearTicketErrors() {
    formError.innerText = "";
    formError.hidden = true;
    titleError.innerText = "";
    titleError.hidden = true;
    descError.innerText = "";
    descError.hidden = true;
    priorityError.innerText = "";
    priorityError.hidden = true;
    titleInput.removeAttribute("aria-invalid");
    descInput.removeAttribute("aria-invalid");
}

// open and close modal
function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    titleInput.focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    editingId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketInfo.reset();
    clearTicketErrors();
    if (!openModalBtn.disabled) {
        openModalBtn.focus();
    }
}

openModalBtn.addEventListener("click", () => {
    editingId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketInfo.reset();
    clearTicketErrors();
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

titleInput.addEventListener("input", () => {
    titleError.hidden = true;
    titleInput.removeAttribute("aria-invalid");
});

descInput.addEventListener("input", () => {
    descError.hidden = true;
    descInput.removeAttribute("aria-invalid");
});

// rename project
function openRenameModal() {
    if (activeProject === null) return;
    renameInput.value = activeProject.name;
    renameError.innerText = "";
    renameError.hidden = true;
    renameInput.removeAttribute("aria-invalid");
    renameModal.classList.remove("close-modal");
    renameModalFlag = true;
    renameInput.focus();
    renameInput.select();
}

function closeRenameModal() {
    renameModal.classList.add("close-modal");
    renameModalFlag = false;
    renameForm.reset();
    renameError.innerText = "";
    renameError.hidden = true;
    renameInput.removeAttribute("aria-invalid");
    if (!renameProjectBtn.disabled) {
        renameProjectBtn.focus();
    }
}

renameProjectBtn.addEventListener("click", () => {
    openRenameModal();
});

closeRenameBtn.addEventListener("click", () => {
    closeRenameModal();
});

cancelRenameBtn.addEventListener("click", () => {
    closeRenameModal();
});

renameInput.addEventListener("input", () => {
    renameError.hidden = true;
    renameInput.removeAttribute("aria-invalid");
});

renameForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (activeProject === null) return;

    let error = validateInput(renameInput.value, activeProject);
    if (error !== "") {
        renameError.innerText = error;
        renameError.hidden = false;
        renameInput.setAttribute("aria-invalid", "true");
        renameInput.focus();
        return;
    }

    activeProject.name = renameInput.value.trim();
    activeProjectName.innerText = activeProject.name;
    refreshSidebar();
    saveData();
    closeRenameModal();
});

// delete project
deleteProjectBtn.addEventListener("click", () => {
    if (activeProject === null) return;

    let count = activeProject.tickites.length;
    let msg = "Are you sure you want to delete \"" + activeProject.name + "\"? All " + count + (count === 1 ? " ticket" : " tickets") + " inside this project will also be deleted.";
    if (!confirm(msg)) return;

    let index = allProjects.indexOf(activeProject);
    if (index !== -1) {
        allProjects.splice(index, 1);
    }

    if (createTicketModalFlag) closeModal();
    if (renameModalFlag) closeRenameModal();

    resetWorkspace();
    refreshSidebar();
    saveData();
});

// escape key for modals
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        if (createTicketModalFlag) {
            closeModal();
        } else if (renameModalFlag) {
            closeRenameModal();
        }
    }
});

// search and filter events
searchInput.addEventListener("input", () => {
    renderTickets();
});

priorityFilter.addEventListener("change", () => {
    renderTickets();
});

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "pending"
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
    saveData();
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTicketErrors();

    let hasError = false;

    if (activeProject === null) {
        formError.innerText = "Please select a project first.";
        formError.hidden = false;
        return;
    }

    let title = titleInput.value.trim();
    let description = descInput.value.trim();
    let checkedPriority = ticketInfo.querySelector("input[name='priority']:checked");
    let priority = checkedPriority ? checkedPriority.value.toLowerCase() : "";

    if (title === "") {
        titleError.innerText = "Title cannot be empty.";
        titleError.hidden = false;
        titleInput.setAttribute("aria-invalid", "true");
        hasError = true;
    } else if (title.length < 3) {
        titleError.innerText = "Title must be at least 3 characters.";
        titleError.hidden = false;
        titleInput.setAttribute("aria-invalid", "true");
        hasError = true;
    } else if (title.length > 60) {
        titleError.innerText = "Title must be 60 characters or fewer.";
        titleError.hidden = false;
        titleInput.setAttribute("aria-invalid", "true");
        hasError = true;
    }

    if (description === "") {
        descError.innerText = "Description cannot be empty.";
        descError.hidden = false;
        descInput.setAttribute("aria-invalid", "true");
        hasError = true;
    } else if (description.length < 5) {
        descError.innerText = "Description must be at least 5 characters.";
        descError.hidden = false;
        descInput.setAttribute("aria-invalid", "true");
        hasError = true;
    } else if (description.length > 300) {
        descError.innerText = "Description must be 300 characters or fewer.";
        descError.hidden = false;
        descInput.setAttribute("aria-invalid", "true");
        hasError = true;
    }

    if (priority !== "high" && priority !== "medium" && priority !== "low") {
        priorityError.innerText = "Priority must be High, Medium, or Low.";
        priorityError.hidden = false;
        hasError = true;
    }

    if (hasError) return;

    if (editingId !== null) {
        // update existing ticket instead of creating a new one
        let ticket = activeProject.tickites.find((t) => t.id === editingId);
        if (ticket) {
            ticket.title = title;
            ticket.description = description;
            ticket.priority = priority;
            saveData();
        }
    } else {
        createTicket({ title, description, priority });
    }

    renderTickets();
    closeModal();
});

// create a ticket node
function createTicketNode(ticket) {
    let isDone = ticket.status === "completed";
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);
    if (isDone) {
        ticketNode.classList.add("completed");
    }

    // Only static HTML here. Add user input using innerText.
    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <div class="ticket-badges">
                <span class="ticket-status"></span>
                <span class="ticket-priority"></span>
            </div>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <label class="ticket-complete-toggle">
                <input type="checkbox" class="complete-checkbox" />
                <span class="complete-label"></span>
            </label>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    let statusBadge = ticketNode.querySelector(".ticket-status");
    statusBadge.innerText = isDone ? "Completed" : "Pending";
    statusBadge.classList.add(isDone ? "status-completed" : "status-pending");

    let checkbox = ticketNode.querySelector(".complete-checkbox");
    checkbox.checked = isDone;
    ticketNode.querySelector(".complete-label").innerText = isDone ? "Completed" : "Mark completed";

    checkbox.addEventListener("change", () => {
        ticket.status = checkbox.checked ? "completed" : "pending";
        saveData();
        renderTickets();
    });

    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// render tickets of the active project only
function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    let allTickets = activeProject.tickites;
    let total = allTickets.length;
    let completed = allTickets.filter((t) => t.status === "completed").length;

    let query = searchInput.value.trim().toLowerCase();
    let selectedPriority = priorityFilter.value;

    let filtered = allTickets.filter((ticket) => {
        let matchPriority = selectedPriority === "all" || ticket.priority === selectedPriority;
        let matchSearch = query === "" ||
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        return matchPriority && matchSearch;
    });

    let word = total === 1 ? "ticket" : "tickets";
    ticketCount.innerText = "Showing " + filtered.length + " of " + total + " " + word;
    completionSummary.innerText = completed + " of " + total + " " + word + " completed";
    completionSummary.hidden = false;

    if (total === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
        emptyState.hidden = false;
    } else if (filtered.length === 0) {
        if (query !== "") {
            emptyState.innerText = "No matching tickets found";
        } else {
            let label = selectedPriority.charAt(0).toUpperCase() + selectedPriority.slice(1);
            emptyState.innerText = "No " + label + " priority tickets found.";
        }
        emptyState.hidden = false;
    } else {
        emptyState.hidden = true;
    }

    filtered.forEach((ticket) => {
        let ticketNode = createTicketNode(ticket);
        ticketList.appendChild(ticketNode);
    });
}

// edit ticket
function editTicket(id) {
    if (activeProject === null) return;
    let ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    clearTicketErrors();
    editingId = ticket.id;
    titleInput.value = ticket.title;
    descInput.value = ticket.description;

    let radio = ticketInfo.querySelector("input[name='priority'][value='" + ticket.priority + "']");
    if (radio) {
        radio.checked = true;
    }

    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";
    openModal();
}

// delete ticket
function deleteTicket(id) {
    if (activeProject === null) return;
    let index = activeProject.tickites.findIndex((t) => t.id === id);
    if (index === -1) return;

    let ticket = activeProject.tickites[index];
    if (!confirm("Are you sure you want to delete Ticket #" + ticket.id + " \"" + ticket.title + "\"?")) {
        return;
    }

    activeProject.tickites.splice(index, 1);
    saveData();
    renderTickets();
}

// start app
loadData();
refreshSidebar();
resetWorkspace();
