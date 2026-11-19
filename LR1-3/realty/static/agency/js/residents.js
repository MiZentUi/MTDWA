(function () {
    "use strict";

    var SEED = [
        { surname: "Иванов", city: "Витебск", street: "ул. Ленина", house: "10", apartment: "5" },
        { surname: "Петров", city: "Полоцк", street: "ул. Ленина", house: "10", apartment: "5" },
        { surname: "Сидорова", city: "Витебск", street: "ул. Мира", house: "3", apartment: "12" },
        { surname: "Кузнецов", city: "Орша", street: "ул. Мира", house: "3", apartment: "12" },
        { surname: "Смирнова", city: "Витебск", street: "ул. Победы", house: "7", apartment: "2" },
        { surname: "Волков", city: "Новополоцк", street: "ул. Победы", house: "7", apartment: "2" },
        { surname: "Морозова", city: "Витебск", street: "ул. Победы", house: "7", apartment: "2" },
        { surname: "Лебедев", city: "Витебск", street: "ул. Гагарина", house: "4", apartment: "9" }
    ];

    function normalize(value) {
        return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
    }

    function addressKey(resident) {
        return [
            normalize(resident.getStreet()),
            normalize(resident.getHouse()),
            normalize(resident.getApartment())
        ].join("|");
    }

    function appendCell(row, value) {
        var cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
        return cell;
    }

    function fillTable(tbody, residents) {
        tbody.innerHTML = "";
        residents.forEach((resident) => {
            var row = document.createElement("tr");
            appendCell(row, resident.getSurname());
            appendCell(row, resident.getCity());
            appendCell(row, resident.getStreet());
            appendCell(row, resident.getHouse());
            appendCell(row, resident.getApartment());
            tbody.appendChild(row);
        });
    }

    function drawMatches(container, matches) {
        container.innerHTML = "";
        if (matches.length === 0) {
            var empty = document.createElement("p");
            empty.textContent = "Совпадений не найдено: нет двух жителей из разных городов с одинаковым адресом.";
            container.appendChild(empty);
            return;
        }

        var intro = document.createElement("p");
        intro.textContent = "Найдены пары жителей из разных городов с одинаковым адресом:";
        container.appendChild(intro);

        var list = document.createElement("ul");
        matches.forEach((match) => {
            var item = document.createElement("li");
            item.textContent =
                match.first.getSurname() + " (" + match.first.getCity() + ") и " +
                match.second.getSurname() + " (" + match.second.getCity() + ") — " +
                match.first.getStreet() + ", д. " + match.first.getHouse() +
                ", кв. " + match.first.getApartment() + ".";
            list.appendChild(item);
        });
        container.appendChild(list);
    }

    function findPairs(residents) {
        var groups = new Map();
        residents.forEach((resident) => {
            var key = addressKey(resident);
            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key).push(resident);
        });

        var matches = [];
        groups.forEach((group) => {
            for (var i = 0; i < group.length; i += 1) {
                for (var j = i + 1; j < group.length; j += 1) {
                    var first = group[i];
                    var second = group[j];
                    if (normalize(first.getCity()) !== normalize(second.getCity())) {
                        matches.push({ first: first, second: second });
                    }
                }
            }
        });
        return matches;
    }

    function readForm(form) {
        var data = new FormData(form);
        var record = {};
        ["surname", "city", "street", "house", "apartment"].forEach((key) => {
            record[key] = String(data.get(key) || "").trim();
        });
        var complete = Object.keys(record).every((key) => record[key].length > 0);
        if (!complete) {
            return null;
        }
        return record;
    }


    function ResidentPrototype(surname, city, street, house, apartment) {
        this.surname = surname || "";
        this.city = city || "";
        this.street = street || "";
        this.house = house || "";
        this.apartment = apartment || "";
    }

    ResidentPrototype.prototype.getSurname = function () {
        return this.surname;
    };
    ResidentPrototype.prototype.setSurname = function (value) {
        this.surname = String(value).trim();
        return this;
    };
    ResidentPrototype.prototype.getCity = function () {
        return this.city;
    };
    ResidentPrototype.prototype.setCity = function (value) {
        this.city = String(value).trim();
        return this;
    };
    ResidentPrototype.prototype.getStreet = function () {
        return this.street;
    };
    ResidentPrototype.prototype.setStreet = function (value) {
        this.street = String(value).trim();
        return this;
    };
    ResidentPrototype.prototype.getHouse = function () {
        return this.house;
    };
    ResidentPrototype.prototype.setHouse = function (value) {
        this.house = String(value).trim();
        return this;
    };
    ResidentPrototype.prototype.getApartment = function () {
        return this.apartment;
    };
    ResidentPrototype.prototype.setApartment = function (value) {
        this.apartment = String(value).trim();
        return this;
    };

    function VitebskResidentsPrototype(records) {
        ResidentPrototype.call(this, "", "", "", "", "");
        this.region = "Витебская область";
        this.items = [];
        this.setItems(records || []);
    }

    VitebskResidentsPrototype.prototype = Object.create(ResidentPrototype.prototype);
    VitebskResidentsPrototype.prototype.constructor = VitebskResidentsPrototype;

    VitebskResidentsPrototype.prototype.getItems = function () {
        return this.items.slice();
    };

    VitebskResidentsPrototype.prototype.setItems = function (records) {
        this.items = records.map(
            (record) =>
                new ResidentPrototype(
                    record.surname,
                    record.city,
                    record.street,
                    record.house,
                    record.apartment
                )
        );
        return this;
    };

    VitebskResidentsPrototype.prototype.addFromForm = function (form) {
        var record = readForm(form);
        if (!record) {
            form.reportValidity();
            return null;
        }
        var resident = new ResidentPrototype(
            record.surname,
            record.city,
            record.street,
            record.house,
            record.apartment
        );
        this.items.push(resident);
        form.reset();
        return resident;
    };

    VitebskResidentsPrototype.prototype.renderAll = function (tbody) {
        fillTable(tbody, this.items);
    };

    VitebskResidentsPrototype.prototype.findMatches = function () {
        return findPairs(this.items);
    };

    VitebskResidentsPrototype.prototype.renderResult = function (container) {
        drawMatches(container, this.findMatches());
    };


    class ResidentClass {
        constructor(surname, city, street, house, apartment) {
            this.surname = surname || "";
            this.city = city || "";
            this.street = street || "";
            this.house = house || "";
            this.apartment = apartment || "";
        }

        getSurname() {
            return this.surname;
        }

        setSurname(value) {
            this.surname = String(value).trim();
            return this;
        }

        getCity() {
            return this.city;
        }

        setCity(value) {
            this.city = String(value).trim();
            return this;
        }

        getStreet() {
            return this.street;
        }

        setStreet(value) {
            this.street = String(value).trim();
            return this;
        }

        getHouse() {
            return this.house;
        }

        setHouse(value) {
            this.house = String(value).trim();
            return this;
        }

        getApartment() {
            return this.apartment;
        }

        setApartment(value) {
            this.apartment = String(value).trim();
            return this;
        }
    }

    class VitebskResidentsClass extends ResidentClass {
        constructor(records) {
            super("", "", "", "", "");
            this.region = "Витебская область";
            this.items = [];
            this.setItems(records || []);
        }

        getItems() {
            return this.items.slice();
        }

        setItems(records) {
            this.items = records.map(
                (record) =>
                    new ResidentClass(
                        record.surname,
                        record.city,
                        record.street,
                        record.house,
                        record.apartment
                    )
            );
            return this;
        }

        addFromForm(form) {
            var record = readForm(form);
            if (!record) {
                form.reportValidity();
                return null;
            }
            var resident = new ResidentClass(
                record.surname,
                record.city,
                record.street,
                record.house,
                record.apartment
            );
            this.items.push(resident);
            form.reset();
            return resident;
        }

        renderAll(tbody) {
            fillTable(tbody, this.items);
        }

        findMatches() {
            return findPairs(this.items);
        }

        renderResult(container) {
            drawMatches(container, this.findMatches());
        }
    }


    function mount(root) {
        var variant = root.dataset.residentDemo;
        var form = root.querySelector("[data-resident-form]");
        var tbody = root.querySelector("[data-resident-list]");
        var findButton = root.querySelector("[data-resident-find]");
        var result = root.querySelector("[data-resident-result]");
        if (!form || !tbody || !result) {
            return null;
        }

        var collection =
            variant === "class"
                ? new VitebskResidentsClass(SEED)
                : new VitebskResidentsPrototype(SEED);

        collection.renderAll(tbody);

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var added = collection.addFromForm(form);
            if (added) {
                collection.renderAll(tbody);
                result.innerHTML = "";
                var note = document.createElement("p");
                note.textContent =
                    "Добавлен житель: " + added.getSurname() + " (" + added.getCity() + ").";
                result.appendChild(note);
            }
        });

        if (findButton) {
            findButton.addEventListener("click", function () {
                collection.renderResult(result);
            });
        }

        return collection;
    }

    document.addEventListener("DOMContentLoaded", function () {
        window.realtyResidents = {};
        document.querySelectorAll("[data-resident-demo]").forEach((root) => {
            var collection = mount(root);
            if (collection) {
                window.realtyResidents[root.dataset.residentDemo] = collection;
            }
        });
    });
})();
