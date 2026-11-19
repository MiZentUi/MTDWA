(function () {
    "use strict";

    var output = document.querySelector("[data-demo-output]");
    var status = document.querySelector("[data-demo-status]");
    var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-demo-run]"));
    var clearButton = document.querySelector("[data-demo-clear]");

    if (!output) {
        return;
    }

    var categories = [
        { id: "types", title: "7. Типы, литералы и преобразования" },
        { id: "dom", title: "8. BOM, DOM и работа с элементами" },
        { id: "statements", title: "9. Инструкции, циклы и исключения" },
        { id: "arrays", title: "10. Массивы" },
        { id: "objects", title: "11. Объекты, прототипы и классы" },
        { id: "collections", title: "11c. Map, Set и буферные массивы" },
        { id: "async", title: "11c. Асинхронность, Promise и XHR" }
    ];

    var demos = [];
    var runId = 0;
    var busy = false;

    function demo(category, title, code, run, controls) {
        demos.push({
            category: category,
            title: title,
            code: code,
            run: run,
            controls: controls || null
        });
    }

    function categoryTitle(id) {
        for (var index = 0; index < categories.length; index += 1) {
            if (categories[index].id === id) {
                return categories[index].title;
            }
        }
        return id;
    }

    function plural(count, one, few, many) {
        var mod10 = count % 10;
        var mod100 = count % 100;
        if (mod10 === 1 && mod100 !== 11) {
            return one;
        }
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
            return few;
        }
        return many;
    }

    function fmt(value, depth) {
        depth = depth || 0;

        if (value === null) {
            return "null";
        }
        if (value === undefined) {
            return "undefined";
        }

        var type = typeof value;

        if (type === "string") {
            return JSON.stringify(value);
        }
        if (type === "number") {
            return Object.is(value, -0) ? "-0" : String(value);
        }
        if (type === "boolean" || type === "bigint") {
            return String(value);
        }
        if (type === "symbol") {
            return value.toString();
        }
        if (type === "function") {
            return "[function " + (value.name || "anonymous") + "]";
        }
        if (type === "promise") {
            return "Promise {<pending>}";
        }
        if (value instanceof Error) {
            return value.name + ": " + value.message;
        }
        if (typeof Date !== "undefined" && value instanceof Date) {
            return value.toISOString();
        }
        if (typeof RegExp !== "undefined" && value instanceof RegExp) {
            return String(value);
        }
        if (typeof ArrayBuffer !== "undefined" && value instanceof ArrayBuffer) {
            return "ArrayBuffer(" + value.byteLength + ")";
        }
        if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(value)) {
            return value.constructor.name + "[" + Array.prototype.join.call(value, ", ") + "]";
        }
        if (typeof Map !== "undefined" && value instanceof Map) {
            var mapParts = [];
            value.forEach(function (mapValue, mapKey) {
                mapParts.push(fmt(mapKey, depth + 1) + " => " + fmt(mapValue, depth + 1));
            });
            return "Map(" + value.size + ") {" + mapParts.join(", ") + "}";
        }
        if (typeof Set !== "undefined" && value instanceof Set) {
            var setParts = [];
            value.forEach(function (setValue) {
                setParts.push(fmt(setValue, depth + 1));
            });
            return "Set(" + value.size + ") {" + setParts.join(", ") + "}";
        }
        if (typeof Node !== "undefined" && value instanceof Node) {
            if (value.nodeType === 3) {
                return "#text " + JSON.stringify(value.data);
            }
            if (value.nodeType === 8) {
                return "#comment " + JSON.stringify(value.data);
            }
            var id = value.id ? ' id="' + value.id + '"' : "";
            return "<" + String(value.nodeName).toLowerCase() + id + ">";
        }
        if (
            value &&
            typeof value.length === "number" &&
            typeof value.item === "function"
        ) {
            return value.constructor.name + "(" + value.length + ")";
        }
        if (depth > 3) {
            return Array.isArray(value) ? "[…]" : "{…}";
        }
        if (Array.isArray(value)) {
            var parts = [];
            for (var index = 0; index < value.length; index += 1) {
                parts.push(index in value ? fmt(value[index], depth + 1) : "<empty>");
            }
            return "[" + parts.join(", ") + "]";
        }
        if (type === "object") {
            var keys = Object.keys(value);
            var objectParts = keys.map(function (key) {
                return JSON.stringify(key) + ": " + fmt(value[key], depth + 1);
            });
            return "{" + objectParts.join(", ") + "}";
        }

        return String(value);
    }

    function pairs(items) {
        return items
            .map(function (item) {
                return item[0] + " → " + fmt(item[1]);
            })
            .join("\n");
    }

    function wait(ms, value) {
        return new Promise(function (resolve) {
            window.setTimeout(function () {
                resolve(value);
            }, ms);
        });
    }

    function sandbox() {
        return document.querySelector("[data-demo-sandbox]");
    }

    function resetSandbox() {
        var box = sandbox();
        if (!box) {
            return;
        }
        Array.prototype.slice.call(box.querySelectorAll("[data-demo-added]")).forEach(function (node) {
            node.remove();
        });
        var styleBox = document.getElementById("exam-style");
        if (styleBox) {
            styleBox.style.cssText = "";
        }
        var attr = document.getElementById("exam-attr");
        if (attr) {
            attr.removeAttribute("data-test");
            attr.classList.remove("exam-mark");
        }
        var text = document.getElementById("exam-text");
        if (text) {
            text.innerHTML = "Текст <b>жирный</b>";
        }
    }

    // 7. Типы, литералы и преобразования

    demo(
        "types",
        "typeof: базовые типы",
        `typeof undefined; // "undefined"
typeof 0;         // "number"
typeof true;      // "boolean"
typeof "foo";     // "string"
typeof {};        // "object"
typeof null;      // "object" (ошибка языка)
typeof function(){}; // "function"`,
        function () {
            return pairs([
                ["typeof undefined", typeof undefined],
                ["typeof 0", typeof 0],
                ["typeof true", typeof true],
                ["typeof \"foo\"", typeof "foo"],
                ["typeof {}", typeof {}],
                ["typeof null", typeof null],
                ["typeof function(){}", typeof function () {}]
            ]);
        }
    );

    demo(
        "types",
        "Числовые литералы и точность",
        `0x123abc;   // шестнадцатеричный
0b1010;     // двоичный
0o123;      // восьмеричный
1 / 0;      // Infinity
"нечисло" * 2; // NaN
9007199254740992;
9007199254740993;`,
        function () {
            return pairs([
                ["0x123abc", 0x123abc],
                ["0b1010", 0b1010],
                ["0o123", 0o123],
                ["1 / 0", 1 / 0],
                ["\"нечисло\" * 2", "нечисло" * 2],
                ["9007199254740992", 9007199254740992],
                ["9007199254740993", 9007199254740993],
                ["9007199254740992 === 9007199254740993", 9007199254740992 === 9007199254740993]
            ]);
        }
    );

    demo(
        "types",
        "Строковые литералы и escape-последовательности",
        String.raw`var quote = "He read \"The Cremation of Sam McGee\".";
var home = "c:\\temp";
var poem = "Roses are red,\nViolets are blue.";
var copyright = "\u00A9";`,
        function () {
            var quote = 'He read "The Cremation of Sam McGee".';
            var home = "c:\\temp";
            var poem = "Roses are red,\nViolets are blue.";
            var copyright = "\u00A9";

            return [
                "quote → " + fmt(quote),
                "home → " + fmt(home),
                "poem → " + fmt(poem),
                "по строкам → " + poem.split("\n").join(" / "),
                "copyright → " + copyright
            ].join("\n");
        }
    );

    demo(
        "types",
        "Регулярные выражения: замена по группам",
        `var re = /(\\w+)\\s(\\w+)/;
"John Smith".replace(re, "$2, $1");

var reRu = /([а-яё]+)\\s([а-яё]+)/i;
"Джон Смит".replace(reRu, "$2, $1");`,
        function () {
            var re = /(\w+)\s(\w+)/;
            var reRu = /([а-яё]+)\s([а-яё]+)/i;

            return [
                "John Smith → " + fmt("John Smith".replace(re, "$2, $1")),
                "Джон Смит → " + fmt("Джон Смит".replace(reRu, "$2, $1"))
            ].join("\n");
        }
    );

    demo(
        "types",
        "Литералы массивов и объектов",
        `var car = { manyCars: { a: "Saab", b: "Jeep" }, 7: "Mazda" };
car.manyCars.b;  // "Jeep"
car[7];          // "Mazda"

var unusual = { "": "An empty string", "!": "Bang!" };
unusual[""];     // "An empty string"

var sparse = [1, , , 4, 5];
sparse.length;   // 5
1 in sparse;     // false`,
        function () {
            var car = { manyCars: { a: "Saab", b: "Jeep" }, 7: "Mazda" };
            var unusual = { "": "An empty string", "!": "Bang!" };
            var sparse = [1, , , 4, 5];

            return [
                "car.manyCars.b → " + fmt(car.manyCars.b),
                "car[7] → " + fmt(car[7]),
                "unusual[\"\"] → " + fmt(unusual[""]),
                "unusual[\"!\"] → " + fmt(unusual["!"]),
                "sparse → " + fmt(sparse),
                "sparse.length → " + fmt(sparse.length),
                "1 in sparse → " + fmt(1 in sparse),
                "2 in sparse → " + fmt(2 in sparse)
            ].join("\n");
        }
    );

    demo(
        "types",
        "Явное строковое преобразование",
        `String(null);        // "null"
String(undefined);   // "undefined"
true + "test";       // "truetest"
"123" + undefined;   // "123undefined"
(255).toString(16);  // "ff"
(4).toString(2);     // "100"`,
        function () {
            return pairs([
                ["String(null)", String(null)],
                ["String(undefined)", String(undefined)],
                ["true + \"test\"", true + "test"],
                ["\"123\" + undefined", "123" + undefined],
                ["(255).toString(16)", (255).toString(16)],
                ["(4).toString(2)", (4).toString(2)],
                ["(8).toString(8)", (8).toString(8)]
            ]);
        }
    );

    demo(
        "types",
        "Числовое преобразование",
        `+"1.1" + +"1.1";       // 2.2
Number("123");          // 123
parseInt("11000", 2);   // 24
Number("   \\n 123 ");  // 123
+"\\n0";                // 0
+true;                  // 1
+false;                 // 0`,
        function () {
            return pairs([
                ["+\"1.1\" + +\"1.1\"", +"1.1" + +"1.1"],
                ["Number(\"123\")", Number("123")],
                ["parseInt(\"11000\", 2)", parseInt("11000", 2)],
                ["Number(\"   \\n 123 \")", Number("   \n 123 ")],
                ["+\"\\n0\"", +"\n0"],
                ["+true", +true],
                ["+false", +false]
            ]);
        }
    );

    demo(
        "types",
        "Логическое преобразование",
        `!!"0";        // true
!!" ";        // true
Boolean(0);    // false
Boolean("");   // false
Boolean([]);   // true
Boolean({});   // true`,
        function () {
            return pairs([
                ["!!\"0\"", !!"0"],
                ["!!\" \"", !!" "],
                ["Boolean(0)", Boolean(0)],
                ["Boolean(\"\")", Boolean("")],
                ["Boolean([])", Boolean([])],
                ["Boolean({})", Boolean({})]
            ]);
        }
    );

    demo(
        "types",
        "null, undefined и сравнения",
        `null >= 0;        // true
null > 0;         // false
null == 0;        // false
undefined > 0;    // false
undefined == 0;   // false
null == undefined; // true`,
        function () {
            return pairs([
                ["null >= 0", null >= 0],
                ["null > 0", null > 0],
                ["null == 0", null == 0],
                ["undefined > 0", undefined > 0],
                ["undefined == 0", undefined == 0],
                ["undefined < 0", undefined < 0],
                ["null == undefined", null == undefined]
            ]);
        }
    );

    demo(
        "types",
        "Классические примеры преобразований",
        `"" + 1 + 0;      // "10"
"" - 1 + 0;      // -1
true + false;    // 1
6 / "3";         // 2
"2" * "3";       // 6
4 + 5 + "px";    // "9px"
"$" + 4 + 5;     // "$45"
"4" - 2;         // 2
"4px" - 2;       // NaN
7 / 0;           // Infinity
null + 1;        // 1
undefined + 1;   // NaN
null == "\\n0\\n";      // false
+null == +"\\n0\\n";    // true`,
        function () {
            return pairs([
                ["\"\" + 1 + 0", "" + 1 + 0],
                ["\"\" - 1 + 0", "" - 1 + 0],
                ["true + false", true + false],
                ["6 / \"3\"", 6 / "3"],
                ["\"2\" * \"3\"", "2" * "3"],
                ["4 + 5 + \"px\"", 4 + 5 + "px"],
                ["\"$\" + 4 + 5", "$" + 4 + 5],
                ["\"4\" - 2", "4" - 2],
                ["\"4px\" - 2", "4px" - 2],
                ["7 / 0", 7 / 0],
                ["null + 1", null + 1],
                ["undefined + 1", undefined + 1],
                ["null == \"\\n0\\n\"", null == "\n0\n"],
                ["+null == +\"\\n0\\n\"", +null == +"\n0\n"]
            ]);
        }
    );

    demo(
        "types",
        "Применить к своему значению: typeof и преобразования",
        `var value = document.querySelector("[name=exam-type-value]").value;
typeof value;        // всегда "string" — так работает input
Number(value);       // число или NaN
parseFloat(value);   // первое число в строке
Boolean(value);      // false только для ""
value.trim();        // без пробелов по краям`,
        function (values) {
            var raw = values["exam-type-value"] === undefined ? "" : String(values["exam-type-value"]);
            var number = Number(raw);
            var parsed = parseFloat(raw);

            return [
                "введено → " + fmt(raw),
                "typeof value → " + fmt(typeof raw) + " (значение из input всегда строка)",
                "Number(value) → " + fmt(number) + (Number.isNaN(number) ? " (NaN)" : ""),
                "parseFloat(value) → " + fmt(parsed) + (Number.isNaN(parsed) ? " (NaN)" : ""),
                "Boolean(value) → " + fmt(Boolean(raw)),
                "value.length → " + raw.length,
                "value.trim() → " + fmt(raw.trim())
            ].join("\n");
        },
        [
            { name: "exam-type-value", label: "Значение", type: "text", value: "42", placeholder: "Введите значение" }
        ]
    );

    // 8. BOM, DOM и работа с элементами

    demo(
        "dom",
        "BOM: window, history, screen, location",
        `window.innerWidth; window.innerHeight;
history.length;
screen.width; screen.height;
location.pathname; location.protocol;
location.host; location.port;
location.search; location.hash;
navigator.userAgent;`,
        function () {
            var userAgent = navigator.userAgent;
            if (userAgent.length > 90) {
                userAgent = userAgent.slice(0, 90) + "…";
            }

            return [
                "window.innerWidth × innerHeight → " + window.innerWidth + " × " + window.innerHeight,
                "history.length → " + history.length,
                "screen.width × screen.height → " + screen.width + " × " + screen.height,
                "location.pathname → " + location.pathname,
                "location.protocol → " + location.protocol,
                "location.host → " + location.host,
                "location.port → " + (location.port || "—"),
                "location.search → " + (location.search || "—"),
                "location.hash → " + (location.hash || "—"),
                "navigator.userAgent → " + userAgent
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Выборка: id, тег и класс",
        `var table = document.getElementById("exam-age-table");
table.getElementsByTagName("input").length;
table.getElementsByClassName("open").length;

document.getElementById("exam-list").id;`,
        function () {
            resetSandbox();
            var table = document.getElementById("exam-age-table");
            var list = document.getElementById("exam-list");

            return [
                "getElementById(\"exam-age-table\") → " + fmt(table),
                "table.getElementsByTagName(\"input\").length → " + table.getElementsByTagName("input").length,
                "table.getElementsByClassName(\"open\").length → " + table.getElementsByClassName("open").length,
                "getElementById(\"exam-list\").id → " + fmt(list.id)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "querySelector, querySelectorAll, closest, matches",
        `document.querySelectorAll("#exam-age-table input").length;
var senior = document.querySelector('#exam-age-table input[value="senior"]');
senior.closest("table").id;
senior.matches("input");`,
        function () {
            resetSandbox();
            var inputs = document.querySelectorAll("#exam-age-table input");
            var senior = document.querySelector('#exam-age-table input[value="senior"]');

            return [
                "querySelectorAll(\"#exam-age-table input\").length → " + inputs.length,
                "senior.closest(\"table\").id → " + fmt(senior.closest("table").id),
                "senior.matches(\"input\") → " + fmt(senior.matches("input")),
                "senior.matches(\".open\") → " + fmt(senior.matches(".open"))
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Навигация по DOM",
        `var list = document.getElementById("exam-list");
list.children.length;
list.firstElementChild.textContent;
list.lastElementChild.textContent;
list.children[1].nextElementSibling.textContent;
list.children[1].parentElement.id;
list.childNodes.length;`,
        function () {
            resetSandbox();
            var list = document.getElementById("exam-list");

            return [
                "list.children.length → " + list.children.length,
                "list.firstElementChild.textContent → " + fmt(list.firstElementChild.textContent),
                "list.lastElementChild.textContent → " + fmt(list.lastElementChild.textContent),
                "list.children[1].nextElementSibling.textContent → " + fmt(list.children[1].nextElementSibling.textContent),
                "list.children[1].parentElement.id → " + fmt(list.children[1].parentElement.id),
                "list.childNodes.length → " + list.childNodes.length
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Навигация по таблице",
        `var table = document.getElementById("exam-age-table");
table.rows.length;
table.rows[0].cells.length;
table.rows[0].cells[0].cellIndex;
table.tBodies.length;`,
        function () {
            resetSandbox();
            var table = document.getElementById("exam-age-table");

            return [
                "table.rows.length → " + table.rows.length,
                "table.rows[0].cells.length → " + table.rows[0].cells.length,
                "table.rows[0].cells[0].cellIndex → " + table.rows[0].cells[0].cellIndex,
                "table.tBodies.length → " + table.tBodies.length
            ].join("\n");
        }
    );

    demo(
        "dom",
        "nodeType, tagName, innerHTML, textContent",
        `var text = document.getElementById("exam-text");
text.nodeType;     // 1 (ELEMENT_NODE)
text.tagName;      // "DIV"
text.innerHTML;    // "Текст <b>жирный</b>"
text.textContent;  // "Текст жирный"
text.outerHTML;`,
        function () {
            resetSandbox();
            var text = document.getElementById("exam-text");

            return [
                "nodeType → " + text.nodeType,
                "tagName → " + fmt(text.tagName),
                "children.length → " + text.children.length,
                "innerHTML → " + fmt(text.innerHTML),
                "textContent → " + fmt(text.textContent),
                "outerHTML → " + fmt(text.outerHTML)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Атрибуты, dataset, classList и href",
        `var elem = document.getElementById("exam-attr");
elem.getAttribute("data-about");
elem.hasAttribute("data-user-location");
elem.dataset.userLocation;
elem.setAttribute("data-test", 123);
elem.getAttribute("data-test");
elem.removeAttribute("data-test");

var link = document.getElementById("exam-link");
link.getAttribute("href");
link.href; // абсолютный адрес`,
        function () {
            resetSandbox();
            var elem = document.getElementById("exam-attr");
            var link = document.getElementById("exam-link");

            var rawHref = link.getAttribute("href");
            var propertyHref = link.href;
            elem.setAttribute("data-test", 123);
            var testAttribute = elem.getAttribute("data-test");
            elem.removeAttribute("data-test");
            elem.classList.add("exam-mark");
            var hasClass = elem.classList.contains("exam-mark");
            elem.classList.remove("exam-mark");

            return [
                "getAttribute(\"data-about\") → " + fmt(elem.getAttribute("data-about")),
                "hasAttribute(\"data-user-location\") → " + fmt(elem.hasAttribute("data-user-location")),
                "dataset.userLocation → " + fmt(elem.dataset.userLocation),
                "setAttribute(\"data-test\", 123) → getAttribute → " + fmt(testAttribute),
                "classList.contains(\"exam-mark\") → " + fmt(hasClass),
                "link.getAttribute(\"href\") → " + fmt(rawHref),
                "link.href → " + fmt(propertyHref)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Создание, добавление и клонирование узлов",
        `var list = document.getElementById("exam-list");
var li = document.createElement("li");
li.textContent = "Привет, мир!";
list.appendChild(li);

var clone = li.cloneNode(true);
clone.textContent += " (клон)";
li.after(clone);
list.children.length;`,
        function () {
            resetSandbox();
            var list = document.getElementById("exam-list");
            var li = document.createElement("li");
            li.textContent = "Привет, мир!";
            li.dataset.demoAdded = "1";
            list.appendChild(li);

            var clone = li.cloneNode(true);
            clone.textContent += " (клон)";
            clone.dataset.demoAdded = "1";
            li.after(clone);

            return [
                "list.children.length после append/after → " + list.children.length,
                "последние элементы → " + fmt(Array.prototype.map.call(
                    Array.prototype.slice.call(list.children, -2),
                    function (node) { return node.textContent; }
                )),
                "cloneNode(true) копирует потомков → " + fmt(clone.textContent)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "insertBefore, replaceChild, removeChild",
        `var list = document.getElementById("exam-list");
var first = document.createElement("li");
first.textContent = "Новый первый";
list.insertBefore(first, list.firstElementChild);

var replacement = document.createElement("li");
replacement.textContent = "Замена";
list.replaceChild(replacement, first);

var removed = list.removeChild(replacement);
removed.textContent;`,
        function () {
            resetSandbox();
            var list = document.getElementById("exam-list");
            var first = document.createElement("li");
            first.textContent = "Новый первый";
            first.dataset.demoAdded = "1";
            list.insertBefore(first, list.firstElementChild);

            var replacement = document.createElement("li");
            replacement.textContent = "Замена";
            replacement.dataset.demoAdded = "1";
            list.replaceChild(replacement, first);

            var removed = list.removeChild(replacement);

            return [
                "insertBefore → первый элемент стал " + fmt(first.textContent),
                "replaceChild → " + fmt(replacement.textContent),
                "removeChild вернул → " + fmt(removed.textContent),
                "list.children.length после очистки → " + list.children.length
            ].join("\n");
        }
    );

    demo(
        "dom",
        "innerHTML и textContent: HTML или текст",
        `var host = document.createElement("div");
var name = "<b>Винни-пух</b>";

host.innerHTML = name;
host.innerHTML;   // "<b>Винни-пух</b>"
host.textContent; // "Винни-пух"

host.textContent = name;
host.innerHTML;   // "&lt;b&gt;Винни-пух&lt;/b&gt;"`,
        function () {
            var host = document.createElement("div");
            var name = "<b>Винни-пух</b>";

            host.innerHTML = name;
            var afterHtml = host.innerHTML;
            var textAfterHtml = host.textContent;
            host.textContent = name;

            return [
                "innerHTML = name → " + fmt(afterHtml),
                "textContent после innerHTML → " + fmt(textAfterHtml),
                "textContent = name → innerHTML → " + fmt(host.innerHTML),
                "textContent → " + fmt(host.textContent)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "style и getComputedStyle",
        `var box = document.getElementById("exam-style");
box.style.backgroundColor = "#176b87";
box.style.color = "#fff";
box.style.width = "120px";

getComputedStyle(box).backgroundColor;
getComputedStyle(box).width;

box.style.cssText = "background-color:#ffcc66; color:#123; width:140px";`,
        function () {
            resetSandbox();
            var box = document.getElementById("exam-style");
            box.style.backgroundColor = "#176b87";
            box.style.color = "#fff";
            box.style.width = "120px";

            var computed = getComputedStyle(box);
            var backgroundColor = computed.backgroundColor;
            var width = computed.width;
            box.style.cssText = "background-color:#ffcc66; color:#123; width:140px";

            return [
                "style.backgroundColor → " + fmt(box.style.backgroundColor),
                "getComputedStyle().backgroundColor → " + fmt(backgroundColor),
                "getComputedStyle().width → " + fmt(width),
                "cssText → " + fmt(box.style.cssText)
            ].join("\n");
        }
    );

    demo(
        "dom",
        "document.write() — только во время загрузки",
        `document.write("<style> td { color: #F40 } </style>");
document.write("<td>Текст внутри TD.</td>");`,
        function () {
            resetSandbox();

            return [
                "Пример не выполняется на уже загруженной странице.",
                "document.write() работает только пока HTML-документ загружается;",
                "после загрузки он заменяет весь документ."
            ].join("\n");
        }
    );

    demo(
        "dom",
        "Применить к странице: добавить элемент с введённым текстом",
        `var list = document.getElementById("exam-list");
var li = document.createElement("li");
li.textContent = document.querySelector("[name=exam-list-text]").value;
li.style.color = "#176b87";
li.style.fontWeight = "700";
list.appendChild(li);
list.children.length;`,
        function (values) {
            resetSandbox();
            var list = document.getElementById("exam-list");
            var li = document.createElement("li");
            li.textContent = values["exam-list-text"] || "(пустая строка)";
            li.dataset.demoAdded = "1";
            li.style.color = "#176b87";
            li.style.fontWeight = "700";
            list.appendChild(li);

            return [
                "создан <li> с текстом → " + fmt(li.textContent),
                "list.appendChild(li) → элементов в списке: " + list.children.length,
                "последний элемент списка → " + fmt(list.lastElementChild.textContent),
                "стиль задан через element.style → color " + fmt(li.style.color)
            ].join("\n");
        },
        [
            { name: "exam-list-text", label: "Текст нового пункта", type: "text", value: "Новый пункт", placeholder: "Текст" }
        ]
    );

    // 9. Инструкции, циклы и исключения

    demo(
        "statements",
        "if, else и тернарная операция",
        `var age = 20;
var message = (age < 3) ? "Здравствуй, малыш!" :
    (age < 18) ? "Привет!" :
    (age < 100) ? "Здравствуйте!" :
    "Какой необычный возраст!";

if (-1 || 0) { /* выполнится */ }
if (-1 && 0) { /* не выполнится */ }
if (null || -1 && 1) { /* выполнится */ }`,
        function () {
            var age = 20;
            var message = age < 3
                ? "Здравствуй, малыш!"
                : age < 18
                    ? "Привет!"
                    : age < 100
                        ? "Здравствуйте!"
                        : "Какой необычный возраст!";

            return [
                "age = 20 → " + fmt(message),
                "-1 || 0 → " + fmt(-1 || 0) + " (true)",
                "-1 && 0 → " + fmt(-1 && 0) + " (false)",
                "null || -1 && 1 → " + fmt(null || -1 && 1) + " (true)"
            ].join("\n");
        }
    );

    demo(
        "statements",
        "switch: case, break и default",
        `function choose(a) {
    switch (a) {
        case 3: return "Маловато";
        case 4: return "В точку!";
        case 5: return "Перебор";
        default: return "Я таких значений не знаю";
    }
}
choose(4);`,
        function () {
            function choose(a) {
                switch (a) {
                    case 3:
                        return "Маловато";
                    case 4:
                        return "В точку!";
                    case 5:
                        return "Перебор";
                    default:
                        return "Я таких значений не знаю";
                }
            }

            return pairs([
                ["choose(3)", choose(3)],
                ["choose(4)", choose(4)],
                ["choose(5)", choose(5)],
                ["choose(7)", choose(7)]
            ]);
        }
    );

    demo(
        "statements",
        "switch: fallthrough, switch(true) и группировка",
        `function fall(a) {
    var out = [];
    switch (a) {
        case 3: out.push("Маловато");
        case 4: out.push("В точку!");
        case 5: out.push("Перебор");
        default: out.push("Я таких значений не знаю");
    }
    return out;
}

var x = 12;
switch (true) {
    case x < 0: "Negative"; break;
    case x >= 0 && x <= 100: "Between 0 and 100"; break;
    default: "More than 100";
}`,
        function () {
            function fall(a) {
                var out = [];
                switch (a) {
                    case 3:
                        out.push("Маловато");
                    case 4:
                        out.push("В точку!");
                    case 5:
                        out.push("Перебор");
                    default:
                        out.push("Я таких значений не знаю");
                }
                return out;
            }

            function range(x) {
                switch (true) {
                    case x < 0:
                        return "Negative";
                    case x >= 0 && x <= 100:
                        return "Between 0 and 100";
                    default:
                        return "More than 100";
                }
            }

            function grouped(a) {
                switch (a) {
                    case 4:
                        return "Верно!";
                    case 3:
                    case 5:
                        return "Неверно! Немного ошиблись.";
                    default:
                        return "Странный результат";
                }
            }

            return [
                "fall(4) без break → " + fmt(fall(4)),
                "range(12) → " + fmt(range(12)),
                "range(-1) → " + fmt(range(-1)),
                "range(101) → " + fmt(range(101)),
                "grouped(3) → " + fmt(grouped(3)),
                "grouped(5) → " + fmt(grouped(5))
            ].join("\n");
        }
    );

    demo(
        "statements",
        "while и do-while",
        `var i = 0;
while (i < 3) { i++; }

var j = 0;
do { j++; } while (j < 3);

var k = 0;
while (++k < 5) { /* 1, 2, 3, 4 */ }

var m = 0;
while (m++ < 5) { /* 1, 2, 3, 4, 5 */ }`,
        function () {
            var a = [];
            var i = 0;
            while (i < 3) {
                a.push(i);
                i += 1;
            }

            var b = [];
            var j = 0;
            do {
                b.push(j);
                j += 1;
            } while (j < 3);

            var c = [];
            var k = 0;
            while (++k < 5) {
                c.push(k);
            }

            var d = [];
            var m = 0;
            while (m++ < 5) {
                d.push(m);
            }

            return pairs([
                ["while (i < 3)", a],
                ["do...while (j < 3)", b],
                ["while (++k < 5)", c],
                ["while (m++ < 5)", d]
            ]);
        }
    );

    demo(
        "statements",
        "Цикл for, несколько переменных и бесконечный for",
        `for (var count = 0; count < 10; count++);

var sum = 0, i, j;
for (i = 0, j = 10; i < 10; i++, j--) sum += i * j;

var out = [];
for (var n = 0; ; n++) {
    if (n === 3) break;
    out.push(n);
}`,
        function () {
            var count05 = [];
            for (var count = 0; count < 10; count += 1) {
                count05.push(count);
            }

            var sum = 0;
            var i;
            var j;
            for (i = 0, j = 10; i < 10; i += 1, j -= 1) {
                sum += i * j;
            }

            var out = [];
            for (var n = 0; ; n += 1) {
                if (n === 3) {
                    break;
                }
                out.push(n);
            }

            return [
                "for (count = 0; count < 10; count++) → " + fmt(count05),
                "for (i = 0, j = 10; i < 10; i++, j--) → sum = " + sum + ", i = " + i + ", j = " + j,
                "for (;;) с break → " + fmt(out)
            ].join("\n");
        }
    );

    demo(
        "statements",
        "for...in и for...of",
        `var arr = [3, 5, 7];
arr.foo = "hello";

for (var key in arr) console.log(key);   // "0", "1", "2", "foo"
for (var value of arr) console.log(value); // 3, 5, 7

var obj = { name: "Вася", age: 25 };
for (var prop in obj) obj[prop];`,
        function () {
            var arr = [3, 5, 7];
            arr.foo = "hello";

            var keys = [];
            for (var key in arr) {
                keys.push(key);
            }

            var values = [];
            for (var value of arr) {
                values.push(value);
            }

            var obj = { name: "Вася", age: 25 };
            var objectValues = [];
            for (var prop in obj) {
                objectValues.push(prop + " = " + obj[prop]);
            }

            return pairs([
                ["for...in по массиву", keys],
                ["for...of по массиву", values],
                ["for...in по объекту", objectValues]
            ]);
        }
    );

    demo(
        "statements",
        "break, continue и метки",
        `nextPrime:
for (var i = 2; i < 10; i++) {
    for (var j = 2; j < i; j++) {
        if (i % j === 0) continue nextPrime;
    }
    // i — простое число
}

loops:
for (var a = 0; a < 10; a++) {
    for (var b = 0; b < 15; b++) {
        if (a === 5 && b === 5) break loops;
    }
}`,
        function () {
            var primes = [];
            nextPrime:
            for (var i = 2; i < 10; i += 1) {
                for (var j = 2; j < i; j += 1) {
                    if (i % j === 0) {
                        continue nextPrime;
                    }
                }
                primes.push(i);
            }

            var odds = [];
            for (var k = 0; k < 10; k += 1) {
                if (k % 2 === 0) {
                    continue;
                }
                odds.push(k);
            }

            var a;
            var b;
            loops:
            for (a = 0; a < 10; a += 1) {
                for (b = 0; b < 15; b += 1) {
                    if (a === 5 && b === 5) {
                        break loops;
                    }
                }
            }

            return [
                "простые числа 2..9 → " + fmt(primes),
                "continue для чётных → " + fmt(odds),
                "break loops → a = " + a + ", b = " + b + ", a + b = " + (a + b)
            ].join("\n");
        }
    );

    demo(
        "statements",
        "try, catch, finally",
        `try {
    lalala; // ReferenceError
} catch (e) {
    e.name;    // "ReferenceError"
    e.message; // "lalala is not defined"
} finally {
    // выполнится всегда
}

function f() {
    try { return 5; }
    finally { return 10; }
}`,
        function () {
            var log = [];
            try {
                log.push("try");
                lalala;
                log.push("после ошибки");
            } catch (error) {
                log.push("catch: " + error.name + ": " + error.message);
            } finally {
                log.push("finally");
            }

            function f() {
                try {
                    return 5;
                } finally {
                    return 10;
                }
            }

            return [
                "порядок → " + log.join(" → "),
                "f() с return в finally → " + fmt(f())
            ].join("\n");
        }
    );

    demo(
        "statements",
        "throw, Error и return без значения",
        `function factorial(x) {
    if (x < 0) throw new Error("x cannot be negative");
    for (var f = 1; x > 1; f *= x, x--);
    return f;
}

try { factorial(-1); }
catch (e) { e.message; }

function asi() {
    return
    true;
}
asi(); // undefined — сработало ASI`,
        function () {
            function factorial(x) {
                if (x < 0) {
                    throw new Error("x cannot be negative");
                }
                for (var f = 1; x > 1; f *= x, x -= 1) {
                    // пустое тело
                }
                return f;
            }

            var thrown = [];
            try {
                factorial(-1);
            } catch (error) {
                thrown.push(error.name + ": " + error.message);
            }

            try {
                throw "Error2";
            } catch (error) {
                thrown.push("строка: " + fmt(error));
            }

            try {
                throw 42;
            } catch (error) {
                thrown.push("число: " + fmt(error));
            }

            function asi() {
                return
                true;
            }

            return [
                "factorial(5) → " + fmt(factorial(5)),
                "ошибки → " + thrown.join("; "),
                "function asi() { return\\n true; } → " + fmt(asi())
            ].join("\n");
        }
    );

    demo(
        "statements",
        "Применить к введённому возрасту: if и switch",
        `var age = Number(document.querySelector("[name=exam-age-value]").value);
var message = (age < 3) ? "Здравствуй, малыш!" :
    (age < 18) ? "Привет!" :
    (age < 100) ? "Здравствуйте!" :
    "Какой необычный возраст!";

var group;
switch (true) {
    case age < 0: group = "отрицательный возраст"; break;
    case age < 18: group = "ребёнок"; break;
    case age < 65: group = "взрослый"; break;
    default: group = "старший возраст";
}
var parity = age % 2 === 0 ? "чётный" : "нечётный";`,
        function (values) {
            var age = Number(values["exam-age-value"]);
            var message = age < 3
                ? "Здравствуй, малыш!"
                : age < 18
                    ? "Привет!"
                    : age < 100
                        ? "Здравствуйте!"
                        : "Какой необычный возраст!";

            var group;
            switch (true) {
                case age < 0:
                    group = "отрицательный возраст";
                    break;
                case age < 18:
                    group = "ребёнок";
                    break;
                case age < 65:
                    group = "взрослый";
                    break;
                default:
                    group = "старший возраст";
            }

            var parity = age % 2 === 0 ? "чётный" : "нечётный";

            return [
                "возраст → " + fmt(age),
                "тернарный оператор → " + fmt(message),
                "switch(true) → группа " + fmt(group),
                "остаток age % 2 → " + (age % 2) + " (" + parity + ")"
            ].join("\n");
        },
        [
            { name: "exam-age-value", label: "Возраст", type: "number", value: "20", min: "0", max: "150", step: "1" }
        ]
    );

    // 10. Массивы

    demo(
        "arrays",
        "Создание, length и разреженность",
        `var a = [];
a[0] = 10;
a[10] = 100;
a.length;          // 11
delete a[10];
a.length;          // 11

var b = [1, , 3];
b.length;          // 3
1 in b;            // false

var c = new Array(2);
c.length;          // 2
0 in c;            // false`,
        function () {
            var a = [];
            a[0] = 10;
            a[10] = 100;
            var lengthAfterIndex = a.length;
            delete a[10];

            var b = [1, , 3];
            var c = new Array(2);
            var d = [1, 2, 3];
            d.length = 2;

            return [
                "a после a[10] = 100 → " + fmt(a) + ", length = " + lengthAfterIndex,
                "после delete a[10] → length = " + a.length,
                "b = [1, , 3] → " + fmt(b) + ", 1 in b = " + fmt(1 in b),
                "new Array(2) → length = " + c.length + ", 0 in c = " + fmt(0 in c),
                "[1, 2, 3].length = 2 → " + fmt(d)
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "Многомерный массив",
        `var matrix = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9]
];
matrix[1][1]; // 5`,
        function () {
            var matrix = [
                [1, 2, 3],
                [4, 5, 6],
                [7, 8, 9]
            ];

            return "matrix[1][1] → " + fmt(matrix[1][1]);
        }
    );

    demo(
        "arrays",
        "join, toString и split",
        `[1, , , , 5].join("+");       // "1++++5"
new Array(5).join("+");      // "++++"
new Array(4).join("ля");     // "ляляля"
"Маша, Петя".split(", ");    // ["Маша", "Петя"]
"a,b,c,d".split(",", 2);     // ["a", "b"]
"тест".split("");            // ["т", "е", "с", "т"]`,
        function () {
            return [
                "[1, , , , 5].join(\"+\") → " + fmt([1, , , , 5].join("+")),
                "new Array(5).join(\"+\") → " + fmt(new Array(5).join("+")),
                "new Array(4).join(\"ля\") → " + fmt(new Array(4).join("ля")),
                "\"Маша, Петя, Марина\".split(\", \") → " + fmt("Маша, Петя, Марина".split(", ")),
                "\"a,b,c,d\".split(\",\", 2) → " + fmt("a,b,c,d".split(",", 2)),
                "\"тест\".split(\"\") → " + fmt("тест".split(""))
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "Стек и очередь: push, pop, shift, unshift",
        `var stack = [2, 3];
stack.pop();          // 3, stack = [2]
stack.push(8);        // stack = [2, 8]
stack.push(10, 12);   // length = 4

var queue = [2, 3];
queue.shift();        // 2, queue = [3]
queue.unshift(-1);    // queue = [-1, 3]
queue.unshift(10, 20);`,
        function () {
            var stack = [2, 3];
            var popped = stack.pop();
            stack.push(8);
            var stackLength = stack.push(10, 12);

            var queue = [2, 3];
            var first = queue.shift();
            var queueLength = queue.unshift(-1);
            queue.unshift(10, 20);

            return [
                "stack.pop() → " + fmt(popped) + ", stack = " + fmt(stack),
                "stack.push(8, 10, 12) → length = " + stackLength,
                "queue.shift() → " + fmt(first) + ", queue = " + fmt(queue),
                "queue.unshift(-1) → length = " + queueLength + ", queue = " + fmt(queue)
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "sort и reverse",
        `[1, 11, 2, -3].sort();       // [-3, 1, 11, 2]
[1, 2, 15].sort();           // [1, 15, 2]
[1, 2, 15].sort((a, b) => a - b); // [1, 2, 15]
[1, 2, 15].reverse();        // [15, 2, 1]`,
        function () {
            var stringSort = [1, 11, 2, -3];
            stringSort.sort();

            var numeric = [1, 2, 15];
            numeric.sort();

            var comparator = [1, 2, 15];
            comparator.sort(function (a, b) {
                return a - b;
            });

            var reversed = comparator.slice().reverse();

            return pairs([
                ["[1, 11, 2, -3].sort()", stringSort],
                ["[1, 2, 15].sort()", numeric],
                ["sort((a, b) => a - b)", comparator],
                ["reverse()", reversed]
            ]);
        }
    );

    demo(
        "arrays",
        "concat и slice",
        `[1].concat(2, 3);             // [1, 2, 3]
[1].concat([2, 3], 4, [5, 6]); // [1, 2, 3, 4, 5, 6]
[1, 2].concat([1, 2], [3, 4], 5);

var a = [10, 20, 30, 40, 50];
a.slice(1, 3);   // [20, 30]
a.slice(1);      // [20, 30, 40, 50]
a.slice(-3, -1); // [30, 40]
a.slice();       // копия`,
        function () {
            var a = [10, 20, 30, 40, 50];

            return pairs([
                ["[1].concat(2, 3)", [1].concat(2, 3)],
                ["[1].concat([2, 3], 4, [5, 6])", [1].concat([2, 3], 4, [5, 6])],
                ["[1, 2].concat([1, 2], [3, 4], 5)", [1, 2].concat([1, 2], [3, 4], 5)],
                ["a.slice(1, 3)", a.slice(1, 3)],
                ["a.slice(1)", a.slice(1)],
                ["a.slice(3, 1)", a.slice(3, 1)],
                ["a.slice(-3, -1)", a.slice(-3, -1)],
                ["a.slice()", a.slice()]
            ]);
        }
    );

    demo(
        "arrays",
        "splice: удаление и вставка",
        `var a = [10, 20, 30, 40, 50];
a.splice(1, 3);           // [20, 30, 40], a = [10, 50]
a.splice(1, 0, 20, 30, 40); // a снова [10, 20, 30, 40, 50]
a.splice(1, 1, -1);       // [20], a = [10, -1, 30, 40, 50]
a.splice(-1, 1, -1);      // [50]`,
        function () {
            var a = [10, 20, 30, 40, 50];
            var removed = a.splice(1, 3);
            var afterRemove = a.slice();
            var inserted = a.splice(1, 0, 20, 30, 40);
            var afterInsert = a.slice();
            var replaced = a.splice(1, 1, -1);
            var afterReplace = a.slice();
            var last = a.splice(-1, 1, -1);

            return [
                "splice(1, 3) → " + fmt(removed) + ", a = " + fmt(afterRemove),
                "splice(1, 0, 20, 30, 40) → " + fmt(inserted) + ", a = " + fmt(afterInsert),
                "splice(1, 1, -1) → " + fmt(replaced) + ", a = " + fmt(afterReplace),
                "splice(-1, 1, -1) → " + fmt(last) + ", a = " + fmt(a)
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "indexOf, lastIndexOf и Array.isArray",
        `[1, 0, false].indexOf(0);      // 1
[1, 0, false].indexOf(false);  // 2
[1, 0, false].indexOf(null);   // -1
["a", "b", "a"].lastIndexOf("a"); // 2
Array.isArray([]);             // true
Array.isArray("JavaScript");   // false`,
        function () {
            return pairs([
                ["[1, 0, false].indexOf(0)", [1, 0, false].indexOf(0)],
                ["[1, 0, false].indexOf(false)", [1, 0, false].indexOf(false)],
                ["[1, 0, false].indexOf(null)", [1, 0, false].indexOf(null)],
                ["[\"a\", \"b\", \"a\"].lastIndexOf(\"a\")", ["a", "b", "a"].lastIndexOf("a")],
                ["Array.isArray([])", Array.isArray([])],
                ["Array.isArray(\"JavaScript\")", Array.isArray("JavaScript")]
            ]);
        }
    );

    demo(
        "arrays",
        "every, some, filter, map, forEach",
        `var a = [1, 2, -3, 4, 5];
a.every(x => x > 0);          // false
a.some(x => x < 0);           // true
a.filter(x => x > 0);         // [1, 2, 4, 5]
a.filter(x => x > 0).map(x => x * 10);
["HTML", "CSS", "JavaScript"].map(name => name.length);`,
        function () {
            var a = [1, 2, -3, 4, 5];
            var positive = a.filter(function (x) {
                return x > 0;
            });
            var lengths = ["HTML", "CSS", "JavaScript"].map(function (name) {
                return name.length;
            });
            var visited = [];
            ["Яблоко", "Апельсин", "Груша"].forEach(function (item, index) {
                visited.push(index + ": " + item);
            });

            return [
                "every(x > 0) → " + fmt(a.every(function (x) { return x > 0; })),
                "some(x < 0) → " + fmt(a.some(function (x) { return x < 0; })),
                "filter(x > 0) → " + fmt(positive),
                "filter(...).map(x * 10) → " + fmt(positive.map(function (x) { return x * 10; })),
                "map(name.length) → " + fmt(lengths),
                "forEach → " + fmt(visited)
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "reduce и reduceRight",
        `[1, 2, 3, 4, 5].reduce((sum, current) => sum + current, 0); // 15

[[0, 1], [2, 3], [4, 5]]
    .reduce((a, b) => a.concat(b)); // [0, 1, 2, 3, 4, 5]

[[0, 1], [2, 3], [4, 5]]
    .reduceRight((a, b) => a.concat(b), [6]);
// [6, 4, 5, 2, 3, 0, 1]`,
        function () {
            var sum = [1, 2, 3, 4, 5].reduce(function (accumulator, current) {
                return accumulator + current;
            }, 0);

            var flat = [[0, 1], [2, 3], [4, 5]].reduce(function (a, b) {
                return a.concat(b);
            });

            var flatRight = [[0, 1], [2, 3], [4, 5]].reduceRight(function (a, b) {
                return a.concat(b);
            }, [6]);

            return pairs([
                ["reduce: сумма", sum],
                ["reduce: flatten", flat],
                ["reduceRight: flatten", flatRight]
            ]);
        }
    );

    demo(
        "arrays",
        "Ссылочная семантика и копирование",
        `var arr = [1, 2, 3];
var arr2 = arr;
arr2[0] = 5;
arr[0];       // 5
arr2 === arr; // true

var copy = [];
for (var i = 0; i < arr.length; i++) copy[i] = arr[i];
copy[0] = 9;
arr[0];       // 5`,
        function () {
            var arr = [1, 2, 3];
            var arr2 = arr;
            arr2[0] = 5;

            var copy = [];
            for (var i = 0; i < arr.length; i += 1) {
                copy[i] = arr[i];
            }
            copy[0] = 9;

            return [
                "arr[0] после arr2[0] = 5 → " + arr[0],
                "arr2 === arr → " + fmt(arr2 === arr),
                "copy[0] после copy[0] = 9 → " + copy[0],
                "arr[0] не изменился → " + arr[0]
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "Объекты, подобные массивам",
        `var o = { "0": "A", "1": "B", length: 2 };
Array.prototype.join.call(o, "+"); // "A+B"

Array.prototype.filter.call("JavaScript",
    ch => ch >= "a").join("");     // "avacript"

Array.prototype.slice.call("JavaScript").sort().join(""); // "JSaaciprtv"`,
        function () {
            var o = { "0": "A", "1": "B", length: 2 };
            var filtered = Array.prototype.filter.call("JavaScript", function (ch) {
                return ch >= "a";
            });
            var sorted = Array.prototype.slice.call("JavaScript").sort().join("");

            return [
                "join.call(o, \"+\") → " + fmt(Array.prototype.join.call(o, "+")),
                "filter.call(\"JavaScript\", ch >= \"a\") → " + fmt(filtered),
                "slice.call(...).sort().join(\"\") → " + fmt(sorted)
            ].join("\n");
        }
    );

    demo(
        "arrays",
        "Применить к своему массиву: выбранный метод",
        `var source = document.querySelector("[name=exam-array-values]").value
    .split(",").map(Number);
var method = document.querySelector("[name=exam-array-method]").value;

switch (method) {
    case "sort":    return source.slice().sort((a, b) => a - b);
    case "reverse": return source.slice().reverse();
    case "filter":  return source.filter(x => x > 0);
    case "map":     return source.map(x => x * 10);
    case "reduce":  return source.reduce((sum, x) => sum + x, 0);
    case "slice":   return source.slice(0, 3);
    case "splice":  return source.splice(0, 2);
}`,
        function (values) {
            var source = String(values["exam-array-values"] || "")
                .split(",")
                .map(function (item) {
                    return item.trim();
                })
                .filter(function (item) {
                    return item !== "";
                })
                .map(Number)
                .filter(function (item) {
                    return !Number.isNaN(item);
                });

            var copy = source.slice();
            var method = values["exam-array-method"];
            var label;
            var result;

            switch (method) {
                case "sort":
                    label = "slice().sort((a, b) => a - b)";
                    result = copy.slice().sort(function (a, b) {
                        return a - b;
                    });
                    break;
                case "reverse":
                    label = "slice().reverse()";
                    result = copy.slice().reverse();
                    break;
                case "filter":
                    label = "filter(x => x > 0)";
                    result = copy.filter(function (x) {
                        return x > 0;
                    });
                    break;
                case "map":
                    label = "map(x => x * 10)";
                    result = copy.map(function (x) {
                        return x * 10;
                    });
                    break;
                case "reduce":
                    label = "reduce((sum, x) => sum + x, 0)";
                    result = copy.reduce(function (sum, x) {
                        return sum + x;
                    }, 0);
                    break;
                case "slice":
                    label = "slice(0, 3)";
                    result = copy.slice(0, 3);
                    break;
                case "splice":
                    label = "splice(0, 2)";
                    result = copy.splice(0, 2);
                    break;
                default:
                    label = "исходный массив";
                    result = copy;
            }

            return [
                "введённый массив → " + fmt(source),
                label + " → " + fmt(result),
                "массив после операции → " + fmt(copy) +
                    (method === "splice" ? " (splice изменил копию)" : ""),
                "длина исходного массива → " + source.length
            ].join("\n");
        },
        [
            {
                name: "exam-array-values",
                label: "Массив (через запятую)",
                type: "text",
                value: "3, 1, 2, -5, 10",
                width: "220px"
            },
            {
                name: "exam-array-method",
                label: "Метод",
                type: "select",
                value: "sort",
                options: [
                    ["sort", "sort — по возрастанию"],
                    ["reverse", "reverse — развернуть"],
                    ["filter", "filter — только > 0"],
                    ["map", "map — умножить на 10"],
                    ["reduce", "reduce — сумма"],
                    ["slice", "slice — первые 3"],
                    ["splice", "splice — удалить первые 2"]
                ]
            }
        ]
    );

    // 11. Объекты, прототипы и классы

    demo(
        "objects",
        "Объект как ассоциативный массив",
        `var car = {};
car.make = "Ford";
car["model"] = "Mustang";

var key = "year";
car[key] = 1969;
car;

var person = { "любимый стиль музыки": "Джаз" };
person["любимый стиль музыки"];`,
        function () {
            var car = {};
            car.make = "Ford";
            car["model"] = "Mustang";
            var key = "year";
            car[key] = 1969;

            var person = { "любимый стиль музыки": "Джаз" };

            return [
                "car → " + fmt(car),
                "person[\"любимый стиль музыки\"] → " + fmt(person["любимый стиль музыки"])
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Проверка и удаление свойств",
        `var o = { x: 1 };
"x" in o;               // true
"toString" in o;        // true (унаследовано)
o.hasOwnProperty("x");  // true
o.hasOwnProperty("toString"); // false

delete o.x;
o.x;                    // undefined

var u = { test: undefined };
u.test === undefined;   // true
"test" in u;            // true`,
        function () {
            var o = { x: 1 };
            var before = [
                "\"x\" in o → " + fmt("x" in o),
                "\"y\" in o → " + fmt("y" in o),
                "\"toString\" in o → " + fmt("toString" in o),
                "o.hasOwnProperty(\"x\") → " + fmt(o.hasOwnProperty("x")),
                "o.hasOwnProperty(\"toString\") → " + fmt(o.hasOwnProperty("toString"))
            ];
            delete o.x;
            before.push("после delete o.x → o.x = " + fmt(o.x) + ", \"x\" in o = " + fmt("x" in o));

            var u = { test: undefined };
            before.push("u.test === undefined → " + fmt(u.test === undefined));
            before.push("\"test\" in u → " + fmt("test" in u));

            return before.join("\n");
        }
    );

    demo(
        "objects",
        "Перебор свойств и порядок ключей",
        `var menu = { width: 300, height: 200, title: "Menu" };
for (var key in menu) menu[key];
Object.keys(menu);      // ["width", "height", "title"]

var codes = { "7": "Россия", "41": "Швейцария", "1": "США" };
Object.keys(codes);     // ["1", "7", "41"] — числовые ключи сортируются

Object.keys(menu).length;`,
        function () {
            var menu = { width: 300, height: 200, title: "Menu" };
            var entries = [];
            for (var key in menu) {
                entries.push(key + " = " + menu[key]);
            }

            var codes = { "7": "Россия", "41": "Швейцария", "1": "США" };

            return [
                "for...in по menu → " + fmt(entries),
                "Object.keys(menu) → " + fmt(Object.keys(menu)),
                "Object.keys(codes) → " + fmt(Object.keys(codes)),
                "Object.keys(menu).length → " + fmt(Object.keys(menu).length)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Ссылки, клонирование и Object.assign",
        `var user = { name: "Вася" };
var admin = user;
admin.name = "Петя";
user.name; // "Петя"

var clone = Object.assign({}, user);
clone.name = "Иван";
user.name; // "Петя"

var target = {};
Object.assign(target, { name: "John", canView: true }, { canEdit: true });`,
        function () {
            var user = { name: "Вася" };
            var admin = user;
            admin.name = "Петя";
            var sharedName = user.name;

            var clone = Object.assign({}, user);
            clone.name = "Иван";

            var target = {};
            Object.assign(target, { name: "John", canView: true }, { canEdit: true });

            return [
                "admin = user; admin.name = \"Петя\" → user.name = " + fmt(sharedName),
                "Object.assign({}, user); clone.name = \"Иван\" → user.name = " + fmt(user.name),
                "clone.name → " + fmt(clone.name),
                "Object.assign(target, ...) → " + fmt(target)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Методы, this и потеря контекста",
        `var user = {
    name: "Василий",
    sayHi: function () { return this.name; },
    bye: function () { return "Пока"; }
};
user.sayHi(); // "Василий"

var admin = { firstName: "Админ" };
function func() { return this.firstName; }
user.f = func;
admin.g = func;
admin.g(); // "Админ"

(user.name === "Василий" ? user.sayHi : user.bye)(); // undefined (без strict)
// в strict mode: TypeError, т.к. this === undefined`,
        function () {
            var user = {
                name: "Василий",
                sayHi: function () {
                    return this.name;
                },
                bye: function () {
                    return "Пока";
                }
            };

            var admin = { firstName: "Админ" };
            function func() {
                return this.firstName;
            }
            user.f = func;
            admin.g = func;

            var lost = user.sayHi;
            var lostResult;
            try {
                lostResult = fmt(lost());
            } catch (error) {
                lostResult = error.name + ": " + error.message;
            }
            var emptyThis = fmt(lost.call({}));
            var conditional;
            try {
                conditional = fmt((user.name === "Василий" ? user.sayHi : user.bye)());
            } catch (error) {
                conditional = error.name + ": " + error.message;
            }

            return [
                "user.sayHi() → " + fmt(user.sayHi()),
                "user.f() → " + fmt(user.f()),
                "admin.g() → " + fmt(admin.g()),
                "admin[\"g\"]() → " + fmt(admin["g"]()),
                "потеря контекста: lost() в strict mode → " + lostResult,
                "lost.call({}) → " + emptyThis,
                "условный вызов → " + fmt(conditional)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Преобразование объектов: toString и valueOf",
        `var user = {
    firstName: "Василий",
    toString: function () { return "Пользователь " + this.firstName; }
};
String(user); // "Пользователь Василий"

var foo = {
    toString: function () { return "foo"; },
    valueOf: function () { return 2; }
};
String(foo);  // "foo"
foo + 1;      // 3
foo + "3";    // "23"

var room = { number: 777, valueOf: function () { return this.number; } };
+room; // 777
delete room.valueOf;
+room; // NaN`,
        function () {
            var user = {
                firstName: "Василий",
                toString: function () {
                    return "Пользователь " + this.firstName;
                }
            };

            var foo = {
                toString: function () {
                    return "foo";
                },
                valueOf: function () {
                    return 2;
                }
            };

            var room = {
                number: 777,
                valueOf: function () {
                    return this.number;
                }
            };

            var roomNumber = +room;
            delete room.valueOf;
            var roomWithoutValueOf = +room;

            return pairs([
                ["String(user)", String(user)],
                ["String(foo)", String(foo)],
                ["foo + 1", foo + 1],
                ["foo + \"3\"", foo + "3"],
                ["+room", roomNumber],
                ["delete room.valueOf; +room", roomWithoutValueOf],
                ["[\"x\"] == \"x\"", ["x"] == "x"],
                ["[] == \"\"", [] == ""],
                ["new Date(0) - 0", new Date(0) - 0],
                ["[1] + 1", [1] + 1],
                ["[1,2] + [3,4]", [1, 2] + [3, 4]],
                ["[] + null + 1", [] + null + 1],
                ["{} + {}", {} + {}]
            ]);
        }
    );

    demo(
        "objects",
        "Конструкторы и new",
        `function Animal(name) {
    this.name = name;
    this.canWalk = true;
}
var animal = new Animal("ёжик");

function User(name) {
    this.name = name;
    this.sayHi = function () { return "Моё имя: " + this.name; };
}
new User("Иван").sayHi();

var anonymous = new function () {
    this.name = "Васька";
    this.canWalk = true;
};`,
        function () {
            function Animal(name) {
                this.name = name;
                this.canWalk = true;
            }

            function User(name) {
                this.name = name;
                this.sayHi = function () {
                    return "Моё имя: " + this.name;
                };
            }

            var animal = new Animal("ёжик");
            var ivan = new User("Иван");
            var anonymous = new function () {
                this.name = "Васька";
                this.canWalk = true;
            }();

            return [
                "new Animal(\"ёжик\") → " + fmt(animal),
                "new User(\"Иван\").sayHi() → " + fmt(ivan.sayHi()),
                "new function () { ... } → " + fmt(anonymous)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Конструктор: правила return",
        `function BigAnimal() {
    this.name = "Мышь";
    return { name: "Годзилла" };
}
new BigAnimal().name; // "Годзилла"

function BigAnimal2() {
    this.name = "Мышь";
    return "Годзилла";
}
new BigAnimal2().name; // "Мышь"`,
        function () {
            function BigAnimal() {
                this.name = "Мышь";
                return { name: "Годзилла" };
            }

            function BigAnimal2() {
                this.name = "Мышь";
                return "Годзилла";
            }

            return [
                "return объекта → " + fmt(new BigAnimal().name),
                "return примитива → " + fmt(new BigAnimal2().name)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Конструктор Calculator",
        `function Calculator() {
    this.read = function (a, b) { this.a = a; this.b = b; };
    this.sum = function () { return this.a + this.b; };
    this.mul = function () { return this.a * this.b; };
}
var calculator = new Calculator();
calculator.read(6, 7);
calculator.sum(); // 13
calculator.mul(); // 42`,
        function () {
            function Calculator() {
                this.read = function (a, b) {
                    this.a = a;
                    this.b = b;
                };
                this.sum = function () {
                    return this.a + this.b;
                };
                this.mul = function () {
                    return this.a * this.b;
                };
            }

            var calculator = new Calculator();
            calculator.read(6, 7);

            return [
                "calculator.sum() → " + fmt(calculator.sum()),
                "calculator.mul() → " + fmt(calculator.mul())
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Геттеры и сеттеры в литерале",
        `var user = {
    firstName: "Вася",
    surname: "Петров",
    get fullName() {
        return this.firstName + " " + this.surname;
    },
    set fullName(value) {
        var parts = value.split(" ");
        this.firstName = parts[0];
        this.surname = parts[1];
    }
};
user.fullName;              // "Вася Петров"
user.fullName = "Петя Иванов";
user.firstName;             // "Петя"`,
        function () {
            var user = {
                firstName: "Вася",
                surname: "Петров",
                get fullName() {
                    return this.firstName + " " + this.surname;
                },
                set fullName(value) {
                    var parts = value.split(" ");
                    this.firstName = parts[0];
                    this.surname = parts[1];
                }
            };

            var before = user.fullName;
            user.fullName = "Петя Иванов";

            return [
                "user.fullName до записи → " + fmt(before),
                "после user.fullName = \"Петя Иванов\" → " + fmt(user.fullName),
                "user.firstName → " + fmt(user.firstName),
                "user.surname → " + fmt(user.surname)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Object.defineProperty: дескриптор и readonly",
        `var user = {};
Object.defineProperty(user, "name", {
    value: "Вася",
    writable: false,
    configurable: false,
    enumerable: true
});
user.name = "Петя"; // TypeError в strict mode

Object.getOwnPropertyDescriptor(user, "name");

Object.defineProperty(user, "hidden", { value: 42, enumerable: false });
Object.keys(user);            // ["name"]
Object.getOwnPropertyNames(user); // ["name", "hidden"]`,
        function () {
            var user = {};
            Object.defineProperty(user, "name", {
                value: "Вася",
                writable: false,
                configurable: false,
                enumerable: true
            });

            var assignment;
            try {
                user.name = "Петя";
                assignment = "присваивание прошло";
            } catch (error) {
                assignment = error.name + ": " + error.message;
            }

            var descriptor = Object.getOwnPropertyDescriptor(user, "name");
            Object.defineProperty(user, "hidden", { value: 42, enumerable: false });

            return [
                "user.name = \"Петя\" → " + assignment,
                "user.name → " + fmt(user.name),
                "descriptor → " + fmt(descriptor),
                "Object.keys(user) → " + fmt(Object.keys(user)),
                "Object.getOwnPropertyNames(user) → " + fmt(Object.getOwnPropertyNames(user))
            ].join("\n");
        }
    );

    demo(
        "objects",
        "defineProperty и defineProperties: геттеры",
        `var user = { firstName: "Вася", surname: "Петров" };
Object.defineProperty(user, "fullName", {
    get: function () { return this.firstName + " " + this.surname; },
    set: function (value) {
        var parts = value.split(" ");
        this.firstName = parts[0];
        this.surname = parts[1];
    },
    enumerable: true,
    configurable: true
});
user.fullName = "Петя Иванов";

var target = Object.defineProperties({}, {
    firstName: { value: "Петя", enumerable: true },
    surname: { value: "Иванов", enumerable: true },
    fullName: {
        get: function () { return this.firstName + " " + this.surname; }
    }
});`,
        function () {
            var user = { firstName: "Вася", surname: "Петров" };
            Object.defineProperty(user, "fullName", {
                get: function () {
                    return this.firstName + " " + this.surname;
                },
                set: function (value) {
                    var parts = value.split(" ");
                    this.firstName = parts[0];
                    this.surname = parts[1];
                },
                enumerable: true,
                configurable: true
            });
            user.fullName = "Петя Иванов";

            var target = Object.defineProperties({}, {
                firstName: { value: "Петя", enumerable: true },
                surname: { value: "Иванов", enumerable: true },
                fullName: {
                    get: function () {
                        return this.firstName + " " + this.surname;
                    }
                }
            });

            return [
                "user.fullName → " + fmt(user.fullName),
                "user.firstName → " + fmt(user.firstName),
                "target.fullName → " + fmt(target.fullName),
                "Object.keys(target) → " + fmt(Object.keys(target)),
                "Object.getOwnPropertyNames(target) → " + fmt(Object.getOwnPropertyNames(target))
            ].join("\n");
        }
    );

    demo(
        "objects",
        "freeze, seal и preventExtensions",
        `var frozen = Object.freeze({ x: 1 });
frozen.x = 2; // TypeError в strict mode
Object.isFrozen(frozen); // true

var sealed = Object.seal({ x: 1 });
delete sealed.x; // TypeError в strict mode
sealed.x = 5;    // разрешено
Object.isSealed(sealed); // true

var ext = { x: 1 };
Object.preventExtensions(ext);
ext.y = 2; // TypeError в strict mode
Object.isExtensible(ext); // false`,
        function () {
            var log = [];

            var frozen = Object.freeze({ x: 1 });
            try {
                frozen.x = 2;
            } catch (error) {
                log.push("frozen.x = 2 → " + error.name);
            }
            log.push("frozen.x = " + frozen.x + ", isFrozen = " + Object.isFrozen(frozen));

            var sealed = Object.seal({ x: 1 });
            try {
                delete sealed.x;
            } catch (error) {
                log.push("delete sealed.x → " + error.name);
            }
            sealed.x = 5;
            log.push("sealed.x = " + sealed.x + ", isSealed = " + Object.isSealed(sealed));

            var ext = { x: 1 };
            Object.preventExtensions(ext);
            try {
                ext.y = 2;
            } catch (error) {
                log.push("ext.y = 2 → " + error.name);
            }
            log.push("ext.y = " + fmt(ext.y) + ", isExtensible = " + Object.isExtensible(ext));

            return log.join("\n");
        }
    );

    demo(
        "objects",
        "Прототипы: Object.create и __proto__",
        `var proto = { x: 10 };
var obj = Object.create(proto);
obj.x;                // 10
obj.x = 100;
obj.x;                // 100
proto.x;              // 10
Object.getPrototypeOf(obj) === proto; // true

var animal = { eats: true };
var rabbit = { jumps: true };
rabbit.__proto__ = animal;
rabbit.jumps; // true
rabbit.eats;  // true`,
        function () {
            var proto = { x: 10 };
            var obj = Object.create(proto);
            var inherited = obj.x;
            obj.x = 100;

            var animal = { eats: true };
            var rabbit = { jumps: true };
            rabbit.__proto__ = animal;

            return [
                "obj.x до записи → " + inherited,
                "obj.x после obj.x = 100 → " + obj.x,
                "proto.x → " + proto.x,
                "Object.getPrototypeOf(obj) === proto → " + fmt(Object.getPrototypeOf(obj) === proto),
                "rabbit.jumps → " + fmt(rabbit.jumps),
                "rabbit.eats → " + fmt(rabbit.eats)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Наследование через прототипы (ES5)",
        `function Person(name) { this.name = name; }
Person.prototype.greet = function () {
    return "Hello, my name is " + this.name;
};

function Developer(name, skills) {
    Person.apply(this, arguments);
    this.skills = skills || [];
}
Developer.prototype = Object.create(Person.prototype);
Developer.prototype.constructor = Developer;
Developer.prototype.getSkills = function () {
    return this.skills.join();
};

var d = new Developer("Alex", ["C#", "JS"]);
d.greet();
d.getSkills();
d instanceof Developer;
d instanceof Person;`,
        function () {
            function Person(name) {
                this.name = name;
            }
            Person.prototype.greet = function () {
                return "Hello, my name is " + this.name;
            };

            function Developer(name, skills) {
                Person.apply(this, arguments);
                this.skills = skills || [];
            }
            Developer.prototype = Object.create(Person.prototype);
            Developer.prototype.constructor = Developer;
            Developer.prototype.getSkills = function () {
                return this.skills.join();
            };

            var d = new Developer("Alex", ["C#", "JS"]);

            return [
                "d.greet() → " + fmt(d.greet()),
                "d.getSkills() → " + fmt(d.getSkills()),
                "d instanceof Developer → " + fmt(d instanceof Developer),
                "d instanceof Person → " + fmt(d instanceof Person),
                "d.constructor.name → " + fmt(d.constructor.name)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Классы ES2015: методы, static, extends, super",
        `class Point {
    constructor(x, y) { this.x = x; this.y = y; }
    static createPoint(x) { return new Point(x, 0); }
    static get Zero() { return new Point(0, 0); }
    toString() { return "(" + this.x + ", " + this.y + ")"; }
}

class ColorPoint extends Point {
    constructor(x, y, color) {
        super(x, y);
        this.color = color;
    }
    toString() { return super.toString() + " in " + this.color; }
}

var p = Point.createPoint(3);
p.toString();
Point.Zero.toString();
new ColorPoint(1, 2, "red").toString();
p instanceof Point;`,
        function () {
            class Point {
                constructor(x, y) {
                    this.x = x;
                    this.y = y;
                }
                static createPoint(x) {
                    return new Point(x, 0);
                }
                static get Zero() {
                    return new Point(0, 0);
                }
                toString() {
                    return "(" + this.x + ", " + this.y + ")";
                }
            }

            class ColorPoint extends Point {
                constructor(x, y, color) {
                    super(x, y);
                    this.color = color;
                }
                toString() {
                    return super.toString() + " in " + this.color;
                }
            }

            var p = Point.createPoint(3);
            var colorPoint = new ColorPoint(1, 2, "red");

            return [
                "Point.createPoint(3) → " + fmt(p.toString()),
                "Point.Zero → " + fmt(Point.Zero.toString()),
                "new ColorPoint(1, 2, \"red\") → " + fmt(colorPoint.toString()),
                "p instanceof Point → " + fmt(p instanceof Point),
                "colorPoint instanceof ColorPoint → " + fmt(colorPoint instanceof ColorPoint)
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Класс как выражение и super в литералах",
        `var Point = class {
    constructor(x, y) { this.x = x; this.y = y; }
    toString() { return "(" + this.x + ", " + this.y + ")"; }
};
new Point(3, 5).toString();

var animal = {
    walk() { return "I'm walking"; }
};
var rabbit = {
    __proto__: animal,
    walk() { return "rabbit: " + super.walk(); }
};
rabbit.walk();`,
        function () {
            var Point = class {
                constructor(x, y) {
                    this.x = x;
                    this.y = y;
                }
                toString() {
                    return "(" + this.x + ", " + this.y + ")";
                }
            };

            var animal = {
                walk() {
                    return "I'm walking";
                }
            };
            var rabbit = {
                __proto__: animal,
                walk() {
                    return "rabbit: " + super.walk();
                }
            };

            return [
                "new Point(3, 5).toString() → " + fmt(new Point(3, 5).toString()),
                "rabbit.walk() → " + fmt(rabbit.walk())
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Proxy: ловушки get и set",
        `var user = { name: "Alex" };
var log = [];
var proxy = new Proxy(user, {
    get: function (target, property) {
        log.push("get " + String(property));
        return String(target[property]).toUpperCase();
    },
    set: function (target, property, value) {
        log.push("set " + String(property) + " = " + value);
        target[property] = value;
        return true;
    }
});
proxy.name;             // "ALEX"
proxy.name = "Boris";
user.name;              // "Boris"
proxy.name;             // "BORIS"`,
        function () {
            var user = { name: "Alex" };
            var log = [];
            var proxy = new Proxy(user, {
                get: function (target, property) {
                    log.push("get " + String(property));
                    return String(target[property]).toUpperCase();
                },
                set: function (target, property, value) {
                    log.push("set " + String(property) + " = " + value);
                    target[property] = value;
                    return true;
                }
            });

            var firstRead = proxy.name;
            proxy.name = "Boris";
            var userValue = user.name;
            var secondRead = proxy.name;

            return [
                "proxy.name (get) → " + fmt(firstRead),
                "proxy.name = \"Boris\" (set) → user.name = " + fmt(userValue),
                "proxy.name снова → " + fmt(secondRead),
                "ловушки → " + log.join("; ")
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Модули: export и import (синтаксис)",
        `export let one = 1;
let two = 2;
export { two as twice };

export default class User { /* ... */ }

import { one, twice } from "./mod.js";
import * as numbers from "./mod.js";
import User from "./mod.js";`,
        function () {
            return [
                "Модульный код выполняется только в <script type=\"module\">.",
                "В классическом test.js синтаксис import/export недоступен —",
                "здесь показан именно синтаксис из лекции."
            ].join("\n");
        }
    );

    demo(
        "objects",
        "Применить к контакту: свойства, геттер и toString",
        `var contact = {
    name: document.querySelector("[name=exam-contact-name]").value,
    city: document.querySelector("[name=exam-contact-city]").value,
    phone: document.querySelector("[name=exam-contact-phone]").value,
    get card() { return this.name + " — " + this.city; },
    toString() { return this.card + ", " + this.phone; }
};

contact.role = "риэлтор";
contact.card;
"city" in contact;
Object.keys(contact);
String(contact);`,
        function (values) {
            var contact = {
                name: values["exam-contact-name"] || "Без имени",
                city: values["exam-contact-city"] || "Без города",
                phone: values["exam-contact-phone"] || "Без телефона",
                get card() {
                    return this.name + " — " + this.city;
                },
                toString: function () {
                    return this.card + ", " + this.phone;
                }
            };

            contact.role = "риэлтор";

            return [
                "contact.name → " + fmt(contact.name),
                "contact.card (геттер) → " + fmt(contact.card),
                "contact.role (добавлено после создания) → " + fmt(contact.role),
                "\"city\" in contact → " + fmt("city" in contact),
                "Object.keys(contact) → " + fmt(Object.keys(contact)),
                "Object.getOwnPropertyNames(contact) → " + fmt(Object.getOwnPropertyNames(contact)),
                "String(contact) → " + fmt(String(contact))
            ].join("\n");
        },
        [
            { name: "exam-contact-name", label: "Имя", type: "text", value: "Иванов Иван" },
            { name: "exam-contact-city", label: "Город", type: "text", value: "Витебск" },
            { name: "exam-contact-phone", label: "Телефон", type: "text", value: "+375 (29) 111-22-33" }
        ]
    );

    // 11c. Map, Set и буферные массивы

    demo(
        "collections",
        "Map: ключи разных типов",
        `var map = new Map();
map.set("1", "str");
map.set(1, "num");
map.set(true, "bool");
map.size;        // 3
map.get(1);      // "num"
map.get("1");    // "str"
map.delete("1");
map.has("1");    // false`,
        function () {
            var map = new Map();
            map.set("1", "str");
            map.set(1, "num");
            map.set(true, "bool");

            var size = map.size;
            var numberValue = map.get(1);
            var stringValue = map.get("1");
            map.delete("1");

            return [
                "map.size → " + size,
                "map.get(1) → " + fmt(numberValue),
                "map.get(\"1\") → " + fmt(stringValue),
                "после delete(\"1\") → map.has(\"1\") = " + fmt(map.has("1"))
            ].join("\n");
        }
    );

    demo(
        "collections",
        "Map: конструктор, цепочка set и перебор",
        `var map = new Map([["1", "str"], [1, "num"]]);
map.set(NaN, "Not a Number");
map.set(1, "one").set(2, "two");

for (var [key, value] of map) key + " = " + value;
map.keys();
map.values();
map.entries();
map.forEach(function (value, key) { /* ... */ });`,
        function () {
            var map = new Map([["1", "str"], [1, "num"]]);
            map.set(NaN, "Not a Number");
            map.set(1, "one").set(2, "two");

            var pairsText = [];
            for (var [key, value] of map) {
                pairsText.push(String(key) + " = " + value);
            }

            var forEachText = [];
            map.forEach(function (value, key) {
                forEachText.push(String(key) + " = " + value);
            });

            return [
                "map.keys() → " + fmt(Array.from(map.keys())),
                "map.values() → " + fmt(Array.from(map.values())),
                "map.entries() → " + fmt(Array.from(map.entries())),
                "for...of → " + pairsText.join("; "),
                "forEach → " + forEachText.join("; "),
                "map.size → " + map.size
            ].join("\n");
        }
    );

    demo(
        "collections",
        "Set: уникальные значения",
        `var set = new Set([1, "2", false]);
set.add(NaN).add(1).add("2");
set.size; // 4
set.forEach(function (value, key) { /* ... */ });
set.delete(false);
for (var value of set.values()) value;`,
        function () {
            var set = new Set([1, "2", false]);
            set.add(NaN).add(1).add("2");
            var size = set.size;
            var values = [];
            for (var value of set.values()) {
                values.push(value);
            }
            set.delete(false);

            return [
                "set.size после add(NaN), add(1), add(\"2\") → " + size,
                "set.values() → " + fmt(values),
                "после delete(false) → " + fmt(Array.from(set.values())),
                "set.has(NaN) → " + fmt(set.has(NaN))
            ].join("\n");
        }
    );

    demo(
        "collections",
        "WeakMap на элементах страницы",
        `var wm = new WeakMap();
var element = document.getElementById("exam-style");
wm.set(element, "обработчик события");
wm.has(element); // true
wm.get(element); // "обработчик события"

typeof wm.size;    // "undefined"
typeof wm.forEach; // "undefined"

new WeakMap().set("строка", 1); // TypeError`,
        function () {
            var wm = new WeakMap();
            var element = document.getElementById("exam-style");
            wm.set(element, "обработчик события");

            var invalid;
            try {
                new WeakMap().set("строка", 1);
            } catch (error) {
                invalid = error.name + ": " + error.message;
            }

            return [
                "wm.has(element) → " + fmt(wm.has(element)),
                "wm.get(element) → " + fmt(wm.get(element)),
                "typeof wm.size → " + fmt(typeof wm.size),
                "typeof wm.forEach → " + fmt(typeof wm.forEach),
                "new WeakMap().set(\"строка\", 1) → " + invalid
            ].join("\n");
        }
    );

    demo(
        "collections",
        "WeakSet: только объекты",
        `var ws = new WeakSet();
var obj = {};
ws.add(obj);
ws.has(obj); // true
ws.has({});  // false

ws.add(1); // TypeError`,
        function () {
            var ws = new WeakSet();
            var obj = {};
            ws.add(obj);

            var invalid;
            try {
                ws.add(1);
            } catch (error) {
                invalid = error.name + ": " + error.message;
            }

            return [
                "ws.has(obj) → " + fmt(ws.has(obj)),
                "ws.has({}) → " + fmt(ws.has({})),
                "ws.add(1) → " + invalid,
                "typeof ws.size → " + fmt(typeof ws.size)
            ].join("\n");
        }
    );

    demo(
        "collections",
        "ArrayBuffer и DataView",
        `var buffer = new ArrayBuffer(80);
var dv = new DataView(buffer);

dv.setInt32(0, -10, false);
dv.getInt32(0, false); // -10

dv.setInt32(4, 0x01020304, true);
dv.getUint8(4); // 4 (little-endian)
dv.getUint8(7); // 1`,
        function () {
            var buffer = new ArrayBuffer(80);
            var dv = new DataView(buffer);
            dv.setInt32(0, -10, false);
            dv.setInt32(4, 0x01020304, true);

            return [
                "buffer.byteLength → " + buffer.byteLength,
                "getInt32(0, false) → " + dv.getInt32(0, false),
                "getInt32(4, true) → 0x" + dv.getInt32(4, true).toString(16),
                "getUint8(4) → " + dv.getUint8(4),
                "getUint8(7) → " + dv.getUint8(7),
                "getUint8(8) → " + dv.getUint8(8)
            ].join("\n");
        }
    );

    demo(
        "collections",
        "Типизированные массивы",
        `var arr1 = new Int32Array(10);
arr1[0] = 10;
arr1[1] = 20;
Array.from(arr1); // [10, 20, 0, 0, ...]

var clamped = new Uint8ClampedArray(3);
clamped[0] = 300; // 255
clamped[1] = -5;  // 0
clamped[2] = 100; // 100

var u8 = new Uint8Array(1);
u8[0] = 300;      // 44 (младший байт)`,
        function () {
            var arr1 = new Int32Array(10);
            arr1[0] = 10;
            arr1[1] = 20;

            var clamped = new Uint8ClampedArray(3);
            clamped[0] = 300;
            clamped[1] = -5;
            clamped[2] = 100;

            var u8 = new Uint8Array(1);
            u8[0] = 300;

            return [
                "Int32Array(10) → " + fmt(arr1),
                "Uint8ClampedArray: 300, -5, 100 → " + fmt(clamped),
                "Uint8Array: 300 → " + fmt(u8[0]),
                "arr1 instanceof Int32Array → " + fmt(arr1 instanceof Int32Array)
            ].join("\n");
        }
    );

    demo(
        "collections",
        "Применить к городам: Set и Map с подсчётом",
        `var cities = document.querySelector("[name=exam-cities]").value
    .split(",").map(s => s.trim()).filter(Boolean);

var unique = new Set(cities);
var counts = new Map();
cities.forEach(city => counts.set(city, (counts.get(city) || 0) + 1));

unique.size;
Array.from(unique);
Array.from(counts.entries());`,
        function (values) {
            var cities = String(values["exam-cities"] || "")
                .split(",")
                .map(function (item) {
                    return item.trim();
                })
                .filter(function (item) {
                    return item !== "";
                });

            var unique = new Set(cities);
            var counts = new Map();
            cities.forEach(function (city) {
                counts.set(city, (counts.get(city) || 0) + 1);
            });

            return [
                "введено → " + fmt(cities),
                "new Set(cities) → " + fmt(unique),
                "unique.size → " + unique.size,
                "Array.from(unique) → " + fmt(Array.from(unique)),
                "Map с количеством повторов → " + fmt(counts),
                "counts.get(первый город) → " + fmt(counts.get(cities[0]))
            ].join("\n");
        },
        [
            {
                name: "exam-cities",
                label: "Города (через запятую)",
                type: "text",
                value: "Витебск, Полоцк, Витебск, Орша, Полоцк",
                width: "300px"
            }
        ]
    );

    // 11c. Асинхронность, Promise и XHR

    demo(
        "async",
        "setTimeout и порядок выполнения",
        `function func(str) { console.log(str); }

console.log("Start");
setTimeout(func, 120, "Timer 120ms");
console.log("Stop");`,
        async function () {
            var log = ["Start"];
            await new Promise(function (resolve) {
                setTimeout(function () {
                    log.push("Timer 120ms");
                    resolve();
                }, 120);
                log.push("Stop");
            });
            return "порядок → " + log.join(" → ");
        }
    );

    demo(
        "async",
        "clearTimeout отменяет таймер",
        `var fired = false;
var id = setTimeout(function () { fired = true; }, 100);
clearTimeout(id);

setTimeout(function () {
    console.log(fired); // false
}, 150);`,
        async function () {
            var fired = false;
            var id = window.setTimeout(function () {
                fired = true;
            }, 100);
            window.clearTimeout(id);
            await wait(150);
            return "таймер сработал? → " + fmt(fired);
        }
    );

    demo(
        "async",
        "Promise: resolve, reject, then и catch",
        `var fulfilled = new Promise(function (resolve) {
    resolve("result");
});

var rejected = new Promise(function (resolve, reject) {
    reject(new Error("boom"));
});

fulfilled.then(function (result) { return result; });
rejected.catch(function (error) { return error.message; });`,
        async function () {
            var fulfilled = await new Promise(function (resolve) {
                resolve("result");
            });

            var rejected = await new Promise(function (resolve, reject) {
                reject(new Error("boom"));
            }).catch(function (error) {
                return error.message;
            });

            return [
                "fulfilled → " + fmt(fulfilled),
                "rejected.catch → " + fmt(rejected)
            ].join("\n");
        }
    );

    demo(
        "async",
        "Цепочка промисов",
        `wait(40, 1)
    .then(function (value) { return value + 1; })
    .then(function (value) { return value * 10; })
    .then(function (value) { return "итог: " + value; })
    .catch(function (error) { return "ошибка: " + error.message; });`,
        async function () {
            var value = await wait(40, 1)
                .then(function (item) {
                    return item + 1;
                })
                .then(function (item) {
                    return item * 10;
                })
                .then(function (item) {
                    return "итог: " + item;
                });

            var caught = await wait(20, 2)
                .then(function () {
                    throw new Error("сбой в цепочке");
                })
                .catch(function (error) {
                    return "поймано: " + error.message;
                });

            return value + "\n" + caught;
        }
    );

    demo(
        "async",
        "Promise.all и Promise.race",
        `Promise.all([
    wait(50, "A"),
    wait(80, "B"),
    Promise.resolve("C")
]); // ["A", "B", "C"]

Promise.race([
    wait(60, "быстрый"),
    wait(120, "медленный")
]); // "быстрый"`,
        async function () {
            var all = await Promise.all([
                wait(50, "A"),
                wait(80, "B"),
                Promise.resolve("C")
            ]);

            var race = await Promise.race([
                wait(60, "быстрый"),
                wait(120, "медленный")
            ]);

            return [
                "Promise.all → " + fmt(all),
                "Promise.race → " + fmt(race)
            ].join("\n");
        }
    );

    demo(
        "async",
        "Промисификация XMLHttpRequest",
        `function httpGet(url) {
    return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        xhr.open("GET", url, true);
        xhr.onload = function () {
            if (this.status === 200) resolve(this.responseText);
            else reject(new Error(this.status + " " + this.statusText));
        };
        xhr.onerror = function () {
            reject(new Error("Network Error"));
        };
        xhr.send();
    });
}

var raw = await httpGet("/api/contacts/");
var data = JSON.parse(raw);
data.count;`,
        async function () {
            function httpGet(url) {
                return new Promise(function (resolve, reject) {
                    var xhr = new XMLHttpRequest();
                    xhr.open("GET", url, true);
                    xhr.onload = function () {
                        if (this.status === 200) {
                            resolve(this.responseText);
                        } else {
                            reject(new Error(this.status + " " + this.statusText));
                        }
                    };
                    xhr.onerror = function () {
                        reject(new Error("Network Error"));
                    };
                    xhr.send();
                });
            }

            var raw = await httpGet("/api/contacts/");
            var data = JSON.parse(raw);

            return [
                "GET /api/contacts/ → 200",
                "data.count → " + data.count,
                "первый сотрудник → " + fmt(data.results[0].full_name),
                "полей у записи → " + Object.keys(data.results[0]).length
            ].join("\n");
        }
    );

    demo(
        "async",
        "Генератор и Promise (execute)",
        `function* showUserAvatar() {
    var user = yield wait(30, "user.json");
    var avatar = yield wait(30, "avatar:" + user);
    return "готово: " + avatar;
}

function execute(generator, value) {
    var next = generator.next(value);
    if (!next.done) {
        return next.value.then(function (result) {
            return execute(generator, result);
        });
    }
    return next.value;
}

execute(showUserAvatar());`,
        async function () {
            function* showSteps() {
                var user = yield wait(30, "user.json");
                var avatar = yield wait(30, "avatar:" + user);
                return "готово: " + avatar;
            }

            function execute(generator, value) {
                var next = generator.next(value);
                if (!next.done) {
                    return next.value.then(function (result) {
                        return execute(generator, result);
                    });
                }
                return next.value;
            }

            return await execute(showSteps());
        }
    );

    demo(
        "async",
        "Применить к таймеру: setTimeout с введённой задержкой",
        `var delay = Number(document.querySelector("[name=exam-delay]").value);
var started = performance.now();

setTimeout(function () {
    console.log("прошло", Math.round(performance.now() - started), "мс");
}, delay);`,
        async function (values) {
            var delay = Number(values["exam-delay"]);
            if (Number.isNaN(delay)) {
                delay = 0;
            }
            delay = Math.max(0, Math.min(2000, delay));

            var started = window.performance && window.performance.now
                ? window.performance.now()
                : Date.now();

            await wait(delay);

            var finished = window.performance && window.performance.now
                ? window.performance.now()
                : Date.now();

            return [
                "запрошенная задержка → " + delay + " мс",
                "фактически прошло → " + Math.round(finished - started) + " мс",
                "таймер сработал после текущего стека вызовов"
            ].join("\n");
        },
        [
            { name: "exam-delay", label: "Задержка, мс", type: "number", value: "300", min: "0", max: "2000", step: "50" }
        ]
    );

    // Запуск примеров

    function clearOutput() {
        output.textContent = "";
    }

    function setStatus(text) {
        if (status) {
            status.textContent = text;
        }
    }

    function setBusy(value) {
        busy = value;
        buttons.forEach(function (button) {
            button.disabled = value;
        });
        Array.prototype.forEach.call(output.querySelectorAll("[data-demo-apply]"), function (button) {
            button.disabled = value;
        });
    }

    function appendGroup(text) {
        var heading = document.createElement("h3");
        heading.className = "exam-group-title";
        heading.textContent = text;
        output.appendChild(heading);
    }

    function buildControls(item) {
        if (!item.controls || !item.controls.length) {
            return null;
        }

        var wrap = document.createElement("div");
        wrap.className = "exam-case__controls";

        item.controls.forEach(function (control) {
            var label = document.createElement("label");
            label.className = "exam-case__control";

            var caption = document.createElement("span");
            caption.textContent = control.label;

            var field;
            if (control.type === "select") {
                field = document.createElement("select");
                (control.options || []).forEach(function (option) {
                    var element = document.createElement("option");
                    element.value = option[0];
                    element.textContent = option[1];
                    field.appendChild(element);
                });
                field.value = control.value;
            } else {
                field = document.createElement("input");
                field.type = control.type || "text";
                field.value = control.value;
                if (control.placeholder) {
                    field.placeholder = control.placeholder;
                }
                if (control.min !== undefined) {
                    field.min = control.min;
                }
                if (control.max !== undefined) {
                    field.max = control.max;
                }
                if (control.step !== undefined) {
                    field.step = control.step;
                }
            }

            field.name = control.name;
            if (control.width) {
                field.style.width = control.width;
            }

            label.appendChild(caption);
            label.appendChild(field);
            wrap.appendChild(label);
        });

        return wrap;
    }

    function readControls(wrap) {
        var values = {};
        if (!wrap) {
            return values;
        }

        Array.prototype.forEach.call(wrap.querySelectorAll("input, select, textarea"), function (field) {
            values[field.name] = field.value;
        });

        return values;
    }

    function appendCase(item) {
        var card = document.createElement("article");
        card.className = "exam-case";

        var head = document.createElement("div");
        head.className = "exam-case__head";

        var title = document.createElement("h4");
        title.textContent = item.title;

        var applyButton = document.createElement("button");
        applyButton.type = "button";
        applyButton.className = "exam-case__apply button-secondary";
        applyButton.setAttribute("data-demo-apply", "");
        applyButton.textContent = "Применить";
        applyButton.disabled = busy;

        head.appendChild(title);
        head.appendChild(applyButton);

        var controls = buildControls(item);

        var resultBlock = document.createElement("pre");
        resultBlock.className = "exam-case__result";
        resultBlock.setAttribute("data-demo-result", "");
        resultBlock.textContent = "ещё не применено";

        var source = document.createElement("details");
        source.className = "exam-case__source";
        var summary = document.createElement("summary");
        summary.textContent = "Исходный код (для пояснения)";
        var codeBlock = document.createElement("pre");
        codeBlock.className = "exam-case__code";
        var code = document.createElement("code");
        code.textContent = item.code;
        codeBlock.appendChild(code);
        source.appendChild(summary);
        source.appendChild(codeBlock);

        card.appendChild(head);
        if (controls) {
            card.appendChild(controls);
        }
        card.appendChild(resultBlock);
        card.appendChild(source);
        output.appendChild(card);

        var view = {
            card: card,
            result: resultBlock,
            apply: applyButton,
            controls: controls,
            values: function () {
                return readControls(controls);
            }
        };

        applyButton.addEventListener("click", function () {
            if (busy) {
                return;
            }

            var token = ++runId;
            setBusy(true);
            setStatus("Применяем: " + item.title + "…");

            runDemo(item, view, token, view.values()).finally(function () {
                if (token === runId) {
                    setBusy(false);
                    setStatus("Пример применён: " + item.title + ".");
                }
            });
        });

        return view;
    }

    function withTimeout(promise, ms) {
        return new Promise(function (resolve, reject) {
            var timer = window.setTimeout(function () {
                reject(new Error("Пример не завершился за " + ms + " мс"));
            }, ms);

            Promise.resolve(promise).then(
                function (value) {
                    window.clearTimeout(timer);
                    resolve(value);
                },
                function (error) {
                    window.clearTimeout(timer);
                    reject(error);
                }
            );
        });
    }

    async function runDemo(item, view, token, values) {
        view.card.classList.remove("is-ok", "is-error");
        view.result.textContent = "выполняется…";

        try {
            var value = await withTimeout(item.run(values || {}), 4000);
            if (token !== undefined && token !== runId) {
                return;
            }
            view.result.textContent = value === undefined ? "undefined" : String(value);
            view.card.classList.add("is-ok");
        } catch (error) {
            if (token !== undefined && token !== runId) {
                return;
            }
            view.result.textContent = error && error.name
                ? error.name + ": " + error.message
                : String(error);
            view.card.classList.add("is-error");
        }
    }

    async function runCategory(category, token) {
        var selected = category === "all"
            ? demos
            : demos.filter(function (item) {
                return item.category === category;
            });

        clearOutput();
        var started = window.performance && window.performance.now
            ? window.performance.now()
            : Date.now();
        var lastCategory = null;

        for (var index = 0; index < selected.length; index += 1) {
            if (token !== runId) {
                return;
            }

            var item = selected[index];
            if (category === "all" && item.category !== lastCategory) {
                appendGroup(categoryTitle(item.category));
                lastCategory = item.category;
            }

            var view = appendCase(item);
            await runDemo(item, view, token, view.values());

            if (token !== runId) {
                return;
            }
        }

        var finished = window.performance && window.performance.now
            ? window.performance.now()
            : Date.now();

        setStatus("Готово: " + selected.length + " " + plural(selected.length, "пример", "примера", "примеров") + " за " + Math.round(finished - started) + " мс.");
    }

    async function start(category) {
        if (busy) {
            return;
        }

        var token = ++runId;
        setBusy(true);
        setStatus("Выполняем примеры: " + categoryTitle(category) + "…");

        try {
            await runCategory(category, token);
        } catch (error) {
            setStatus("Ошибка запуска: " + error.message);
        } finally {
            if (token === runId) {
                setBusy(false);
            }
        }
    }

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            buttons.forEach(function (other) {
                other.classList.toggle("is-active", other === button);
            });
            start(button.dataset.demoRun || "all");
        });
    });

    if (clearButton) {
        clearButton.addEventListener("click", function () {
            runId += 1;
            clearOutput();
            setBusy(false);
            buttons.forEach(function (button) {
                button.classList.remove("is-active");
            });
            setStatus("Вывод очищен.");
        });
    }

    window.__examDemoRun = function (category) {
        var token = ++runId;
        setBusy(true);
        setStatus("Выполняем примеры: " + categoryTitle(category || "all") + "…");
        return runCategory(category || "all", token).finally(function () {
            if (token === runId) {
                setBusy(false);
            }
        });
    };
})();
