const STORAGE_KEY = "ipt_demo_v3";
const SESSION_KEY = "ipt_session_v3";
const PROTECTED_ROUTES = new Set(["profile", "requests", "employees", "departments", "accounts"]);
const ADMIN_ROUTES = new Set(["employees", "departments", "accounts"]);

let db = {};
let currentUser = null;

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function uid(key) {
    db.counters[key] += 1;
    return db.counters[key];
}

function seedData() {
    db = {
        counters: {
            account: 1,
            request: 0,
            department: 2,
            employee: 0
        },
        accounts: [
            {
                id: 1,
                firstName: "Admin",
                lastName: "User",
                email: "admin@example.com",
                password: "Password123!",
                role: "Admin",
                verified: true
            }
        ],
        requests: [],
        departments: [
            { id: 1, name: "Engineering", description: "Software team" },
            { id: 2, name: "HR", description: "Human Resources" }
        ],
        employees: []
    };
    saveToStorage();
}

function loadFromStorage() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        seedData();
        return;
    }
    db = JSON.parse(raw);
}

function getCurrentUser() {
    const email = localStorage.getItem(SESSION_KEY);
    if (!email) return null;
    return db.accounts.find(a => a.email === email) || null;
}

function setAuthState(user) {
    currentUser = user;
    const userDropdown = document.getElementById("userDropdown");
    if (user) {
        document.body.classList.add("authenticated");
        document.body.classList.remove("not-authenticated");
        if (user.role === "Admin") document.body.classList.add("is-admin");
        else document.body.classList.remove("is-admin");
        if (userDropdown) userDropdown.textContent = `${user.firstName} (${user.role})`;
    } else {
        document.body.classList.remove("authenticated", "is-admin");
        document.body.classList.add("not-authenticated");
        if (userDropdown) userDropdown.textContent = "";
    }
}

function routeName() {
    const route = (window.location.hash || "#/").replace("#/", "");
    return route || "home";
}

function go(path) {
    window.location.hash = path;
}

function canAccess(route) {
    if (!PROTECTED_ROUTES.has(route)) return true;
    if (!currentUser) {
        go("#/login");
        return false;
    }
    if (ADMIN_ROUTES.has(route) && currentUser.role !== "Admin") {
        go("#/requests");
        return false;
    }
    return true;
}

function showPage(route) {
    document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
    const pageId = route === "home" ? "home-page" : `${route}-page`;
    const page = document.getElementById(pageId);
    if (page) page.classList.add("active");
    else document.getElementById("home-page").classList.add("active");
}

function refreshRoute() {
    setAuthState(getCurrentUser());
    const route = routeName();
    if (!canAccess(route)) return;
    showPage(route);

    if (route === "profile") renderProfile();
    if (route === "requests") renderRequests();
    if (route === "employees") renderEmployees();
    if (route === "departments") renderDepartments();
    if (route === "accounts") renderAccounts();
}

function fullName(account) {
    return `${account.firstName} ${account.lastName}`;
}

function renderProfile() {
    if (!currentUser) return;
    document.getElementById("profileName").textContent = fullName(currentUser);
    document.getElementById("profileEmail").textContent = currentUser.email;
    document.getElementById("profileRole").textContent = currentUser.role;

    document.getElementById("profileFirstName").value = currentUser.firstName;
    document.getElementById("profileLastName").value = currentUser.lastName;
    document.getElementById("profilePassword").value = "";
}

function renderRequests() {
    const list = document.getElementById("requestsList");
    const empty = document.getElementById("requestEmpty");
    if (!currentUser) return;

    const rows = db.requests
        .filter(r => r.accountId === currentUser.id)
        .sort((a, b) => b.id - a.id);

    if (rows.length === 0) {
        empty.classList.remove("hidden");
        list.innerHTML = "";
        return;
    }

    empty.classList.add("hidden");
    list.innerHTML = `
        <div class="table-area mt-2">
            <table class="table table-sm ui-table">
                <thead>
                    <tr><th>ID</th><th>Title</th><th>Type</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                    ${rows.map(r => `
                        <tr>
                            <td>${r.id}</td>
                            <td>${r.title}</td>
                            <td>${r.type}</td>
                            <td>${r.status}</td>
                            <td><button class="btn btn-outline-danger btn-sm delete-request" data-id="${r.id}">Delete</button></td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function renderEmployees() {
    const body = document.getElementById("employeesList");
    const depMap = Object.fromEntries(db.departments.map(d => [d.id, d.name]));

    if (db.employees.length === 0) {
        body.innerHTML = `<tr><td colspan="5" class="no-data">No employees.</td></tr>`;
        return;
    }

    body.innerHTML = db.employees
        .sort((a, b) => a.id - b.id)
        .map(emp => `
            <tr>
                <td>${emp.id}</td>
                <td>${emp.name}</td>
                <td>${emp.position}</td>
                <td>${depMap[emp.departmentId] || ""}</td>
                <td>
                    <button class="btn btn-outline-primary btn-sm edit-employee" data-id="${emp.id}">Edit</button>
                    <button class="btn btn-outline-danger btn-sm delete-employee" data-id="${emp.id}">Delete</button>
                </td>
            </tr>
        `)
        .join("");
}

function renderDepartments() {
    const body = document.getElementById("departmentsList");
    body.innerHTML = db.departments
        .sort((a, b) => a.id - b.id)
        .map(dep => `
            <tr>
                <td>${dep.name}</td>
                <td>${dep.description}</td>
                <td>
                    <button class="btn btn-outline-primary btn-sm edit-department" data-id="${dep.id}">Edit</button>
                    <button class="btn btn-outline-danger btn-sm delete-department" data-id="${dep.id}">Delete</button>
                </td>
            </tr>
        `)
        .join("");

    if (!db.departments.length) {
        body.innerHTML = `<tr><td colspan="3" class="no-data">No departments.</td></tr>`;
    }

    const select = document.getElementById("employeeDepartment");
    select.innerHTML = db.departments
        .map(dep => `<option value="${dep.id}">${dep.name}</option>`)
        .join("");
}

function renderAccounts() {
    const body = document.getElementById("accountsList");
    body.innerHTML = db.accounts
        .sort((a, b) => a.id - b.id)
        .map(acc => `
            <tr>
                <td>${fullName(acc)}</td>
                <td>${acc.email}</td>
                <td>${acc.role}</td>
                <td>${acc.verified ? "?" : ""}</td>
                <td>
                    <button class="btn btn-outline-primary btn-sm edit-account" data-id="${acc.id}">Edit</button>
                    <button class="btn btn-outline-warning btn-sm reset-account" data-id="${acc.id}">Reset Password</button>
                    ${currentUser && currentUser.id !== acc.id ? `<button class="btn btn-outline-danger btn-sm delete-account" data-id="${acc.id}">Delete</button>` : ""}
                </td>
            </tr>
        `)
        .join("");
}

function resetForm(formId) {
    document.getElementById(formId).reset();
}

function initAuth() {
    document.getElementById("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        setAuthState(null);
        go("#/");
    });

    document.getElementById("loginForm").addEventListener("submit", event => {
        event.preventDefault();
        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;
        const account = db.accounts.find(a => a.email.toLowerCase() === email && a.password === password);
        if (!account) {
            alert("Invalid credentials.");
            return;
        }
        localStorage.setItem(SESSION_KEY, account.email);
        setAuthState(account);
        go("#/profile");
    });

    document.getElementById("registerForm").addEventListener("submit", event => {
        event.preventDefault();
        const firstName = document.getElementById("registerFirstName").value.trim();
        const lastName = document.getElementById("registerLastName").value.trim();
        const email = document.getElementById("registerEmail").value.trim().toLowerCase();
        const password = document.getElementById("registerPassword").value.trim();

        if (password.length < 6) {
            alert("Password must be at least 6 characters.");
            return;
        }
        if (db.accounts.some(a => a.email.toLowerCase() === email)) {
            alert("Email already exists.");
            return;
        }

        db.accounts.push({
            id: uid("account"),
            firstName,
            lastName,
            email,
            password,
            role: "User",
            verified: false
        });
        saveToStorage();
        go("#/login");
    });
}

function initProfileHandlers() {
    const profileForm = document.getElementById("profileForm");

    document.getElementById("editProfileBtn").addEventListener("click", () => {
        profileForm.classList.remove("hidden");
    });

    document.getElementById("cancelProfileBtn").addEventListener("click", () => {
        profileForm.classList.add("hidden");
    });

    profileForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!currentUser) return;

        const account = db.accounts.find(a => a.id === currentUser.id);
        if (!account) return;

        account.firstName = document.getElementById("profileFirstName").value.trim();
        account.lastName = document.getElementById("profileLastName").value.trim();
        const password = document.getElementById("profilePassword").value.trim();
        if (password) account.password = password;

        saveToStorage();
        setAuthState(account);
        profileForm.classList.add("hidden");
        renderProfile();
    });
}

function initRequestHandlers() {
    const requestForm = document.getElementById("requestForm");

    document.getElementById("newRequestBtn").addEventListener("click", () => {
        requestForm.classList.remove("hidden");
    });
    document.getElementById("createRequestBtn").addEventListener("click", () => {
        requestForm.classList.remove("hidden");
    });
    document.getElementById("cancelRequestBtn").addEventListener("click", () => {
        requestForm.classList.add("hidden");
        resetForm("requestForm");
    });

    requestForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!currentUser) return;

        db.requests.push({
            id: uid("request"),
            accountId: currentUser.id,
            title: document.getElementById("requestTitle").value.trim(),
            type: document.getElementById("requestType").value,
            description: document.getElementById("requestDescription").value.trim(),
            status: "Pending"
        });
        saveToStorage();
        resetForm("requestForm");
        requestForm.classList.add("hidden");
        renderRequests();
    });

    document.getElementById("requestsList").addEventListener("click", event => {
        const button = event.target.closest(".delete-request");
        if (!button) return;
        const id = Number(button.dataset.id);
        db.requests = db.requests.filter(r => r.id !== id);
        saveToStorage();
        renderRequests();
    });
}

function initEmployeeHandlers() {
    const form = document.getElementById("employeeForm");

    function clearEmployeeForm() {
        resetForm("employeeForm");
        document.getElementById("employeeId").value = "";
    }

    document.getElementById("openEmployeeFormBtn").addEventListener("click", () => {
        clearEmployeeForm();
        document.getElementById("employeeId").value = uid("employee");
        db.counters.employee -= 1;
    });

    document.getElementById("cancelEmployeeBtn").addEventListener("click", clearEmployeeForm);

    form.addEventListener("submit", event => {
        event.preventDefault();
        const idField = document.getElementById("employeeId").value.trim();
        const email = document.getElementById("employeeEmail").value.trim().toLowerCase();
        const position = document.getElementById("employeePosition").value.trim();
        const departmentId = Number(document.getElementById("employeeDepartment").value);
        const hireDate = document.getElementById("employeeHireDate").value;

        const name = email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());

        if (idField) {
            const id = Number(idField);
            const existing = db.employees.find(e => e.id === id);
            if (existing) {
                existing.email = email;
                existing.name = name;
                existing.position = position;
                existing.departmentId = departmentId;
                existing.hireDate = hireDate;
            } else {
                db.employees.push({
                    id,
                    email,
                    name,
                    position,
                    departmentId,
                    hireDate
                });
                if (id > db.counters.employee) db.counters.employee = id;
            }
        }

        saveToStorage();
        clearEmployeeForm();
        renderEmployees();
    });

    document.getElementById("employeesList").addEventListener("click", event => {
        const editBtn = event.target.closest(".edit-employee");
        const deleteBtn = event.target.closest(".delete-employee");

        if (editBtn) {
            const id = Number(editBtn.dataset.id);
            const emp = db.employees.find(e => e.id === id);
            if (!emp) return;
            document.getElementById("employeeId").value = emp.id;
            document.getElementById("employeeEmail").value = emp.email;
            document.getElementById("employeePosition").value = emp.position;
            document.getElementById("employeeDepartment").value = emp.departmentId;
            document.getElementById("employeeHireDate").value = emp.hireDate || "";
            return;
        }

        if (deleteBtn) {
            const id = Number(deleteBtn.dataset.id);
            db.employees = db.employees.filter(e => e.id !== id);
            saveToStorage();
            renderEmployees();
        }
    });
}

function initDepartmentHandlers() {
    const form = document.getElementById("departmentForm");

    function clearDepartmentForm() {
        resetForm("departmentForm");
        document.getElementById("departmentId").value = "";
        form.classList.add("hidden");
    }

    document.getElementById("openDepartmentFormBtn").addEventListener("click", () => {
        resetForm("departmentForm");
        document.getElementById("departmentId").value = "";
        form.classList.remove("hidden");
    });

    document.getElementById("cancelDepartmentBtn").addEventListener("click", clearDepartmentForm);

    form.addEventListener("submit", event => {
        event.preventDefault();
        const idField = document.getElementById("departmentId").value;
        const name = document.getElementById("departmentName").value.trim();
        const description = document.getElementById("departmentDescription").value.trim();

        if (idField) {
            const dep = db.departments.find(d => d.id === Number(idField));
            if (!dep) return;
            dep.name = name;
            dep.description = description;
        } else {
            db.departments.push({ id: uid("department"), name, description });
        }

        saveToStorage();
        clearDepartmentForm();
        renderDepartments();
    });

    document.getElementById("departmentsList").addEventListener("click", event => {
        const editBtn = event.target.closest(".edit-department");
        const deleteBtn = event.target.closest(".delete-department");

        if (editBtn) {
            const id = Number(editBtn.dataset.id);
            const dep = db.departments.find(d => d.id === id);
            if (!dep) return;
            form.classList.remove("hidden");
            document.getElementById("departmentId").value = dep.id;
            document.getElementById("departmentName").value = dep.name;
            document.getElementById("departmentDescription").value = dep.description;
            return;
        }

        if (deleteBtn) {
            const id = Number(deleteBtn.dataset.id);
            db.departments = db.departments.filter(d => d.id !== id);
            db.employees = db.employees.filter(e => e.departmentId !== id);
            saveToStorage();
            renderDepartments();
            renderEmployees();
        }
    });
}

function initAccountHandlers() {
    const form = document.getElementById("accountForm");

    function clearAccountForm() {
        resetForm("accountForm");
        document.getElementById("accountId").value = "";
    }

    document.getElementById("openAccountFormBtn").addEventListener("click", clearAccountForm);
    document.getElementById("cancelAccountBtn").addEventListener("click", clearAccountForm);

    form.addEventListener("submit", event => {
        event.preventDefault();

        const idField = document.getElementById("accountId").value;
        const firstName = document.getElementById("accountFirstName").value.trim();
        const lastName = document.getElementById("accountLastName").value.trim();
        const email = document.getElementById("accountEmail").value.trim().toLowerCase();
        const password = document.getElementById("accountPassword").value.trim();
        const role = document.getElementById("accountRole").value;
        const verified = document.getElementById("accountVerified").checked;

        if (idField) {
            const acc = db.accounts.find(a => a.id === Number(idField));
            if (!acc) return;
            acc.firstName = firstName;
            acc.lastName = lastName;
            acc.email = email;
            if (password) acc.password = password;
            acc.role = role;
            acc.verified = verified;
            if (currentUser && acc.id === currentUser.id) {
                localStorage.setItem(SESSION_KEY, acc.email);
            }
        } else {
            if (db.accounts.some(a => a.email === email)) {
                alert("Email already exists.");
                return;
            }
            db.accounts.push({
                id: uid("account"),
                firstName,
                lastName,
                email,
                password: password || "Password123!",
                role,
                verified
            });
        }

        saveToStorage();
        setAuthState(getCurrentUser());
        clearAccountForm();
        renderAccounts();
    });

    document.getElementById("accountsList").addEventListener("click", event => {
        const editBtn = event.target.closest(".edit-account");
        const resetBtn = event.target.closest(".reset-account");
        const deleteBtn = event.target.closest(".delete-account");

        if (editBtn) {
            const id = Number(editBtn.dataset.id);
            const acc = db.accounts.find(a => a.id === id);
            if (!acc) return;
            document.getElementById("accountId").value = acc.id;
            document.getElementById("accountFirstName").value = acc.firstName;
            document.getElementById("accountLastName").value = acc.lastName;
            document.getElementById("accountEmail").value = acc.email;
            document.getElementById("accountPassword").value = "";
            document.getElementById("accountRole").value = acc.role;
            document.getElementById("accountVerified").checked = acc.verified;
            return;
        }

        if (resetBtn) {
            const id = Number(resetBtn.dataset.id);
            const acc = db.accounts.find(a => a.id === id);
            if (!acc) return;
            acc.password = "Password123!";
            saveToStorage();
            alert("Password reset to Password123!");
            return;
        }

        if (deleteBtn) {
            const id = Number(deleteBtn.dataset.id);
            db.accounts = db.accounts.filter(a => a.id !== id);
            db.requests = db.requests.filter(r => r.accountId !== id);
            saveToStorage();
            renderAccounts();
        }
    });
}

function init() {
    loadFromStorage();
    setAuthState(getCurrentUser());
    renderDepartments();

    initAuth();
    initProfileHandlers();
    initRequestHandlers();
    initEmployeeHandlers();
    initDepartmentHandlers();
    initAccountHandlers();

    window.addEventListener("hashchange", refreshRoute);
    refreshRoute();
}

init();
