(function () {
    "use strict";

    // =========================================================================
    // SIDEBAR SYNC & COMING SOON / PLANNED TOAST BLOCKER
    // =========================================================================
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const toastBanner = document.getElementById("toastBanner");
    let toastTimer = null;

    function uncheckSidebar() {
        if (sidebarToggle && sidebarToggle.checked) {
            sidebarToggle.checked = false;
        }
    }

    function showToast(msg) {
        if (!toastBanner) return;
        toastBanner.textContent = msg;
        toastBanner.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastBanner.classList.remove("show");
        }, 2500);
    }

    // Expose globally so core-logic.js can reuse the same toast banner
    window.showDoraToast = showToast;

    document.getElementById("navPreviewer")?.addEventListener("click", (e) => {
        e.preventDefault();
        uncheckSidebar();
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            uncheckSidebar();
        }
    });

    document.querySelectorAll("[data-soon]").forEach((el) => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            const toolName = el.getAttribute("data-soon") || "This module";
            uncheckSidebar();
            showToast(`${toolName} is currently under Development — coming soon!`);
        });
    });

    document.querySelectorAll("[data-planned]").forEach((el) => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            const toolName = el.getAttribute("data-planned") || "This module";
            uncheckSidebar();
            showToast(`${toolName} is planned for a future update! Development yet to begin`);
        });
    });
})();
