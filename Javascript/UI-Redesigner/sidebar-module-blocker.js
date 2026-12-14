(function () {
    "use strict";

    let toastTimer = null;

    function ensureToastBanner() {
        let banner =
            document.getElementById("sidebarSoonToast") ||
            document.getElementById("sidebarToastBanner") ||
            document.getElementById("toastBanner");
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
            "z-index:4000",
            "opacity:0",
            "pointer-events:none",
            "transition:opacity 280ms cubic-bezier(0.22,1,0.36,1),transform 280ms cubic-bezier(0.22,1,0.36,1)",
            "backface-visibility:hidden",
            "max-width:92vw",
            "text-align:center",
            "box-shadow:0 12px 30px rgba(0,0,0,0.75)"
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

    function showToast(message) {
        const banner = ensureToastBanner();
        banner.textContent = message;
        banner.classList.add("show");
        banner.style.opacity = "1";
        banner.style.transform = "translate3d(-50%,0,0)";

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            banner.classList.remove("show");
            banner.style.opacity = "0";
            banner.style.transform = "translate3d(-50%,24px,0)";
        }, 2500);
    }

    function blockNavigation(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }

    const navUIRedesigner = document.getElementById("navUIRedesigner");
    if (navUIRedesigner) {
        navUIRedesigner.addEventListener("click", (e) => {
            e.preventDefault();
            closeSidebar();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    document.querySelectorAll(".is-soon, [data-soon]").forEach((el) => {
        el.setAttribute("aria-disabled", "true");
        el.addEventListener("auxclick", blockNavigation, true);
        el.addEventListener("click", (e) => {
            blockNavigation(e);
            const toolName = el.getAttribute("data-soon") || el.textContent.trim() || "This module";
            closeSidebar();
            showToast(`${toolName} is currently under construction — coming soon!`);
        }, true);
    });

    document.querySelectorAll(".is-planned, [data-planned]").forEach((el) => {
        el.setAttribute("aria-disabled", "true");
        el.addEventListener("auxclick", blockNavigation, true);
        el.addEventListener("click", (e) => {
            blockNavigation(e);
            const toolName = el.getAttribute("data-planned") || el.textContent.trim() || "This module";
            closeSidebar();
            showToast(`${toolName} is planned for a future update! Development not started yet`);
        }, true);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeSidebar();
        }
    });
})();
