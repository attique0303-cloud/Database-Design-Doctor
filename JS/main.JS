
// DATABASE DESIGN DOCTOR - MAIN JS

document.addEventListener("DOMContentLoaded", function () {

    console.log("Dashboard JavaScript Loaded");

    // Help and Support
    const helpLink = document.querySelector(
        '.sidebar-bottom a[href="#"]'
    );

    if (helpLink) {
        helpLink.addEventListener("click", function (event) {
            event.preventDefault();

            alert("Database Design Doctor Help & Support\n\n1. SQL Analyzer: Analyze database schema.\n2. ER Diagram: View database tables.\n3. Impact Map: Review code impact.\n4. Reports: View analysis reports.");
        });
    }

    // Dashboard Statistics
   function loadDashboardStats() {

    localStorage.setItem("schemasAnalyzed", "0");
    localStorage.setItem("reportsGenerated", "0");

    document.getElementById("totalSchemas").textContent = 0;
    document.getElementById("totalIssues").textContent = 0;
    document.getElementById("totalReports").textContent = 0;
   document.getElementById("totalFiles").textContent =
    localStorage.getItem("codeFilesAnalyzed") || 0;
}

    loadDashboardStats();

// Load Recent Activity History
function loadRecentActivity() {

    const history = JSON.parse(
        localStorage.getItem("databaseHistory") || "[]"
    );

    const activityTable = document.getElementById("recentActivity");

    if (!activityTable) return;

    if (history.length === 0) {
        activityTable.innerHTML =
            '<tr><td colspan="3">No recent activity available.</td></tr>';
        return;
    }

    activityTable.innerHTML = history.map(item => {

        const safeName = String(item.name).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

        return `
            <tr>
                <td>${safeName}</td>
                <td>${item.activity}</td>
                <td><span class="status completed">${item.status}</span></td>
            </tr>
        `;

    }).join("");
}

loadRecentActivity();

});
