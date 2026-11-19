(function () {
    "use strict";

    var STORAGE_KEY = "realty.radio.builder";
    var DEFAULT_GROUP = "group1";

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    class RadioBuilder {
        constructor(root) {
            this.toggle = root.querySelector("[data-builder-toggle]");
            this.panel = root.querySelector("[data-builder-panel]");
            this.addButton = root.querySelector("[data-builder-add]");
            this.deleteButton = root.querySelector("[data-builder-delete-selected]");
            this.cards = root.querySelector("[data-builder-cards]");
            this.empty = root.querySelector("[data-builder-empty]");
            this.preview = root.querySelector("[data-radio-preview]");
            this.code = root.querySelector("[data-builder-code]");
            this.status = root.querySelector("[data-builder-status]");

            this.items = [];
            this.nextId = 1;
            this.enabled = false;
            this.selected = new Set();

            if (!this.toggle || !this.panel || !this.cards) {
                return;
            }

            this.load();
            this.bindEvents();
            this.renderAll();
        }

        load() {
            try {
                var raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) {
                    return;
                }
                var data = JSON.parse(raw);
                if (!data || typeof data !== "object") {
                    return;
                }
                this.enabled = Boolean(data.enabled);
                if (Array.isArray(data.items)) {
                    this.items = data.items
                        .filter((item) => item && typeof item === "object")
                        .map((item) => ({
                            id: Number(item.id) || this.nextId++,
                            name: typeof item.name === "string" ? item.name : DEFAULT_GROUP,
                            value: typeof item.value === "string" ? item.value : "",
                            checked: Boolean(item.checked),
                            disabled: Boolean(item.disabled)
                        }));
                    this.nextId = Math.max(1, ...this.items.map((item) => item.id)) + 1;
                }
            } catch (error) {
                this.items = [];
            }
        }

        persist() {
            try {
                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify({ enabled: this.enabled, items: this.items })
                );
            } catch (error) {}
        }

        bindEvents() {
            this.toggle.addEventListener("change", () => {
                this.enabled = this.toggle.checked;
                this.panel.hidden = !this.enabled;
                if (this.enabled && this.items.length === 0) {
                    this.addItem();
                }
                this.persist();
                this.updateStatus();
            });

            if (this.addButton) {
                this.addButton.addEventListener("click", () => this.addItem());
            }

            if (this.deleteButton) {
                this.deleteButton.addEventListener("click", () => this.deleteSelected());
            }

            if (this.preview) {
                this.preview.addEventListener("change", (event) => {
                    var radio = event.target.closest('input[type="radio"]');
                    if (!radio) {
                        return;
                    }
                    var groupName = radio.dataset.group || "";
                    var selectedId = Number(radio.dataset.id);
                    this.items.forEach((item) => {
                        if ((item.name || "") === groupName) {
                            item.checked = item.id === selectedId;
                        }
                    });
                    this.persist();
                    this.syncCardCheckboxes();
                    this.renderCode();
                });
            }
        }

        addItem() {
            var last = this.items[this.items.length - 1];
            var id = this.nextId++;
            var item = {
                id: id,
                name: last ? last.name : DEFAULT_GROUP,
                value: "value" + id,
                checked: false,
                disabled: false
            };
            this.items.push(item);
            this.persist();
            this.renderAll();
            if (this.addButton) {
                this.addButton.focus();
            }
        }

        deleteSelected() {
            if (this.selected.size === 0) {
                return;
            }
            var removed = this.selected.size;
            this.items = this.items.filter((item) => !this.selected.has(item.id));
            this.selected.clear();
            this.persist();
            this.renderAll();
            this.setStatus("Удалено элементов: " + removed + ".");
        }

        groups() {
            var map = new Map();
            this.items.forEach((item) => {
                var key = item.name.trim() || "(без имени)";
                if (!map.has(key)) {
                    map.set(key, []);
                }
                map.get(key).push(item);
            });
            return map;
        }

        renderAll() {
            this.toggle.checked = this.enabled;
            this.panel.hidden = !this.enabled;
            this.renderCards();
            this.renderPreview();
            this.renderCode();
            this.updateStatus();
        }

        renderCards() {
            this.cards.innerHTML = "";
            this.selected.clear();

            if (this.items.length === 0) {
                if (this.empty) {
                    this.empty.hidden = false;
                }
                this.updateDeleteButton();
                return;
            }
            if (this.empty) {
                this.empty.hidden = true;
            }

            this.items.forEach((item, index) => {
                var card = document.createElement("article");
                card.className = "builder-card";
                card.dataset.cardId = String(item.id);

                var head = document.createElement("div");
                head.className = "builder-card__head";

                var title = document.createElement("h4");
                title.className = "builder-card__title";
                title.textContent = "Радиокнопка #" + (index + 1) + " (id " + item.id + ")";
                head.appendChild(title);

                var selectLabel = document.createElement("label");
                selectLabel.className = "builder-card__select";
                var selectBox = document.createElement("input");
                selectBox.type = "checkbox";
                selectBox.dataset.builderSelect = String(item.id);
                selectBox.setAttribute("aria-label", "Отметить радиокнопку " + (index + 1));
                selectBox.addEventListener("change", () => {
                    if (selectBox.checked) {
                        this.selected.add(item.id);
                    } else {
                        this.selected.delete(item.id);
                    }
                    this.updateDeleteButton();
                });
                selectLabel.appendChild(selectBox);
                selectLabel.appendChild(document.createTextNode("Выбрать"));
                head.appendChild(selectLabel);

                var remove = document.createElement("button");
                remove.type = "button";
                remove.className = "button-secondary";
                remove.textContent = "Удалить";
                remove.addEventListener("click", () => {
                    this.items = this.items.filter((entry) => entry.id !== item.id);
                    this.selected.delete(item.id);
                    this.persist();
                    this.renderAll();
                    this.setStatus("Элемент удалён.");
                });
                head.appendChild(remove);
                card.appendChild(head);

                var fields = document.createElement("div");
                fields.className = "builder-card__fields";

                fields.appendChild(
                    this.buildTextField(item, "name", "Атрибут name", "group1")
                );
                fields.appendChild(
                    this.buildTextField(item, "value", "Атрибут value", "value1")
                );

                var flags = document.createElement("div");
                flags.className = "builder-card__flags";
                flags.appendChild(
                    this.buildCheckboxField(item, "checked", "checked (выбрана)")
                );
                flags.appendChild(
                    this.buildCheckboxField(item, "disabled", "disabled (недоступна)")
                );
                card.appendChild(fields);
                card.appendChild(flags);

                this.cards.appendChild(card);
            });

            this.updateDeleteButton();
        }

        buildTextField(item, key, labelText, placeholder) {
            var wrapper = document.createElement("div");
            wrapper.className = "builder-field";
            var label = document.createElement("label");
            var inputId = "builder-" + key + "-" + item.id;
            label.setAttribute("for", inputId);
            label.textContent = labelText;
            var input = document.createElement("input");
            input.type = "text";
            input.id = inputId;
            input.value = item[key];
            input.placeholder = placeholder;
            input.autocomplete = "off";
            input.addEventListener("input", () => {
                item[key] = input.value;
                this.persist();
                this.renderPreview();
                this.renderCode();
                this.updateStatus();
            });
            wrapper.appendChild(label);
            wrapper.appendChild(input);
            return wrapper;
        }

        buildCheckboxField(item, key, labelText) {
            var label = document.createElement("label");
            var input = document.createElement("input");
            input.type = "checkbox";
            input.dataset.flagFor = key;
            input.dataset.flagId = String(item.id);
            input.checked = item[key];
            input.addEventListener("change", () => {
                item[key] = input.checked;
                this.persist();
                this.renderPreview();
                this.renderCode();
                this.syncCardCheckboxes();
            });
            label.appendChild(input);
            label.appendChild(document.createTextNode(labelText));
            return label;
        }

        syncCardCheckboxes() {
            if (!this.cards) {
                return;
            }
            this.cards.querySelectorAll("[data-flag-for]").forEach((input) => {
                var item = this.items.find((entry) => entry.id === Number(input.dataset.flagId));
                if (item) {
                    input.checked = Boolean(item[input.dataset.flagFor]);
                }
            });
        }

        updateDeleteButton() {
            if (this.deleteButton) {
                this.deleteButton.disabled = this.selected.size === 0;
                this.deleteButton.textContent =
                    this.selected.size > 0
                        ? "Удалить отмеченные (" + this.selected.size + ")"
                        : "Удалить отмеченные";
            }
        }

        renderPreview() {
            if (!this.preview) {
                return;
            }
            this.preview.innerHTML = "";

            if (this.items.length === 0) {
                var empty = document.createElement("p");
                empty.className = "builder-empty";
                empty.textContent = "Добавьте радиокнопки, чтобы увидеть предпросмотр.";
                this.preview.appendChild(empty);
                return;
            }

            var groups = this.groups();
            groups.forEach((groupItems, groupName) => {
                var group = document.createElement("div");
                group.className = "radio-preview-group";

                var title = document.createElement("p");
                title.className = "radio-preview-group__title";
                title.textContent = "Группа name=\"" + groupName + "\" · " + groupItems.length + " шт.";
                group.appendChild(title);

                groupItems.forEach((item) => {
                    var label = document.createElement("label");
                    label.className = "radio-preview-option";

                    var radio = document.createElement("input");
                    radio.type = "radio";
                    radio.dataset.id = String(item.id);
                    radio.dataset.group = item.name || "";
                    if (item.name) {
                        radio.name = "preview-" + item.name;
                    } else {
                        radio.name = "preview-unname";
                    }
                    radio.value = item.value;
                    radio.checked = item.checked;
                    radio.disabled = item.disabled;

                    var text = document.createElement("span");
                    text.textContent = (item.value || "(без value)") +
                        (item.disabled ? " · disabled" : "");

                    label.appendChild(radio);
                    label.appendChild(text);
                    group.appendChild(label);
                });

                this.preview.appendChild(group);
            });
        }

        renderCode() {
            if (!this.code) {
                return;
            }
            if (this.items.length === 0) {
                this.code.textContent = "<!-- Радиокнопки ещё не созданы. -->";
                return;
            }

            var lines = [];
            this.groups().forEach((groupItems, groupName) => {
                lines.push("<!-- Группа: " + groupName + " -->");
                groupItems.forEach((item) => {
                    var attributes = ['type="radio"'];
                    if (item.name) {
                        attributes.push('name="' + escapeHtml(item.name) + '"');
                    }
                    attributes.push('value="' + escapeHtml(item.value) + '"');
                    if (item.checked) {
                        attributes.push("checked");
                    }
                    if (item.disabled) {
                        attributes.push("disabled");
                    }
                    lines.push("<input " + attributes.join(" ") + ">");
                });
                lines.push("");
            });
            this.code.textContent = lines.join("\n").trim();
        }

        setStatus(message) {
            if (this.status) {
                this.status.textContent = message || "";
            }
        }

        updateStatus() {
            if (!this.status) {
                return;
            }
            var groupCount = this.groups().size;
            this.status.textContent =
                "Создано радиокнопок: " + this.items.length +
                ", групп: " + groupCount +
                ". Все изменения сохраняются автоматически.";
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        var root = document.querySelector(".radio-builder-page");
        if (root) {
            window.realtyRadioBuilder = new RadioBuilder(root);
        }
    });
})();
