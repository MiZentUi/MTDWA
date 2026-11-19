(function () {
    "use strict";

    var preloader = document.getElementById("page-preloader");
    var activeRequests = 0;

    function setPreloaderState(active) {
        if (!preloader) {
            return;
        }
        preloader.classList.toggle("is-active", active);
        preloader.setAttribute("aria-hidden", active ? "false" : "true");
    }

    var RealtyUI = {
        showPreloader: function () {
            activeRequests += 1;
            setPreloaderState(true);
        },
        hidePreloader: function () {
            activeRequests = Math.max(0, activeRequests - 1);
            if (activeRequests === 0) {
                setPreloaderState(false);
            }
        },
        resetPreloader: function () {
            activeRequests = 0;
            setPreloaderState(false);
        },
        notify: function (message, type) {
            document.dispatchEvent(
                new CustomEvent("realty:notify", {
                    detail: { message: message, type: type || "info" }
                })
            );
        }
    };

    window.RealtyUI = RealtyUI;

    setPreloaderState(false);

    window.addEventListener("pageshow", function () {
        RealtyUI.resetPreloader();
    });
})();
