
document.getElementById("reportDate").textContent =
    "Report Date: " + new Date().toLocaleString();

// Load saved SQL analysis
function loadReportData() {

    const savedData = localStorage.getItem("databaseReport");

    if (!savedData) {
        document.getElementById("summary").textContent =
            "No analysis data is available yet.";
        return;
    }

    const data = JSON.parse(savedData);

    document.getElementById("tables").textContent = data.tables;
    document.getElementById("keys").textContent = data.keys;
    document.getElementById("issues").textContent = data.issues;
    document.getElementById("summary").textContent = data.summary;
}

// Download report
function downloadReport() {

    const tables = document.getElementById("tables").textContent;
    const keys = document.getElementById("keys").textContent;
    const issues = document.getElementById("issues").textContent;
    const summary = document.getElementById("summary").textContent;

    const report = `
DATABASE DESIGN DOCTOR
DATABASE ANALYSIS REPORT

Date: ${new Date().toLocaleString()}

Total Tables: ${tables}
Primary Keys: ${keys}
Issues Found: ${issues}

SUMMARY:
${summary}

RECOMMENDATIONS:
1. Add suitable Primary Keys.
2. Define Foreign Key relationships.
3. Avoid duplicate data.
4. Review database changes carefully.
`;

    const blob = new Blob([report], {
        type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Database_Analysis_Report.txt";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Update Reports Generated Counter
    let reports = Number(localStorage.getItem("reportsGenerated")) || 0;

    reports++;

    localStorage.setItem("reportsGenerated", reports);

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);
}

// Load data when page opens
loadReportData();

console.log("Reports JavaScript loaded successfully!");
