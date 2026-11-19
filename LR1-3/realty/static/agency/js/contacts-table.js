(function () {
    "use strict";

    var PER_PAGE = 3;
    var PLACEHOLDER = "/static/agency/img/employee-placeholder.svg";
    var URL_PATTERN = /^https?:\/\/.+\.(?:php|html)$/i;
    var PHONE_ALLOWED = /^[+\d\s()\-]+$/;
    var PHONE_NORMALIZED = /^(?:\+375|80)\d{9}$/;
    var collator = new Intl.Collator("ru", { sensitivity: "base", numeric: true });

    function isValidUrl(value) {
        return URL_PATTERN.test(value.trim());
    }

    function isValidPhone(value) {
        var trimmed = value.trim();
        if (!trimmed || !PHONE_ALLOWED.test(trimmed)) {
            return false;
        }
        return PHONE_NORMALIZED.test(trimmed.replace(/[\s()\-]/g, ""));
    }

    function getCookie(name) {
        var match = document.cookie.match(new RegExp("(^|;\\s*)" + name + "=([^;]*)"));
        return match ? decodeURIComponent(match[2]) : "";
    }

    class ContactsTable {
        constructor(root) {
            this.root = root;
            this.apiUrl = root.dataset.apiUrl;
            this.contacts = [];
            this.query = "";
            this.sortKey = "full_name";
            this.sortDirection = "asc";
            this.page = 1;
            this.perPage = PER_PAGE;
            this.selected = new Set();
            this.activeId = null;
            this.isSaving = false;
            this.touched = new Set();
            this.submitAttempted = false;

            this.body = root.querySelector("[data-contacts-body]");
            this.table = root.querySelector(".contacts-table");
            this.status = root.querySelector("[data-table-status]");
            this.empty = root.querySelector("[data-table-empty]");
            this.range = root.querySelector("[data-table-range]");
            this.pagination = root.querySelector("[data-pagination]");
            this.selectAll = root.querySelector("[data-select-all]");
            this.details = root.querySelector("[data-contact-details]");
            this.detailsContent = root.querySelector("[data-details-content]");
            this.awardOutput = root.querySelector("[data-award-output]");
            this.awardButton = root.querySelector("[data-award]");
            this.addToggle = root.querySelector("[data-add-toggle]");
            this.addPanel = root.querySelector("[data-contact-add]");
            this.form = root.querySelector("[data-contact-form]");
            this.filterForm = root.querySelector("[data-filter-form]");
            this.filterInput = root.querySelector("[data-filter-input]");
            this.filterReset = root.querySelector("[data-filter-reset]");
            this.tablePreloader = root.querySelector("[data-table-preloader]");
            this.submitButton = root.querySelector("[data-submit]");
            this.validationMessage = root.querySelector("[data-validation-message]");

            this.init();
        }

        init() {
            if (!this.apiUrl || !this.body) {
                return;
            }

            this.bindEvents();
            this.load();
        }

        bindEvents() {
            if (this.filterForm) {
                this.filterForm.addEventListener("submit", (event) => {
                    event.preventDefault();
                    this.query = this.filterInput ? this.filterInput.value.trim() : "";
                    this.page = 1;
                    this.render();
                });
            }

            if (this.filterReset) {
                this.filterReset.addEventListener("click", () => {
                    if (this.filterInput) {
                        this.filterInput.value = "";
                    }
                    this.query = "";
                    this.page = 1;
                    this.render();
                });
            }

            this.root.addEventListener("click", (event) => {
                var sortButton = event.target.closest("[data-sort-button]");
                if (sortButton) {
                    this.sortBy(sortButton.dataset.sortButton);
                    return;
                }

                var pageButton = event.target.closest("[data-page]");
                if (pageButton && this.pagination && this.pagination.contains(pageButton)) {
                    var target = parseInt(pageButton.dataset.page, 10);
                    if (Number.isFinite(target)) {
                        this.page = target;
                        this.render();
                    }
                    return;
                }
            });

            if (this.body) {
                this.body.addEventListener("click", (event) => {
                    if (event.target.closest("input, button, a, label")) {
                        return;
                    }
                    var row = event.target.closest("tr[data-id]");
                    if (!row) {
                        return;
                    }
                    this.activeId = parseInt(row.dataset.id, 10);
                    this.renderDetails();
                    this.renderRows();
                });

                this.body.addEventListener("change", (event) => {
                    var checkbox = event.target.closest("[data-select]");
                    if (!checkbox) {
                        return;
                    }
                    var id = parseInt(checkbox.dataset.select, 10);
                    if (checkbox.checked) {
                        this.selected.add(id);
                    } else {
                        this.selected.delete(id);
                    }
                    var row = checkbox.closest("tr");
                    if (row) {
                        row.classList.toggle("is-selected", checkbox.checked);
                    }
                    this.syncSelectAll();
                });
            }

            if (this.selectAll) {
                this.selectAll.addEventListener("change", () => {
                    this.currentPageItems().forEach((contact) => {
                        if (this.selectAll.checked) {
                            this.selected.add(contact.id);
                        } else {
                            this.selected.delete(contact.id);
                        }
                    });
                    this.renderRows();
                    this.syncSelectAll();
                });
            }

            if (this.awardButton) {
                this.awardButton.addEventListener("click", () => this.award());
            }

            if (this.addToggle && this.addPanel) {
                this.addToggle.addEventListener("click", () => {
                    var willOpen = this.addPanel.hidden;
                    this.addPanel.hidden = !willOpen;
                    this.addToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
                    if (willOpen) {
                        var first = this.form ? this.form.querySelector("input") : null;
                        if (first) {
                            first.focus();
                        }
                    }
                });
            }

            if (this.form) {
                this.form.addEventListener("input", (event) => {
                    if (event.target && event.target.name) {
                        this.touched.add(event.target.name);
                    }
                    this.validateForm();
                });
                this.form.addEventListener("change", (event) => {
                    if (event.target && event.target.name) {
                        this.touched.add(event.target.name);
                    }
                    this.validateForm();
                });
                this.form.addEventListener("submit", (event) => {
                    event.preventDefault();
                    this.submit();
                });
                this.form.addEventListener("reset", () => {
                    window.setTimeout(() => {
                        this.touched.clear();
                        this.submitAttempted = false;
                        this.clearFieldErrors();
                        this.validateForm();
                        if (this.validationMessage) {
                            this.validationMessage.textContent = "";
                            this.validationMessage.classList.remove("is-success");
                        }
                    }, 0);
                });
            }
        }

        setStatus(message, type) {
            if (!this.status) {
                return;
            }
            this.status.textContent = message || "";
            this.status.classList.toggle("is-error", type === "error");
            this.status.classList.toggle("is-success", type === "success");
        }

        setLoading(active) {
            if (this.tablePreloader) {
                this.tablePreloader.hidden = !active;
            }
            if (!window.RealtyUI) {
                return;
            }
            if (active) {
                window.RealtyUI.showPreloader();
            } else {
                window.RealtyUI.hidePreloader();
            }
        }

        async load() {
            this.setLoading(true);
            this.setStatus("Загружаем контакты с сервера…");
            try {
                var response = await fetch(this.apiUrl, {
                    headers: { Accept: "application/json" },
                    credentials: "same-origin"
                });
                if (!response.ok) {
                    throw new Error("Сервер вернул статус " + response.status);
                }
                var payload = await response.json();
                this.contacts = Array.isArray(payload.results) ? payload.results : [];
                this.setStatus("Загружено записей: " + this.contacts.length, "success");
                this.render();
            } catch (error) {
                this.setStatus("Не удалось загрузить контакты: " + error.message, "error");
                this.contacts = [];
                this.render();
            } finally {
                this.setLoading(false);
            }
        }

        filteredContacts() {
            var query = this.query.toLowerCase();
            var items = this.contacts.filter((contact) => {
                if (!query) {
                    return true;
                }
                return ["full_name", "description", "phone", "email"].some((key) =>
                    String(contact[key] || "").toLowerCase().includes(query)
                );
            });

            var key = this.sortKey;
            var direction = this.sortDirection === "desc" ? -1 : 1;
            return items.sort((a, b) => {
                var left = String(a[key] || "");
                var right = String(b[key] || "");
                if (key === "full_name") {
                    return collator.compare(left, right) * direction;
                }
                return collator.compare(left, right) * direction;
            });
        }

        sortBy(key) {
            if (!key) {
                return;
            }
            if (this.sortKey === key) {
                this.sortDirection = this.sortDirection === "asc" ? "desc" : "asc";
            } else {
                this.sortKey = key;
                this.sortDirection = "asc";
            }
            this.page = 1;
            this.render();
        }

        currentPageItems() {
            var start = (this.page - 1) * this.perPage;
            return this.filteredContacts().slice(start, start + this.perPage);
        }

        render() {
            var items = this.filteredContacts();
            var totalPages = Math.max(1, Math.ceil(items.length / this.perPage));
            this.page = Math.min(totalPages, Math.max(1, this.page));

            this.renderRows();
            this.renderPagination(totalPages, items.length);
            this.renderDetails();
            this.updateSortIndicators();
            this.syncSelectAll();

            if (this.empty) {
                this.empty.hidden = items.length !== 0;
            }
            if (this.range) {
                if (items.length === 0) {
                    this.range.textContent = "Нет записей для отображения.";
                } else {
                    var start = (this.page - 1) * this.perPage + 1;
                    var end = Math.min(items.length, this.page * this.perPage);
                    this.range.textContent =
                        "Показаны записи " + start + "–" + end + " из " + items.length +
                        " (страница " + this.page + " из " + totalPages + ", не более " +
                        this.perPage + " на странице).";
                }
            }
        }

        renderRows() {
            if (!this.body) {
                return;
            }
            this.body.innerHTML = "";
            var items = this.currentPageItems();

            items.forEach((contact) => {
                var row = document.createElement("tr");
                row.dataset.id = String(contact.id);
                if (this.selected.has(contact.id)) {
                    row.classList.add("is-selected");
                }
                if (this.activeId === contact.id) {
                    row.classList.add("is-active");
                }

                var checkCell = document.createElement("td");
                checkCell.className = "col-check";
                var checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.dataset.select = String(contact.id);
                checkbox.checked = this.selected.has(contact.id);
                checkbox.setAttribute("aria-label", "Выбрать " + contact.full_name);
                checkCell.appendChild(checkbox);
                row.appendChild(checkCell);

                var nameCell = document.createElement("td");
                var name = document.createElement("strong");
                name.textContent = contact.full_name || "—";
                nameCell.appendChild(name);
                row.appendChild(nameCell);

                var photoCell = document.createElement("td");
                photoCell.className = "col-photo";
                var img = document.createElement("img");
                img.className = "contact-avatar";
                img.src = contact.photo || PLACEHOLDER;
                img.alt = "Фото " + (contact.full_name || "сотрудника");
                img.width = 46;
                img.height = 46;
                img.loading = "lazy";
                img.addEventListener("error", function onError() {
                    img.removeEventListener("error", onError);
                    img.src = PLACEHOLDER;
                });
                photoCell.appendChild(img);
                row.appendChild(photoCell);

                var descriptionCell = document.createElement("td");
                descriptionCell.textContent = contact.description || "—";
                row.appendChild(descriptionCell);

                var phoneCell = document.createElement("td");
                phoneCell.className = "contact-phone";
                phoneCell.textContent = contact.phone || "—";
                row.appendChild(phoneCell);

                var emailCell = document.createElement("td");
                emailCell.textContent = contact.email || "—";
                row.appendChild(emailCell);

                this.body.appendChild(row);
            });
        }

        renderPagination(totalPages, totalItems) {
            if (!this.pagination) {
                return;
            }
            this.pagination.innerHTML = "";
            if (totalItems === 0) {
                return;
            }

            var list = document.createElement("ul");
            var nav = document.createElement("nav");
            nav.setAttribute("aria-label", "Страницы таблицы контактов");

            var prevItem = document.createElement("li");
            var prev = document.createElement("button");
            prev.type = "button";
            prev.textContent = "Назад";
            prev.dataset.page = String(this.page - 1);
            prev.disabled = this.page <= 1;
            prevItem.appendChild(prev);
            list.appendChild(prevItem);

            for (var pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
                var item = document.createElement("li");
                var button = document.createElement("button");
                button.type = "button";
                button.textContent = String(pageNumber);
                button.dataset.page = String(pageNumber);
                if (pageNumber === this.page) {
                    button.setAttribute("aria-current", "page");
                }
                item.appendChild(button);
                list.appendChild(item);
            }

            var nextItem = document.createElement("li");
            var next = document.createElement("button");
            next.type = "button";
            next.textContent = "Вперёд";
            next.dataset.page = String(this.page + 1);
            next.disabled = this.page >= totalPages;
            nextItem.appendChild(next);
            list.appendChild(nextItem);

            nav.appendChild(list);
            this.pagination.appendChild(nav);
        }

        updateSortIndicators() {
            if (!this.table) {
                return;
            }
            this.table.querySelectorAll("th[data-sort]").forEach((th) => {
                if (th.dataset.sort === this.sortKey) {
                    th.setAttribute(
                        "aria-sort",
                        this.sortDirection === "asc" ? "ascending" : "descending"
                    );
                } else {
                    th.removeAttribute("aria-sort");
                }
            });
        }

        syncSelectAll() {
            if (!this.selectAll) {
                return;
            }
            var items = this.currentPageItems();
            var selectedOnPage = items.filter((contact) => this.selected.has(contact.id)).length;
            this.selectAll.checked = items.length > 0 && selectedOnPage === items.length;
            this.selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < items.length;
        }

        renderDetails() {
            if (!this.details || !this.detailsContent) {
                return;
            }
            if (this.activeId === null) {
                this.details.hidden = true;
                this.detailsContent.innerHTML = "";
                return;
            }

            var contact = this.contacts.find((item) => item.id === this.activeId);
            if (!contact) {
                this.details.hidden = true;
                return;
            }

            this.detailsContent.innerHTML = "";
            var layout = document.createElement("div");
            layout.className = "contact-details__inner";

            var img = document.createElement("img");
            img.className = "contact-details__photo";
            img.src = contact.photo || PLACEHOLDER;
            img.alt = "Фото " + contact.full_name;
            img.width = 90;
            img.height = 90;
            layout.appendChild(img);

            var list = document.createElement("dl");
            list.className = "contact-details__grid";
            [
                ["ФИО", contact.full_name],
                ["Описание работ", contact.description],
                ["Телефон", contact.phone],
                ["Почта", contact.email],
                ["Фото (URL)", contact.photo_url || "локальный файл"],
                ["ID записи", contact.id]
            ].forEach(([label, value]) => {
                var dt = document.createElement("dt");
                dt.textContent = label;
                var dd = document.createElement("dd");
                dd.textContent = value === null || value === undefined ? "—" : String(value);
                list.appendChild(dt);
                list.appendChild(dd);
            });
            layout.appendChild(list);
            this.detailsContent.appendChild(layout);

            var close = document.createElement("button");
            close.type = "button";
            close.className = "button-secondary";
            close.textContent = "Закрыть подробности";
            close.addEventListener("click", () => {
                this.activeId = null;
                this.renderDetails();
                this.renderRows();
            });
            this.detailsContent.appendChild(close);

            this.details.hidden = false;
        }

        award() {
            if (!this.awardOutput) {
                return;
            }
            if (this.selected.size === 0) {
                this.setStatus("Сначала отметьте сотрудников чекбоксами в таблице.", "error");
                this.awardOutput.hidden = true;
                return;
            }

            var selectedContacts = this.contacts.filter((contact) =>
                this.selected.has(contact.id)
            );
            this.awardOutput.innerHTML = "";

            var title = document.createElement("h3");
            title.textContent = "Премирование";
            this.awardOutput.appendChild(title);

            var text = document.createElement("p");
            text.textContent =
                "Премия назначена (" + selectedContacts.length + " чел.):";
            this.awardOutput.appendChild(text);

            var list = document.createElement("ul");
            selectedContacts.forEach((contact) => {
                var item = document.createElement("li");
                item.textContent = contact.full_name + " — " + contact.description;
                list.appendChild(item);
            });
            this.awardOutput.appendChild(list);

            this.awardOutput.hidden = false;
            this.setStatus("Премия назначена: " + selectedContacts.length + " сотрудник(ов).", "success");
        }

        readField(name) {
            if (!this.form) {
                return null;
            }
            return this.form.elements.namedItem(name);
        }

        setFieldError(name, message) {
            var field = this.readField(name);
            if (!field) {
                return;
            }
            var error = this.form.querySelector('[data-error-for="' + name + '"]');
            field.classList.toggle("is-invalid", Boolean(message));
            field.classList.toggle("is-valid", !message && Boolean(field.value.trim()));
            field.setAttribute("aria-invalid", message ? "true" : "false");
            if (error) {
                error.textContent = message || "";
            }
        }

        clearFieldErrors() {
            if (!this.form) {
                return;
            }
            this.form.querySelectorAll("[data-error-for]").forEach((node) => {
                node.textContent = "";
            });
            this.form.querySelectorAll("input, textarea").forEach((field) => {
                field.classList.remove("is-invalid", "is-valid");
                field.removeAttribute("aria-invalid");
            });
        }

        validateForm() {
            if (!this.form) {
                return false;
            }
            var name = this.readField("full_name");
            var photo = this.readField("photo_url");
            var description = this.readField("description");
            var phone = this.readField("phone");
            var email = this.readField("email");

            var values = {
                full_name: name ? name.value.trim() : "",
                photo_url: photo ? photo.value.trim() : "",
                description: description ? description.value.trim() : "",
                phone: phone ? phone.value.trim() : "",
                email: email ? email.value.trim() : ""
            };

            var errors = {};
            if (!values.full_name) {
                errors.full_name = "Укажите ФИО.";
            }
            if (!values.photo_url) {
                errors.photo_url = "Укажите URL фотографии.";
            } else if (!isValidUrl(values.photo_url)) {
                errors.photo_url = "URL должен начинаться с http:// или https:// и заканчиваться на .php или .html.";
            }
            if (!values.description) {
                errors.description = "Укажите описание работ.";
            }
            if (!values.phone) {
                errors.phone = "Укажите телефон.";
            } else if (!isValidPhone(values.phone)) {
                errors.phone = "Телефон должен начинаться с +375 или 8 и содержать 9 цифр после кода.";
            }
            if (!values.email) {
                errors.email = "Укажите почту.";
            } else if (email && !email.checkValidity()) {
                errors.email = "Укажите корректный адрес почты.";
            }

            Object.keys(values).forEach((key) => {
                var showError = this.submitAttempted || this.touched.has(key);
                this.setFieldError(key, showError ? errors[key] : "");
            });

            var valid = Object.keys(errors).length === 0;
            if (this.submitButton) {
                this.submitButton.disabled = !valid || this.isSaving;
            }
            return valid;
        }

        collectPayload() {
            var payload = {};
            ["full_name", "photo_url", "description", "phone", "email"].forEach((name) => {
                var field = this.readField(name);
                payload[name] = field ? field.value.trim() : "";
            });
            return payload;
        }

        async submit() {
            this.submitAttempted = true;
            if (!this.form || this.isSaving || !this.validateForm()) {
                return;
            }

            var csrfInput = this.form.querySelector('[name="csrfmiddlewaretoken"]');
            var csrfToken = csrfInput ? csrfInput.value : getCookie("csrftoken");

            this.isSaving = true;
            if (this.submitButton) {
                this.submitButton.disabled = true;
            }
            if (this.validationMessage) {
                this.validationMessage.textContent = "Сохраняем запись…";
                this.validationMessage.classList.remove("is-success");
            }
            this.setLoading(true);
            this.setStatus("Добавляем сотрудника…");

            try {
                var response = await fetch(this.apiUrl, {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                        "X-CSRFToken": csrfToken
                    },
                    body: JSON.stringify(this.collectPayload())
                });

                var data = await response.json().catch(() => ({}));

                if (response.status === 201) {
                    this.contacts.push(data);
                    this.query = "";
                    if (this.filterInput) {
                        this.filterInput.value = "";
                    }
                    this.activeId = data.id;
                    this.form.reset();
                    this.clearFieldErrors();
                    this.page = Math.max(1, Math.ceil(this.filteredContacts().length / this.perPage));
                    this.render();
                    this.setStatus("Сотрудник «" + data.full_name + "» добавлен в таблицу.", "success");
                    if (this.validationMessage) {
                        this.validationMessage.textContent = "Запись успешно добавлена.";
                        this.validationMessage.classList.add("is-success");
                    }
                    if (window.RealtyUI) {
                        window.RealtyUI.notify("Контакт добавлен.", "success");
                    }
                } else {
                    var errors = data.errors || {};
                    Object.keys(errors).forEach((key) => {
                        var message = Array.isArray(errors[key]) ? errors[key].join(" ") : errors[key];
                        if (this.readField(key)) {
                            this.setFieldError(key, message);
                        }
                    });
                    var summary = Object.values(errors)
                        .map((value) => (Array.isArray(value) ? value.join(" ") : value))
                        .join(" ");
                    if (this.validationMessage) {
                        this.validationMessage.textContent =
                            summary || "Не удалось добавить запись. Проверьте поля.";
                        this.validationMessage.classList.remove("is-success");
                    }
                    this.setStatus("Сервер отклонил запись: проверьте поля формы.", "error");
                }
            } catch (error) {
                if (this.validationMessage) {
                    this.validationMessage.textContent = "Ошибка сети: " + error.message;
                    this.validationMessage.classList.remove("is-success");
                }
                this.setStatus("Ошибка сети при сохранении.", "error");
            } finally {
                this.isSaving = false;
                this.setLoading(false);
                this.validateForm();
            }
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        var root = document.querySelector("[data-contact-table]");
        if (root) {
            window.realtyContactsTable = new ContactsTable(root);
        }
    });
})();
