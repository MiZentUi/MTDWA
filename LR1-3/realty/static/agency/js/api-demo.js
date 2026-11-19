(function () {
    "use strict";

    function setOutput(output, message, isError) {
        if (!output) {
            return;
        }
        output.textContent = message;
        output.classList.toggle("is-error", Boolean(isError));
    }

    function initGeolocation() {
        var button = document.querySelector("[data-geolocation]");
        var output = document.querySelector("[data-geolocation-output]");
        if (!button || !output) {
            return;
        }

        button.addEventListener("click", function () {
            if (!("geolocation" in navigator)) {
                setOutput(output, "Geolocation API не поддерживается этим браузером.", true);
                return;
            }

            setOutput(output, "Определяем местоположение…");
            button.disabled = true;

            navigator.geolocation.getCurrentPosition(
                function (position) {
                    var coords = position.coords;
                    setOutput(
                        output,
                        "Широта: " + coords.latitude.toFixed(5) +
                        "°, долгота: " + coords.longitude.toFixed(5) +
                        "°, точность: ±" + Math.round(coords.accuracy) + " м."
                    );
                    button.disabled = false;
                },
                function (error) {
                    var messages = {
                        1: "Доступ к геолокации запрещён пользователем.",
                        2: "Не удалось определить местоположение.",
                        3: "Превышено время ожидания геолокации."
                    };
                    setOutput(output, messages[error.code] || "Ошибка геолокации: " + error.message, true);
                    button.disabled = false;
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
            );
        });
    }

    function initSpeech() {
        var button = document.querySelector("[data-speech]");
        var stopButton = document.querySelector("[data-speech-stop]");
        var output = document.querySelector("[data-speech-output]");
        if (!button || !output) {
            return;
        }

        var synthesis = window.speechSynthesis || null;
        var Utterance = typeof window.SpeechSynthesisUtterance === "function"
            ? window.SpeechSynthesisUtterance
            : null;
        var phrase =
            "Здравствуйте! Это агентство недвижимости realty. ";
        var audioUrl = button.dataset.speechAudio || "";
        var utterance = null;
        var audio = null;
        var watchdog = null;
        var intent = false;
        var started = false;
        var retriedVoices = false;
        var fallbackUsed = false;

        function voices() {
            return synthesis ? synthesis.getVoices() : [];
        }

        function pickVoice() {
            var list = voices();
            for (var index = 0; index < list.length; index += 1) {
                if (/^ru([-_]|$)/i.test(list[index].lang)) {
                    return list[index];
                }
            }
            for (var fallback = 0; fallback < list.length; fallback += 1) {
                if (list[fallback].default) {
                    return list[fallback];
                }
            }
            return list.length > 0 ? list[0] : null;
        }

        function clearWatchdog() {
            if (watchdog !== null) {
                window.clearTimeout(watchdog);
                watchdog = null;
            }
        }

        function getAudio() {
            if (!audio && audioUrl) {
                audio = new Audio(audioUrl);
                audio.preload = "auto";
                audio.addEventListener("ended", function () {
                    if (!synthesis || !synthesis.speaking) {
                        setOutput(output, "Приветствие озвучено.");
                    }
                });
            }
            return audio;
        }

        function stopAudio() {
            if (!audio) {
                return;
            }
            audio.pause();
            try {
                audio.currentTime = 0;
            } catch (error) { }
        }

        function playFallback(message) {
            clearWatchdog();
            fallbackUsed = true;
            if (synthesis) {
                try {
                    synthesis.cancel();
                } catch (error) { }
            }
            var player = getAudio();
            if (!player) {
                setOutput(
                    output,
                    "Синтез речи недоступен, а запись приветствия не подключена.",
                    true
                );
                return;
            }
            setOutput(output, message);
            var promise = player.play();
            if (promise && typeof promise.catch === "function") {
                promise.catch(function () {
                    setOutput(
                        output,
                        "Не удалось воспроизвести приветствие. Проверьте звук браузера.",
                        true
                    );
                });
            }
        }

        function buildUtterance() {
            var item = new Utterance(phrase);
            item.lang = "ru-RU";
            item.rate = 0.95;
            item.pitch = 1;
            item.volume = 1;

            var voice = pickVoice();
            if (voice) {
                item.voice = voice;
            }

            item.onstart = function () {
                started = true;
                fallbackUsed = false;
                stopAudio();
                clearWatchdog();
                setOutput(
                    output,
                    item.voice && /^ru([-_]|$)/i.test(item.voice.lang)
                        ? "Произносим приветствие голосом «" + item.voice.name + "»…"
                        : "Произносим приветствие системным голосом…"
                );
            };

            item.onend = function () {
                clearWatchdog();
                if (intent) {
                    setOutput(output, "Приветствие озвучено.");
                }
            };

            item.onerror = function (event) {
                clearWatchdog();
                var code = event.error || "";
                if (code === "interrupted" || code === "canceled") {
                    return;
                }
                if (code === "not-allowed") {
                    setOutput(
                        output,
                        "Браузер запретил озвучивание. Разрешите воспроизведение звука для сайта.",
                        true
                    );
                    return;
                }
                playFallback(
                    "Системный синтез не сработал" +
                    (code ? " (" + code + ")" : "") +
                    ". Воспроизводим запись приветствия."
                );
            };

            utterance = item;
            return item;
        }

        function speakWithSynthesis() {
            if (!synthesis || !Utterance) {
                playFallback("Speech Synthesis API недоступен — воспроизводим запись приветствия.");
                return;
            }

            started = false;
            try {
                synthesis.resume();
            } catch (error) { }

            var item = buildUtterance();
            try {
                synthesis.speak(item);
            } catch (error) {
                playFallback("Не удалось запустить синтез речи — воспроизводим запись приветствия.");
                return;
            }

            clearWatchdog();
            watchdog = window.setTimeout(function () {
                if (started || !intent) {
                    return;
                }
                if (!retriedVoices && voices().length > 0) {
                    retriedVoices = true;
                    try {
                        synthesis.cancel();
                    } catch (error) { }
                    speakWithSynthesis();
                    return;
                }
                playFallback(
                    "Системный синтез не запустился. Воспроизводим запись приветствия."
                );
            }, 1000);
        }

        function speak() {
            intent = true;
            started = false;
            retriedVoices = false;
            fallbackUsed = false;
            stopAudio();
            clearWatchdog();

            if (!synthesis || !Utterance) {
                playFallback("Speech Synthesis API не поддерживается — воспроизводим запись приветствия.");
                return;
            }

            setOutput(output, "Запускаем синтез речи…");

            if (synthesis.speaking || synthesis.pending) {
                try {
                    synthesis.cancel();
                } catch (error) { }
                window.setTimeout(speakWithSynthesis, 70);
                return;
            }

            speakWithSynthesis();
        }

        function stop() {
            intent = false;
            clearWatchdog();
            stopAudio();
            if (synthesis) {
                try {
                    synthesis.cancel();
                } catch (error) { }
            }
            setOutput(output, "Воспроизведение остановлено.");
        }

        if (synthesis) {
            var handleVoices = function () {
                if (intent && !started && !fallbackUsed && !retriedVoices && voices().length > 0) {
                    retriedVoices = true;
                    try {
                        synthesis.cancel();
                    } catch (error) { }
                    speakWithSynthesis();
                }
            };
            if (typeof synthesis.addEventListener === "function") {
                synthesis.addEventListener("voiceschanged", handleVoices);
            } else {
                synthesis.onvoiceschanged = handleVoices;
            }
        }

        button.addEventListener("click", speak);

        if (stopButton) {
            stopButton.addEventListener("click", stop);
        }

        window.addEventListener("pagehide", function () {
            intent = false;
            clearWatchdog();
            stopAudio();
            if (synthesis) {
                try {
                    synthesis.cancel();
                } catch (error) { }
            }
        });
    }

    function initClipboard() {
        var button = document.querySelector("[data-clipboard]");
        var output = document.querySelector("[data-clipboard-output]");
        if (!button || !output) {
            return;
        }

        var address = "г. Минск, ул. Демонстрационная, 10";

        function fallbackCopy() {
            var field = document.createElement("textarea");
            field.value = address;
            field.setAttribute("readonly", "");
            field.style.position = "fixed";
            field.style.opacity = "0";
            document.body.appendChild(field);
            field.select();
            var copied = document.execCommand("copy");
            document.body.removeChild(field);
            return copied;
        }

        button.addEventListener("click", function () {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(address).then(
                    function () {
                        setOutput(output, "Адрес скопирован: " + address);
                    },
                    function (error) {
                        setOutput(output, "Не удалось скопировать адрес: " + error.message, true);
                    }
                );
                return;
            }

            if (fallbackCopy()) {
                setOutput(output, "Адрес скопирован: " + address);
            } else {
                setOutput(output, "Clipboard API недоступен в этом браузере.", true);
            }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initGeolocation();
        initSpeech();
        initClipboard();
    });
})();
