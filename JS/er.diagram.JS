
function loadSample() {
    document.getElementById("sql").value = `
CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100)
);

CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY,
    student_id INTEGER,
    course VARCHAR(100),
    FOREIGN KEY (student_id) REFERENCES students(id)
);
`;
}

function generate() {

    const sql = document.getElementById("sql").value;
    const diagram = document.getElementById("diagram");

    if (!sql.trim()) {
        alert("Please enter SQL first.");
        return;
    }

    const tableRegex =
        /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?\s*\(([\s\S]*?)\)\s*;/gi;

    const tables = [];
    let match;

    while ((match = tableRegex.exec(sql)) !== null) {

        const name = match[1];
        const body = match[2];
        const lines = body.split(",").map(x => x.trim());

        const columns = [];
        const foreignKeys = [];

        lines.forEach(line => {

            const fk = line.match(
                /FOREIGN\s+KEY\s*\(\s*(\w+)\s*\)\s*REFERENCES\s+[`"]?(\w+)[`"]?\s*\(\s*(\w+)\s*\)/i
            );

            if (fk) {
                foreignKeys.push({
                    column: fk[1],
                    table: fk[2],
                    refColumn: fk[3]
                });
                return;
            }

            if (/^(PRIMARY|UNIQUE|CONSTRAINT|CHECK|KEY|INDEX)\b/i.test(line)) {
                return;
            }

            const col = line.match(/^[`"]?(\w+)[`"]?/);

            if (col) {
                columns.push({
                    name: col[1],
                    pk: /PRIMARY\s+KEY/i.test(line),
                    fk: false
                });
            }
        });

        foreignKeys.forEach(fk => {
            const column = columns.find(c => c.name === fk.column);
            if (column) column.fk = true;
        });

        tables.push({ name, columns, foreignKeys });
    }

    if (tables.length === 0) {
        diagram.innerHTML = "<p>No valid CREATE TABLE statements found.</p>";
        return;
    }

    let html = `
        <h2 style="width:100%;margin-bottom:10px;">
            Entity Relationship Diagram
        </h2>

        <div id="erCanvas" style="
            position:relative;
            display:flex;
            flex-wrap:wrap;
            align-items:flex-start;
            gap:100px;
            padding:35px;
            min-height:180px;
            overflow:visible;
        ">
    `;

    tables.forEach((table, index) => {

        html += `
            <div class="table-box" data-table-index="${index}"
                 style="position:relative;z-index:2;flex-shrink:0;">

                <div class="table-title">
                    ${escapeHTML(table.name)}
                </div>
        `;

        table.columns.forEach(column => {

            let label = escapeHTML(column.name);

            if (column.pk) label = "🔑 PK | " + label;
            if (column.fk) label = "🔗 FK | " + label;

            html += `
                <div class="column ${column.pk ? "pk" : ""} ${column.fk ? "fk" : ""}">
                    ${label}
                </div>
            `;
        });

        html += `</div>`;
    });

    html += `</div>

        <div style="
            width:100%;
            margin-top:15px;
            padding:15px;
            background:#eff6ff;
            border-radius:8px;
        ">
            <h3>Relationships</h3>
    `;

    let relationshipCount = 0;

    tables.forEach((table, sourceIndex) => {

        table.foreignKeys.forEach(fk => {

            relationshipCount++;

            const targetIndex = tables.findIndex(
                t => t.name.toLowerCase() === fk.table.toLowerCase()
            );

            html += `
                <p style="margin-top:10px;">
                    ${escapeHTML(table.name)}.${escapeHTML(fk.column)}
                    → ${escapeHTML(fk.table)}.${escapeHTML(fk.refColumn)}
                </p>
            `;

        });
    });

    if (relationshipCount === 0) {
        html += "<p>No foreign-key relationships found.</p>";
    }

    html += `</div>`;

    diagram.innerHTML = html;

    drawRelationships(tables);
}

// Draw visual connecting arrows
function drawRelationships(tables) {

    const canvas = document.getElementById("erCanvas");

    if (!canvas) return;

    const width = canvas.scrollWidth;
    const height = canvas.scrollHeight;

    const svgNS = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    svg.style.position = "absolute";
    svg.style.top = "0";
    svg.style.left = "0";
    svg.style.zIndex = "1";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "visible";

    const defs = document.createElementNS(svgNS, "defs");

    const marker = document.createElementNS(svgNS, "marker");
    marker.setAttribute("id", "arrowHead");
    marker.setAttribute("markerWidth", "10");
    marker.setAttribute("markerHeight", "10");
    marker.setAttribute("refX", "8");
    marker.setAttribute("refY", "3");
    marker.setAttribute("orient", "auto");

    const arrow = document.createElementNS(svgNS, "path");
    arrow.setAttribute("d", "M0,0 L0,6 L9,3 z");
    arrow.setAttribute("fill", "#2563eb");

    marker.appendChild(arrow);
    defs.appendChild(marker);
    svg.appendChild(defs);

    tables.forEach((table, sourceIndex) => {

        table.foreignKeys.forEach(fk => {

            const targetIndex = tables.findIndex(
                t => t.name.toLowerCase() === fk.table.toLowerCase()
            );

            if (targetIndex === -1) return;

            const sourceBox = canvas.querySelector(
                `[data-table-index="${sourceIndex}"]`
            );

            const targetBox = canvas.querySelector(
                `[data-table-index="${targetIndex}"]`
            );

            if (!sourceBox || !targetBox) return;

            const source = sourceBox.getBoundingClientRect();
            const target = targetBox.getBoundingClientRect();
            const area = canvas.getBoundingClientRect();

            const sourceIsLeft = source.left < target.left;

            const x1 = (sourceIsLeft ? source.right : source.left) - area.left;
            const y1 = source.top + source.height / 2 - area.top;

            const x2 = (sourceIsLeft ? target.left : target.right) - area.left;
            const y2 = target.top + target.height / 2 - area.top;

            const middleX = (x1 + x2) / 2;

            const path = document.createElementNS(svgNS, "path");

            path.setAttribute(
                "d",
                `M ${x1} ${y1} C ${middleX} ${y1}, ${middleX} ${y2}, ${x2} ${y2}`
            );

            path.setAttribute("stroke", "#2563eb");
            path.setAttribute("stroke-width", "3");
            path.setAttribute("fill", "none");
            path.setAttribute("marker-end", "url(#arrowHead)");

            svg.appendChild(path);
        });
    });

    canvas.appendChild(svg);
}

function clearDiagram() {

    document.getElementById("sql").value = "";

    document.getElementById("diagram").innerHTML =
        "<p>Your ER Diagram will appear here.</p>";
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

console.log("ER Diagram JavaScript loaded successfully!");
