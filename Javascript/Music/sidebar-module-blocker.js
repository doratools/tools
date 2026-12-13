(function () {
    "use strict";

    let toastTimer = null;

    function ensureToastBanner() {
        let banner = document.getElementById("sidebarSoonToast");
        if (banner) return banner;

        banner = document.createElement("div");
        banner.id = "sidebarSoonToast";
        banner.setAttribute("role", "status");
        banner.setAttribute("aria-live", "polite");
        banner.style.cssText = [
            "position:fixed",
            "bottom:18px",
            "left:50%",
            "transform:translate3d(-50%,24px,0)",
            "background:#13192b",
            "border:1px solid rgba(56,189,248,0.38)",
            "color:#f1f5f9",
            "padding:10px 16px",
            "border-radius:12px",
            "font-size:13px",
            "font-weight:600",
            "z-index:120",
            "opacity:0",
            "pointer-events:none",
            "transition:opacity 280ms cubic-bezier(0.22,1,0.36,1),transform 280ms cubic-bezier(0.22,1,0.36,1)",
            "backface-visibility:hidden",
            "max-width:92vw",
            "text-align:center"
        ].join(";");

        document.body.appendChild(banner);
        return banner;
    }

    function closeSidebar() {
        const toggle = document.getElementById("sidebar-toggle");
        if (toggle && toggle.checked) {
            toggle.checked = false;
        }
    }

    function showSoonToast(message) {
        const banner = ensureToastBanner();
        banner.textContent = message;
        banner.style.opacity = "1";
        banner.style.transform = "translate3d(-50%,0,0)";

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            banner.style.opacity = "0";
            banner.style.transform = "translate3d(-50%,24px,0)";
        }, 2500);
    }

    document.querySelectorAll("#sidebarDrawer .is-soon, #sidebarDrawer [data-soon]").forEach((el) => {
        el.setAttribute("aria-disabled", "true");
        el.addEventListener("click", (e) => {
            e.preventDefault();
            const toolName = el.getAttribute("data-soon") || el.textContent.trim() || "This module";
            closeSidebar();
            showSoonToast(`${toolName} is currently under construction — coming soon!`);
        });
    });
    document.querySelectorAll("#sidebarDrawer .is-soon, #sidebarDrawer [data-soon]").forEach((el) => {
        el.setAttribute("aria-disabled", "true");
        el.addEventListener("click", (e) => {
            e.preventDefault();
            const toolName = el.getAttribute("data-soon") || el.textContent.trim() || "This module";
            closeSidebar();
            showSoonToast(`${toolName} is planned for future updates — Development yet to begin`);
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeSidebar();
        }
    });
})();
