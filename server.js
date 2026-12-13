
// Steakz MIS - refreshed version
// Install: npm install express express-session bcryptjs
// Run: node server.js

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
    session({
        secret: process.env.SESSION_SECRET || "steakz-mis-session-key-change-this",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 60 * 60 * 1000
        }
    })
);

let users = [];

const orders = [
    { id: 2101, item: "Smoky BBQ Steak", customer: "Daniel", status: "Preparing", amount: 68 },
    { id: 2102, item: "Crispy Chicken Meal", customer: "Maya", status: "Ready", amount: 42 },
    { id: 2103, item: "Double Cheese Burger", customer: "Adam", status: "Completed", amount: 49 },
    { id: 2104, item: "Loaded Potato Wedges", customer: "Lina", status: "Preparing", amount: 24 },
    { id: 2105, item: "Grilled Ribeye", customer: "Noah", status: "Ready", amount: 89 },
    { id: 2106, item: "Fresh Lemonade", customer: "Sara", status: "Completed", amount: 18 }
];

const sales = {
    totalSales: 18460,
    totalOrders: 386,
    averageOrderValue: 47.82,
    monthly: [
        { month: "July", amount: 11200 },
        { month: "August", amount: 12850 },
        { month: "September", amount: 14300 },
        { month: "October", amount: 15100 },
        { month: "November", amount: 16950 },
        { month: "December", amount: 18460 }
    ]
};

const credentials = [
    { username: "admin", password: "Admin123", role: "admin" },
    { username: "manager", password: "Manager123", role: "manager" },
    { username: "employee", password: "Employee123", role: "employee" }
];

async function createUsers() {
    users = await Promise.all(
        credentials.map(async account => ({
            username: account.username,
            password: await bcrypt.hash(account.password, 10),
            role: account.role
        }))
    );
}

function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ message: "Please sign in to continue." });
    }
    next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.status(401).json({ message: "Please sign in to continue." });
        }
        if (!roles.includes(req.session.user.role)) {
            return res.status(403).json({ message: "You do not have permission to view this section." });
        }
        next();
    };
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

app.get("/", (req, res) => {
    if (req.session.user) return res.redirect("/dashboard");

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Steakz MIS | Sign In</title>
<style>
:root{--ink:#17212b;--muted:#718096;--accent:#16a085;--accent-dark:#117864;--surface:#fff;--line:#e6edf0}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font-family:Arial,sans-serif;color:var(--ink);background:linear-gradient(135deg,#e9f5f2,#f4f7fb)}
.login-wrap{width:min(430px,100%);background:var(--surface);padding:38px;border-radius:20px;box-shadow:0 18px 55px #183b3518}
.logo{width:54px;height:54px;border-radius:16px;background:#d9f3ec;color:var(--accent-dark);display:grid;place-items:center;font-size:25px;font-weight:800;margin-bottom:24px}
h1{font-size:25px;margin:0 0 8px}p{color:var(--muted);line-height:1.5;margin:0 0 26px}
label{display:block;font-size:13px;font-weight:700;margin:17px 0 8px}
input{width:100%;padding:13px 14px;border:1px solid var(--line);border-radius:9px;font-size:15px;outline:none}
input:focus{border-color:var(--accent);box-shadow:0 0 0 3px #16a0851c}
button{width:100%;margin-top:23px;padding:14px;border:0;border-radius:9px;background:var(--accent);color:#fff;font-size:15px;font-weight:700;cursor:pointer}
button:hover{background:var(--accent-dark)}#message{min-height:20px;margin:15px 0 0;color:#c0392b;font-size:13px}
.footer{font-size:12px;text-align:center;margin-top:20px;color:#98a5ad}
</style>
</head>
<body>
<section class="login-wrap">
<div class="logo">S</div>
<h1>Welcome back</h1>
<p>Sign in to access the Steakz management workspace.</p>
<form id="loginForm">
<label for="username">Username</label>
<input id="username" name="username" autocomplete="username" placeholder="Enter your username" required>
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
<button type="submit">Sign In</button>
<div id="message" role="alert"></div>
</form>
<div class="footer">Steakz MIS · Management workspace</div>
</section>
<script>
document.getElementById("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const message = document.getElementById("message");
    message.textContent = "Checking your details...";
    const form = new FormData(event.currentTarget);
    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: form.get("username"),
                password: form.get("password")
            })
        });
        const result = await response.json();
        if (!response.ok) {
            message.textContent = result.message || "Sign in failed.";
            return;
        }
        window.location.href = result.redirect;
    } catch {
        message.textContent = "Unable to connect. Please try again.";
    }
});
</script>
</body>
</html>`);
});

app.post("/api/login", async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
        return res.status(400).json({ message: "Enter your username and password." });
    }

    const user = users.find(account =>
        account.username === String(username).trim().toLowerCase()
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "Incorrect username or password." });
    }

    req.session.regenerate(error => {
        if (error) return res.status(500).json({ message: "Could not start your session." });

        req.session.user = { username: user.username, role: user.role };
        res.json({ success: true, redirect: "/dashboard" });
    });
});

app.get("/api/me", requireLogin, (req, res) => res.json(req.session.user));

app.get("/dashboard", requireLogin, (req, res) => {
    const user = req.session.user;
    const titles = {
        admin: "System Administrator",
        manager: "Restaurant Manager",
        employee: "Team Member"
    };

    let features = "";

    if (user.role === "admin") {
        features = `
            <article class="feature"><div class="feature-icon">♙</div><h3>Team Accounts</h3><p>Review registered users and their access roles.</p><button onclick="loadData('/api/admin/users')">Open Accounts</button></article>
            <article class="feature"><div class="feature-icon">▥</div><h3>Business Overview</h3><p>Explore revenue, order volume and monthly results.</p><button onclick="loadData('/api/manager/reports')">View Analytics</button></article>
            <article class="feature"><div class="feature-icon">☷</div><h3>All Orders</h3><p>Check every order currently recorded in the system.</p><button onclick="loadData('/api/admin/orders')">View Orders</button></article>`;
    } else if (user.role === "manager") {
        features = `
            <article class="feature"><div class="feature-icon">▥</div><h3>Business Overview</h3><p>Explore revenue, order volume and monthly results.</p><button onclick="loadData('/api/manager/reports')">View Analytics</button></article>
            <article class="feature"><div class="feature-icon">☷</div><h3>Order Control</h3><p>Review the restaurant's complete order list.</p><button onclick="loadData('/api/manager/orders')">View Orders</button></article>`;
    } else {
        features = `
            <article class="feature"><div class="feature-icon">☷</div><h3>My Orders</h3><p>See active orders and their preparation status.</p><button onclick="loadData('/api/employee/orders')">View Active Orders</button></article>`;
    }

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Steakz MIS | Dashboard</title>
<style>
:root{--bg:#f3f6f8;--ink:#1d2b36;--muted:#71808b;--accent:#16a085;--accent-dark:#117864;--panel:#fff;--line:#e5ecef}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Arial,sans-serif}
header{height:76px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 5%;box-shadow:0 3px 14px #1c34400a}
.brand{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:.4px}.brand-mark{width:38px;height:38px;border-radius:11px;background:#d9f3ec;color:var(--accent-dark);display:grid;place-items:center;font-size:19px}
header button,.feature button{border:0;border-radius:8px;background:var(--accent);color:#fff;padding:11px 17px;font-weight:700;cursor:pointer}
header button{background:#eef5f3;color:var(--accent-dark)}header button:hover{background:#dceee9}
main{max-width:1200px;margin:auto;padding:38px 28px}
.welcome{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:28px}.welcome h1{font-size:29px;margin:0 0 9px}.welcome p{margin:0;color:var(--muted)}.role{padding:9px 13px;background:#e0f3ee;color:var(--accent-dark);border-radius:20px;font-size:12px;font-weight:700;white-space:nowrap}
.section-heading{font-size:17px;margin:0 0 16px}
.features{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.feature,.results{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:23px;box-shadow:0 5px 20px #183b3508}
.feature-icon{width:42px;height:42px;border-radius:12px;background:#e5f5f1;color:var(--accent-dark);display:grid;place-items:center;font-size:21px}
.feature h3{margin:18px 0 8px;font-size:17px}.feature p{color:var(--muted);font-size:14px;line-height:1.5;min-height:42px;margin:0 0 18px}
.feature button:hover{background:var(--accent-dark)}
.results{margin-top:25px;min-height:120px;overflow-x:auto}.results h2{font-size:19px;margin:0 0 18px}
table{width:100%;border-collapse:collapse;text-align:left;min-width:500px}th{font-size:12px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);background:#f7fafb}
th,td{padding:14px;border-bottom:1px solid var(--line);font-size:14px}td{color:#344550}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:13px;margin-bottom:24px}
.stat{background:#f5faf8;border:1px solid #e3f0eb;border-radius:11px;padding:17px}.stat span{font-size:12px;color:var(--muted)}.stat strong{display:block;font-size:24px;margin-top:8px}
.bar-row{margin:16px 0}.bar-label{display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px}.bar-track{height:9px;border-radius:20px;background:#eaf0f1;overflow:hidden}.bar{height:100%;border-radius:20px;background:var(--accent)}
.status{display:inline-block;padding:6px 9px;border-radius:20px;background:#e5f5f1;color:var(--accent-dark);font-size:12px;font-weight:700}
.status.preparing{background:#fff3df;color:#a96b13}.status.completed{background:#edf0f3;color:#65727c}
.loading{color:var(--muted)}@media(max-width:650px){header{padding:0 20px}main{padding:28px 18px}.welcome{align-items:flex-start;flex-direction:column}.welcome h1{font-size:24px}}
</style>
</head>
<body>
<header>
<div class="brand"><span class="brand-mark">S</span><span>STEAKZ MIS</span></div>
<button onclick="logout()">Sign Out</button>
</header>
<main>
<section class="welcome">
<div><h1>Hello, ${escapeHtml(user.username)} 👋</h1><p>Your restaurant operations at a glance.</p></div>
<span class="role">${titles[user.role]}</span>
</section>
<h2 class="section-heading">Workspace</h2>
<section class="features">${features}</section>
<section class="results" id="results"><p class="loading">Choose a workspace section to display its information.</p></section>
</main>
<script>
const results = document.getElementById("results");

async function loadData(url) {
    results.innerHTML = '<p class="loading">Loading data...</p>';
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (!response.ok) {
            results.textContent = data.message || "Unable to load information.";
            return;
        }

        if (data.users) {
            let html = "<h2>Team Accounts</h2><table><tr><th>Username</th><th>Access Role</th></tr>";
            data.users.forEach(person => {
                html += "<tr><td>" + safe(person.username) + "</td><td>" + safe(person.role.toUpperCase()) + "</td></tr>";
            });
            results.innerHTML = html + "</table>";
        } else if (data.totalSales !== undefined) {
            let html = "<h2>Business Performance</h2><div class='stat-grid'>";
            html += stat("Total Revenue", "AED " + data.totalSales.toLocaleString());
            html += stat("Orders Processed", data.totalOrders.toLocaleString());
            html += stat("Average Order", "AED " + data.averageOrderValue.toFixed(2));
            html += "</div><h2>Revenue by Month</h2>";
            const highest = Math.max(...data.monthly.map(row => row.amount));
            data.monthly.forEach(row => {
                const width = (row.amount / highest) * 100;
                html += "<div class='bar-row'><div class='bar-label'><span>" + safe(row.month) + "</span><strong>AED " + row.amount.toLocaleString() + "</strong></div>";
                html += "<div class='bar-track'><div class='bar' style='width:" + width + "%'></div></div></div>";
            });
            results.innerHTML = html;
        } else if (data.orders) {
            let html = "<h2>Order Activity</h2><table><tr><th>Order ID</th><th>Customer</th><th>Item</th><th>Status</th><th>Amount</th></tr>";
            data.orders.forEach(order => {
                const statusClass = order.status.toLowerCase();
                html += "<tr><td>#" + order.id + "</td><td>" + safe(order.customer) + "</td><td>" + safe(order.item) + "</td>";
                html += "<td><span class='status " + statusClass + "'>" + safe(order.status) + "</span></td><td>AED " + order.amount + "</td></tr>";
            });
            results.innerHTML = html + "</table>";
        } else {
            results.textContent = "Information loaded.";
        }
    } catch (error) {
        results.textContent = "Could not load information. Please try again.";
    }
}

function stat(label, value) {
    return "<div class='stat'><span>" + label + "</span><strong>" + value + "</strong></div>";
}

function safe(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[character]);
}

async function logout() {
    try {
        await fetch("/api/logout", { method: "POST" });
        window.location.href = "/";
    } catch {
        alert("Sign out failed. Please try again.");
    }
}
</script>
</body>
</html>`);
});

app.get("/api/admin/users", requireRole("admin"), (req, res) => {
    res.json({
        users: users.map(user => ({ username: user.username, role: user.role }))
    });
});

app.get("/api/manager/reports", requireRole("admin", "manager"), (req, res) => {
    res.json(sales);
});

app.get("/api/admin/orders", requireRole("admin"), (req, res) => {
    res.json({ orders });
});

app.get("/api/manager/orders", requireRole("manager"), (req, res) => {
    res.json({ orders });
});

app.get("/api/employee/orders", requireRole("employee"), (req, res) => {
    res.json({ orders: orders.filter(order => order.status !== "Completed") });
});

app.post("/api/logout", requireLogin, (req, res) => {
    req.session.destroy(error => {
        if (error) return res.status(500).json({ message: "Sign out failed." });
        res.clearCookie("connect.sid");
        res.json({ success: true });
    });
});

createUsers()
    .then(() => {
        app.listen(PORT, () => {
            console.log("Steakz MIS is running at http://localhost:" + PORT);
        });
    })
    .catch(error => {
        console.error("Server startup failed:", error);
    });
