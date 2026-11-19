(function () {
    "use strict";

    var form = document.querySelector("[data-birthdate-form]");
    if (!form) {
        return;
    }

    var input = form.querySelector("#birth-date");
    var output = document.querySelector("[data-birthdate-output]");
    var promptButton = form.querySelector("[data-birthdate-prompt]");
    var weekdayNames = [
        "воскресенье", "понедельник", "вторник", "среда",
        "четверг", "пятница", "суббота"
    ];

    function pluralYears(years) {
        var mod10 = years % 10;
        var mod100 = years % 100;
        if (mod10 === 1 && mod100 !== 11) {
            return years + " год";
        }
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
            return years + " года";
        }
        return years + " лет";
    }

    function show(message, isError) {
        if (!output) {
            return;
        }
        output.textContent = message;
        output.classList.toggle("is-error", Boolean(isError));
    }

    function parseDate(value) {
        if (!value) {
            return null;
        }
        var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        if (!parts) {
            return null;
        }
        var year = Number(parts[1]);
        var month = Number(parts[2]);
        var day = Number(parts[3]);
        var date = new Date(year, month - 1, day);
        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }
        return date;
    }

    function formatDate(date) {
        return date.toLocaleDateString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    function calculate(value, announce) {
        var date = parseDate(value);
        if (!date) {
            show("Введите корректную дату рождения в формате ГГГГ-ММ-ДД.", true);
            return;
        }

        var today = new Date();
        today.setHours(0, 0, 0, 0);
        if (date > today) {
            show("Дата рождения не может быть в будущем.", true);
            return;
        }

        var age = today.getFullYear() - date.getFullYear();
        var monthDiff = today.getMonth() - date.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate())) {
            age -= 1;
        }

        var weekday = weekdayNames[date.getDay()];
        var result =
            "Дата рождения: " + formatDate(date) + ". " +
            "Возраст: " + pluralYears(age) + ". " +
            "День недели: " + weekday + ".";

        if (age < 18) {
            result += " Для работы с сервисом необходимо разрешение родителей " +
                "или законных представителей.";
            show(result, true);
            if (announce) {
                window.alert(
                    "Вам " + pluralYears(age) + ". Для использования сайта необходимо " +
                    "разрешение родителей или законных представителей."
                );
            }
            return;
        }

        show(result);
    }

    if (input) {
        var today = new Date();
        var isoToday = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");
        input.max = isoToday;

        input.addEventListener("change", function () {
            if (input.value) {
                calculate(input.value, true);
            }
        });
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        calculate(input ? input.value : "", true);
    });

    if (promptButton) {
        promptButton.addEventListener("click", function () {
            var value = window.prompt("Введите дату рождения в формате ГГГГ-ММ-ДД:", "");
            if (value === null) {
                return;
            }
            value = value.trim();
            if (input && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
                input.value = value;
            }
            calculate(value, true);
        });
    }
})();
