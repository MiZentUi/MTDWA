(function () {
    "use strict";

    var DELAY_KEY = "realty.slider.delay";
    var MIN_DELAY = 1;
    var MAX_DELAY = 60;

    function clampDelay(value, fallback) {
        var seconds = parseInt(value, 10);
        if (!Number.isFinite(seconds)) {
            seconds = fallback;
        }
        return Math.min(MAX_DELAY, Math.max(MIN_DELAY, seconds));
    }

    function readStoredDelay(fallback) {
        try {
            var value = localStorage.getItem(DELAY_KEY);
            return value === null ? fallback : clampDelay(value, fallback);
        } catch (error) {
            return fallback;
        }
    }

    function storeDelay(seconds) {
        try {
            localStorage.setItem(DELAY_KEY, String(seconds));
        } catch (error) {}
    }

    class BannerSlider {
        constructor(element, options) {
            this.root = element;
            this.track = element.querySelector("[data-slider-track]");
            this.slides = this.track ? Array.from(this.track.children) : [];
            this.prevButton = element.querySelector("[data-slider-prev]");
            this.nextButton = element.querySelector("[data-slider-next]");
            this.pagination = element.querySelector("[data-slider-pagination]");
            this.counter = element.querySelector("[data-slider-counter]");
            this.dots = [];
            this.index = 0;
            this.timer = null;
            this.isPaused = false;
            this.pointerStartX = null;

            this.options = Object.assign(
                {
                    loop: true,
                    navs: true,
                    pags: true,
                    auto: true,
                    stopMouseHover: true,
                    delay: 5
                },
                options || {}
            );

            this.options.delay = readStoredDelay(clampDelay(this.options.delay, 5));

            if (!this.track || this.slides.length === 0) {
                return;
            }

            this.init();
        }

        init() {
            this.root.setAttribute("role", "region");
            this.root.setAttribute("aria-roledescription", "карусель");

            this.buildPagination();
            this.bindControls();
            this.bindPageVisibility();
            this.bindPointer();
            this.update();

            if (this.options.auto && this.slides.length > 1) {
                this.startAuto();
            }
        }

        buildPagination() {
            if (!this.pagination) {
                return;
            }
            this.pagination.innerHTML = "";

            if (!this.options.pags) {
                this.pagination.hidden = true;
                return;
            }
            this.pagination.hidden = false;

            this.slides.forEach((slide, index) => {
                var dot = document.createElement("button");
                dot.type = "button";
                dot.className = "banner-slider__dot";
                dot.dataset.slideIndex = String(index);
                dot.setAttribute("aria-label", "Показать слайд " + (index + 1));
                dot.addEventListener("click", () => {
                    this.goTo(index);
                    this.restartAuto();
                });
                this.pagination.appendChild(dot);
                this.dots.push(dot);
            });
        }

        bindControls() {
            if (this.prevButton) {
                if (this.options.navs) {
                    this.prevButton.addEventListener("click", () => {
                        this.previous();
                        this.restartAuto();
                    });
                } else {
                    this.prevButton.hidden = true;
                }
            }
            if (this.nextButton) {
                if (this.options.navs) {
                    this.nextButton.addEventListener("click", () => {
                        this.next();
                        this.restartAuto();
                    });
                } else {
                    this.nextButton.hidden = true;
                }
            }

            if (this.options.stopMouseHover) {
                this.root.addEventListener("mouseenter", () => this.pause());
                this.root.addEventListener("mouseleave", () => this.resume());
                this.root.addEventListener("focusin", () => this.pause());
                this.root.addEventListener("focusout", (event) => {
                    if (!this.root.contains(event.relatedTarget)) {
                        this.resume();
                    }
                });
            }

            this.root.addEventListener("keydown", (event) => {
                if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    this.previous();
                } else if (event.key === "ArrowRight") {
                    event.preventDefault();
                    this.next();
                }
            });
        }

        bindPageVisibility() {
            document.addEventListener("visibilitychange", () => {
                if (document.hidden) {
                    this.pause();
                } else {
                    this.resume();
                }
            });
        }

        bindPointer() {
            this.root.addEventListener("pointerdown", (event) => {
                if (event.pointerType === "mouse") {
                    return;
                }
                this.pointerStartX = event.clientX;
            });
            this.root.addEventListener("pointerup", (event) => {
                if (this.pointerStartX === null) {
                    return;
                }
                var delta = event.clientX - this.pointerStartX;
                this.pointerStartX = null;
                if (Math.abs(delta) < 45) {
                    return;
                }
                if (delta < 0) {
                    this.next();
                } else {
                    this.previous();
                }
                this.restartAuto();
            });
        }

        normalize(index) {
            var total = this.slides.length;
            if (this.options.loop) {
                return ((index % total) + total) % total;
            }
            return Math.min(total - 1, Math.max(0, index));
        }

        goTo(index) {
            this.index = this.normalize(index);
            this.update();
        }

        next() {
            this.goTo(this.index + 1);
        }

        previous() {
            this.goTo(this.index - 1);
        }

        update() {
            this.track.style.transform = "translateX(-" + this.index * 100 + "%)";

            this.slides.forEach((slide, index) => {
                var isCurrent = index === this.index;
                slide.setAttribute("aria-hidden", isCurrent ? "false" : "true");
                slide.classList.toggle("is-active", isCurrent);
                var link = slide.querySelector("a");
                if (link) {
                    if (isCurrent) {
                        link.removeAttribute("tabindex");
                    } else {
                        link.setAttribute("tabindex", "-1");
                    }
                }
            });

            this.dots.forEach((dot, index) => {
                if (index === this.index) {
                    dot.setAttribute("aria-current", "true");
                } else {
                    dot.removeAttribute("aria-current");
                }
            });

            if (this.counter) {
                this.counter.textContent = (this.index + 1) + "/" + this.slides.length;
            }

            if (!this.options.loop) {
                if (this.prevButton) {
                    this.prevButton.disabled = this.index === 0;
                }
                if (this.nextButton) {
                    this.nextButton.disabled = this.index === this.slides.length - 1;
                }
            }
        }

        startAuto() {
            this.stopAuto();
            if (!this.options.auto || this.slides.length < 2) {
                return;
            }
            this.timer = window.setInterval(() => {
                if (!this.isPaused) {
                    this.next();
                }
            }, this.options.delay * 1000);
        }

        stopAuto() {
            if (this.timer !== null) {
                window.clearInterval(this.timer);
                this.timer = null;
            }
        }

        restartAuto() {
            if (this.options.auto) {
                this.startAuto();
            }
        }

        pause() {
            this.isPaused = true;
        }

        resume() {
            this.isPaused = false;
        }

        setDelay(seconds) {
            this.options.delay = clampDelay(seconds, this.options.delay);
            storeDelay(this.options.delay);
            this.restartAuto();
            this.root.dispatchEvent(
                new CustomEvent("slider:delaychange", {
                    bubbles: true,
                    detail: { delay: this.options.delay }
                })
            );
            return this.options.delay;
        }

        getDelay() {
            return this.options.delay;
        }

        destroy() {
            this.stopAuto();
        }
    }

    function initSlider() {
        var root = document.getElementById("banner-slider");
        if (!root) {
            return null;
        }

        var slider = new BannerSlider(root, {
            loop: true,
            navs: true,
            pags: true,
            auto: true,
            stopMouseHover: true,
            delay: parseInt(root.dataset.delay || "5", 10)
        });

        window.realtyBannerSlider = slider;
        return slider;
    }

    function initAdminForm(slider) {
        var form = document.getElementById("slider-admin-form");
        if (!form || !slider) {
            return;
        }

        var input = form.querySelector("#slider-delay");
        var status = form.querySelector("#slider-delay-status");

        function refreshStatus(message) {
            if (!status) {
                return;
            }
            var delay = slider.getDelay();
            status.textContent = message || ("Текущий интервал: " + delay + " с");
        }

        if (input) {
            input.value = String(slider.getDelay());
        }
        refreshStatus();

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!input) {
                return;
            }

            var value = clampDelay(input.value, slider.getDelay());
            var applied = slider.setDelay(value);
            input.value = String(applied);
            refreshStatus("Интервал обновлён: " + applied + " с");
            if (window.RealtyUI) {
                window.RealtyUI.notify("Слайдер переключается каждые " + applied + " с.", "success");
            }
        });

        slider.root.addEventListener("slider:delaychange", (event) => {
            if (input) {
                input.value = String(event.detail.delay);
            }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        var slider = initSlider();
        initAdminForm(slider);
    });
})();
