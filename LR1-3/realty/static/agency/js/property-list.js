(function () {
    "use strict";

    var select = document.querySelector("[data-per-page]");
    if (!select) {
        return;
    }

    var form = select.form;
    if (!form) {
        return;
    }

    select.addEventListener("change", function () {
        if (typeof form.requestSubmit === "function") {
            form.requestSubmit();
        } else {
            form.submit();
        }
    });
})();
