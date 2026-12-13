(function () {
                "use strict";

                const sidebarToggle = document.getElementById("sidebar-toggle");
                const navGreetingDesigner = document.getElementById("navGreetingDesigner");
                const sidebarToast = document.getElementById("sidebarToastBanner");
                let toastTimer = null;

                function closeSidebar() {
                    if (sidebarToggle && sidebarToggle.checked) {
                        sidebarToggle.checked = false;
                    }
                }

                function showSidebarToast(msg) {
                    if (!sidebarToast) return;
                    sidebarToast.textContent = msg;
                    sidebarToast.classList.add("show");
                    clearTimeout(toastTimer);
                    toastTimer = setTimeout(() => {
                        sidebarToast.classList.remove("show");
                    }, 2500);
                }

                if (navGreetingDesigner) {
                    navGreetingDesigner.addEventListener("click", (e) => {
                        e.preventDefault();
                        closeSidebar();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                    });
                }

                document.addEventListener("keydown", (e) => {
                    if (e.key === "Escape") {
                        closeSidebar();
                    }
                });

                document.querySelectorAll("#sidebarDrawer .is-soon, #sidebarDrawer [data-soon]").forEach((link) => {
                    link.setAttribute("aria-disabled", "true");
                    link.addEventListener("click", (e) => {
                        e.preventDefault();
                        const toolName = link.getAttribute("data-soon") || link.textContent.trim() || "This module";
                        closeSidebar();
                        showSidebarToast(`${toolName} is currently under construction — coming soon!`);
                    });
                document.querySelectorAll("#sidebarDrawer .is-planned, #sidebarDrawer [data-planned]").forEach((link) => {
                    link.setAttribute("aria-disabled", "true");
                    link.addEventListener("click", (e) => {
                        e.preventDefault();
                        const toolName = link.getAttribute("data-planned") || link.textContent.trim() || "This module";
                        closeSidebar();
                        showSidebarToast(`${toolName} is planned for a future update! Development yet to begin`);
                    });
                });
            })();
