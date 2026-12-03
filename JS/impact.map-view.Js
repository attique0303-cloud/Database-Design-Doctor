
// DATABASE DESIGN DOCTOR
// IMPACT MAP JAVASCRIPT

function analyzeImpact() {

    const sql = document.getElementById("sqlInput").value;
    const results = document.getElementById("results");

    if (!sql.trim()) {
        results.innerHTML =
            "<p class='warning'>Please enter SQL schema first.</p>";
        return;
    }

    let tables = [];
    const tableRegex =
        /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?\s*\(/gi;

    let match;

    while ((match = tableRegex.exec(sql)) !== null) {

        const tableName = match[1];
        const start = tableRegex.lastIndex;

        let depth = 1;
        let end = start;
        let quote = null;

        while (end < sql.length && depth > 0) {

            const char = sql[end];

            if (quote) {
                if (char === quote) quote = null;
            } else if (char === "'" || char === '"' || char === "`") {
                quote = char;
            } else if (char === "(") {
                depth++;
            } else if (char === ")") {
                depth--;
            }

            end++;
        }

        if (depth !== 0) continue;

        const body = sql.substring(start, end - 1);
        const parts = [];
        let current = "";
        let level = 0;

        for (const char of body) {
            if (char === "(") level++;
            if (char === ")") level--;

            if (char === "," && level === 0) {
                parts.push(current.trim());
                current = "";
            } else {
                current += char;
            }
        }

        if (current.trim()) parts.push(current.trim());

        const columns = [];

        parts.forEach(part => {

            if (/^(PRIMARY|FOREIGN|UNIQUE|CONSTRAINT|KEY|INDEX|CHECK)\b/i.test(part)) {
                return;
            }

            const columnMatch = part.match(/^[`"]?(\w+)[`"]?/);

            if (columnMatch) {
                columns.push(columnMatch[1]);
            }
        });

        const references = [];
        const referenceRegex =
            /REFERENCES\s+[`"]?(\w+)[`"]?\s*\(([^)]+)\)/gi;

        let refMatch;

        while ((refMatch = referenceRegex.exec(body)) !== null) {
            references.push(
                refMatch[1] + " (" + refMatch[2] + ")"
            );
        }

        tables.push({
            name: tableName,
            columns: columns,
            references: references
        });

        tableRegex.lastIndex = end;
    }

    if (tables.length === 0) {
        results.innerHTML =
            "<p class='warning'>No CREATE TABLE statements found. Please check your SQL.</p>";
        return;
    }

    let html = `
        <h3>Total Tables: ${tables.length}</h3>
        <p>Tables and their possible dependencies are shown below.</p>
    `;

    tables.forEach(table => {

        html += `
            <div class="table-item">
                <h3>${escapeHTML(table.name)}</h3>

                <p><b>Columns:</b>
                    ${table.columns.map(escapeHTML).join(", ") || "None detected"}
                </p>

                <p><b>Column Count:</b> ${table.columns.length}</p>

                <p><b>Foreign Key References:</b>
                    ${table.references.map(escapeHTML).join(", ") || "None detected"}
                </p>

                <p class="warning">
                    Potential impact: Changes to this table may affect queries
                    or related tables. Check dependencies before modifying it.
                </p>
            </div>
        `;
    });

    results.innerHTML = html;
}

function clearData() {

    document.getElementById("sqlInput").value = "";

    document.getElementById("results").innerHTML =
        "<p>No analysis performed yet.</p>";
}

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(char) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}


// CODE FILE ANALYSIS
async function analyzeCodeFile() {

    const fileInput = document.getElementById("codeFile");
    const codeResults = document.getElementById("codeResults");

    if (!fileInput.files.length) {
        codeResults.textContent = "Please select a code file first.";
        return;
    }

    const file = fileInput.files[0];
    const extension = file.name.split(".").pop().toLowerCase();

    if (!["js", "py"].includes(extension)) {
        codeResults.textContent = "Only JS and Python files are supported.";
        return;
    }

    try {
        const code = await file.text();

        if (!code.trim()) {
            codeResults.textContent = "The selected file is empty.";
            return;
        }

        const lines = code.split(/\r?\n/).filter(
            line => line.trim()
        ).length;

        let functions = 0;
        let classes = 0;
        let issues = [];
        let qualityScore = 100;

        if (extension === "js") {

            functions = (
                code.match(/\bfunction\s+\w+\s*\(/g) || []
            ).length;

            functions += (
                code.match(/\b(?:const|let|var)\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g) || []
            ).length;

            classes = (
                code.match(/\bclass\s+\w+/g) || []
            ).length;

        } else {

            functions = (
                code.match(/^\s*(?:async\s+)?def\s+\w+/gm) || []
            ).length;

            classes = (
                code.match(/^\s*class\s+\w+/gm) || []
            ).length;
        }

        if (/TODO|FIXME/i.test(code)) {
            // Check for long code lines
const longLines = code.split(/\r?\n/).filter(
    line => line.length > 120
).length;

if (longLines > 0) {
    issues.push("Long code lines found.");
}
            issues.push("TODO or FIXME comment found.");
        }

        if (extension === "js" && /console\.log\s*\(/.test(code)) {
            issues.push("Console log statements found.");
        }

        if (extension === "py" && /^\s*print\s*\(/m.test(code)) {
            issues.push("Print statements found.");
        }

        let savedFiles = JSON.parse(
            localStorage.getItem("analyzedCodeFiles") || "[]"
        );

        if (!savedFiles.includes(file.name)) {
            savedFiles.push(file.name);
        }

        localStorage.setItem(
            "analyzedCodeFiles",
            JSON.stringify(savedFiles)
        );

        localStorage.setItem(
            "codeFilesAnalyzed",
            savedFiles.length
        );

        codeResults.innerHTML = `
            <h3>Code Analysis Completed!</h3>
            <p>File Name: ${escapeHTML(file.name)}</p>
            <p>File Type: ${extension.toUpperCase()}</p>
            <p>Non-empty Lines: ${lines}</p>
            <p>Functions Found: ${functions}</p>
            <p>Classes Found: ${classes}</p>
            <p>Possible Issues: ${issues.length}</p>
           <p>
    <strong>Code Quality Score:</strong>
    ${Math.max(0, qualityScore - (issues.length * 10))}/100
</p>
            <h4>Issue Details</h4>
            ${
                issues.length
                ? "<ul>" + issues.map(issue =>
                    "<li>" + escapeHTML(issue) + "</li>"
                  ).join("") + "</ul>"
                : "<p>No basic issues detected.</p>"
            }

            <p>Total Unique Files Analyzed: ${savedFiles.length}</p>
        `;

    } catch (error) {
        codeResults.textContent = "Unable to read this file.";
    }
}


console.log("Impact Map JavaScript loaded successfully!");