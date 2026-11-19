(function () {
    "use strict";

    document.documentElement.classList.add("js");

    var reduceMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function initPageScene() {
        var scene = document.querySelector("[data-scroll-story]");
        if (!scene) {
            return;
        }

        if (reduceMotion) {
            scene.style.setProperty("--page-progress", "0.5");
            return;
        }

        var current = 0;
        var target = 0;
        var frameId = null;

        function measure() {
            var page = document.documentElement;
            var max = Math.max(1, (page.scrollHeight || document.body.scrollHeight) - window.innerHeight);
            target = clamp(window.scrollY / (max * 0.88), 0, 1);
        }

        function paint(value) {
            scene.style.setProperty("--page-progress", value.toFixed(4));
        }

        function tick() {
            frameId = null;
            current += (target - current) * 0.12;
            if (Math.abs(target - current) < 0.0005) {
                current = target;
            }
            paint(current);
            if (current !== target) {
                frameId = window.requestAnimationFrame(tick);
            }
        }

        function update() {
            measure();
            if (frameId === null) {
                frameId = window.requestAnimationFrame(tick);
            }
        }

        function snap() {
            measure();
            current = target;
            paint(current);
        }

        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        window.addEventListener("load", snap);
        window.addEventListener("pageshow", snap);

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(update);
        }
        if ("ResizeObserver" in window) {
            new ResizeObserver(update).observe(document.body);
        }

        snap();
        update();
    }

    function initReveal() {
        var cards = Array.from(document.querySelectorAll("[data-reveal]"));
        if (cards.length === 0) {
            return;
        }

        cards.forEach(function (card, index) {
            card.style.setProperty("--reveal-delay", ((index % 3) * 90) + "ms");
        });

        if (reduceMotion || !("IntersectionObserver" in window)) {
            cards.forEach(function (card) {
                card.classList.add("is-visible");
            });
            return;
        }

        var observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.18, rootMargin: "0px 0px -60px 0px" }
        );

        cards.forEach(function (card) {
            observer.observe(card);
        });

        window.setTimeout(function () {
            cards.forEach(function (card) {
                card.classList.add("is-visible");
            });
        }, 2800);
    }

    function initTilt() {
        if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            return;
        }

        var cards = document.querySelectorAll(".property-card, [data-tilt]");
        cards.forEach(function (card) {
            var frame = null;

            function reset() {
                frame = null;
                card.classList.remove("is-tilting");
                card.style.setProperty("--rx", "0deg");
                card.style.setProperty("--ry", "0deg");
                card.style.setProperty("--mx", "50%");
                card.style.setProperty("--my", "50%");
            }

            card.addEventListener("pointermove", function (event) {
                if (event.pointerType === "touch" || frame) {
                    return;
                }
                frame = window.requestAnimationFrame(function () {
                    frame = null;
                    var rect = card.getBoundingClientRect();
                    if (rect.width === 0 || rect.height === 0) {
                        return;
                    }
                    var px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
                    var py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
                    card.classList.add("is-tilting");
                    card.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
                    card.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg");
                    card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
                    card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
                });
            });

            card.addEventListener("pointerleave", reset);
            card.addEventListener("blur", reset, true);
        });
    }

    function init() {
        initPageScene();
        initReveal();
        initTilt();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
