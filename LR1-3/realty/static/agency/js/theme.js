(function () {
    "use strict";

    var STORAGE_KEY = "realty.theme";
    var root = document.documentElement;
    var button = document.getElementById("theme-toggle");
    var label = document.getElementById("theme-toggle-label");

    function readStoredTheme() {
        try {
            var value = localStorage.getItem(STORAGE_KEY);
            return value === "dark" || value === "light" ? value : null;
        } catch (error) {
            return null;
        }
    }

    function systemTheme() {
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
            return "dark";
        }
        return "light";
    }

    function applyTheme(theme, persist) {
        root.dataset.theme = theme;

        if (button) {
            var isDark = theme === "dark";
            button.setAttribute("aria-checked", isDark ? "true" : "false");
            button.setAttribute("title", isDark ? "Включить светлую тему" : "Включить тёмную тему");
        }
        if (label) {
            label.textContent = theme === "dark" ? "Светлая тема" : "Тёмная тема";
        }

        if (persist) {
            try {
                localStorage.setItem(STORAGE_KEY, theme);
            } catch (error) {}
        }

        document.dispatchEvent(
            new CustomEvent("realty:themechange", { detail: { theme: theme } })
        );
    }

    applyTheme(readStoredTheme() || systemTheme(), false);

    if (button) {
        button.addEventListener("click", function () {
            var next = root.dataset.theme === "dark" ? "light" : "dark";
            applyTheme(next, true);
        });
    }

    if (window.matchMedia) {
        var media = window.matchMedia("(prefers-color-scheme: dark)");
        var onChange = function (event) {
            if (!readStoredTheme()) {
                applyTheme(event.matches ? "dark" : "light", false);
            }
        };
        if (media.addEventListener) {
            media.addEventListener("change", onChange);
        } else if (media.addListener) {
            media.addListener(onChange);
        }
    }

    window.addEventListener("storage", function (event) {
        if (event.key === STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
            applyTheme(event.newValue, false);
        }
    });
})();
