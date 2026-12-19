(function () {
    "use strict";

    // =========================================================================
    // PREVIEWER & 3:4 CROPPER LOGIC
    // =========================================================================
    const TARGET_W = 487;
    const TARGET_H = 437;
    const FEED_RATIO = TARGET_W / TARGET_H; // ~1.114416
    const JOYLAND_UPLOAD_RATIO = 3 / 4; // 0.75

    const SAMPLE_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
            <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0f1320"/>
                    <stop offset="50%" stop-color="#312e81"/>
                    <stop offset="100%" stop-color="#38bdf8"/>
                </linearGradient>
            </defs>
            <rect width="600" height="800" fill="url(#sky)"/>
            <circle cx="480" cy="230" r="36" fill="#e2d2ff" opacity="0.9"/>
            <rect x="0" y="540" width="600" height="260" fill="#05060a" opacity="0.82"/>
            <circle cx="300" cy="285" r="86" fill="#e2d2ff" opacity="0.95"/>
            <rect x="215" y="380" width="170" height="250" rx="28" fill="#1e293b"/>
            <text x="300" y="92" fill="#e2d2ff" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle" opacity="0.85">TOP 16.4% (CUT IN FEED)</text>
            <text x="300" y="410" fill="#38bdf8" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">487 × 437 SAFE ZONE</text>
            <text x="300" y="730" fill="#e2d2ff" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle" opacity="0.85">BOTTOM 16.4% (CUT IN FEED)</text>
        </svg>
    `)}`;

    const previewImg = document.getElementById("previewImg");
    const ogImg = document.getElementById("ogImg");
    const errorMsg = document.getElementById("errorMsg");

    function notify(msg) {
        if (typeof window.showDoraToast === "function") {
            window.showDoraToast(msg);
        }
    }

    let currentState = {
        src: "",
        natW: 600,
        natH: 800,
        cropNorm: { x: 0, y: 0, w: 1, h: 1 },
        cropRatio: JOYLAND_UPLOAD_RATIO,
        wasCropped: false
    };

    let pendingState = {
        src: "",
        natW: 0,
        natH: 0,
        targetRatio: JOYLAND_UPLOAD_RATIO,
        ratioLabel: "3:4",
        box: { x: 0, y: 0, w: 100, h: 100 }
    };

    function handleIncomingMedia(src) {
        errorMsg.style.display = "none";
        const probe = new Image();
        probe.onload = () => {
            const natW = probe.naturalWidth || 600;
            const natH = probe.naturalHeight || 800;
            const ratio = natW / natH;
            const isThreeFour = Math.abs(ratio - JOYLAND_UPLOAD_RATIO) <= 0.015;

            if (isThreeFour) {
                applyCroppedMedia(src, natW, natH, { x: 0, y: 0, w: 1, h: 1 }, JOYLAND_UPLOAD_RATIO, false);
            } else {
                openCropModal(src, natW, natH);
            }
        };
        probe.onerror = () => {
            errorMsg.style.display = "block";
        };
        probe.src = src;
    }

    function positionImageInViewport(imgEl, cropNorm, selectionRatio, containerRatio) {
        const scaleX = 1 / cropNorm.w;
        const scaleY = 1 / cropNorm.h;
        let extraScaleX = 1;
        let extraScaleY = 1;
        let offsetLeftPct = 0;
        let offsetTopPct = 0;

        if (selectionRatio < containerRatio) {
            extraScaleY = containerRatio / selectionRatio;
            offsetTopPct = -((extraScaleY - 1) / 2) * 100;
        } else if (selectionRatio > containerRatio) {
            extraScaleX = selectionRatio / containerRatio;
            offsetLeftPct = -((extraScaleX - 1) / 2) * 100;
        }

        const finalWidthPct = scaleX * extraScaleX * 100;
        const finalHeightPct = scaleY * extraScaleY * 100;
        imgEl.style.width = `${finalWidthPct}%`;
        imgEl.style.height = `${finalHeightPct}%`;
        imgEl.style.left = `${offsetLeftPct - cropNorm.x * finalWidthPct}%`;
        imgEl.style.top = `${offsetTopPct - cropNorm.y * finalHeightPct}%`;
    }

    function applyCroppedMedia(src, natW, natH, cropNorm, cropRatio, wasCropped) {
        currentState = { src, natW, natH, cropNorm, cropRatio, wasCropped };

        const ogStage = document.getElementById("ogStage");
        ogStage.style.aspectRatio = "3 / 4";

        ogImg.src = src;
        previewImg.src = src;
        positionImageInViewport(ogImg, cropNorm, cropRatio, cropRatio);
        positionImageInViewport(previewImg, cropNorm, cropRatio, FEED_RATIO);

        updateDiagnosticsAndMasks();
    }

    function updateDiagnosticsAndMasks() {
        const { natW, natH, cropNorm, cropRatio, wasCropped } = currentState;
        document.getElementById("ogDimLabel").textContent = `${Math.round(natW * cropNorm.w)}×${Math.round(natH * cropNorm.h)}`;
        document.getElementById("diagOrigSize").textContent = `${natW} × ${natH} px`;

        const origRatio = natW / natH;
        document.getElementById("diagOrigRatio").textContent = wasCropped
            ? `Orig: ${origRatio.toFixed(2)} → Cropped 3:4`
            : `Ratio: ${origRatio.toFixed(2)} (3:4 Valid)`;

        const vertCutPct = Math.max(0, (1 - cropRatio / FEED_RATIO) * 100);
        const horizCutPct = 0;

        const vertEl = document.getElementById("diagVertLoss");
        const horizEl = document.getElementById("diagHorizLoss");

        vertEl.textContent = `${vertCutPct.toFixed(1)}% cut`;
        vertEl.className = vertCutPct > 0.5 ? "val danger" : "val safe";
        document.getElementById("diagVertSub").textContent = `Top ${(vertCutPct / 2).toFixed(1)}% • Btm ${(vertCutPct / 2).toFixed(1)}%`;

        horizEl.textContent = `${horizCutPct.toFixed(1)}% cut`;
        horizEl.className = "val safe";
        document.getElementById("diagHorizSub").textContent = "Left 0.0% • Right 0.0%";

        const summaryBadge = document.getElementById("cropSummaryBadge");
        summaryBadge.textContent = `3:4 Portrait → ${vertCutPct.toFixed(1)}% Top/Bottom Cut in Feed`;

        const topPct = vertCutPct / 2;
        const boxH = 100 - vertCutPct;

        const cropFrame = document.getElementById("cropFrame");
        cropFrame.style.cssText = `top:${topPct}%; left:0%; width:100%; height:${boxH}%;`;
        document.getElementById("maskTop").style.cssText = `top:0; left:0; width:100%; height:${topPct}%;`;
        document.getElementById("maskBottom").style.cssText = `bottom:0; left:0; width:100%; height:${topPct}%;`;
        document.getElementById("maskLeft").style.cssText = `top:${topPct}%; left:0; width:0%; height:${boxH}%;`;
        document.getElementById("maskRight").style.cssText = `top:${topPct}%; right:0; width:0%; height:${boxH}%;`;
    }

    // =========================================================================
    // INTERACTIVE 3:4 CROP MODAL
    // =========================================================================
    const cropModal = document.getElementById("cropModal");
    const modalImg = document.getElementById("modalImg");
    const selBox = document.getElementById("selBox");
    const resizeHandle = document.getElementById("resizeHandle");

    function openCropModal(src, natW, natH) {
        pendingState = {
            src,
            natW,
            natH,
            targetRatio: JOYLAND_UPLOAD_RATIO,
            ratioLabel: "3:4",
            box: { x: 0, y: 0, w: 100, h: 100 }
        };
        document.getElementById("modalDimInfo").textContent = `Original: ${natW} × ${natH} px (${(natW / natH).toFixed(2)})`;
        modalImg.src = src;
        cropModal.classList.add("open");
        requestAnimationFrame(initSelectionBox);
    }

    function initSelectionBox() {
        const dispW = modalImg.clientWidth;
        const dispH = modalImg.clientHeight;
        if (!dispW || !dispH) return;

        const r = pendingState.targetRatio;
        let boxW, boxH;
        if (dispW / dispH > r) {
            boxH = dispH * 0.88;
            boxW = boxH * r;
        } else {
            boxW = dispW * 0.88;
            boxH = boxW / r;
        }
        pendingState.box = { x: (dispW - boxW) / 2, y: (dispH - boxH) / 2, w: boxW, h: boxH };
        renderSelectionBox();
    }

    function renderSelectionBox() {
        const { x, y, w, h } = pendingState.box;
        selBox.style.left = `${x}px`;
        selBox.style.top = `${y}px`;
        selBox.style.width = `${w}px`;
        selBox.style.height = `${h}px`;
        document.getElementById("selLabel").textContent = pendingState.ratioLabel;
    }

    let dragMode = null;
    let startPointer = { x: 0, y: 0 };
    let startBox = { x: 0, y: 0, w: 0, h: 0 };

    selBox.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dragMode = e.target === resizeHandle ? "resize" : "move";
        startPointer = { x: e.clientX, y: e.clientY };
        startBox = { ...pendingState.box };
        selBox.setPointerCapture(e.pointerId);
    });

    selBox.addEventListener("pointermove", (e) => {
        if (!dragMode) return;
        const dx = e.clientX - startPointer.x;
        const dy = e.clientY - startPointer.y;
        const maxW = modalImg.clientWidth;
        const maxH = modalImg.clientHeight;
        const r = pendingState.targetRatio;

        if (dragMode === "move") {
            pendingState.box.x = Math.max(0, Math.min(maxW - startBox.w, startBox.x + dx));
            pendingState.box.y = Math.max(0, Math.min(maxH - startBox.h, startBox.y + dy));
        } else {
            let newW = Math.max(60, startBox.w + dx);
            let newH = newW / r;
            if (startBox.x + newW > maxW) { newW = maxW - startBox.x; newH = newW / r; }
            if (startBox.y + newH > maxH) { newH = maxH - startBox.y; newW = newH * r; }
            pendingState.box.w = newW;
            pendingState.box.h = newH;
        }
        renderSelectionBox();
    });

    selBox.addEventListener("pointerup", (e) => {
        dragMode = null;
        selBox.releasePointerCapture(e.pointerId);
    });

    document.getElementById("modalCancelBtn").addEventListener("click", () => cropModal.classList.remove("open"));
    document.getElementById("modalApplyBtn").addEventListener("click", () => {
        const dispW = modalImg.clientWidth;
        const dispH = modalImg.clientHeight;
        const { x, y, w, h } = pendingState.box;
        cropModal.classList.remove("open");
        applyCroppedMedia(
            pendingState.src,
            pendingState.natW,
            pendingState.natH,
            { x: x / dispW, y: y / dispH, w: w / dispW, h: h / dispH },
            JOYLAND_UPLOAD_RATIO,
            true
        );
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            cropModal.classList.remove("open");
        }
    });

    document.getElementById("editCropBtn").addEventListener("click", () => {
        if (!currentState.src) return;
        openCropModal(currentState.src, currentState.natW, currentState.natH);
    });

    document.getElementById("downloadCropBtn").addEventListener("click", () => {
        if (!currentState.src) return;
        const img = new Image();
        if (/^https?:\/\//i.test(currentState.src)) {
            img.crossOrigin = "anonymous";
        }
        img.onload = () => {
            const { cropNorm, natW, natH } = currentState;
            const sx = Math.round(cropNorm.x * natW);
            const sy = Math.round(cropNorm.y * natH);
            const sw = Math.max(1, Math.round(cropNorm.w * natW));
            const sh = Math.max(1, Math.round(cropNorm.h * natH));

            const canvas = document.createElement("canvas");
            canvas.width = sw;
            canvas.height = sh;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

            try {
                canvas.toBlob((blob) => {
                    if (!blob) {
                        notify("Unable to export image.");
                        return;
                    }
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "joyland-3x4-cropped.png";
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    notify("Downloaded 3:4 cropped image!");
                }, "image/png");
            } catch (err) {
                notify("This image link blocks export due to CORS. Upload the file directly to download.");
            }
        };
        img.onerror = () => {
            notify("This image link blocks export due to CORS. Upload the file directly to download.");
        };
        img.src = currentState.src;
    });

    // =========================================================================
    // INPUTS, TOGGLES & CARD METADATA
    // =========================================================================
    document.getElementById("fileInput").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        handleIncomingMedia(URL.createObjectURL(file));
        e.target.value = "";
    });

    document.getElementById("loadUrlBtn").addEventListener("click", () => {
        const url = document.getElementById("urlInput").value.trim();
        if (url) handleIncomingMedia(url);
    });

    document.getElementById("urlInput").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            const url = e.target.value.trim();
            if (url) handleIncomingMedia(url);
        }
    });

    document.getElementById("sampleBtn").addEventListener("click", () => handleIncomingMedia(SAMPLE_SVG));

    const dropZone = document.getElementById("dropZone");
    dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("dragover"); });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropZone.classList.remove("dragover");
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith("image/")) handleIncomingMedia(URL.createObjectURL(file));
    });

    let isExactPx = false;
    document.getElementById("toggleSizeBtn").addEventListener("click", function () {
        isExactPx = !isExactPx;
        const card = document.getElementById("joylandCard");
        const label = document.getElementById("cardColLabel");
        if (isExactPx) {
            card.classList.add("exact-px");
            label.style.maxWidth = "487px";
            this.textContent = "Exact Native Size (487 × 437 px)";
            document.getElementById("cardScaleBadge").textContent = "Native Frame: 487 × 437 px";
        } else {
            card.classList.remove("exact-px");
            label.style.maxWidth = "244px";
            this.textContent = "Mobile Feed Card (487:437 Ratio)";
            document.getElementById("cardScaleBadge").textContent = "Feed Card Ratio: 487:437 (1.114:1)";
        }
    });

    let showOg = true;
    document.getElementById("toggleOgBtn").addEventListener("click", function () {
        showOg = !showOg;
        document.getElementById("ogCol").style.display = showOg ? "flex" : "none";
        this.textContent = showOg ? "Hide 3:4 Crop Comparison" : "Show 3:4 Crop Comparison";
    });

    let showHud = true;
    document.getElementById("toggleHudBtn").addEventListener("click", function () {
        showHud = !showHud;
        document.getElementById("cardHudTop").style.display = showHud ? "flex" : "none";
        document.getElementById("cardHudBottom").style.display = showHud ? "flex" : "none";
        this.textContent = showHud ? "HUD: On" : "HUD: Off";
        this.classList.toggle("active", showHud);
    });

    let showFooter = true;
    document.getElementById("toggleFooterBtn").addEventListener("click", function () {
        showFooter = !showFooter;
        document.getElementById("cardFooter").style.display = showFooter ? "flex" : "none";
        this.textContent = showFooter ? "Footer: On" : "Footer: Off";
        this.classList.toggle("active", showFooter);
    });

    function renderCardMeta() {
        document.getElementById("dispName").textContent = document.getElementById("inputName").value || "Character Name";
        document.getElementById("dispTagline").textContent = document.getElementById("inputTagline").value || "";
        document.getElementById("dispChats").textContent = document.getElementById("inputChats").value || "0";
        document.getElementById("dispLikes").textContent = document.getElementById("inputLikes").value || "0";

        const tagsWrap = document.getElementById("dispTags");
        tagsWrap.innerHTML = "";

        if (document.getElementById("inputGallery").checked) {
            const gal = document.createElement("span");
            gal.className = "gallery-chip";
            gal.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
            tagsWrap.appendChild(gal);
        }

        document.getElementById("inputTags").value.split(",").forEach((t) => {
            const clean = t.trim();
            if (!clean) return;
            const span = document.createElement("span");
            span.className = "tag-chip";
            span.textContent = clean;
            tagsWrap.appendChild(span);
        });
    }

    ["inputName", "inputTagline", "inputChats", "inputLikes", "inputTags"].forEach((id) => {
        document.getElementById(id).addEventListener("input", renderCardMeta);
    });
    document.getElementById("inputGallery").addEventListener("change", renderCardMeta);

    document.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const tag = btn.getAttribute("data-tag");
            const input = document.getElementById("inputTags");
            const current = input.value.split(",").map((s) => s.trim()).filter(Boolean);
            if (!current.includes(tag)) {
                current.push(tag);
                input.value = current.join(", ");
                renderCardMeta();
            }
        });
    });

    renderCardMeta();
    handleIncomingMedia(SAMPLE_SVG);
})();
