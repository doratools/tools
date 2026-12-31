(function () {
    "use strict";

    const GD = (window.GD = window.GD || {});

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function escapeAttr(str) {
        return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function parseInline(text) {
        let out = escapeHtml(text);
        out = out.replace(/\*\*\*([\s\S]+?)\*\*\*/g, "<b><i>$1</i></b>");
        out = out.replace(/\*\*([\s\S]+?)\*\*/g, "<b>$1</b>");
        out = out.replace(/\*([^\*\n]+?)\*/g, "<i>$1</i>");
        return out;
    }

    function extractStandaloneImageUrl(line) {
        const trimmed = line.trim();
        if (!trimmed) return "";

        // Markdown image syntax on its own line: ![alt](url)
        const mdMatch = trimmed.match(/^!\[[^\]]*\]\((\S+)\)$/);
        const candidate = mdMatch ? mdMatch[1] : trimmed;

        if (typeof GD.validateImageLink === "function") {
            const res = GD.validateImageLink(candidate);
            if (res && res.valid) {
                return candidate.replace(/['"\\]/g, "");
            }
        }
        return "";
    }

    function formatStoryAndDetectElements(rawText) {
        const lines = rawText.split(/\r?\n/);
        const htmlParts = [];
        const found = new Set();
        let hasImg = false;

        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trim();
            if (!trimmed) continue;

            if (/^###\s+(.+)$/.test(trimmed)) {
                found.add("h3");
                htmlParts.push("<h3>" + parseInline(trimmed.replace(/^###\s+/, "")) + "</h3>");
            } else if (/^##\s+(.+)$/.test(trimmed)) {
                found.add("h2");
                htmlParts.push("<h2>" + parseInline(trimmed.replace(/^##\s+/, "")) + "</h2>");
            } else if (/^#\s+(.+)$/.test(trimmed)) {
                found.add("h1");
                htmlParts.push("<h1>" + parseInline(trimmed.replace(/^#\s+/, "")) + "</h1>");
            } else {
                const imgUrl = extractStandaloneImageUrl(trimmed);
                if (imgUrl) {
                    hasImg = true;
                    htmlParts.push(`<img src="${escapeAttr(imgUrl)}" />`);
                } else {
                    found.add("p");
                    htmlParts.push("<p>" + parseInline(trimmed) + "</p>");
                }
            }
        }

        const html = htmlParts.join("");
        if (/<i>/.test(html)) found.add("i");
        if (/<b>/.test(html)) found.add("b");
        if (/<img\b/i.test(html)) hasImg = true;

        const ordered = ["h1", "h2", "h3", "p", "i", "b"].filter((t) => found.has(t));
        return { html, presentElements: ordered, hasImg };
    }

    GD.formatter = {
        escapeHtml,
        escapeAttr,
        parseInline,
        extractStandaloneImageUrl,
        formatStoryAndDetectElements,
    };
})();
