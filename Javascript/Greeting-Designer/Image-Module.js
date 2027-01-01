(function () {
    "use strict";

    const GD = (window.GD = window.GD || {});

    const ASPECT_RATIO_OPTIONS = [
        { label: "Default (auto)", value: "" },
        { label: "4:3", value: "4 / 3" },
        { label: "3:4", value: "3 / 4" },
        { label: "16:9", value: "16 / 9" },
        { label: "9:16", value: "9 / 16" },
        { label: "1:1", value: "1 / 1" },
        { label: "21:9", value: "21 / 9" },
        { label: "9:21", value: "9 / 21" },
    ];

    const RADIUS_UNIT_OPTIONS = [
        { label: "px — Pixels", value: "px" },
        { label: "% — Percentage", value: "%" },
    ];

    const BORDER_TYPE_OPTIONS = [
        { label: "Default (solid)", value: "solid" },
        { label: "dashed", value: "dashed" },
        { label: "dotted", value: "dotted" },
        { label: "double", value: "double" },
        { label: "groove", value: "groove" },
        { label: "ridge", value: "ridge" },
        { label: "inset", value: "inset" },
        { label: "outset", value: "outset" },
        { label: "none", value: "none" },
    ];

    function getImgBase() {
        const { state, getSelectedTemplate } = GD;
        const tpl = getSelectedTemplate();
        if (state.externalCssBaselines && state.externalCssBaselines.url === tpl.css && state.externalCssBaselines.img) {
            return state.externalCssBaselines.img;
        }
        return { width: 100, radius: 25, radiusUnit: "px", borderSize: 1, borderType: "solid" };
    }

    function resetImageModuleToDefault() {
        const { state } = GD;
        const base = getImgBase();
        state.imgModule = {
            enabled: false,
            width: base.width,
            widthChanged: false,
            aspectRatio: "",
            aspectRatioChanged: false,
            radius: base.radius,
            radiusUnit: base.radiusUnit,
            radiusChanged: false,
            borderSize: base.borderSize,
            borderSizeChanged: false,
            borderType: base.borderType,
            borderTypeChanged: false,
            borderColor: "#00000000",
            borderColorChanged: false,
        };
        syncImageModuleControls();
    }

    function getImageModuleVars() {
        const { state, normalizeHex } = GD;
        const cfg = state.imgModule;
        if (!cfg || !cfg.enabled) return [];
        const base = getImgBase();

        const vars = [];

        if (cfg.widthChanged && Number(cfg.width) !== Number(base.width)) {
            vars.push(`--iw:${Number(cfg.width)}%;`);
        }

        if (cfg.aspectRatio) {
            vars.push(`--iar:${cfg.aspectRatio};`);
        }

        const unit = cfg.radiusUnit === "%" ? "%" : "px";
        if (cfg.radiusChanged && (Number(cfg.radius) !== Number(base.radius) || unit !== base.radiusUnit)) {
            vars.push(`--ibr:${Number(cfg.radius)}${unit};`);
        }

        if (cfg.borderSizeChanged && Number(cfg.borderSize) !== Number(base.borderSize)) {
            vars.push(`--ibs:${Number(cfg.borderSize)}px;`);
        }

        if (cfg.borderTypeChanged && cfg.borderType && cfg.borderType !== base.borderType) {
            vars.push(`--ibt:${cfg.borderType};`);
        }

        const normColor = normalizeHex(cfg.borderColor).toLowerCase();
        if (cfg.borderColorChanged && normColor !== "#00000000") {
            vars.push(`--ibc:${normColor};`);
        }

        return vars;
    }

    function syncImageModuleVisibility(hasImg) {
        const { els, state } = GD;
        state.hasImg = Boolean(hasImg);
        els.imageModuleVisibilityDrawer.classList.toggle("open", state.hasImg);
    }

    function syncImageModuleControls() {
        const { els, state, updateSliderVisual, paintSwatchChip } = GD;
        const cfg = state.imgModule;
        const base = getImgBase();

        if (!cfg.widthChanged) cfg.width = base.width;
        if (!cfg.radiusChanged) {
            cfg.radius = base.radius;
            cfg.radiusUnit = base.radiusUnit;
        }
        if (!cfg.borderSizeChanged) cfg.borderSize = base.borderSize;
        if (!cfg.borderTypeChanged) cfg.borderType = base.borderType;

        els.imageModuleToggle.checked = cfg.enabled;
        els.imageModuleToggleText.textContent = cfg.enabled ? "On" : "Off";
        els.imageModuleBody.classList.toggle("open", cfg.enabled);

        els.imgWidthSlider.value = cfg.width;
        if (!cfg.widthChanged || Number(cfg.width) === Number(base.width)) {
            els.imgWidthVal.textContent = `Default (${base.width}%)`;
            els.imgWidthVal.classList.add("is-off");
        } else {
            els.imgWidthVal.textContent = `${cfg.width}%`;
            els.imgWidthVal.classList.remove("is-off");
        }
        updateSliderVisual(els.imgWidthSlider);

        const arHit = ASPECT_RATIO_OPTIONS.find((opt) => opt.value === cfg.aspectRatio);
        els.imgAspectLabel.textContent = arHit ? arHit.label : "Default (auto)";

        const unit = cfg.radiusUnit === "%" ? "%" : "px";
        els.imgRadiusUnitBtn.textContent = `${unit} ▼`;
        els.imgRadiusSlider.value = cfg.radius;
        if (!cfg.radiusChanged || (Number(cfg.radius) === Number(base.radius) && unit === base.radiusUnit)) {
            els.imgRadiusVal.textContent = `Default (${base.radius}${base.radiusUnit})`;
            els.imgRadiusVal.classList.add("is-off");
        } else {
            els.imgRadiusVal.textContent = `${cfg.radius}${unit}`;
            els.imgRadiusVal.classList.remove("is-off");
        }
        updateSliderVisual(els.imgRadiusSlider);

        els.imgBorderSizeSlider.value = cfg.borderSize;
        if (!cfg.borderSizeChanged || Number(cfg.borderSize) === Number(base.borderSize)) {
            els.imgBorderSizeVal.textContent = `Default (${base.borderSize}px)`;
            els.imgBorderSizeVal.classList.add("is-off");
        } else {
            els.imgBorderSizeVal.textContent = `${cfg.borderSize}px`;
            els.imgBorderSizeVal.classList.remove("is-off");
        }
        updateSliderVisual(els.imgBorderSizeSlider);

        const btHit = BORDER_TYPE_OPTIONS.find((opt) => opt.value === cfg.borderType);
        els.imgBorderTypeLabel.textContent = btHit ? btHit.label : `Default (${base.borderType})`;

        paintSwatchChip(els.imgBorderColorChip, cfg.borderColor);
        els.imgBorderColorHex.textContent = cfg.borderColor;
    }

    function initImageModule() {
        const { els, state, scheduleLiveUpdate, openCustomDropdown, showCustomDialog, stylingStudio } = GD;

        els.imageModuleToggle.addEventListener("change", () => {
            state.imgModule.enabled = els.imageModuleToggle.checked;
            els.imageModuleToggleText.textContent = state.imgModule.enabled ? "On" : "Off";
            els.imageModuleBody.classList.toggle("open", state.imgModule.enabled);
            scheduleLiveUpdate();
        });

        els.resetImageModuleBtn.addEventListener("click", () => {
            showCustomDialog({
                title: "Reset Image Styles",
                message: "Reset all Image module customizations back to default?",
                cancelText: "Cancel",
                confirmText: "Reset Image",
                onConfirm: () => { resetImageModuleToDefault(); scheduleLiveUpdate(); },
            });
        });

        els.imgWidthSlider.addEventListener("input", () => {
            const base = getImgBase();
            const nextVal = Number(els.imgWidthSlider.value);
            state.imgModule.width = nextVal;
            state.imgModule.widthChanged = nextVal !== Number(base.width);
            scheduleLiveUpdate();
        });

        els.imgAspectBtn.addEventListener("click", () => {
            openCustomDropdown({
                title: "Select Aspect Ratio",
                groups: [{ divider: "Aspect Ratio (--iar)", items: ASPECT_RATIO_OPTIONS }],
                currentValue: state.imgModule.aspectRatio,
                onSelect: (val) => {
                    state.imgModule.aspectRatio = val;
                    state.imgModule.aspectRatioChanged = Boolean(val);
                    scheduleLiveUpdate();
                },
            });
        });

        els.imgRadiusUnitBtn.addEventListener("click", () => {
            openCustomDropdown({
                title: "Select Radius Unit",
                groups: [{ divider: "Border Radius Unit (--ibr)", items: RADIUS_UNIT_OPTIONS }],
                currentValue: state.imgModule.radiusUnit,
                onSelect: (val) => {
                    const base = getImgBase();
                    state.imgModule.radiusUnit = val;
                    state.imgModule.radiusChanged =
                        Number(state.imgModule.radius) !== Number(base.radius) || val !== base.radiusUnit;
                    scheduleLiveUpdate();
                },
            });
        });

        els.imgRadiusSlider.addEventListener("input", () => {
            const base = getImgBase();
            const nextVal = Number(els.imgRadiusSlider.value);
            state.imgModule.radius = nextVal;
            state.imgModule.radiusChanged =
                nextVal !== Number(base.radius) || state.imgModule.radiusUnit !== base.radiusUnit;
            scheduleLiveUpdate();
        });

        els.imgBorderSizeSlider.addEventListener("input", () => {
            const base = getImgBase();
            const nextVal = Number(els.imgBorderSizeSlider.value);
            state.imgModule.borderSize = nextVal;
            state.imgModule.borderSizeChanged = nextVal !== Number(base.borderSize);
            scheduleLiveUpdate();
        });

        els.imgBorderTypeBtn.addEventListener("click", () => {
            openCustomDropdown({
                title: "Select Border Style",
                groups: [{ divider: "Border Style (--ibt)", items: BORDER_TYPE_OPTIONS }],
                currentValue: state.imgModule.borderType,
                onSelect: (val) => {
                    const base = getImgBase();
                    state.imgModule.borderType = val;
                    state.imgModule.borderTypeChanged = val !== base.borderType;
                    scheduleLiveUpdate();
                },
            });
        });

        els.imgBorderColorBtn.addEventListener("click", () => {
            stylingStudio.openColorPicker({
                title: "Image Border Color (--ibc)",
                initialHex: state.imgModule.borderColor,
                onApply: (hex) => {
                    state.imgModule.borderColor = hex;
                    state.imgModule.borderColorChanged = true;
                    scheduleLiveUpdate();
                },
            });
        });

        syncImageModuleControls();
    }

    GD.imgModule = {
        resetImageModuleToDefault,
        getImageModuleVars,
        syncImageModuleVisibility,
        syncImageModuleControls,
        initImageModule,
    };
})();
