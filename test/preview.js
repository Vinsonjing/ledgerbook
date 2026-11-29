(() => {
  // test/obsidian-stub.ts
  var ItemView = class {
    constructor(leaf) {
      this.leaf = leaf;
      this.app = {};
      this.containerEl = document.createElement("div");
      this.containerEl.className = "workspace-leaf-content";
      this.contentEl = document.createElement("div");
      this.contentEl.className = "view-content";
      this.containerEl.appendChild(this.contentEl);
    }
    registerDomEvent(el2, type, cb) {
      el2.addEventListener(type, cb);
    }
    registerEvent() {
    }
    addAction() {
    }
  };
  var Modal = class {
    constructor(app) {
      this.app = app;
      this.containerEl = document.createElement("div");
      this.containerEl.className = "modal-container";
      this.modalEl = document.createElement("div");
      this.modalEl.className = "modal";
      this.titleEl = document.createElement("div");
      this.titleEl.className = "modal-title";
      this.contentEl = document.createElement("div");
      this.contentEl.className = "modal-content";
      this.modalEl.appendChild(this.titleEl);
      this.modalEl.appendChild(this.contentEl);
      this.containerEl.appendChild(this.modalEl);
    }
    open() {
      document.body.appendChild(this.containerEl);
      this.onOpen?.();
    }
    close() {
      this.onClose?.();
      this.containerEl.remove();
    }
  };
  var PluginSettingTab = class {
    constructor(app, _plugin) {
      this.app = app;
      this.containerEl = document.createElement("div");
    }
  };
  var Setting = class {
    constructor(containerEl) {
      this.components = [];
      this.settingEl = document.createElement("div");
      this.settingEl.className = "setting-item";
      const info = document.createElement("div");
      info.className = "setting-item-info";
      this.nameEl = document.createElement("div");
      this.nameEl.className = "setting-item-name";
      this.descEl = document.createElement("div");
      this.descEl.className = "setting-item-description";
      info.appendChild(this.nameEl);
      info.appendChild(this.descEl);
      this.controlEl = document.createElement("div");
      this.controlEl.className = "setting-item-control";
      this.settingEl.appendChild(info);
      this.settingEl.appendChild(this.controlEl);
      containerEl.appendChild(this.settingEl);
    }
    setName(v) {
      this.nameEl.textContent = v;
      return this;
    }
    setDesc(v) {
      this.descEl.textContent = v;
      return this;
    }
    setHeading() {
      this.settingEl.classList.add("setting-item-heading");
      return this;
    }
    setClass(cls) {
      this.settingEl.classList.add(...cls.split(/\s+/).filter(Boolean));
      return this;
    }
    mount(node, api) {
      this.controlEl.appendChild(node);
      this.components.push(api);
      return api;
    }
    addText(cb) {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "setting-item-input";
      const api = {
        inputEl: input,
        setPlaceholder: (t2) => (input.placeholder = t2, api),
        setValue: (t2) => (input.value = t2, api),
        getValue: () => input.value,
        onChange: (fn) => (input.addEventListener("input", () => fn(input.value)), api),
        setDisabled: (d) => (input.disabled = d, api)
      };
      this.mount(input, api);
      cb?.(api);
      return this;
    }
    addToggle(cb) {
      const wrap = document.createElement("div");
      wrap.className = "checkbox-container";
      const input = document.createElement("input");
      input.type = "checkbox";
      wrap.appendChild(input);
      const api = {
        toggleEl: wrap,
        setValue: (v) => {
          input.checked = v;
          wrap.classList.toggle("is-enabled", v);
          return api;
        },
        getValue: () => input.checked,
        onChange: (fn) => (input.addEventListener("change", () => {
          wrap.classList.toggle("is-enabled", input.checked);
          fn(input.checked);
        }), api)
      };
      this.mount(wrap, api);
      cb?.(api);
      return this;
    }
    addDropdown(cb) {
      const select = document.createElement("select");
      select.className = "dropdown";
      const api = {
        selectEl: select,
        addOption: (k, v) => (select.appendChild(Object.assign(document.createElement("option"), { value: k, textContent: v })), api),
        addOptions: (o) => (Object.entries(o).forEach(([k, v]) => api.addOption(k, v)), api),
        setValue: (v) => (select.value = v, api),
        getValue: () => select.value,
        onChange: (fn) => (select.addEventListener("change", () => fn(select.value)), api)
      };
      this.mount(select, api);
      cb?.(api);
      return this;
    }
    addButton(cb) {
      const btn = document.createElement("button");
      btn.type = "button";
      const api = {
        buttonEl: btn,
        setButtonText: (t2) => (btn.textContent = t2, api),
        setCta: () => (btn.classList.add("mod-cta"), api),
        setWarning: () => (btn.classList.add("mod-warning"), api),
        setIcon: () => api,
        setTooltip: (t2) => (btn.title = t2, api),
        setDisabled: (d) => (btn.disabled = d, api),
        onClick: (fn) => (btn.addEventListener("click", fn), api)
      };
      this.mount(btn, api);
      cb?.(api);
      return this;
    }
    addExtraButton(cb) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "extra-setting-button";
      const api = {
        extraSettingsEl: btn,
        setIcon: () => api,
        setTooltip: (t2) => (btn.title = t2, api),
        onClick: (fn) => (btn.addEventListener("click", fn), api)
      };
      this.mount(btn, api);
      cb?.(api);
      return this;
    }
  };
  var Notice = class {
    constructor(msg) {
      console.log("[Notice]", msg);
    }
  };
  var TFile = class {
  };
  function normalizePath(p) {
    return p.replace(/\\/g, "/").replace(/^\/+/, "");
  }
  function setIcon(el2, name) {
    const icons = {
      "chevron-left": "M15 18l-6-6 6-6",
      "chevron-right": "M9 18l6-6-6-6",
      plus: "M12 5v14M5 12h14",
      "trash-2": "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
      "file-text": "M14 2H6v20h12V8zM14 2v6h6",
      "calendar-days": "M3 5h18v16H3zM3 9h18M8 3v4M16 3v4",
      "calendar-range": "M3 5h18v16H3zM3 9h18M8 3v4M16 3v4M7 13h3M14 13h3",
      "pie-chart": "M12 3v9h9M12 21a9 9 0 100-18",
      wallet: "M3 7h16v12H3zM3 7l2-3h12l2 3M16 13h2",
      search: "M21 21l-4.3-4.3M19 11a8 8 0 11-16 0 8 8 0 0116 0",
      pencil: "M17 3a2.85 2.85 0 114 4L7.5 20.5 2 22l1.5-5.5z",
      x: "M18 6L6 18M6 6l12 12",
      package: "M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"
    };
    const d = icons[name] || "M12 12h.01";
    el2.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  }
  var proto = HTMLElement.prototype;
  if (!proto.addClass) {
    proto.addClass = function(...cls) {
      cls.filter(Boolean).forEach((c) => this.classList.add(c));
      return this;
    };
    proto.removeClass = function(...cls) {
      cls.filter(Boolean).forEach((c) => this.classList.remove(c));
      return this;
    };
    proto.toggleClass = function(cls, value) {
      this.classList.toggle(cls, value);
      return this;
    };
    proto.setText = function(text) {
      this.textContent = text;
      return this;
    };
    proto.empty = function() {
      while (this.firstChild) this.removeChild(this.firstChild);
      return this;
    };
    proto.createEl = function(tag, opts = {}) {
      const node = document.createElement(tag);
      if (opts.cls) node.className = opts.cls;
      if (opts.text) node.textContent = opts.text;
      this.appendChild(node);
      return node;
    };
    proto.createDiv = function(opts = {}) {
      return this.createEl("div", opts);
    };
  }
  var Menu = class {
    addItem(cb) {
      cb({
        setTitle: () => this,
        setIcon: () => this,
        setSection: () => this,
        setDisabled: () => this,
        onClick: () => this,
        setChecked: () => this
      });
      return this;
    }
    addSeparator() {
      return this;
    }
    showAtMouseEvent() {
    }
    showAtPosition() {
    }
  };

  // src/constants.ts
  var VIEW_TYPE_MONTH = "finance-ledger-month";
  var VIEW_TYPE_YEAR = "finance-ledger-year";
  var VIEW_TYPE_STATS = "finance-ledger-stats";
  var VIEW_TYPE_SERVICE = "finance-ledger-service";
  var VIEW_TYPE_LIST = "finance-ledger-list";
  var VIEW_TYPE_SAVING = "finance-ledger-saving";
  var VIEW_TYPE_GOODS = "finance-ledger-goods";
  var VIEW_TYPE_TRIP = "finance-ledger-trip";
  var VIEW_TYPE_TRAIN = "finance-ledger-train";

  // src/workout-bridge.ts
  var external = null;
  function allWorkouts(data2) {
    return external ?? data2.workouts;
  }

  // src/i18n/en.ts
  var EN = {
    // ---- 插件外壳 / 命令面板 ----
    "\u8D22\u52A1\u8D26\u672C": "Ledgerbook",
    "\u6253\u5F00\u8D22\u52A1\u8D26\u672C": "Open Ledgerbook",
    "\u6253\u5F00\u5E74\u5EA6\u6C47\u603B": "Open yearly summary",
    "\u6253\u5F00\u660E\u7EC6\uFF08\u7B5B\u9009 / \u6279\u91CF\u4FEE\u6539\uFF09": "Open details (filter / bulk edit)",
    "\u6253\u5F00\u5927\u4EF6\uFF08\u670D\u5F79\u4E2D\u7684\u8010\u7528\u54C1\uFF09": "Open durable items",
    "\u6253\u5F00\u50A8\u84C4\uFF08\u6BCF\u6708\u6284\u4E00\u6B21\u4F59\u989D\uFF09": "Open savings (monthly balance)",
    "\u6253\u5F00\u7269\u54C1\uFF08\u6BD4\u5355\u4EF7\uFF09": "Open goods (unit price)",
    "\u6253\u5F00\u51FA\u5DEE\u62A5\u9500\u5355\uFF08\u603B\u89C8\uFF09": "Open trip reimbursements",
    "\u65B0\u5EFA\u51FA\u5DEE\u62A5\u9500\u5355": "New trip reimbursement",
    "\u8BB0\u4E00\u4EF6\u7269\u54C1\uFF08\u5BB9\u91CF + \u4EF7\u683C\uFF09": "Log a goods purchase (size + price)",
    "\u8BB0\u4E00\u7B14": "Add an entry",
    "\u8BB0\u4E00\u7B14\u6536\u5165": "Add income",
    "\u641C\u7D22\u8D26\u76EE": "Search ledger",
    "\u4ECE\u78C1\u76D8\u91CD\u65B0\u8BFB\u53D6\u8D26\u672C\uFF08\u6570\u636E\u4E0D\u663E\u793A\u65F6\u7528\uFF09": "Reload ledger from disk",
    "\u7ACB\u5373\u5907\u4EFD\u8D26\u672C": "Back up ledger now",
    // ---- 首页卡片 ----
    "\u5E74\u5EA6\u76EE\u6807": "Yearly goal",
    "\u5927\u4EF6": "Durable items",
    "\u7CDF\u7CD5\u7684\u652F\u51FA": "Bad spending",
    "\u597D\u8FD0\u591A\u591A": "Lucky money",
    "\u5361\u7247\u6807\u9898": "Card title",
    "\u6539\u8FD9\u5F20\u5361\u7247\u7684\u6807\u9898\u548C\u56FE\u6807": "Change this card's title and icon",
    "\u6362\u56FE\u6807": "Change icon",
    "\u6062\u590D\u9ED8\u8BA4": "Reset to default",
    "\u8FD9\u5F20\u5361\u7247\u53EB\u4EC0\u4E48\uFF0C\u7531\u4F60\u5B9A\u3002": "Name this card whatever you like.",
    "\u6807\u9898\u524D\u9762\u4F1A\u81EA\u52A8\u5E26\u4E0A {year}\uFF0C\u8FD9\u91CC\u53EA\u5199\u540E\u534A\u53E5\u3002": "The year {year} is added automatically; write only the rest.",
    // ---- 记账弹窗 ----
    "\u652F\u51FA\u5206\u7C7B": "Expense category",
    "\u6536\u5165\u5206\u7C7B": "Income category",
    "\u7BA1\u7406\u8FD9\u4E00\u7EC4\u5206\u7C7B\uFF1A\u6539\u540D\u3001\u989C\u8272\u3001\u56FE\u6807\u3001\u6392\u5E8F\u3001\u505C\u7528\u3001\u5E76\u5165": "Manage this group: rename, color, icon, order, archive, merge",
    "\u5907\u6CE8": "Note",
    "\u53EF\u4EE5\u7A7A\u7740\u3002\u5199\u70B9\u7EC6\u8282\uFF1A\u548C\u8C01\u3001\u5728\u54EA\u3001\u4E3A\u4EC0\u4E48": "Optional. Add detail: with whom, where, why",
    "\u81EA\u5B9A\u4E49\u5C5E\u6027": "Custom fields",
    "\u53F3\u952E\u5B57\u6BB5\u53EF\u4EE5\u5220\u6389\u5B83": "Right-click a field to delete it",
    "\u52A0\u4E00\u4E2A\u81EA\u5DF1\u7684\u5B57\u6BB5\uFF08\u652F\u4ED8\u65B9\u5F0F\u3001\u62A5\u9500\u4EBA\u3001\u9879\u76EE\u4EE3\u53F7\u2026\uFF09": "Add your own field (payment method, approver, project code\u2026)",
    "\u65B0\u5EFA": "New",
    "\u5206\u7C7B\u540D": "Category name",
    "\u586B\u70B9": "Fill in",
    "\u91D1\u989D": "Amount",
    "\u4E0B\u62C9\u5B57\u6BB5\u81F3\u5C11\u8981\u6709\u4E24\u4E2A\u9009\u9879": "A dropdown needs at least two options",
    "\u9009\u9879\uFF0C\u7528\u9017\u53F7\u9694\u5F00\uFF08\u73B0\u91D1,\u5237\u5361,\u8F6C\u8D26\uFF09": "Options, comma separated (cash, card, transfer)",
    "\u5B57\u6BB5\u540D\uFF08\u652F\u4ED8\u65B9\u5F0F / \u62A5\u9500\u4EBA\uFF09": "Field name (payment method / approver)",
    // ---- 分类管理浮层 ----
    "\u5206\u7C7B": "Categories",
    "\u7269\u54C1\u5206\u7C7B": "Goods categories",
    "\u8FD9\u91CC\u7684\u5355\u4F4D\u51B3\u5B9A\u300C\u7269\u54C1\u300D\u9875\u600E\u4E48\u6BD4\u4EF7\uFF1A\u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\u3002\u6539\u5B8C\u56DE\u539F\u9875\u9762\u7EE7\u7EED\u586B\uFF0C\u4E0D\u4F1A\u4E22\u3002": "Units decide how goods are compared: same category, same unit. Your form stays open.",
    "\u8FD8\u6CA1\u6709\u5206\u7C7B\u3002\u4E0B\u9762\u8D77\u4E2A\u540D\u5B57\u5C31\u80FD\u52A0\u4E00\u4E2A\u3002": "No categories yet. Type a name below to add one.",
    "\u5220\u9664\u5206\u7C7B": "Delete category",
    "\u5220\u9664": "Delete",
    "\u53D6\u6D88": "Cancel",
    "\u4E0A\u79FB": "Move up",
    "\u4E0B\u79FB": "Move down",
    "\u505C\u7528": "Archive",
    "\u6062\u590D\u542F\u7528": "Unarchive",
    "\u5E76\u5165": "Merge",
    "\u5DF2\u7ECF\u6709\u53EB\u300C{name}\u300D\u7684\u5206\u7C7B\u4E86": "A category named \u201C{name}\u201D already exists",
    "\u5DF2\u7ECF\u6709\u53EB\u300C{name}\u300D\u7684\u5206\u7C7B\u4E86\uFF0C\u76F4\u63A5\u7528\u90A3\u4E2A\u5C31\u884C": "\u201C{name}\u201D already exists \u2014 using that one",
    // ---- 设置页 ----
    "\u6570\u636E": "Data",
    "\u754C\u9762": "Interface",
    "\u8BB0\u8D26": "Bookkeeping",
    "\u5206\u7C7B\u4E0E\u5355\u4F4D": "Categories and units",
    "\u5BFC\u5165\u4E0E\u5BFC\u51FA": "Import and export",
    "\u4F7F\u7528\u63D0\u793A": "Tips",
    "\u7BA1\u7406": "Manage",
    "\u754C\u9762\u8BED\u8A00": "Interface language",
    "\u8DDF\u968F Obsidian": "Follow Obsidian",
    "\u754C\u9762\u8BED\u8A00\u3002\u8DDF\u968F Obsidian \u8D70\uFF1B\u82F1\u6587\u76EE\u524D\u53EA\u7FFB\u4E86\u5916\u58F3\u3001\u9996\u9875\u5361\u7247\u548C\u8BB0\u8D26\u8868\u5355\u3002": "Interface language. \u201CFollow Obsidian\u201D tracks the app language; English currently covers the shell, cards, and the entry form.",
    "\u8BB0\u8D26\u65F6\u70B9\u300C\u652F\u51FA\u5206\u7C7B\u300D\u53F3\u8FB9\u7684\u300C\u7BA1\u7406\u300D\uFF0C\u5C31\u80FD\u6539\u540D\u3001\u6362\u8272\u3001\u505C\u7528\uFF1B\u8FD9\u4E00\u9875\u9002\u5408\u6279\u91CF\u6536\u62FE\u548C\u8C03\u6574\u987A\u5E8F\u3002": "Use \u201CManage\u201D next to the category while recording to rename, recolor or archive it. This page is for bulk cleanup and reordering.",
    "\u300C\u8BA1\u5165\u603B\u989D\u300D\u5728\u8FD9\u91CC\u6539 \u2014\u2014 \u52FE\u4E0A\u4E4B\u540E\uFF0C\u8FD9\u7C7B\u6536\u5165\u4F1A\u62FF\u53BB\u62B5\u5F53\u6708\u8D85\u652F\u3002": "\u201CCounts toward the total\u201D lives here: income flagged this way offsets this month's overspending.",
    "\u5355\u4F4D\u51B3\u5B9A\u7269\u54C1\u9875\u600E\u4E48\u6BD4\u4EF7\uFF1A\u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\u3002": "The unit decides how goods are compared: only the same category and unit are comparable.",
    "\u6539\u5B8C\u56DE\u539F\u9875\u9762\u7EE7\u7EED\u586B\uFF0C\u4E0D\u4F1A\u4E22\u3002": "Your form stays open \u2014 go back and keep typing.",
    // ---- 月视图 ----
    "\u672C\u6708\u6982\u89C8": "This month",
    "\u672C\u6708\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55": "No expenses yet this month",
    "\u672C\u6708\u6536\u5165": "Income this month",
    "\u672C\u6708\u4E0D\u7B97\u9884\u7B97": "Skip budget this month",
    "\u4E0D\u5224\u65AD\u8D85\u652F\uFF0C\u4E5F\u4E0D\u8FDB\u5E74\u5EA6\u7ED3\u4F59": "Neither judged as overspending nor added to the yearly balance",
    "\u8D85\u652F\u539F\u56E0": "Reason for overspending",
    "\u8BBE\u7F6E\u672C\u6708\u9884\u7B97": "Set this month\u2019s budget",
    "\u8FD9\u4E2A\u6708\u8D85\u9884\u7B97\u4E86\uFF0C\u63A5\u4E0B\u6765\u7701\u7740\u70B9": "Over budget this month \u2014 ease off a little",
    "\u5408\u8BA1": "Total",
    "\u7ED3\u4F59": "Balance",
    "\u8BB0\u5F55": "Records",
    "\u652F\u51FA": "Expense",
    "\u6536\u5165": "Income",
    "\u9884\u7B97": "Budget",
    "\u652F\u51FA\u6392\u540D\u524D 5": "Top 5 categories",
    "\u628A\u4E00\u6B21\u4E70\u3001\u5929\u5929\u7528\u7684\u4E1C\u897F\u6536\u7F16\u8FDB\u6765\uFF0C\u770B\u5B83\u6BCF\u5929\u82B1\u4F60\u591A\u5C11\u94B1": "Add things you buy once and use every day to see the daily cost",
    "\u8BB0\u8D26\u65F6\u628A\u300C\u8BA2\u9605\u300D\u9009\u6210\u6BCF\u6708/\u6BCF\u5E74\uFF0C\u8FD9\u513F\u4F1A\u66FF\u4F60\u76EF\u7740\u7EED\u8D39\u65E5\uFF1B\u4E70\u4E86\u8FD8\u4F1A\u4E8C\u624B\u5356\u6389\u7684\uFF08\u5361\u5E26\u3001\u76F8\u673A\uFF09\u9009\u300C\u4F1A\u51FA\u6389\u300D": "Mark a subscription as monthly/yearly and renewal dates are tracked here; for things you resell later (cartridges, cameras) pick \u201CWill resell\u201D",
    "\u8BB0\u8D26\u65F6\u52FE\u4E00\u4E0B\uFF0C\u8E29\u8FC7\u7684\u5751\u90FD\u8BB0\u5728\u8FD9\u513F": "Tick it when recording \u2014 your pitfalls collect here",
    "\u8BB0\u8D26\u65F6\u52FE\u4E00\u4E0B\uFF0C\u8FD0\u6C14\u90FD\u6512\u5728\u8FD9\u513F": "Tick it when recording \u2014 lucky moments collect here",
    "\u7D2F\u8BA1\u8E29\u5751": "Pitfalls so far",
    "\u7D2F\u8BA1\u8FD0\u6C14": "Luck so far",
    "\u5168\u90FD\u7ED3\u675F\u4E86\uFF0C\u73B0\u5728\u6CA1\u4EBA\u5728\u5C97": "All finished \u2014 nothing in service",
    "\u6311\u51E0\u4E2A": "Pick a few",
    "\u7BA1\u7406 \u2192": "Manage \u2192",
    "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6BB5\u5B57": "Click to edit",
    "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6761\uFF08\u53EF\u5728\u8FD9\u91CC\u53D6\u6D88\u8BB0\u53F7\uFF09": "Click to edit this entry (clear the flag here)",
    "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6761\u652F\u51FA": "Click to edit this expense",
    "\u70B9\u4E00\u4E0B\u5199\u4E0B\u4ECA\u5E74\u7684\u76EE\u6807": "Click to write this year\u2019s goal",
    "\u5199\u4E00\u53E5\u4ECA\u5E74\u60F3\u5E72\u7684\u4E8B\u2014\u2014\u5B58\u4E0B 3 \u4E07\u3001\u5C11\u70B9\u5916\u5356\u3001\u628A\u76F8\u673A\u4E70\u4E86\uFF0C\u90FD\u884C": "Write what you want this year \u2014 save 30k, cook more often, buy that camera. Anything goes.",
    "\u4ECA\u5929\u5230\u671F": "Due today",
    "\u5C31\u662F\u4ECA\u5929": "Today",
    "\u53EF\u80FD\u6CA1\u7EED\u4E86": "May have lapsed",
    "\u7EED\u4E86": "Renewed",
    "\u6BCF\u5E74": "Yearly",
    "\u6BCF\u6708": "Monthly",
    "\u6574\u6708": "Whole month",
    "\u6BCF\u5929\u5408\u8BA1": "Daily total",
    "\u65B0\u589E\u4E00\u5F20\u5145\u503C\u5361": "Add a stored-value card",
    "\u4E70\u4E86\u50A8\u503C\u5361/\u793C\u54C1\u5361\uFF0C\u70B9\u53F3\u4E0A\u89D2 \uFF0B \u8BB0\u4E00\u5F20\uFF0C\u8FD9\u513F\u4F1A\u66FF\u4F60\u76EF\u7740\u4F59\u989D\u548C\u8FC7\u671F\u65E5": "Bought a stored-value or gift card? Tap \uFF0B to add it and the balance and expiry are tracked here",
    "\u8FD8\u6CA1\u6709\u8BB0\u5F55\u6536\u5165\uFF0C\u70B9\u53F3\u4E0A\u89D2 \uFF0B \u6DFB\u52A0": "No income recorded yet \u2014 tap \uFF0B at the top right",
    "\u51FA\u5DEE": "Trip",
    "\u5F85\u62A5": "Pending",
    "\u5DF2\u62A5": "Reimbursed",
    "\u6709\u8FDB\u6709\u51FA\uFF0C\u6309\u51C0\u989D\u7B97": "Money in and out, netted",
    "\u672A\u5206\u7C7B": "Uncategorized",
    "\u672A\u547D\u540D": "Untitled",
    "\u6E05\u9664\u7B5B\u9009": "Clear filters",
    // ---- 工具栏 ----
    "\u6309\u6708\u8BB0\u8D26": "Monthly ledger",
    "\u50A8\u84C4": "Savings",
    "\u50A8\u84C4\uFF1A\u6BCF\u6708\u6284\u4E00\u6B21\u4F59\u989D\uFF0C\u770B\u6512\u94B1\u548C\u6295\u8D44\u6DA8\u8DCC": "Savings: note the balance each month to track saving and investment moves",
    "\u4ECA\u5929": "Today",
    "\u660E\u7EC6": "Details",
    "\u5E74\u5EA6\u6C47\u603B": "Yearly summary",
    "\u4E0A\u4E00\u671F": "Previous",
    "\u4E0B\u4E00\u671F": "Next",
    "\u7EDF\u8BA1\u5206\u6790": "Statistics",
    "\u7269\u54C1": "Goods",
    "\u7269\u54C1\uFF1A\u957F\u671F\u8981\u4E70\u7684\u4E1C\u897F\uFF0C\u6298\u6210\u5355\u4EF7\u548C\u4E0A\u6B21\u6BD4": "Goods: things you rebuy, unit price compared with last time",
    "\u6708": "Month",
    "\u5E74": "Year",
    "\u5168\u90E8\u8BB0\u5F55\uFF0C\u53EF\u7B5B\u9009\u3001\u53EF\u6279\u91CF\u6539": "All records \u2014 filter and bulk edit",
    "\u641C\u7D22\u8D26\u76EE\uFF08/\uFF09": "Search ledger (/)",
    "\u7EDF\u8BA1": "Stats"
  };

  // src/i18n.ts
  var current = null;
  function resolveUiLang(pref = "auto") {
    if (pref === "zh" || pref === "en") return pref;
    try {
      const raw = (window.localStorage.getItem("language") || "").toLowerCase();
      if (raw) return raw.startsWith("zh") ? "zh" : "en";
    } catch {
    }
    const nav = (navigator.language || "zh").toLowerCase();
    return nav.startsWith("zh") ? "zh" : "en";
  }
  function setUiLang(pref = "auto") {
    current = resolveUiLang(pref);
  }
  function uiLang() {
    if (!current) current = resolveUiLang();
    return current;
  }
  function isEnglish() {
    return uiLang() === "en";
  }
  function t(zh, vars) {
    const raw = isEnglish() ? EN[zh] || zh : zh;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (all, key) => key in vars ? String(vars[key]) : all);
  }

  // src/defaults.ts
  var EXPENSE_CATEGORIES = [
    { id: "c-food", name: "\u9910\u996E", color: "#E8836B", icon: "\u{1F35C}" },
    { id: "c-transport", name: "\u4EA4\u901A", color: "#5B9BD5", icon: "\u{1F68C}" },
    { id: "c-shopping", name: "\u8D2D\u7269", color: "#C77DBB", icon: "\u{1F6CD}\uFE0F" },
    { id: "c-daily", name: "\u65E5\u7528", color: "#E0B44A", icon: "\u{1F9FB}" },
    { id: "c-house", name: "\u4F4F\u623F", color: "#8E7CC3", icon: "\u{1F3E0}" },
    { id: "c-fun", name: "\u5A31\u4E50", color: "#4FB3A8", icon: "\u{1F3AE}" },
    { id: "c-health", name: "\u533B\u7597", color: "#E06C75", icon: "\u{1F48A}" },
    { id: "c-study", name: "\u5B66\u4E60", color: "#6FA8DC", icon: "\u{1F4DA}" },
    { id: "c-gift", name: "\u4EBA\u60C5", color: "#D98BA0", icon: "\u{1F381}" },
    { id: "c-travel", name: "\u65C5\u884C", color: "#52A675", icon: "\u2708\uFE0F" },
    { id: "c-phone", name: "\u901A\u8BAF", color: "#7F8C9B", icon: "\u{1F4F1}" },
    { id: "c-other", name: "\u5176\u4ED6", color: "#9AA0A6", icon: "\u2728" }
  ];
  var INCOME_CATEGORIES = [
    { id: "i-salary", name: "\u5DE5\u8D44", color: "#3FA37A", icon: "\u{1F4B0}" },
    { id: "i-bonus", name: "\u5956\u91D1", color: "#56B98C", icon: "\u{1F3AF}" },
    { id: "i-invest", name: "\u7406\u8D22", color: "#4E9A9A", icon: "\u{1F4C8}" },
    { id: "i-parttime", name: "\u517C\u804C", color: "#7AA6C2", icon: "\u{1F9E9}", extra: true },
    { id: "i-gift", name: "\u7EA2\u5305", color: "#D98BA0", icon: "\u{1F9E7}" },
    { id: "i-other", name: "\u5176\u4ED6\u6536\u5165", color: "#9AA0A6", icon: "\u2728" }
  ];
  var DEFAULT_HABITS = [
    { id: "h-water", name: "\u559D\u591F\u6C34", icon: "\u{1F4A7}" },
    { id: "h-sleep", name: "\u65E9\u70B9\u7761", icon: "\u{1F319}" },
    { id: "h-read", name: "\u770B\u4E66", icon: "\u{1F4D6}" }
  ];
  var DEFAULT_ACTIVITIES = [
    { id: "w-strength", name: "\u529B\u91CF\u8BAD\u7EC3", kind: "strength", icon: "\u{1F3CB}\uFE0F" },
    { id: "w-dumbbell", name: "\u54D1\u94C3\u8BFE", kind: "strength", icon: "\u{1F3CB}\uFE0F" },
    { id: "w-machine", name: "\u5668\u68B0", kind: "strength", icon: "\u2699\uFE0F" },
    { id: "w-core", name: "\u6838\u5FC3", kind: "strength", icon: "\u{1F9D7}" },
    { id: "w-treadmill", name: "\u722C\u5761", kind: "cardio", icon: "\u{1F3C3}" },
    { id: "w-swim", name: "\u6E38\u6CF3", kind: "cardio", icon: "\u{1F3CA}" },
    { id: "w-run", name: "\u8DD1\u6B65", kind: "cardio", icon: "\u{1F45F}" },
    { id: "w-bike", name: "\u5355\u8F66", kind: "cardio", icon: "\u{1F6B4}" },
    { id: "w-tennis", name: "\u7F51\u7403", kind: "ball", icon: "\u{1F3BE}" },
    { id: "w-badminton", name: "\u7FBD\u6BDB\u7403", kind: "ball", icon: "\u{1F3F8}" },
    { id: "w-basketball", name: "\u7BEE\u7403", kind: "ball", icon: "\u{1F3C0}" },
    { id: "w-walk", name: "\u6563\u6B65", kind: "other", icon: "\u{1F6B6}" },
    { id: "w-yoga", name: "\u745C\u4F3D", kind: "other", icon: "\u{1F9D8}" }
  ];
  var DEFAULT_ACCOUNTS = [
    { id: "a-boc", name: "\u4E2D\u884C", icon: "\u{1F3E6}" },
    { id: "a-alipay", name: "\u652F\u4ED8\u5B9D", icon: "\u{1F499}" },
    { id: "a-tmall", name: "\u5929\u732B", icon: "\u{1F6CD}\uFE0F" },
    { id: "a-other", name: "\u5176\u4ED6", icon: "\u2728" },
    { id: "a-gold-fund", name: "\u9EC4\u91D1\u57FA\u91D1", icon: "\u{1F947}", invest: true },
    { id: "a-alipay-gold", name: "\u652F\u4ED8\u5B9D\u79EF\u5B58", icon: "\u{1FA99}", invest: true },
    { id: "a-jd-gold", name: "\u4EAC\u4E1C\u79EF\u5B58\u91D1", icon: "\u{1F4E6}", invest: true },
    { id: "a-fund", name: "\u57FA\u91D1", icon: "\u{1F4C8}", invest: true }
  ];
  var DEFAULT_SETTINGS = {
    currency: "\xA5",
    weekStart: 1,
    defaultBudget: 0,
    decimal: 2,
    showIncomeInCalendar: true,
    dailyBudgetHint: true,
    travelPerDay: 180,
    goals: {}
  };
  var DATA_VERSION = 13;
  var DEFAULT_NAME_EN = {
    \u9910\u996E: "Food",
    \u4EA4\u901A: "Transport",
    \u8D2D\u7269: "Shopping",
    \u65E5\u7528: "Daily",
    \u4F4F\u623F: "Housing",
    \u5A31\u4E50: "Fun",
    \u533B\u7597: "Health",
    \u5B66\u4E60: "Learning",
    \u4EBA\u60C5: "Gifts",
    \u65C5\u884C: "Travel",
    \u901A\u8BAF: "Phone",
    \u5176\u4ED6: "Other",
    \u5DE5\u8D44: "Salary",
    \u5956\u91D1: "Bonus",
    \u7406\u8D22: "Investing",
    \u517C\u804C: "Side job",
    \u7EA2\u5305: "Red packet",
    \u5176\u4ED6\u6536\u5165: "Other income",
    \u559D\u591F\u6C34: "Drink water",
    \u65E9\u70B9\u7761: "Sleep early",
    \u770B\u4E66: "Read",
    \u529B\u91CF\u8BAD\u7EC3: "Weights",
    \u54D1\u94C3\u8BFE: "Dumbbells",
    \u5668\u68B0: "Machines",
    \u6838\u5FC3: "Core",
    \u722C\u5761: "Incline walk",
    \u6E38\u6CF3: "Swim",
    \u8DD1\u6B65: "Run",
    \u5355\u8F66: "Cycle",
    \u7F51\u7403: "Tennis",
    \u7FBD\u6BDB\u7403: "Badminton",
    \u7BEE\u7403: "Basketball",
    \u6563\u6B65: "Walk",
    \u745C\u4F3D: "Yoga",
    \u4E2D\u884C: "BOC",
    \u652F\u4ED8\u5B9D: "Alipay",
    \u5929\u732B: "Tmall",
    \u9EC4\u91D1\u57FA\u91D1: "Gold fund",
    \u652F\u4ED8\u5B9D\u79EF\u5B58: "Alipay gold",
    \u4EAC\u4E1C\u79EF\u5B58\u91D1: "JD gold",
    \u57FA\u91D1: "Funds"
  };
  function nameForDefault(name) {
    return resolveUiLang() === "en" ? DEFAULT_NAME_EN[name] ?? name : name;
  }
  function localizeDefaults(list) {
    return list.map((x) => ({ ...x, name: nameForDefault(x.name) }));
  }
  function createDefaultData() {
    return {
      version: DATA_VERSION,
      entries: [],
      categories: localizeDefaults([
        ...EXPENSE_CATEGORIES.map((c) => ({ ...c, kind: "expense" })),
        ...INCOME_CATEGORIES.map((c) => ({ ...c, kind: "income" }))
      ]),
      budgets: {},
      budgetNotes: {},
      budgetSkip: {},
      services: [],
      projects: [],
      trips: [],
      activities: localizeDefaults(DEFAULT_ACTIVITIES),
      workouts: [],
      attributableEntryIds: [],
      cards: [],
      accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a, name: nameForDefault(a.name), createdAt: Date.now() })),
      savings: [],
      goods: [],
      goodsCategories: [],
      habits: localizeDefaults(DEFAULT_HABITS),
      habitLogs: [],
      daily: [],
      customFields: [],
      settings: { ...DEFAULT_SETTINGS }
    };
  }

  // src/utils.ts
  var pad2 = (n) => n < 10 ? "0" + n : String(n);
  function todayISO(d = /* @__PURE__ */ new Date()) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function monthKeyOf(dateStr) {
    return (dateStr || "").slice(0, 7);
  }
  function saneDate(raw) {
    const text = (raw || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
    const y = Number(text.slice(0, 4));
    const m = Number(text.slice(5, 7));
    const d = Number(text.slice(8, 10));
    if (y < 1900 || y > 2100 || m < 1 || m > 12) return null;
    if (d < 1 || d > daysInMonth(y, m)) return null;
    return text;
  }
  function keyOf(year, month) {
    return `${year}-${pad2(month + 1)}`;
  }
  function parseKey(key) {
    const [y, m] = key.split("-");
    return { year: Number(y), month: Math.max(0, Number(m) - 1) };
  }
  function shiftMonth(key, delta) {
    const { year, month } = parseKey(key);
    const d = new Date(year, month + delta, 1);
    return keyOf(d.getFullYear(), d.getMonth());
  }
  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }
  function weekdayLabel(weekStart) {
    const base = ["\u65E5", "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D"];
    return weekStart === 1 ? [...base.slice(1), base[0]] : base;
  }
  function monthGrid(year, month, weekStart) {
    const firstWeekday = new Date(year, month, 1).getDay();
    const offset = (firstWeekday - weekStart + 7) % 7;
    const total = daysInMonth(year, month);
    const cells = [];
    const start = new Date(year, month, 1 - offset);
    const rows = Math.ceil((offset + total) / 7);
    for (let i = 0; i < rows * 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({
        date: todayISO(d),
        day: d.getDate(),
        month: d.getMonth(),
        inMonth: d.getMonth() === month && d.getFullYear() === year,
        weekday: d.getDay()
      });
    }
    return cells;
  }
  function fmtNumber(n, decimal = 2) {
    const abs = Math.abs(n);
    const fixed = abs.toFixed(decimal);
    const [int, frac] = fixed.split(".");
    const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const body = frac ? `${withSep}.${frac}` : withSep;
    return n < 0 ? `-${body}` : body;
  }
  function fmtMoney(n, currency = "\xA5", decimal = 2) {
    const isInt = Math.abs(n - Math.round(n)) < 5e-3;
    const body = fmtNumber(n, isInt ? 0 : decimal);
    return `${n < 0 ? "-" : ""}${currency}${body.replace(/^-/, "")}`;
  }
  function fmtUnitPrice(v, currency = "\xA5", decimal = 2) {
    const abs = Math.abs(v);
    const digits = abs >= 1 ? Math.max(0, Math.min(4, decimal)) : abs >= 0.01 ? 3 : abs >= 1e-4 ? 5 : 6;
    return `${v < 0 ? "-" : ""}${currency}${fmtNumber(abs, digits)}`;
  }
  function fmtQty(amount, decimal = 2) {
    const isInt = Math.abs(amount - Math.round(amount)) < 5e-4;
    return fmtNumber(amount, isInt ? 0 : Math.min(3, Math.max(1, decimal)));
  }
  function fmtCompact(n) {
    const abs = Math.abs(n);
    if (abs >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, "") + "\u4EBF";
    if (abs >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, "") + "\u4E07";
    if (abs >= 1e3) return fmtNumber(n, 0);
    return fmtNumber(n, abs % 1 === 0 ? 0 : 2);
  }
  function evalAmount(input) {
    const raw = (input || "").replace(/[，,\s¥￥$]/g, "");
    if (!raw) return null;
    if (!/^[-+*/().0-9]+$/.test(raw)) {
      const n = Number.parseFloat(raw);
      return Number.isFinite(n) ? n : null;
    }
    try {
      const v = Function('"use strict";return (' + raw + ")")();
      if (typeof v !== "number" || !Number.isFinite(v)) return null;
      return Math.round(v * 100) / 100;
    } catch {
      return null;
    }
  }
  function pct(part, total) {
    if (!total) return 0;
    return Math.min(100, Math.max(0, part / total * 100));
  }
  function isTravelCategoryName(name) {
    return /出差|差旅/.test(name || "");
  }
  function isTravelCostCategoryName(name) {
    return /住房|住宿|酒店|宾馆|旅馆|民宿|交通|出行|打车|出租|网约车|机票|火车|高铁|动车|地铁|公交|大巴|客车|加油|停车|过路|差旅|旅行/.test(
      name || ""
    );
  }
  function isHomeOverheadNote(note) {
    return /房租|水电|电费|水费|物业|燃气|宽带|取暖|有线/.test(note || "");
  }
  function fileStamp(d = /* @__PURE__ */ new Date()) {
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
  }
  function monthLabel(key) {
    const { year, month } = parseKey(key);
    return `${year}\u5E74${month + 1}\u6708`;
  }
  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }
  function addDays(dateStr, delta) {
    const d = /* @__PURE__ */ new Date(dateStr + "T00:00:00");
    if (!Number.isFinite(d.getTime())) return dateStr;
    d.setDate(d.getDate() + delta);
    return todayISO(d);
  }
  function spreadDate(from, i, freq) {
    const d = /* @__PURE__ */ new Date(from + "T00:00:00");
    if (!Number.isFinite(d.getTime())) return from;
    if (freq === "month") {
      const day = d.getDate();
      const first = new Date(d.getFullYear(), d.getMonth() + i, 1);
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      first.setDate(Math.min(day, last));
      return todayISO(first);
    }
    const step = freq === "day" ? 1 : freq === "week" ? 7 : 14;
    d.setDate(d.getDate() + i * step);
    return todayISO(d);
  }
  function parseItemDate(raw, base) {
    const s = (raw || "").trim();
    if (!s) return void 0;
    const baseMonth = (base || todayISO()).slice(0, 7);
    const baseYear = baseMonth.slice(0, 4);
    const fit = (y, m2, d) => {
      const year = Number(y);
      const month = Number(m2);
      const day = Number(d);
      if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
      const iso = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
      const probe = /* @__PURE__ */ new Date(iso + "T00:00:00");
      if (!Number.isFinite(probe.getTime()) || todayISO(probe) !== iso) return null;
      return iso;
    };
    let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
    if (m) return fit(m[1], m[2], m[3]);
    m = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s);
    if (m) {
      const hit = fit(baseYear, m[1], m[2]);
      if (hit && hit.slice(0, 7) > baseMonth) return fit(String(Number(baseYear) - 1), m[1], m[2]);
      return hit;
    }
    m = /^(\d{1,2})$/.exec(s);
    if (m) return fit(baseYear, baseMonth.slice(5, 7), m[1]);
    return null;
  }
  function gapDays(a, b) {
    const x = (/* @__PURE__ */ new Date(a + "T00:00:00")).getTime();
    const y = (/* @__PURE__ */ new Date(b + "T00:00:00")).getTime();
    if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
    return Math.round((y - x) / 864e5);
  }
  function guessFreq(gap) {
    if (gap >= 26 && gap <= 32) return "month";
    if (gap >= 12 && gap <= 16) return "biweek";
    if (gap >= 5 && gap <= 9) return "week";
    return "day";
  }

  // src/selectors.ts
  function bump(map, id, name, color, icon, amount, countDelta = 1) {
    const cur = map.get(id);
    if (cur) {
      cur.amount += amount;
      cur.count += countDelta;
    } else {
      map.set(id, { id, name, color, icon, amount, count: countDelta });
    }
  }
  function toSorted(map) {
    return [...map.values()].sort((a, b) => b.amount - a.amount);
  }
  function netOf(e) {
    if (e.kind !== "expense" || !e.temp) return e.amount;
    const back = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
    return Math.round((e.amount - back) * 100) / 100;
  }
  function spreadOccurrences(e) {
    const s = e.spread;
    const total = netOf(e);
    if (!s || e.kind !== "expense" || e.precision !== "day" || s.count < 2) {
      return [{ date: e.date, month: e.month || monthKeyOf(e.date), amount: total, index: 1 }];
    }
    const totalCents = Math.round(total * 100);
    const eachCents = Math.round(totalCents / s.count);
    let left = totalCents;
    const out = [];
    for (let i = 0; i < s.count; i++) {
      const date = spreadDate(s.from, i, s.freq);
      const cents = i === s.count - 1 ? left : eachCents;
      left -= cents;
      out.push({ date, month: monthKeyOf(date), amount: cents / 100, index: i + 1 });
    }
    return out;
  }
  function occurrencesOf(e) {
    const single = { date: e.date, month: e.month || monthKeyOf(e.date), amount: netOf(e), index: 1 };
    if (e.precision !== "day") return [single];
    if (e.spread && e.spread.count >= 2) return spreadOccurrences(e);
    return [single];
  }
  function spreadEndDate(entry) {
    if (!entry.spread || entry.spread.count < 2) return void 0;
    const until = entry.spread.until?.slice(0, 10);
    if (until) return until;
    const occ = spreadOccurrences(entry);
    return occ.length ? occ[occ.length - 1].date : void 0;
  }
  function daysInclusive(from, to) {
    if (!from || !to) return 0;
    const n = gapDays(from, to) + 1;
    return n > 0 ? n : 1;
  }
  function tripLegRows(trip, fallbackPerDay) {
    return trip.legs.map((l) => {
      const perDay = typeof l.perDay === "number" && l.perDay >= 0 ? l.perDay : fallbackPerDay;
      const days = typeof l.days === "number" && l.days > 0 ? Math.round(l.days) : daysInclusive(l.from, l.to);
      return { from: l.from, to: l.to, place: l.place, days, perDay, allowance: round2(days * perDay) };
    }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
  }
  function tripRows(data2) {
    const byId = new Map(data2.entries.map((e) => [e.id, e]));
    const fallback = data2.settings.travelPerDay > 0 ? data2.settings.travelPerDay : 180;
    const rows = (data2.trips || []).map((trip) => {
      const entries = trip.entryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense");
      const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "income");
      const legs = tripLegRows(trip, fallback);
      const cost = round2(entries.reduce((s, e) => s + netOf(e), 0));
      const allowance = round2(legs.reduce((s, l) => s + l.allowance, 0));
      const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
      const days = legs.reduce((s, l) => s + l.days, 0);
      return {
        trip,
        legs,
        entries: entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0),
        incomes,
        cost,
        days,
        allowance,
        expected: round2(cost + allowance),
        received,
        netIncome: round2(received - cost),
        diff: round2(received - cost - allowance),
        settled: received > 0 && received >= cost,
        from: legs[0]?.from,
        to: legs[legs.length - 1]?.to
      };
    });
    return rows.sort((a, b) => {
      const ad = a.to || "";
      const bd = b.to || "";
      if (ad !== bd) return ad < bd ? 1 : -1;
      return b.trip.createdAt - a.trip.createdAt;
    });
  }
  function tripSummary(rows) {
    const s = { count: rows.length, cost: 0, received: 0, netIncome: 0, allowance: 0, pending: 0, pendingCount: 0, diff: 0 };
    for (const r of rows) {
      s.cost = round2(s.cost + r.cost);
      s.received = round2(s.received + r.received);
      s.allowance = round2(s.allowance + r.allowance);
      if (r.settled) {
        s.netIncome = round2(s.netIncome + r.netIncome);
        s.diff = round2(s.diff + r.diff);
      } else {
        s.pending = round2(s.pending + Math.max(0, r.expected - r.received));
        s.pendingCount++;
      }
    }
    return s;
  }
  function tripAccounting(data2) {
    const advanced = /* @__PURE__ */ new Set();
    const incomeNet = /* @__PURE__ */ new Map();
    if (!data2.trips?.length) return { advanced, incomeNet };
    const byId = new Map(data2.entries.map((e) => [e.id, e]));
    for (const trip of data2.trips) {
      const expenses = trip.entryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense");
      const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "income");
      const cost = round2(expenses.reduce((s, e) => s + netOf(e), 0));
      const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
      if (!incomes.length || cost <= 0 || received < cost) continue;
      for (const e of expenses) advanced.add(e.id);
      const net = round2(received - cost);
      let assigned = 0;
      incomes.forEach((e, i) => {
        const target = i === incomes.length - 1 ? round2(net - assigned) : round2(net * (e.amount / received));
        assigned = round2(assigned + target);
        incomeNet.set(e.id, target);
      });
    }
    return { advanced, incomeNet };
  }
  function pendingReimb(data2, month) {
    const acct = tripAccounting(data2);
    let total = 0;
    let count = 0;
    for (const e of data2.entries) {
      if (e.kind !== "expense" || e.pendingReimb !== true) continue;
      if (acct.advanced.has(e.id)) continue;
      if (month && e.month !== month) continue;
      total = round2(total + netOf(e));
      count++;
    }
    return { total, count };
  }
  function scaleOccurrences(occ, total) {
    if (occ.length === 1) return [{ ...occ[0], amount: total }];
    const sum = occ.reduce((s, o) => s + o.amount, 0);
    if (!sum) return occ.map((o) => ({ ...o, amount: 0 }));
    let assigned = 0;
    return occ.map((o, i) => {
      const amount = i === occ.length - 1 ? round2(total - assigned) : round2(total * (o.amount / sum));
      assigned = round2(assigned + amount);
      return { ...o, amount };
    });
  }
  function entryShares(data2) {
    const out = [];
    const acct = tripAccounting(data2);
    for (const e of data2.entries) {
      if (e.kind === "expense" && (acct.advanced.has(e.id) || e.pendingReimb === true)) continue;
      let occ = occurrencesOf(e);
      if (e.kind === "income") {
        const net = acct.incomeNet.get(e.id);
        if (net !== void 0) occ = scaleOccurrences(occ, net);
      }
      if (occ.length === 1) {
        out.push({ entry: e, month: occ[0].month, amount: occ[0].amount, occurrences: occ });
        continue;
      }
      const byMonth = /* @__PURE__ */ new Map();
      for (const o of occ) {
        const list = byMonth.get(o.month);
        if (list) list.push(o);
        else byMonth.set(o.month, [o]);
      }
      for (const [month, list] of byMonth) {
        const amount = list.reduce((s, o) => s + o.amount, 0);
        out.push({ entry: e, month, amount: Math.round(amount * 100) / 100, occurrences: list });
      }
    }
    return out;
  }
  function monthAgg(data2, key) {
    const { year, month } = parseKey(key);
    const days = {};
    const cats = /* @__PURE__ */ new Map();
    const incCats = /* @__PURE__ */ new Map();
    const catById = new Map(data2.categories.map((c) => [c.id, c]));
    let expense = 0;
    let income = 0;
    let count = 0;
    let expenseCount = 0;
    let maxExpense = 0;
    for (const sh of entryShares(data2)) {
      if (sh.month !== key) continue;
      const e = sh.entry;
      count++;
      const cat = catById.get(e.categoryId);
      if (e.kind === "expense") {
        expenseCount++;
        expense += sh.amount;
        maxExpense = Math.max(maxExpense, sh.amount);
        bump(cats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#9AA0A6", cat?.icon, sh.amount);
        if (e.precision === "day") {
          for (const o of sh.occurrences) {
            const day = days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 };
            day.expense += o.amount;
            day.count += 1;
          }
        }
      } else {
        income += sh.amount;
        bump(incCats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#3FA37A", cat?.icon, sh.amount);
        if (e.precision === "day") {
          for (const o of sh.occurrences) {
            const day = days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 };
            day.income += o.amount;
            day.count += 1;
          }
        }
      }
    }
    const budget = typeof data2.budgets[key] === "number" ? data2.budgets[key] : data2.settings.defaultBudget || 0;
    return {
      key,
      year,
      month,
      expense: round2(expense),
      income: round2(income),
      net: round2(income - expense),
      count,
      days,
      byCategory: toSorted(cats),
      incomeByCategory: toSorted(incCats),
      budget,
      activeDays: Object.keys(days).length,
      expenseCount,
      maxExpense
    };
  }
  function yearAgg(data2, year) {
    const months = [];
    for (let m = 0; m < 12; m++) months.push(monthAgg(data2, keyOf(year, m)));
    const cats = /* @__PURE__ */ new Map();
    const catById = new Map(data2.categories.map((c) => [c.id, c]));
    const seen = /* @__PURE__ */ new Set();
    let expense = 0;
    let income = 0;
    let count = 0;
    let expenseCount = 0;
    let maxExpense = 0;
    const days = /* @__PURE__ */ new Set();
    const prefix = String(year);
    for (const sh of entryShares(data2)) {
      if (!sh.month.startsWith(prefix)) continue;
      const e = sh.entry;
      const first = !seen.has(e.id);
      if (first) {
        seen.add(e.id);
        count++;
      }
      const cat = catById.get(e.categoryId);
      if (e.kind === "expense") {
        if (first) expenseCount++;
        expense += sh.amount;
        maxExpense = Math.max(maxExpense, sh.amount);
        bump(cats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#9AA0A6", cat?.icon, sh.amount, first ? 1 : 0);
        if (e.precision === "day") for (const o of sh.occurrences) days.add(o.date);
      } else {
        income += sh.amount;
      }
    }
    return {
      year,
      expense: round2(expense),
      income: round2(income),
      net: round2(income - expense),
      months,
      byCategory: toSorted(cats),
      count,
      expenseCount,
      activeDays: days.size,
      maxExpense
    };
  }
  function dayItemsMap(data2) {
    const map = /* @__PURE__ */ new Map();
    const acct = tripAccounting(data2);
    const put = (date, item) => {
      const list = map.get(date);
      if (list) list.push(item);
      else map.set(date, [item]);
    };
    for (const e of data2.entries) {
      if (e.precision !== "day") continue;
      let occ = occurrencesOf(e);
      if (e.kind === "income") {
        const net = acct.incomeNet.get(e.id);
        if (net !== void 0) occ = scaleOccurrences(occ, net);
      }
      const advanced = e.kind === "expense" && acct.advanced.has(e.id);
      const pending = e.kind === "expense" && e.pendingReimb === true && !advanced;
      const s = e.spread;
      for (const o of occ) {
        if (!o.date) continue;
        const item = { entry: e, amount: o.amount, createdAt: e.createdAt };
        if (advanced) item.advanced = true;
        if (pending) item.pending = true;
        if (s && occ.length > 1) {
          item.index = o.index;
          item.count = s.count;
        } else if (e.items?.length) {
          item.items = e.items;
        }
        put(o.date, item);
      }
    }
    for (const list of map.values()) list.sort((a, b) => b.createdAt - a.createdAt);
    return map;
  }
  function markedEntries(data2, mark) {
    return data2.entries.filter((e) => e.mark === mark).sort((a, b) => a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1);
  }
  function recentCategories(data2, kind, limit = 6) {
    const counter = /* @__PURE__ */ new Map();
    for (const e of data2.entries) {
      if (e.kind !== kind) continue;
      counter.set(e.categoryId, (counter.get(e.categoryId) || 0) + 1);
    }
    return [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
  }
  function round2(n) {
    return Math.round(n * 100) / 100;
  }
  function monthIndex(key) {
    const { year, month } = parseKey(key);
    return year * 12 + month;
  }
  function allTimeAgg(data2) {
    const months = /* @__PURE__ */ new Set();
    const years = /* @__PURE__ */ new Set();
    const days = /* @__PURE__ */ new Set();
    const expSeen = /* @__PURE__ */ new Set();
    const incSeen = /* @__PURE__ */ new Set();
    let expense = 0;
    let income = 0;
    for (const sh of entryShares(data2)) {
      const e = sh.entry;
      months.add(sh.month);
      years.add(Number(sh.month.slice(0, 4)));
      if (e.kind === "expense") {
        expense += sh.amount;
        expSeen.add(e.id);
        if (e.precision === "day") for (const o of sh.occurrences) days.add(o.date);
      } else {
        income += sh.amount;
        incSeen.add(e.id);
      }
    }
    const expenseCount = expSeen.size;
    const incomeCount = incSeen.size;
    const sortedMonths = [...months].sort();
    const yearList = [...years].filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
    const firstMonth = sortedMonths[0] || "";
    const lastMonth = sortedMonths[sortedMonths.length - 1] || "";
    return {
      firstMonth,
      lastMonth,
      monthSpan: sortedMonths.length ? monthIndex(lastMonth) - monthIndex(firstMonth) + 1 : 0,
      yearSpan: yearList.length ? yearList[yearList.length - 1] - yearList[0] + 1 : 0,
      years: yearList,
      expense: round2(expense),
      income: round2(income),
      net: round2(income - expense),
      expenseCount,
      incomeCount,
      activeDays: days.size,
      monthCount: sortedMonths.length,
      avgYearExpense: yearList.length ? round2(expense / yearList.length) : 0
    };
  }
  function yearlySeries(data2) {
    const map = /* @__PURE__ */ new Map();
    for (const sh of entryShares(data2)) {
      const y = Number(sh.month.slice(0, 4));
      if (!Number.isFinite(y)) continue;
      let p = map.get(y);
      if (!p) {
        p = { year: y, expense: 0, income: 0, count: 0, expenseCount: 0, months: /* @__PURE__ */ new Set(), seen: /* @__PURE__ */ new Set() };
        map.set(y, p);
      }
      const e = sh.entry;
      p.months.add(sh.month);
      if (!p.seen.has(e.id)) {
        p.seen.add(e.id);
        p.count++;
        if (e.kind === "expense") p.expenseCount++;
      }
      if (e.kind === "expense") {
        p.expense += sh.amount;
      } else {
        p.income += sh.amount;
      }
    }
    return [...map.values()].map((p) => ({
      year: p.year,
      expense: round2(p.expense),
      income: round2(p.income),
      net: round2(p.income - p.expense),
      count: p.count,
      expenseCount: p.expenseCount,
      months: p.months.size
    })).sort((a, b) => a.year - b.year);
  }
  function seasonality(data2) {
    const exp = new Array(12).fill(0);
    const inc = new Array(12).fill(0);
    const perMonth = Array.from({ length: 12 }, () => /* @__PURE__ */ new Set());
    const allYears = /* @__PURE__ */ new Set();
    for (const sh of entryShares(data2)) {
      const m = Number(sh.month.slice(5, 7)) - 1;
      const y = Number(sh.month.slice(0, 4));
      if (m < 0 || m > 11 || !Number.isFinite(y)) continue;
      allYears.add(y);
      perMonth[m].add(y);
      if (sh.entry.kind === "expense") exp[m] += sh.amount;
      else inc[m] += sh.amount;
    }
    const span = allYears.size || 1;
    return exp.map((v, i) => ({
      month: i + 1,
      expense: round2(v),
      income: round2(inc[i]),
      avgExpense: round2(v / span),
      years: perMonth[i].size
    }));
  }
  function categoryTrend(data2, topN = 6) {
    const shares = entryShares(data2).filter((s) => s.entry.kind === "expense");
    const years = [...new Set(shares.map((s) => Number(s.month.slice(0, 4))))].filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
    const idx = new Map(years.map((y, i) => [y, i]));
    const catById = new Map(data2.categories.map((c) => [c.id, c]));
    const map = /* @__PURE__ */ new Map();
    let total = 0;
    for (const sh of shares) {
      const e = sh.entry;
      const i = idx.get(Number(sh.month.slice(0, 4)));
      if (i === void 0) continue;
      total += sh.amount;
      let row = map.get(e.categoryId);
      if (!row) {
        const c = catById.get(e.categoryId);
        row = {
          id: e.categoryId,
          name: c?.name || "\u672A\u5206\u7C7B",
          color: c?.color || "#9AA0A6",
          total: 0,
          byYear: new Array(years.length).fill(0)
        };
        map.set(e.categoryId, row);
      }
      row.total += sh.amount;
      row.byYear[i] += sh.amount;
    }
    const rows = [...map.values()].map((r) => ({ ...r, total: round2(r.total), byYear: r.byYear.map((v) => round2(v)) })).sort((a, b) => b.total - a.total).slice(0, topN);
    return { years, rows, total: round2(total) };
  }
  function highlights(data2) {
    const catById = new Map(data2.categories.map((c) => [c.id, c]));
    const dayMap = /* @__PURE__ */ new Map();
    const monthMap = /* @__PURE__ */ new Map();
    let maxEntry;
    let expenseTotal = 0;
    for (const sh of entryShares(data2)) {
      const e = sh.entry;
      if (e.kind !== "expense") continue;
      expenseTotal += sh.amount;
      if (!maxEntry || e.amount > maxEntry.amount) maxEntry = e;
      monthMap.set(sh.month, (monthMap.get(sh.month) || 0) + sh.amount);
      if (e.precision === "day") {
        for (const o of sh.occurrences) {
          const d = dayMap.get(o.date) || { date: o.date, amount: 0, count: 0 };
          d.amount += o.amount;
          d.count++;
          dayMap.set(o.date, d);
        }
      }
    }
    let maxMonth;
    for (const [key, amount] of monthMap) {
      if (!maxMonth || amount > maxMonth.amount) maxMonth = { key, amount: round2(amount) };
    }
    let busiestDay;
    for (const d of dayMap.values()) {
      if (!busiestDay || d.amount > busiestDay.amount) busiestDay = { ...d, amount: round2(d.amount) };
    }
    const dates = [...dayMap.keys()].sort();
    let longest = 0;
    let run = 0;
    let prev = "";
    for (const date of dates) {
      if (prev && daysBetween(prev, date) === 1) run++;
      else run = 1;
      prev = date;
      if (run > longest) longest = run;
    }
    return {
      maxEntry,
      maxEntryCategory: maxEntry ? catById.get(maxEntry.categoryId)?.name : void 0,
      maxMonth,
      busiestDay,
      longestStreak: longest,
      avgActiveDay: dayMap.size ? round2(expenseTotal / dayMap.size) : 0
    };
  }
  function daysBetween(start, end) {
    const a = (/* @__PURE__ */ new Date(start + "T00:00:00")).getTime();
    const b = (/* @__PURE__ */ new Date(end + "T00:00:00")).getTime();
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
    return Math.floor((b - a) / 864e5);
  }
  function effectivePeriods(item, entry, today = todayISO()) {
    const from = entry.date.slice(0, 10);
    if (item.periods && item.periods.length) return item.periods;
    const spreadEnd = spreadEndDate(entry);
    const ends = [item.retiredAt, spreadEnd].filter((d) => !!d && d < today).sort();
    return [{ from, to: ends[0] }];
  }
  function serviceEndedAt(item, entry, today = todayISO()) {
    const end = spreadEndDate(entry);
    const autoAt = end && end < today ? end : void 0;
    if (item.retiredAt) {
      return { at: autoAt && autoAt < item.retiredAt ? autoAt : item.retiredAt, auto: false };
    }
    if (autoAt) return { at: autoAt, auto: true };
    return { auto: false };
  }
  function periodDays(periods, today = todayISO()) {
    if (!periods.length) return 0;
    const spans = periods.map((p) => ({ from: p.from, to: p.to && p.to < today ? p.to : today })).filter((p) => p.to >= p.from).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
    let total = 0;
    let curFrom = "";
    let curTo = "";
    for (const s of spans) {
      if (!curFrom) {
        curFrom = s.from;
        curTo = s.to;
        continue;
      }
      if (s.from <= curTo) {
        if (s.to > curTo) curTo = s.to;
      } else {
        total += daysBetween(curFrom, curTo) + 1;
        curFrom = s.from;
        curTo = s.to;
      }
    }
    if (curFrom) total += daysBetween(curFrom, curTo) + 1;
    return Math.max(0, total);
  }
  function spreadUsedCount(entry, today) {
    if (!entry.spread || entry.spread.count < 2) return 0;
    return spreadOccurrences(entry).filter((o) => o.date <= today).length;
  }
  function lastUseDate(data2, item, entry, today) {
    let last;
    if (entry.spread) {
      const past = spreadOccurrences(entry).filter((o) => o.date <= today);
      if (past.length) last = past[past.length - 1].date;
    }
    for (const w of allWorkouts(data2)) {
      if (w.serviceEntryId !== entry.id) continue;
      if (!last || w.date > last) last = w.date;
    }
    return last;
  }
  function distinctWorkoutDays(data2, entryId) {
    const days = /* @__PURE__ */ new Set();
    for (const w of allWorkouts(data2)) if (w.serviceEntryId === entryId) days.add(w.date);
    return days.size;
  }
  function serviceRows(data2) {
    const byId = new Map(data2.entries.map((e) => [e.id, e]));
    const today = todayISO();
    const rows = [];
    for (const item of data2.services) {
      const entry = byId.get(item.entryId);
      if (!entry || entry.kind !== "expense") continue;
      let netCost = entry.amount;
      for (const id of item.extraEntryIds || []) {
        const extra = byId.get(id);
        if (extra && extra.kind === "expense") netCost += extra.amount;
      }
      if (item.soldPrice) netCost -= item.soldPrice;
      netCost = Math.max(0, round2(netCost));
      const periods = effectivePeriods(item, entry, today);
      const startDate = periods[0]?.from || entry.date.slice(0, 10);
      const workoutDayCount = distinctWorkoutDays(data2, entry.id);
      const spreadDayCount = entry.spread ? new Set(spreadOccurrences(entry).filter((o) => o.date <= today).map((o) => o.date)).size : 0;
      const dayCount = workoutDayCount || spreadDayCount;
      const basis = item.basis === "count" && dayCount > 0 ? "active" : item.basis;
      const lastUse = lastUseDate(data2, item, entry, today);
      const ended = serviceEndedAt(item, entry, today);
      let units;
      let unitLabel;
      let countTotal;
      let usedCount;
      if (item.basis === "count") countTotal = item.totalCount || entry.spread?.count || 0;
      if (basis === "count") {
        usedCount = entry.spread ? spreadUsedCount(entry, today) : 0;
        units = usedCount > 0 ? usedCount : countTotal || 0;
        unitLabel = "\u6B21";
      } else if (basis === "active") {
        usedCount = dayCount;
        units = dayCount;
        unitLabel = "\u5929";
      } else {
        units = periodDays(periods, today);
        unitLabel = "\u5929";
      }
      const per = units > 0 ? round2(netCost / units) : 0;
      const idleBase = basis === "active" ? lastUse || startDate : basis === "count" ? lastUse || void 0 : void 0;
      const idleDays = idleBase ? Math.max(0, daysBetween(idleBase, today)) : 0;
      let progress = 0;
      let toTarget;
      let reached = false;
      let wontReach = false;
      if (item.target && item.target > 0) {
        const need = netCost / item.target;
        if (units >= need) {
          reached = true;
          progress = 1;
          toTarget = 0;
        } else {
          progress = units / need;
          toTarget = Math.ceil(need - units);
          if (countTotal && need > countTotal) {
            wontReach = true;
            toTarget = void 0;
            progress = units / countTotal;
          }
        }
      }
      rows.push({
        item,
        entry,
        startDate,
        retiredAt: ended.at,
        autoEnded: ended.auto,
        basis,
        netCost,
        units,
        unitLabel,
        per,
        idleDays,
        active: !ended.at && !periods[periods.length - 1]?.to,
        progress,
        toTarget,
        reached,
        wontReach,
        countTotal,
        usedCount
      });
    }
    return rows;
  }
  function serviceSummary(rows) {
    const active = rows.filter((r) => r.active);
    const owned = rows.filter((r) => !r.retiredAt);
    const total = rows.reduce((s, r) => s + r.netCost, 0);
    const activeTotal = active.reduce((s, r) => s + r.netCost, 0);
    const ownedTotal = owned.reduce((s, r) => s + r.netCost, 0);
    const dailyTotal = active.filter((r) => r.basis !== "count").reduce((s, r) => s + r.per, 0);
    const idle = rows.filter((r) => r.active && r.idleDays >= IDLE_DAYS).sort((a, b) => b.idleDays - a.idleDays);
    const priciest = active.slice().sort((a, b) => b.per - a.per)[0];
    const longest = rows.slice().sort((a, b) => a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0)[0];
    return {
      count: rows.length,
      activeCount: active.length,
      ownedCount: owned.length,
      total: round2(total),
      activeTotal: round2(activeTotal),
      ownedTotal: round2(ownedTotal),
      dailyTotal: round2(dailyTotal),
      idle,
      reachedCount: rows.filter((r) => r.reached).length,
      longest,
      priciest
    };
  }
  var IDLE_DAYS = 60;
  function stepCycle(date, cycle, n) {
    const d = /* @__PURE__ */ new Date(`${date.slice(0, 10)}T00:00:00`);
    if (!Number.isFinite(d.getTime())) return date;
    if (cycle === "month") d.setMonth(d.getMonth() + n);
    else d.setFullYear(d.getFullYear() + n);
    return todayISO(d);
  }
  function daysApart(from, to) {
    const a = /* @__PURE__ */ new Date(`${from.slice(0, 10)}T00:00:00`);
    const b = /* @__PURE__ */ new Date(`${to.slice(0, 10)}T00:00:00`);
    if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime())) return 0;
    return Math.round((b.getTime() - a.getTime()) / 864e5);
  }
  function cycleSpan(cycle) {
    return cycle === "month" ? 31 : 366;
  }
  function subscriptionBoard(data2) {
    const today = todayISO();
    const latest = /* @__PURE__ */ new Map();
    const history = /* @__PURE__ */ new Map();
    for (const e of data2.entries) {
      if (e.kind !== "expense" || !e.sub) continue;
      const name = (e.note || "").trim();
      const key = (name || "\u672A\u547D\u540D\u8BA2\u9605").toLowerCase();
      const list = history.get(key);
      if (list) list.push(e);
      else history.set(key, [e]);
      const prev = latest.get(key);
      if (!prev || e.date.slice(0, 10) > prev.date.slice(0, 10) || e.date.slice(0, 10) === prev.date.slice(0, 10) && e.createdAt > prev.createdAt) {
        latest.set(key, e);
      }
    }
    const items = [];
    for (const [key, e] of latest) {
      const cycle = e.sub;
      const lastDate = e.date.slice(0, 10);
      const nextDate = stepCycle(lastDate, cycle, 1);
      const daysLeft = daysApart(today, nextDate);
      const all = history.get(key) || [e];
      const periods = new Set(
        all.map((h) => {
          const c = h.sub || cycle;
          return c === "year" ? h.date.slice(0, 4) : h.date.slice(0, 7);
        })
      ).size;
      const firstDate = all.reduce((min, h) => h.date.slice(0, 10) < min ? h.date.slice(0, 10) : min, lastDate);
      items.push({
        name: (e.note || "").trim() || "\u672A\u547D\u540D\u8BA2\u9605",
        entry: e,
        cycle,
        amount: e.amount,
        lastDate,
        nextDate,
        daysLeft,
        stale: daysLeft < -cycleSpan(cycle),
        periods,
        firstDate
      });
    }
    items.sort((a, b) => {
      if (a.stale !== b.stale) return a.stale ? 1 : -1;
      if (a.nextDate !== b.nextDate) return a.nextDate < b.nextDate ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    const alive = items.filter((i) => !i.stale);
    const monthlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount : i.amount / 12), 0);
    const yearlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount * 12 : i.amount), 0);
    const statOf = (key) => {
      const seen = /* @__PURE__ */ new Map();
      let total = 0;
      for (const e of data2.entries) {
        if (e.kind !== "expense" || !e.sub) continue;
        if (e.date.slice(0, 7) !== key) continue;
        const name = (e.note || "").trim() || "\u672A\u547D\u540D\u8BA2\u9605";
        const dedupeKey = name.toLowerCase();
        if (seen.has(dedupeKey)) continue;
        seen.set(dedupeKey, name);
        total += e.amount;
      }
      return { label: `${Number(key.slice(5, 7))}\u6708`, count: seen.size, total, names: [...seen.values()] };
    };
    const thisKey = today.slice(0, 7);
    return {
      items,
      monthlyTotal,
      yearlyTotal,
      lastMonth: statOf(shiftMonth(thisKey, -1)),
      thisMonth: statOf(thisKey)
    };
  }
  function tempRows(data2) {
    const rows = [];
    for (const e of data2.entries) {
      if (e.kind !== "expense" || !e.temp) continue;
      const resale = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
      if (resale > 0) continue;
      rows.push({ entry: e, amount: e.amount, resale, net: netOf(e) });
    }
    return rows.sort((a, b) => a.entry.date === b.entry.date ? b.entry.createdAt - a.entry.createdAt : a.entry.date < b.entry.date ? 1 : -1);
  }
  function cardRows(data2) {
    const today = todayISO();
    const usedOf = /* @__PURE__ */ new Map();
    for (const e of data2.entries) {
      if (e.kind !== "expense" || !e.cardId) continue;
      const acc = usedOf.get(e.cardId);
      const bonus = e.cardBonus && e.cardBonus > 0 ? e.cardBonus : 0;
      if (acc) {
        acc.sum += e.amount;
        acc.bonus += bonus;
        acc.count += 1;
      } else {
        usedOf.set(e.cardId, { sum: e.amount, bonus, count: 1 });
      }
    }
    const rows = data2.cards.map((card) => {
      const principal = card.amount;
      const bonus = card.bonus || 0;
      const total = Math.round((principal + bonus) * 100) / 100;
      const u = usedOf.get(card.id) || { sum: 0, bonus: 0, count: 0 };
      const used = Math.round(u.sum * 100) / 100;
      const bonusUsed = Math.round(u.bonus * 100) / 100;
      const consumed = Math.round((used + bonusUsed) * 100) / 100;
      const remaining = Math.round((total - consumed) * 100) / 100;
      const daysLeft = card.expiresAt ? daysApart(today, card.expiresAt) : null;
      return {
        card,
        total,
        principal,
        bonus,
        used,
        bonusUsed,
        consumed,
        remaining,
        // 两本账分开算：赠金花光了不代表本金也没有，反过来也一样
        principalLeft: Math.round((principal - used) * 100) / 100,
        bonusLeft: Math.round((bonus - bonusUsed) * 100) / 100,
        ratio: total > 0 ? Math.min(1, Math.max(0, consumed / total)) : 0,
        daysLeft,
        expired: daysLeft !== null && daysLeft < 0,
        soon: daysLeft !== null && daysLeft >= 0 && daysLeft <= 30,
        low: total > 0 && remaining <= total * 0.1,
        usedCount: u.count
      };
    });
    rows.sort((a, b) => {
      if (a.expired !== b.expired) return a.expired ? 1 : -1;
      const da = a.daysLeft ?? Number.MAX_SAFE_INTEGER;
      const db = b.daysLeft ?? Number.MAX_SAFE_INTEGER;
      if (da !== db) return da - db;
      return b.remaining - a.remaining;
    });
    return rows;
  }
  function cardBalanceLabel(row, money) {
    if (row.expired) return `\u5DF2\u8FC7\u671F \xB7 ${money(row.remaining)} \u6CA1\u82B1\u5B8C`;
    return `\u5269 ${money(row.remaining)}`;
  }
  function budgetPool(data2, year) {
    const today = todayISO();
    const curYear = Number(today.slice(0, 4));
    const curMonth = Number(today.slice(5, 7)) - 1;
    const state = year < curYear ? "past" : year > curYear ? "future" : "current";
    const lastMonth = state === "past" ? 11 : state === "current" ? curMonth : -1;
    const spent = /* @__PURE__ */ new Map();
    const prefix = String(year);
    for (const sh of entryShares(data2)) {
      if (sh.entry.kind !== "expense" || !sh.month.startsWith(prefix)) continue;
      spent.set(sh.month, (spent.get(sh.month) || 0) + sh.amount);
    }
    const fallbackBudget = data2.settings.defaultBudget || 0;
    const poolCats = new Set(data2.categories.filter((c) => c.kind === "income" && c.extra === true).map((c) => c.id));
    const extraByMonth = /* @__PURE__ */ new Map();
    for (const e of data2.entries) {
      if (e.kind !== "income" || !poolCats.has(e.categoryId)) continue;
      const k = e.month || monthKeyOf(e.date);
      if (!k.startsWith(prefix)) continue;
      extraByMonth.set(k, (extraByMonth.get(k) || 0) + e.amount);
    }
    const rows = [];
    for (let m = 0; m < 12; m++) {
      const key = keyOf(year, m);
      const monthBudget = typeof data2.budgets[key] === "number" ? data2.budgets[key] : fallbackBudget;
      const expense2 = round2(spent.get(key) || 0);
      const budget2 = round2(monthBudget);
      const extra2 = round2(extraByMonth.get(key) || 0);
      const future = m > lastMonth;
      const skip = data2.budgetSkip?.[key] === true;
      const diff = round2(budget2 - expense2);
      rows.push({
        key,
        month: m,
        budget: budget2,
        expense: expense2,
        extra: extra2,
        diff,
        // 超没超还是看纯支出：兼职补回来的是「钱」，不是「这个月没花超」。
        // 想让它抵，总额里会抵 —— 但超支原因该写还是得写
        over: !skip && budget2 > 0 && expense2 > budget2,
        future,
        counted: !future && !skip && budget2 > 0,
        skip,
        note: data2.budgetNotes?.[key] || ""
      });
    }
    const counted = rows.filter((r) => r.counted);
    const budget = round2(counted.reduce((s, r) => s + r.budget, 0));
    const expense = round2(counted.reduce((s, r) => s + r.expense, 0));
    const extra = round2(rows.filter((r) => !r.future && !r.skip).reduce((s, r) => s + r.extra, 0));
    const saved = round2(counted.reduce((s, r) => s + Math.max(0, r.diff), 0));
    const over = round2(counted.reduce((s, r) => s + Math.max(0, -r.diff), 0));
    return {
      year,
      state,
      rows,
      budget,
      expense,
      extra,
      balance: round2(budget - expense + extra),
      grossBalance: round2(budget - expense),
      saved,
      over,
      setCount: counted.length,
      leftMonths: state === "current" ? 11 - curMonth : state === "future" ? 12 : 0,
      leftBudgetMonths: rows.filter((r) => r.future && r.budget > 0).length,
      skipped: rows.filter((r) => r.skip).length
    };
  }
  function sortSnapshots(list) {
    return list.slice().sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
  }
  function monthGap(from, to) {
    const [fy, fm] = from.split("-").map(Number);
    const [ty, tm] = to.split("-").map(Number);
    return Math.max(1, (ty - fy) * 12 + (tm - fm));
  }
  function savingPoints(data2) {
    const byId = new Map(data2.accounts.map((a) => [a.id, a]));
    const out = [];
    let prev;
    for (const snapshot of sortSnapshots(data2.savings || [])) {
      let total = 0;
      let invest = 0;
      for (const line of snapshot.lines || []) {
        const acc = byId.get(line.accountId);
        const amount = Number(line.amount) || 0;
        if (acc?.invest) invest += amount;
        else total += amount;
      }
      total = round2(total);
      invest = round2(invest);
      const point = {
        snapshot,
        date: snapshot.date,
        month: snapshot.month || snapshot.date.slice(0, 7),
        total,
        invest,
        cash: round2(total - invest),
        investIn: round2(Number(snapshot.investIn) || 0),
        gap: prev ? monthGap(prev.date, snapshot.date) : 0
      };
      if (prev) {
        point.delta = round2(total - prev.total);
        point.investDelta = round2(invest - prev.invest - point.investIn);
      }
      out.push(point);
      prev = point;
    }
    return out;
  }
  function savingSummary(data2) {
    const points = savingPoints(data2);
    const latest = points[points.length - 1];
    const first = points[0];
    const withDelta = points.filter((p) => p.delta !== void 0);
    const pl = round2(withDelta.reduce((s, p) => s + (p.investDelta || 0), 0));
    const sortedByPL = withDelta.slice().sort((a, b) => (a.investDelta || 0) - (b.investDelta || 0));
    const total = latest?.total || 0;
    const gapSum = points.slice(1).reduce((s, p) => s + p.gap, 0);
    return {
      points,
      latest,
      total,
      invest: latest?.invest || 0,
      cash: latest?.cash || 0,
      delta: latest?.delta,
      investDelta: latest?.investDelta,
      growth: first && latest ? round2(latest.total - first.total) : 0,
      growthPct: first && latest && first.total > 0 ? (latest.total - first.total) / first.total : void 0,
      pl,
      plBest: sortedByPL[sortedByPL.length - 1],
      plWorst: sortedByPL[0],
      investRatio: total > 0 ? Math.max(0, Math.min(1, (latest?.invest || 0) / total)) : 0,
      avgGap: withDelta.length ? Math.round(gapSum / points.length * 10) / 10 : 0
    };
  }
  var round4 = (n) => Math.round(n * 1e4) / 1e4;
  function goodsRows(data2) {
    const byKey = /* @__PURE__ */ new Map();
    for (const g of data2.goods || []) {
      if (!g || !(g.amount > 0)) continue;
      const key = g.categoryId ? `c\0${g.categoryId}\0${g.unit}` : `n\0${g.name}\0${g.unit}`;
      const list = byKey.get(key);
      if (list) list.push(g);
      else byKey.set(key, [g]);
    }
    const out = [];
    for (const list of byKey.values()) {
      list.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      list.forEach((g, i) => {
        const unitPrice = round4(g.price / g.amount);
        const prev = i > 0 ? list[i - 1] : void 0;
        const prevUnitPrice = prev ? round4(prev.price / prev.amount) : void 0;
        const diff = prevUnitPrice !== void 0 ? round4(unitPrice - prevUnitPrice) : void 0;
        const row = { goods: g, unitPrice, prevUnitPrice, prevDate: prev?.date, diff, nth: i + 1 };
        if (prevUnitPrice && diff !== void 0) row.pct = diff / prevUnitPrice;
        out.push(row);
      });
    }
    return out.sort((a, b) => a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1);
  }
  function goodsGroups(data2) {
    const catById = new Map((data2.goodsCategories || []).map((c) => [c.id, c]));
    const map = /* @__PURE__ */ new Map();
    for (const r of goodsRows(data2)) {
      const key = r.goods.categoryId ? `c\0${r.goods.categoryId}` : `n\0${r.goods.name}`;
      const list = map.get(key);
      if (list) list.push(r);
      else map.set(key, [r]);
    }
    const groups = [];
    for (const list of map.values()) {
      const rows = list.slice().sort((a, b) => a.goods.date === b.goods.date ? b.goods.createdAt - a.goods.createdAt : a.goods.date < b.goods.date ? 1 : -1);
      const latestAll = rows[0];
      const cat = latestAll.goods.categoryId ? catById.get(latestAll.goods.categoryId) : void 0;
      const units = [];
      for (const r of list) if (!units.includes(r.goods.unit)) units.push(r.goods.unit);
      const unit = cat?.unit || latestAll.goods.unit;
      const same = list.filter((r) => r.goods.unit === unit);
      const latest = same.length ? same[same.length - 1] : latestAll;
      const pool = same.length ? same : list.filter((r) => r.goods.unit === latest.goods.unit);
      const sortedByPrice = pool.slice().sort((a, b) => a.unitPrice - b.unitPrice);
      groups.push({
        name: cat ? cat.name : latest.goods.name,
        productName: latest.goods.name,
        categoryId: cat?.id,
        unit,
        units,
        firstDate: list[0].goods.date,
        latest,
        rows,
        diff: latest.diff,
        pct: latest.pct,
        count: list.length,
        low: sortedByPrice[0],
        high: sortedByPrice[sortedByPrice.length - 1]
      });
    }
    return groups.sort(
      (a, b) => a.latest.goods.date === b.latest.goods.date ? a.name.localeCompare(b.name, "zh") : a.latest.goods.date < b.latest.goods.date ? 1 : -1
    );
  }
  function goodsSummary(data2, month = todayISO().slice(0, 7)) {
    const groups = goodsGroups(data2);
    const rows = groups.flatMap((g) => g.rows);
    let monthSpend = 0;
    let monthCount = 0;
    let spend = 0;
    for (const r of rows) {
      spend += r.goods.price;
      if (r.goods.date.slice(0, 7) === month) {
        monthSpend += r.goods.price;
        monthCount++;
      }
    }
    const compared = groups.filter((g) => g.diff !== void 0 && g.diff !== 0);
    const pricier = groups.filter((g) => (g.diff || 0) > 0);
    const worst = pricier.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0))[0];
    return {
      count: groups.length,
      records: rows.length,
      monthSpend: round2(monthSpend),
      monthCount,
      latest: rows.slice().sort((a, b) => a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1).pop(),
      cheaper: compared.filter((g) => (g.diff || 0) < 0).length,
      pricier: pricier.length,
      worst,
      spend: round2(spend)
    };
  }
  function projectRows(data2) {
    const byId = new Map(data2.entries.map((e) => [e.id, e]));
    const rows = (data2.projects || []).map((project) => {
      const entries = project.entryIds.map((id) => byId.get(id)).filter((e) => !!e).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      let expenseTotal = 0;
      let incomeTotal = 0;
      for (const e of entries) {
        if (e.kind === "income") incomeTotal += e.amount;
        else expenseTotal += netOf(e);
      }
      expenseTotal = round2(expenseTotal);
      incomeTotal = round2(incomeTotal);
      const refund = project.refund || 0;
      const recovered = round2(incomeTotal + refund);
      return {
        project,
        entries,
        expenseTotal,
        incomeTotal,
        refund,
        recovered,
        net: round2(expenseTotal - recovered),
        from: entries[0]?.date,
        to: entries[entries.length - 1]?.date,
        count: entries.length
      };
    });
    return rows.sort((a, b) => {
      const ad = a.to || "";
      const bd = b.to || "";
      if (ad !== bd) return ad < bd ? 1 : -1;
      return b.project.createdAt - a.project.createdAt;
    });
  }

  // src/ui/dom.ts
  function capturePageScroll(root) {
    const page = root.querySelector(".lg-page");
    const top = page ? page.scrollTop : 0;
    return () => {
      if (!top) return;
      const next = root.querySelector(".lg-page");
      if (next) next.scrollTop = top;
    };
  }
  function el(tag, opts = {}) {
    const node = document.createElement(tag);
    if (opts.cls) node.className = opts.cls;
    if (opts.text !== void 0) node.textContent = t(opts.text);
    if (opts.attr) {
      for (const [k, v] of Object.entries(opts.attr)) {
        if (v === false || v === null || v === void 0) continue;
        const val = k === "title" || k === "aria-label" ? t(String(v)) : String(v);
        node.setAttribute(k, v === true ? "" : val);
      }
    }
    if (opts.style) {
      for (const [k, v] of Object.entries(opts.style)) node.style.setProperty(k, v);
    }
    if (opts.on) {
      for (const [k, fn] of Object.entries(opts.on)) node.addEventListener(k, fn);
    }
    if (opts.children) {
      for (const c of opts.children) {
        if (c === null || c === void 0 || c === false) continue;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return node;
  }
  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }
  function iconBtn(icon, label, onClick, cls = "lg-icon-btn") {
    const btn = el("button", {
      cls,
      attr: { "aria-label": label, title: label, type: "button" },
      on: {
        click: (ev) => {
          ev.stopPropagation();
          onClick(ev);
        }
      }
    });
    setIcon(btn, icon);
    return btn;
  }
  function dot(color) {
    return el("span", { cls: "lg-dot", style: { "--dot": color } });
  }

  // src/ui/budget-table.ts
  var BudgetTableModal = class extends Modal {
    constructor(app, plugin2, year, focusKey, focusField = "budget") {
      super(app);
      this.plugin = plugin2;
      this.focusKey = focusKey;
      this.focusField = focusField;
      this.drafts = [];
      this.refs = /* @__PURE__ */ new Map();
      this.dirty = false;
      this.defaultBudget = 0;
      this.year = year;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal", "lg-bgt-modal");
      this.titleEl.setText(`\u9884\u7B97 \xB7 ${this.year} \u5E74`);
      this.buildChrome();
      this.renderBody();
    }
    onClose() {
      if (this.dirty) this.commit(true);
      clear(this.contentEl);
    }
    /* ---------------- 骨架 ---------------- */
    buildChrome() {
      const c = this.contentEl;
      clear(c);
      const bar = el("div", { cls: "lg-bgt-bar" });
      const years = el("div", { cls: "lg-bgt-year" });
      const prev = el("button", { cls: "lg-icon-btn", attr: { type: "button", title: "\u4E0A\u4E00\u5E74" }, text: "\u2039" });
      prev.addEventListener("click", () => this.setYear(this.year - 1));
      years.appendChild(prev);
      this.yearLabel = el("b", { text: `${this.year} \u5E74` });
      years.appendChild(this.yearLabel);
      const next = el("button", { cls: "lg-icon-btn", attr: { type: "button", title: "\u4E0B\u4E00\u5E74" }, text: "\u203A" });
      next.addEventListener("click", () => this.setYear(this.year + 1));
      years.appendChild(next);
      bar.appendChild(years);
      bar.appendChild(el("div", { cls: "lg-spacer" }));
      const fillWrap = el("div", { cls: "lg-bgt-fill" });
      const fillInput = el("input", {
        cls: "lg-bgt-fill-input",
        attr: { type: "text", inputmode: "decimal", placeholder: "\u7EDF\u4E00\u91D1\u989D" }
      });
      fillWrap.appendChild(el("span", { cls: "lg-bgt-cur", text: this.plugin.store.data.settings.currency }));
      fillWrap.appendChild(fillInput);
      const fillBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u586B\u5230\u7A7A\u6708\u4EFD" });
      fillBtn.addEventListener("click", () => {
        const v = evalAmount(fillInput.value);
        if (v == null || v <= 0) {
          new Notice("\u5148\u586B\u4E00\u4E2A\u91D1\u989D");
          return;
        }
        let n = 0;
        for (const d of this.drafts) {
          if (d.skip || d.had > 0 || (d.budget || "").trim()) continue;
          d.budget = String(v);
          n++;
        }
        this.dirty = n > 0 || this.dirty;
        this.paintAll();
        new Notice(n ? `\u586B\u597D\u4E86 ${n} \u4E2A\u6708` : "\u6CA1\u6709\u7A7A\u7740\u7684\u6708\u4EFD\u4E86");
      });
      fillWrap.appendChild(fillBtn);
      bar.appendChild(fillWrap);
      c.appendChild(bar);
      this.defaultBudget = this.plugin.store.data.settings.defaultBudget || 0;
      const dec = this.plugin.store.data.settings.decimal;
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: this.defaultBudget ? `\u7559\u7A7A = \u7528\u9ED8\u8BA4\u9884\u7B97 ${fmtMoney(this.defaultBudget, this.plugin.store.data.settings.currency, dec)} \xB7 \u53EA\u6709\u8D85\u652F\u7684\u6708\u4EFD\u624D\u80FD\u586B\u539F\u56E0 \xB7 \u52FE\u300C\u4E0D\u7B97\u300D\u7684\u6708\u4EFD\u4E0D\u8FDB\u5E74\u5EA6\u7ED3\u4F59` : "\u7559\u7A7A = \u8FD9\u4E2A\u6708\u4E0D\u9650\u9884\u7B97 \xB7 \u53EA\u6709\u8D85\u652F\u7684\u6708\u4EFD\u624D\u80FD\u586B\u539F\u56E0 \xB7 \u52FE\u300C\u4E0D\u7B97\u300D\u7684\u6708\u4EFD\u4E0D\u8FDB\u5E74\u5EA6\u7ED3\u4F59"
        })
      );
      const head = el("div", { cls: "lg-bgt-row is-head" });
      head.appendChild(el("span", { cls: "lg-bgt-skip-head", attr: { title: "\u52FE\u4E0A = \u8FD9\u4E2A\u6708\u4E0D\u7BA1\u9884\u7B97\uFF1A\u4E0D\u7B97\u8D85\u652F\uFF0C\u4E5F\u4E0D\u8FDB\u5E74\u5EA6\u7ED3\u4F59" } }));
      head.appendChild(el("span", { cls: "lg-bgt-m", text: "\u6708\u4EFD" }));
      head.appendChild(el("span", { cls: "lg-bgt-num", text: "\u5DF2\u82B1" }));
      head.appendChild(el("span", { cls: "lg-bgt-num is-budget", text: "\u9884\u7B97" }));
      head.appendChild(el("span", { cls: "lg-bgt-num", text: "\u5DEE\u989D" }));
      head.appendChild(el("span", { cls: "lg-bgt-why", text: "\u8D85\u652F\u539F\u56E0" }));
      c.appendChild(head);
      this.body = el("div", { cls: "lg-bgt-body" });
      c.appendChild(this.body);
      this.sumEl = el("div", { cls: "lg-bgt-sum" });
      c.appendChild(this.sumEl);
      const footer = el("div", { cls: "lg-modal-footer" });
      const reset = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u8FD8\u539F" });
      reset.addEventListener("click", () => {
        this.dirty = false;
        this.renderBody();
      });
      footer.appendChild(reset);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      save.addEventListener("click", () => {
        this.commit(false);
        this.close();
      });
      footer.appendChild(save);
      c.appendChild(footer);
    }
    setYear(year) {
      if (year === this.year) return;
      if (this.dirty) this.commit(true);
      this.year = year;
      this.titleEl.setText(`\u9884\u7B97 \xB7 ${year} \u5E74`);
      if (this.yearLabel) this.yearLabel.setText(`${year} \u5E74`);
      this.renderBody();
    }
    /* ---------------- 表格 ---------------- */
    renderBody() {
      const data2 = this.plugin.store.data;
      this.defaultBudget = data2.settings.defaultBudget || 0;
      this.drafts = [];
      this.refs.clear();
      clear(this.body);
      for (const row of budgetPool(data2, this.year).rows) {
        const key = row.key;
        const had = typeof data2.budgets[key] === "number" ? data2.budgets[key] : 0;
        const draft = {
          key,
          month: row.month,
          budget: had > 0 ? String(had) : "",
          note: data2.budgetNotes?.[key] || "",
          expense: row.expense,
          extra: row.extra,
          fallback: this.defaultBudget,
          had,
          skip: row.skip
        };
        this.drafts.push(draft);
        this.body.appendChild(this.buildRow(draft));
      }
      this.paintAll();
      const nowKey = todayISO().slice(0, 7);
      const focus = this.focusKey && this.drafts.some((d) => d.key === this.focusKey) ? this.focusKey : nowKey.startsWith(String(this.year)) ? nowKey : "";
      const refs = focus ? this.refs.get(focus) : null;
      if (refs) {
        refs.root.classList.add("is-focus");
        window.setTimeout(() => {
          const input = refs[this.focusField];
          input.focus();
          if (input === refs.budget) refs.budget.select();
        }, 40);
      }
    }
    buildRow(d) {
      const row = el("div", { cls: "lg-bgt-row" });
      const skipBox = el("input", {
        cls: "lg-bgt-skip",
        attr: { type: "checkbox", title: "\u8FD9\u4E2A\u6708\u4E0D\u7BA1\u9884\u7B97\uFF1A\u4E0D\u7B97\u8D85\u652F\uFF0C\u4E5F\u4E0D\u8FDB\u5E74\u5EA6\u5E74\u5EA6\u7ED3\u4F59" }
      });
      skipBox.checked = d.skip;
      skipBox.addEventListener("change", () => {
        d.skip = skipBox.checked;
        this.dirty = true;
        this.paint(d);
        this.paintSum();
      });
      row.appendChild(skipBox);
      row.appendChild(el("span", { cls: "lg-bgt-m", text: `${d.month + 1}\u6708` }));
      row.appendChild(el("span", { cls: "lg-bgt-num lg-bgt-spent", text: d.expense ? fmtMoney(d.expense, this.cur(), this.dec()) : "\u2014" }));
      const budgetWrap = el("div", { cls: "lg-bgt-cell" });
      budgetWrap.appendChild(el("span", { cls: "lg-bgt-cur", text: this.cur() }));
      const budget = el("input", {
        cls: "lg-bgt-input",
        attr: { type: "text", inputmode: "decimal", placeholder: d.fallback ? String(d.fallback) : "\u4E0D\u9650" }
      });
      budget.value = d.budget;
      budgetWrap.appendChild(budget);
      row.appendChild(budgetWrap);
      const diff = el("span", { cls: "lg-bgt-num lg-bgt-diff" });
      row.appendChild(diff);
      const noteWrap = el("div", { cls: "lg-bgt-cell lg-bgt-whycell" });
      const note = el("input", { cls: "lg-bgt-note", attr: { type: "text", placeholder: "" } });
      note.value = d.note;
      noteWrap.appendChild(note);
      row.appendChild(noteWrap);
      this.refs.set(d.key, { root: row, budget, note, diff });
      budget.addEventListener("input", () => {
        d.budget = budget.value;
        this.dirty = true;
        this.paint(d);
        this.paintSum();
      });
      note.addEventListener("input", () => {
        d.note = note.value;
        this.dirty = true;
      });
      budget.addEventListener("keydown", (ev) => this.hop(ev, d.month, "budget"));
      note.addEventListener("keydown", (ev) => this.hop(ev, d.month, "note"));
      return row;
    }
    /** Enter / ↓ 跳到下一个月同一列，↓ 到表尾就落到保存按钮那一片空白处 */
    hop(ev, month, field) {
      if (ev.key !== "Enter" && ev.key !== "ArrowDown") return;
      ev.preventDefault();
      for (let i = month + 1; i < this.drafts.length; i++) {
        const refs = this.refs.get(this.drafts[i].key);
        if (refs && !refs[field].disabled) {
          refs[field].focus();
          return;
        }
      }
      if (field === "budget") {
        for (const d of this.drafts) {
          const refs = this.refs.get(d.key);
          if (refs && !refs.budget.disabled) {
            refs.budget.focus();
            return;
          }
        }
      }
    }
    paintAll() {
      for (const d of this.drafts) this.paint(d);
      this.paintSum();
    }
    /** 一行：算出生效预算、超没超，决定差额颜色和原因框能不能填 */
    paint(d) {
      const refs = this.refs.get(d.key);
      if (!refs) return;
      const budget = this.effective(d);
      const over = !d.skip && budget > 0 && d.expense > budget;
      const diff = budget > 0 ? budget - d.expense : 0;
      refs.root.toggleClass("is-over", over);
      refs.root.toggleClass("is-empty", budget <= 0);
      refs.root.toggleClass("is-skip", d.skip);
      refs.diff.setText(d.skip ? "\u4E0D\u8BA1\u5165" : budget > 0 ? diff >= 0 ? `+${fmtMoney(diff, this.cur(), this.dec())}` : `\u2212${fmtMoney(-diff, this.cur(), this.dec())}` : "\u2014");
      refs.diff.setAttribute(
        "title",
        budget > 0 ? `\u9884\u7B97 ${fmtMoney(budget, this.cur(), this.dec())} \u2212 \u652F\u51FA ${fmtMoney(d.expense, this.cur(), this.dec())}${d.extra > 0 ? `\uFF1B\u53E6\u6709\u517C\u804C\u6536\u5165 ${fmtMoney(d.extra, this.cur(), this.dec())}\uFF0C\u4F1A\u8865\u8FDB\u5E74\u5EA6\u603B\u989D` : ""}` : ""
      );
      refs.diff.toggleClass("is-over", over);
      refs.diff.toggleClass("is-saved", !d.skip && budget > 0 && diff > 0);
      refs.diff.toggleClass("is-off", d.skip);
      refs.budget.disabled = d.skip;
      refs.note.disabled = d.skip || !over;
      refs.note.placeholder = d.skip ? "\u8FD9\u4E2A\u6708\u4E0D\u7B97" : over ? "\u4E3A\u4EC0\u4E48\u8D85\u4E86\uFF1F" : "\u6CA1\u8D85\u652F";
      refs.note.toggleClass("is-off", d.skip || !over);
      refs.budget.placeholder = d.fallback ? String(d.fallback) : "\u4E0D\u9650";
    }
    paintSum() {
      if (!this.sumEl) return;
      const cur = this.cur();
      const dec = this.dec();
      const nowKey = todayISO().slice(0, 7);
      let budget = 0;
      let expense = 0;
      let extra = 0;
      let setCount = 0;
      let skipped = 0;
      let futureBudget = 0;
      let futureCount = 0;
      for (const d of this.drafts) {
        if (d.skip) {
          skipped++;
          continue;
        }
        if (d.key <= nowKey) extra += d.extra;
        const b = this.effective(d);
        if (b <= 0) continue;
        if (d.key > nowKey) {
          futureBudget += b;
          futureCount++;
          continue;
        }
        setCount++;
        budget += b;
        expense += d.expense;
      }
      const balance = budget - expense + extra;
      const gross = budget - expense;
      clear(this.sumEl);
      const left = el("div", { cls: "lg-bgt-sum-main" });
      left.appendChild(el("span", { cls: "lg-bgt-sum-k", text: setCount ? `${setCount} \u4E2A\u6708\u53C2\u4E0E\u7ED3\u7B97` : "\u8FD8\u6CA1\u5230\u53EF\u4EE5\u7ED3\u7B97\u7684\u6708\u4EFD" }));
      left.appendChild(el("span", { cls: "lg-bgt-sum-v", text: `${fmtMoney(budget, cur, dec)}` }));
      this.sumEl.appendChild(left);
      if (setCount) {
        const right = el("div", { cls: "lg-bgt-sum-side" });
        right.appendChild(el("span", { cls: "lg-bgt-spent", text: `\u5DF2\u82B1 ${fmtMoney(expense, cur, dec)}` }));
        if (extra > 0) right.appendChild(el("span", { cls: "lg-bgt-spent is-extra", text: `\u517C\u804C ${fmtMoney(extra, cur, dec)}` }));
        right.appendChild(
          el("b", {
            cls: "lg-bgt-net " + (balance >= 0 ? "is-saved" : "is-over"),
            // 已经排除了未到的月份和勾了「不算」的月份，就不该再叫「全年」
            text: balance >= 0 ? `\u7ED3\u4F59 ${fmtMoney(balance, cur, dec)}` : `\u8D85\u652F ${fmtMoney(-balance, cur, dec)}`,
            // 这个数已经抵过兼职；原始口径放在 title 里，省得又变成「三千多是哪种」
            attr: extra > 0 ? {
              title: `\u62B5\u6D88\u524D\uFF08\u4E0D\u7B97\u517C\u804C\uFF09${gross >= 0 ? "\u7ED3\u4F59" : "\u8D85\u652F"} ${fmtMoney(Math.abs(gross), cur, dec)} \xB7 \u517C\u804C ${fmtMoney(extra, cur, dec)} \u8865\u8FDB\u6765`
            } : {}
          })
        );
        this.sumEl.appendChild(right);
      }
      const notes = [];
      if (futureCount) notes.push(`${futureCount} \u4E2A\u6708\u8FD8\u6CA1\u5230\uFF08${fmtMoney(futureBudget, cur, dec)}\uFF09\u4E0D\u7B97\u8FDB\u53BB`);
      if (skipped) notes.push(`${skipped} \u4E2A\u6708\u52FE\u4E86\u300C\u4E0D\u7B97\u300D`);
      if (notes.length) this.sumEl.appendChild(el("div", { cls: "lg-bgt-sum-note", text: notes.join(" \xB7 ") }));
    }
    effective(d) {
      const v = evalAmount(d.budget);
      if (v != null && v > 0) return v;
      return d.fallback > 0 ? d.fallback : 0;
    }
    commit(silent) {
      const rows = this.drafts.map((d) => {
        const budget = this.effective(d);
        const over = !d.skip && budget > 0 && d.expense > budget;
        return { key: d.key, amount: evalAmount(d.budget) || 0, note: over ? d.note : "", skip: d.skip };
      });
      this.plugin.store.setBudgetsBulk(rows);
      this.dirty = false;
      if (silent) new Notice("\u9884\u7B97\u5DF2\u4FDD\u5B58");
    }
    cur() {
      return this.plugin.store.data.settings.currency;
    }
    dec() {
      return this.plugin.store.data.settings.decimal;
    }
  };

  // src/ui/card-modal.ts
  var CardModal = class extends Modal {
    constructor(app, plugin2, editing) {
      super(app);
      this.plugin = plugin2;
      this.editing = editing;
      this.name = "";
      this.icon = "";
      this.purchasedAt = todayISO();
      this.amount = "";
      this.bonus = "";
      this.expiresAt = "";
      this.note = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-card");
      this.titleEl.setText(this.editing ? "\u6539\u8FD9\u5F20\u5361" : "\u65B0\u589E\u5145\u503C");
      if (this.editing) {
        const c = this.editing;
        this.name = c.name;
        this.icon = c.icon || "";
        this.purchasedAt = c.purchasedAt;
        this.amount = String(c.amount);
        this.bonus = c.bonus ? String(c.bonus) : "";
        this.expiresAt = c.expiresAt || "";
        this.note = c.note || "";
      }
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const nameRow = el("div", { cls: "lg-field lg-card-name" });
      nameRow.appendChild(el("label", { cls: "lg-field-label", text: "\u540D\u79F0" }));
      const iconInput = el("input", { cls: "lg-input lg-card-ico", attr: { type: "text", maxlength: "2", placeholder: "\u{1F3AB}" } });
      iconInput.value = this.icon;
      iconInput.addEventListener("input", () => {
        this.icon = iconInput.value.trim();
      });
      nameRow.appendChild(iconInput);
      const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u5929\u732B\u8D85\u5E02\u5361 / \u661F\u5DF4\u514B\u5361 / \u52A0\u6CB9\u5361" } });
      nameInput.value = this.name;
      nameInput.addEventListener("input", () => {
        this.name = nameInput.value;
      });
      nameRow.appendChild(nameInput);
      c.appendChild(nameRow);
      const dateRow = el("div", { cls: "lg-field" });
      dateRow.appendChild(el("label", { cls: "lg-field-label", text: "\u8D2D\u4E70\u65E5\u671F" }));
      const dateInput = el("input", { cls: "lg-input", attr: { type: "date" } });
      dateInput.value = this.purchasedAt;
      dateInput.addEventListener("change", () => {
        this.purchasedAt = dateInput.value || todayISO();
      });
      dateRow.appendChild(dateInput);
      c.appendChild(dateRow);
      const amtRow = el("div", { cls: "lg-field lg-card-amt" });
      amtRow.appendChild(el("label", { cls: "lg-field-label", text: "\u5145\u503C\u91D1\u989D" }));
      const amtInput = el("input", { cls: "lg-input", attr: { type: "text", inputmode: "decimal", placeholder: "1500" } });
      amtInput.value = this.amount;
      amtInput.addEventListener("input", () => {
        this.amount = amtInput.value;
        this.syncHint();
      });
      amtRow.appendChild(amtInput);
      amtRow.appendChild(el("span", { cls: "lg-card-sep", text: "\uFF0B \u8D60\u91D1" }));
      const bonusInput = el("input", { cls: "lg-input lg-card-bonus", attr: { type: "text", inputmode: "decimal", placeholder: "0" } });
      bonusInput.value = this.bonus;
      bonusInput.addEventListener("input", () => {
        this.bonus = bonusInput.value;
        this.syncHint();
      });
      amtRow.appendChild(bonusInput);
      c.appendChild(amtRow);
      const expRow = el("div", { cls: "lg-field lg-card-exp" });
      expRow.appendChild(el("label", { cls: "lg-field-label", text: "\u8FC7\u671F\u65F6\u95F4" }));
      const expInput = el("input", { cls: "lg-input", attr: { type: "date" } });
      expInput.value = this.expiresAt;
      expInput.addEventListener("change", () => {
        this.expiresAt = expInput.value;
      });
      expRow.appendChild(expInput);
      const clearExp = el("button", { cls: "lg-btn lg-btn-ghost lg-card-clear", attr: { type: "button" }, text: "\u4E0D\u8FC7\u671F" });
      clearExp.addEventListener("click", () => {
        expInput.value = "";
        this.expiresAt = "";
      });
      expRow.appendChild(clearExp);
      c.appendChild(expRow);
      const noteRow = el("div", { cls: "lg-field" });
      noteRow.appendChild(el("label", { cls: "lg-field-label", text: "\u5907\u6CE8" }));
      const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u54EA\u4E70\u7684\u3001\u9001\u4E86\u591A\u5C11\u3001\u6709\u4EC0\u4E48\u9650\u5236" } });
      noteInput.value = this.note;
      noteInput.addEventListener("input", () => {
        this.note = noteInput.value;
      });
      noteRow.appendChild(noteInput);
      c.appendChild(noteRow);
      this.hintEl = el("div", { cls: "lg-field-note is-block" });
      c.appendChild(this.hintEl);
      this.syncHint();
      if (this.editing) {
        const row = cardRows(this.plugin.store.data).find((r) => r.card.id === this.editing.id);
        if (row && row.usedCount) {
          c.appendChild(
            el("div", {
              cls: "lg-field-note is-block",
              text: `\u8FD9\u5F20\u5361\u5DF2\u7ECF\u5237\u6389 ${fmtMoney(row.consumed, cur, dec)}\uFF08${row.usedCount} \u7B14\uFF09\uFF0C\u5269 ${fmtMoney(row.remaining, cur, dec)}\u3002\u6539\u91D1\u989D\u4F1A\u76F4\u63A5\u6539\u53D8\u4F59\u989D\u3002`
            })
          );
        }
      }
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      if (this.editing) {
        const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u6389\u8FD9\u5F20\u5361" });
        del.addEventListener("click", () => {
          const used = this.plugin.store.data.entries.filter((e) => e.cardId === this.editing.id).length;
          this.plugin.store.deleteCard(this.editing.id);
          new Notice(used ? `\u5361\u5220\u4E86\uFF0C\u6302\u7740\u5B83\u7684 ${used} \u7B14\u8BB0\u5F55\u8FD8\u5728\uFF08\u53EA\u662F\u4E0D\u518D\u663E\u793A\u5361\u540D\uFF09` : "\u5361\u5220\u4E86");
          this.close();
        });
        footer.appendChild(del);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => (this.editing ? amtInput : nameInput).focus(), 30);
      const onKey = (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ok.click();
        }
      };
      [nameInput, amtInput, bonusInput].forEach((i) => i.addEventListener("keydown", onKey));
    }
    /** 实时算「这卡里一共有多少」—— 本金和赠金分开填，但花的时候是一起花的 */
    syncHint() {
      if (!this.hintEl) return;
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const base = Number((this.amount || "").replace(/[,，\s]/g, "")) || 0;
      const bonus = Number((this.bonus || "").replace(/[,，\s]/g, "")) || 0;
      if (!(base > 0)) {
        this.hintEl.setText("\u4E70\u5361\u8FD9\u7B14\u4E0D\u8FDB\u652F\u51FA\u7EDF\u8BA1 \u2014\u2014 \u94B1\u53EA\u662F\u4ECE\u73B0\u91D1\u53D8\u6210\u5361\u91CC\u7684\u4F59\u989D\u3002\u5237\u5361\u65F6\u8BB0\u4E00\u7B14\u3001\u9009\u8FD9\u5F20\u5361\uFF0C\u624D\u7B97\u662F\u82B1\u4E86\u94B1\u3002");
        return;
      }
      const total = base + bonus;
      this.hintEl.setText(
        bonus > 0 ? `\u5361\u91CC\u4E00\u5171 ${fmtMoney(total, cur, dec)}\uFF08\u672C\u91D1 ${fmtMoney(base, cur, dec)} \uFF0B \u8D60\u91D1 ${fmtMoney(bonus, cur, dec)}\uFF09\u3002\u4E70\u5361\u4E0D\u8FDB\u652F\u51FA\u7EDF\u8BA1\uFF0C\u5237\u5361\u8BB0\u8D26\u65F6\u624D\u6263\u3002` : `\u5361\u91CC\u4E00\u5171 ${fmtMoney(total, cur, dec)}\u3002\u4E70\u5361\u4E0D\u8FDB\u652F\u51FA\u7EDF\u8BA1\uFF0C\u5237\u5361\u8BB0\u8D26\u65F6\u624D\u6263\u3002`
      );
    }
    save() {
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const amount = Number((this.amount || "").replace(/[,，\s]/g, ""));
      if (!this.name.trim()) {
        new Notice("\u7ED9\u5B83\u8D77\u4E2A\u540D\u5B57\u5427");
        return;
      }
      if (!(amount > 0)) {
        new Notice("\u5145\u503C\u91D1\u989D\u8981\u586B\u4E00\u4E2A\u6B63\u6570");
        return;
      }
      const bonus = Number((this.bonus || "").replace(/[,，\s]/g, "")) || 0;
      this.plugin.store.upsertCard({
        id: this.editing?.id,
        name: this.name,
        icon: this.icon,
        purchasedAt: this.purchasedAt,
        amount,
        bonus,
        expiresAt: this.expiresAt,
        note: this.note
      });
      new Notice(`\u5DF2\u8BB0 ${this.name.trim()} \xB7 \u5361\u91CC ${fmtMoney(amount + bonus, cur, dec)}`);
      this.close();
    }
  };

  // src/ui/card-detail.ts
  var CardDetailModal = class extends Modal {
    constructor(app, plugin2, card) {
      super(app);
      this.plugin = plugin2;
      this.card = card;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-cd");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    onClose() {
      this.unsub?.();
      this.unsub = void 0;
      clear(this.contentEl);
    }
    render() {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const row = cardRows(data2).find((r) => r.card.id === this.card.id);
      if (!row) {
        this.close();
        return;
      }
      const c = this.contentEl;
      clear(c);
      this.titleEl.setText("\u5361\u7247\u660E\u7EC6");
      const top = el("div", { cls: "lg-cd-top" });
      const idBox = el("div", { cls: "lg-cd-id" });
      idBox.appendChild(el("div", { cls: "lg-cd-name", text: `${row.card.icon || "\u{1F3AB}"} ${row.card.name}` }));
      const meta = el("div", { cls: "lg-cd-meta" });
      meta.appendChild(el("span", { text: `\u4E70\u4E8E ${row.card.purchasedAt}` }));
      if (row.daysLeft === null) {
        meta.appendChild(el("span", { cls: "lg-cd-dim", text: "\u4E0D\u8FC7\u671F" }));
      } else if (row.expired) {
        meta.appendChild(el("span", { cls: "lg-cd-dead", text: `\u5DF2\u8FC7\u671F ${row.card.expiresAt}` }));
      } else {
        meta.appendChild(
          el("span", { cls: row.soon ? "lg-cd-soon" : "lg-cd-dim", text: `${row.card.expiresAt} \u5230\u671F \xB7 \u8FD8\u5269 ${row.daysLeft} \u5929` })
        );
      }
      idBox.appendChild(meta);
      if (row.card.note) idBox.appendChild(el("div", { cls: "lg-cd-note", text: row.card.note }));
      top.appendChild(idBox);
      const amt = el("div", { cls: "lg-cd-amt" + (row.expired ? " is-dead" : "") });
      amt.appendChild(el("b", { text: fmtMoney(Math.max(0, row.remaining), cur, dec) }));
      amt.appendChild(el("i", { text: "/" + fmtMoney(row.total, cur, dec) }));
      top.appendChild(amt);
      c.appendChild(top);
      if (row.expired && row.remaining > 0) {
        c.appendChild(
          el("div", {
            cls: "lg-cd-warn",
            text: `\u5DF2\u7ECF\u8FC7\u671F\u4E86\uFF0C\u5269\u4E0B\u7684 ${fmtMoney(Math.max(0, row.remaining), cur, dec)} \u7528\u4E0D\u51FA\u6765`
          })
        );
      }
      if (row.total > 0) {
        const bar = el("div", { cls: "lg-cd-bar" });
        const fill = el("i");
        fill.style.width = `${Math.round(row.ratio * 100)}%`;
        bar.appendChild(fill);
        c.appendChild(bar);
      }
      const tiles = el("div", { cls: "lg-cd-tiles" });
      const tile = (k, v, sub, cls = "") => {
        const box = el("div", { cls: "lg-cd-tile" });
        box.appendChild(el("div", { cls: "lg-cd-tile-k", text: k }));
        box.appendChild(el("div", { cls: "lg-cd-tile-v" + (cls ? " " + cls : ""), text: v }));
        if (sub) box.appendChild(el("div", { cls: "lg-cd-tile-s", text: sub }));
        tiles.appendChild(box);
      };
      tile("\u672C\u91D1", fmtMoney(row.principal, cur, dec), `\u8FD8\u5269 ${fmtMoney(row.principalLeft, cur, dec)}`);
      tile(
        "\u8D60\u91D1",
        row.bonus ? "+" + fmtMoney(row.bonus, cur, dec) : "\u2014",
        row.bonus ? `\u8FD8\u5269 ${fmtMoney(row.bonusLeft, cur, dec)}` : "\u8FD9\u5F20\u5361\u6CA1\u6709\u8D60\u91D1",
        row.bonus ? "is-bonus" : "is-dim"
      );
      tile(
        "\u5DF2\u5237",
        fmtMoney(row.consumed, cur, dec),
        row.bonusUsed > 0 ? `\u672C\u91D1 ${fmtMoney(row.used, cur, dec)} \xB7 \u8D60\u91D1 ${fmtMoney(row.bonusUsed, cur, dec)}` : `${row.usedCount} \u7B14`,
        row.consumed ? "is-used" : "is-dim"
      );
      c.appendChild(tiles);
      const list = data2.entries.filter((e) => e.kind === "expense" && e.cardId === row.card.id);
      const sec = el("div", { cls: "lg-cd-sec" });
      sec.appendChild(el("span", { cls: "lg-cd-sec-k", text: "\u8FD9\u5F20\u5361\u82B1\u7684\u94B1" }));
      sec.appendChild(
        el("span", {
          cls: "lg-cd-sec-v",
          text: list.length ? `${list.length} \u7B14 \xB7 \u5361\u91CC\u5C11\u4E86 ${fmtMoney(row.consumed, cur, dec)}${row.bonusUsed > 0 ? `\uFF08\u542B\u8D60\u91D1 ${fmtMoney(row.bonusUsed, cur, dec)}\uFF09` : ""}` : "\u8FD8\u6CA1\u6709\u8BB0\u5F55"
        })
      );
      c.appendChild(sec);
      if (!list.length) {
        c.appendChild(
          el("div", { cls: "lg-empty-desc", text: "\u8FD8\u6CA1\u4ECE\u8FD9\u5F20\u5361\u91CC\u5237\u8FC7\u3002\u8BB0\u8D26\u65F6\u628A\u300C\u4ECE\u5361\u91CC\u6263\u300D\u9009\u6210\u8FD9\u5F20\u5361\uFF0C\u660E\u7EC6\u5C31\u4F1A\u51FA\u73B0\u5728\u8FD9\u513F\u3002" })
        );
      } else {
        const sorted = list.slice().sort((a, b) => a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1);
        const box = el("div", { cls: "lg-cd-list" });
        sorted.forEach((e) => box.appendChild(this.buildRow(e, cur, dec)));
        c.appendChild(box);
      }
      const foot = el("div", { cls: "lg-cd-foot" });
      const addBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u7528\u8FD9\u5F20\u5361\u8BB0\u4E00\u7B14" });
      addBtn.addEventListener("click", () => this.plugin.openEntry({ date: todayISO(), cardId: row.card.id }));
      foot.appendChild(addBtn);
      const editBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u6539\u8FD9\u5F20\u5361" });
      editBtn.addEventListener("click", () => {
        const card = row.card;
        this.close();
        new CardModal(this.app, this.plugin, card).open();
      });
      foot.appendChild(editBtn);
      c.appendChild(foot);
    }
    /** 一笔刷卡记录：日期、买了什么、多少钱。点一下就进去改 */
    buildRow(e, cur, dec) {
      const cat = this.plugin.store.category(e.categoryId);
      const row = el("div", { cls: "lg-cd-row" });
      const thisYear = todayISO().slice(0, 4);
      const short = e.precision === "month" ? e.date : e.date.startsWith(thisYear) ? e.date.slice(5) : e.date;
      row.appendChild(el("span", { cls: "lg-cd-date", text: short }));
      const mid = el("div", { cls: "lg-cd-mid" });
      mid.appendChild(el("span", { cls: "lg-cd-ico", text: e.icon || cat?.icon || "\u{1F4B8}" }));
      const what = el("div", { cls: "lg-cd-what" });
      what.appendChild(el("span", { cls: "lg-cd-what-main", text: e.note || cat?.name || "\u652F\u51FA" }));
      const tags = [];
      if (cat?.name && e.note && cat.name !== e.note) tags.push(cat.name);
      if (e.spread) tags.push(`\u5206 ${e.spread.count} \u671F`);
      if (e.sub) tags.push(e.sub === "year" ? "\u5E74\u8BA2\u9605" : "\u6708\u8BA2\u9605");
      if (e.temp) tags.push(e.resale && e.resale > 0 ? `\u4F1A\u51FA\u6389 \xB7 \u56DE\u6536 ${fmtMoney(e.resale, cur, dec)}` : "\u4F1A\u51FA\u6389 \xB7 \u56DE\u6536\u4EF7\u5F85\u586B");
      if (e.cardBonus) tags.push(`\u8D60\u91D1\u62B5 ${fmtMoney(e.cardBonus, cur, dec)}`);
      if (tags.length) what.appendChild(el("span", { cls: "lg-cd-what-sub", text: tags.join(" \xB7 ") }));
      mid.appendChild(what);
      row.appendChild(mid);
      row.appendChild(el("span", { cls: "lg-cd-num", text: fmtMoney(e.amount, cur, dec) }));
      row.setAttribute("title", "\u70B9\u4E00\u4E0B\u6539\u8FD9\u4E00\u7B14");
      row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
      return row;
    }
  };

  // src/ui/icon-picker.ts
  var GROUPS = [
    { label: "\u6807\u8BB0", items: ["\u2B50", "\u2764\uFE0F", "\u{1F525}", "\u2705", "\u2757", "\u{1F4CC}", "\u{1F381}", "\u{1F48E}", "\u{1F451}", "\u{1F6A9}", "\u{1F4AF}", "\u{1F195}"] },
    { label: "\u5403\u559D", items: ["\u{1F35C}", "\u{1F35A}", "\u{1F354}", "\u{1F355}", "\u{1F363}", "\u2615", "\u{1F370}", "\u{1F37A}", "\u{1F964}", "\u{1F34E}", "\u{1F366}", "\u{1F957}"] },
    { label: "\u51FA\u884C", items: ["\u{1F68C}", "\u{1F687}", "\u{1F695}", "\u{1F684}", "\u2708\uFE0F", "\u{1F6B2}", "\u26FD", "\u{1F17F}\uFE0F", "\u{1F6F5}", "\u{1F697}", "\u{1F3E8}", "\u{1F3AB}"] },
    { label: "\u4E70\u4E70\u4E70", items: ["\u{1F6CD}\uFE0F", "\u{1F455}", "\u{1F45F}", "\u{1F484}", "\u{1F3A7}", "\u{1F4F1}", "\u{1F4BB}", "\u{1F5A5}\uFE0F", "\u231A", "\u{1F4F7}", "\u{1F45C}", "\u{1F48D}"] },
    { label: "\u751F\u6D3B", items: ["\u{1F3E0}", "\u{1F4A1}", "\u{1F9FB}", "\u{1F9F4}", "\u{1F9F9}", "\u{1F6CF}\uFE0F", "\u{1FA91}", "\u{1F9FA}", "\u{1F527}", "\u{1F4E6}", "\u{1F431}", "\u{1F331}"] },
    { label: "\u5065\u5EB7", items: ["\u{1F48A}", "\u{1F3E5}", "\u{1F9B7}", "\u{1F3CB}\uFE0F", "\u{1F9D8}", "\u{1FA7A}", "\u{1F489}", "\u{1F9B5}", "\u{1F637}", "\u{1F6CC}"] },
    { label: "\u73A9\u4E50", items: ["\u{1F3AE}", "\u{1F3AC}", "\u{1F3B5}", "\u{1F3A4}", "\u26BD", "\u{1F3F8}", "\u{1F3B2}", "\u{1F4DA}", "\u{1F3A8}", "\u{1F3B3}", "\u{1F3A3}", "\u{1F3D5}\uFE0F"] },
    { label: "\u5DE5\u4F5C\u5B66\u4E60", items: ["\u{1F4BC}", "\u{1F4DD}", "\u{1F4CA}", "\u{1F58A}\uFE0F", "\u{1F4C5}", "\u{1F5C2}\uFE0F", "\u{1F4B3}", "\u{1F3E6}", "\u{1F393}", "\u{1F516}"] }
  ];
  var cleanup = null;
  function closeIconPicker() {
    cleanup?.();
  }
  function openIconPicker(anchor, current2, onPick) {
    closeIconPicker();
    const panel = el("div", { cls: "lg-iconpop" });
    const pick = (icon) => {
      onPick(icon);
      closeIconPicker();
    };
    const input = el("input", {
      cls: "lg-iconpop-input",
      attr: { type: "text", placeholder: "\u4E5F\u53EF\u4EE5\u76F4\u63A5\u7C98\u4E00\u4E2A\u8868\u60C5\u8FDB\u6765\uFF0C\u56DE\u8F66\u786E\u8BA4", maxlength: "16" }
    });
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        const v = input.value.trim();
        if (v) pick(v);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        closeIconPicker();
      }
    });
    panel.appendChild(input);
    const body = el("div", { cls: "lg-iconpop-body" });
    GROUPS.forEach((g) => {
      body.appendChild(el("div", { cls: "lg-iconpop-label", text: g.label }));
      const grid = el("div", { cls: "lg-iconpop-grid" });
      g.items.forEach((ic) => {
        const cell = el("button", {
          cls: "lg-iconpop-cell" + (ic === current2 ? " is-active" : ""),
          attr: { type: "button", title: ic },
          text: ic
        });
        cell.addEventListener("click", () => pick(ic));
        grid.appendChild(cell);
      });
      body.appendChild(grid);
    });
    panel.appendChild(body);
    const foot = el("div", { cls: "lg-iconpop-foot" });
    const clearBtn = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u53BB\u6389\u56FE\u6807" });
    clearBtn.addEventListener("click", () => pick(""));
    foot.appendChild(clearBtn);
    panel.appendChild(foot);
    document.body.appendChild(panel);
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const below = r.bottom + 6;
      const roomBelow = window.innerHeight - below - 12;
      const roomAbove = r.top - 18;
      const useBelow = roomBelow >= Math.min(320, roomAbove);
      const room = useBelow ? roomBelow : roomAbove;
      panel.style.maxHeight = `${Math.max(150, Math.min(420, room))}px`;
      panel.style.top = `${useBelow ? below : Math.max(12, r.top - 6 - Math.min(384, roomAbove))}px`;
      panel.style.left = `${Math.max(10, Math.min(r.left, window.innerWidth - panel.offsetWidth - 10))}px`;
    };
    place();
    let frames = 24;
    const follow = () => {
      place();
      frames -= 1;
      if (frames > 0) window.requestAnimationFrame(follow);
    };
    window.requestAnimationFrame(follow);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    const onDown = (ev) => {
      const t2 = ev.target;
      if (panel.contains(t2) || anchor.contains(t2)) return;
      closeIconPicker();
    };
    const onKey = (ev) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      closeIconPicker();
    };
    window.setTimeout(() => {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("keydown", onKey, true);
    }, 0);
    cleanup = () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      panel.remove();
      cleanup = null;
    };
  }

  // src/ui/card-title-modal.ts
  var CARD_DEFAULTS = {
    goal: { title: "\u5E74\u5EA6\u76EE\u6807", icon: "\u{1F3AF}" },
    service: { title: "\u5927\u4EF6", icon: "\u{1F9F0}" },
    bad: { title: "\u7CDF\u7CD5\u7684\u652F\u51FA", icon: "\u{1F4B8}" },
    lucky: { title: "\u597D\u8FD0\u591A\u591A", icon: "\u{1F340}" }
  };
  function cardLabel(plugin2, key) {
    const saved = plugin2.store.data.settings.cards?.[key];
    const def = CARD_DEFAULTS[key];
    return {
      title: (saved?.title || "").trim() || t(def.title),
      icon: (saved?.icon || "").trim() || def.icon
    };
  }
  var CardTitleModal = class extends Modal {
    constructor(app, plugin2, key, onDone, opts = {}) {
      super(app);
      this.plugin = plugin2;
      this.key = key;
      this.onDone = onDone;
      this.opts = opts;
      const cur = cardLabel(plugin2, key);
      this.icon = cur.icon;
      this.title = cur.title;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText(t("\u5361\u7247\u6807\u9898"));
      const lead = el("div", {
        cls: "lg-field-note",
        text: this.opts.withYear ? t("\u6807\u9898\u524D\u9762\u4F1A\u81EA\u52A8\u5E26\u4E0A {year}\uFF0C\u8FD9\u91CC\u53EA\u5199\u540E\u534A\u53E5\u3002", { year: this.opts.withYear ?? 0 }) : "\u8FD9\u5F20\u5361\u7247\u53EB\u4EC0\u4E48\uFF0C\u7531\u4F60\u5B9A\u3002"
      });
      this.contentEl.appendChild(lead);
      const row = el("div", { cls: "lg-card-title-row" });
      const ico = el("button", { cls: "lg-set-ico", attr: { type: "button", title: "\u6362\u56FE\u6807" }, text: this.icon });
      ico.addEventListener("click", (ev) => {
        ev.preventDefault();
        openIconPicker(ico, this.icon, (icon) => {
          this.icon = icon || this.icon;
          ico.setText(this.icon);
        });
      });
      const input = el("input", { cls: "lg-input", attr: { type: "text", placeholder: CARD_DEFAULTS[this.key].title } });
      input.value = this.title;
      input.addEventListener("input", () => this.title = input.value);
      row.appendChild(ico);
      row.appendChild(input);
      this.contentEl.appendChild(row);
      const actions = el("div", { cls: "lg-modal-footer" });
      const reset = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("\u6062\u590D\u9ED8\u8BA4") });
      reset.addEventListener("click", () => {
        const def = CARD_DEFAULTS[this.key];
        this.icon = def.icon;
        this.title = def.title;
        ico.setText(this.icon);
        input.value = this.title;
      });
      const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: t("\u4FDD\u5B58") });
      save.addEventListener("click", () => {
        const title = this.title.trim();
        const def = CARD_DEFAULTS[this.key];
        const patch = {
          title: title && title !== def.title ? title : void 0,
          icon: this.icon && this.icon !== def.icon ? this.icon : void 0
        };
        this.plugin.store.setCardLabel(this.key, patch);
        this.close();
        this.onDone?.();
      });
      actions.appendChild(reset);
      actions.appendChild(save);
      this.contentEl.appendChild(actions);
      window.setTimeout(() => input.focus(), 20);
    }
    onClose() {
      clear(this.contentEl);
      closeIconPicker();
    }
  };

  // src/store.ts
  function autoNoteOf(items) {
    const named = items.filter((it) => (it.note || "").trim());
    if (named.length === 1) return named[0].note.trim();
    if (named.length > 1) return `${named[0].note.trim()} \u7B49 ${named.length} \u9879`;
    return `${items.length} \u9879\u96F6\u788E`;
  }
  function itemsFromRecords(list) {
    const out = [];
    const days = new Set(list.map((e) => e.precision === "day" ? e.date : ""));
    const keepDay = days.size > 1;
    for (const e of list) {
      if (e.items?.length) {
        for (const it of e.items) {
          const one2 = { note: it.note, amount: it.amount };
          const d = it.date || (keepDay && e.precision === "day" ? e.date : void 0);
          if (d) one2.date = d;
          out.push(one2);
        }
        continue;
      }
      const net = e.temp && e.resale && e.resale > 0 ? Math.round((e.amount - e.resale) * 100) / 100 : e.amount;
      const one = { note: e.note, amount: Math.round((e.kind === "income" ? -net : net) * 100) / 100 };
      if (keepDay && e.precision === "day" && e.date) one.date = e.date;
      out.push(one);
    }
    return out;
  }

  // src/ui/migrate-modal.ts
  var MigrateCategoryModal = class extends Modal {
    constructor(app, plugin2, from, onDone) {
      super(app);
      this.plugin = plugin2;
      this.from = from;
      this.onDone = onDone;
      this.targetId = null;
      this.removeAfter = true;
    }
    onOpen() {
      const store2 = this.plugin.store;
      const { currency, decimal } = store2.data.settings;
      const rows = store2.data.entries.filter((e) => e.categoryId === this.from.id);
      const total = rows.reduce((s, e) => s + e.amount, 0);
      const kindLabel = this.from.kind === "income" ? "\u6536\u5165" : "\u652F\u51FA";
      const targets = store2.data.categories.filter((c2) => c2.kind === this.from.kind && c2.id !== this.from.id && !c2.archived);
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText(`\u8FC1\u79FB\u300C${this.from.name}\u300D`);
      const c = this.contentEl;
      c.appendChild(
        el("div", {
          cls: "lg-confirm-msg",
          text: `\u300C${this.from.name}\u300D\u4E0B\u9762\u6709 ${rows.length} \u7B14${kindLabel}\uFF0C\u5408\u8BA1 ${fmtMoney(total, currency, decimal)}\u3002
\u9009\u4E00\u4E2A\u5206\u7C7B\uFF0C\u628A\u8FD9\u4E9B\u8BB0\u5F55\u6574\u6279\u632A\u8FC7\u53BB \u2014\u2014 \u8BB0\u5F55\u672C\u8EAB\u4E0D\u4F1A\u53D8\uFF0C\u53EA\u662F\u6362\u4E2A\u5F52\u5C5E\u3002`
        })
      );
      if (!targets.length) {
        c.appendChild(el("div", { cls: "lg-empty-desc", text: `\u6CA1\u6709\u522B\u7684${kindLabel}\u5206\u7C7B\u53EF\u4EE5\u8FC1\u3002\u5148\u5728\u4E0A\u9762\u65B0\u5EFA\u4E00\u4E2A\uFF0C\u518D\u56DE\u6765\u8FC1\u79FB\u3002` }));
        const footer2 = el("div", { cls: "lg-modal-footer" });
        footer2.appendChild(el("div", { cls: "lg-spacer" }));
        const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u77E5\u9053\u4E86" });
        ok.addEventListener("click", () => this.close());
        footer2.appendChild(ok);
        c.appendChild(footer2);
        return;
      }
      this.listEl = el("div", { cls: "lg-mig-list" });
      c.appendChild(this.listEl);
      const check = el("label", { cls: "lg-check-row" });
      const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
      cb.checked = true;
      cb.addEventListener("change", () => {
        this.removeAfter = cb.checked;
        this.updateButton();
      });
      check.appendChild(cb);
      check.appendChild(el("span", { text: `\u8FC1\u5B8C\u540E\u5220\u6389\u300C${this.from.name}\u300D\u8FD9\u4E2A\u5206\u7C7B` }));
      c.appendChild(check);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      this.footBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u9009\u62E9\u76EE\u6807\u5206\u7C7B" });
      this.footBtn.disabled = true;
      this.footBtn.addEventListener("click", () => this.commit());
      footer.appendChild(this.footBtn);
      c.appendChild(footer);
      this.renderTargets(targets);
    }
    renderTargets(targets) {
      clear(this.listEl);
      const store2 = this.plugin.store;
      targets.forEach((cat) => {
        const count = store2.countEntriesOfCategory(cat.id);
        const row = el("div", {
          cls: "lg-mig-row" + (this.targetId === cat.id ? " is-active" : ""),
          attr: { "data-id": cat.id }
        });
        row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat.color } }));
        row.appendChild(el("span", { cls: "lg-mig-name", text: cat.name }));
        row.appendChild(el("span", { cls: "lg-mig-count", text: count ? `\u73B0\u6709 ${count} \u7B14` : "\u8FD8\u6CA1\u6709\u8BB0\u5F55" }));
        row.addEventListener("click", () => {
          this.targetId = cat.id;
          this.renderTargets(targets);
          this.updateButton();
        });
        this.listEl.appendChild(row);
      });
    }
    updateButton() {
      const target = this.targetId ? this.plugin.store.category(this.targetId) : void 0;
      this.footBtn.disabled = !target;
      this.footBtn.setText(target ? `\u8FC1\u5230\u300C${target.name}\u300D` : "\u9009\u62E9\u76EE\u6807\u5206\u7C7B");
    }
    commit() {
      if (!this.targetId) return;
      const store2 = this.plugin.store;
      const target = store2.category(this.targetId);
      if (!target) return;
      const n = store2.migrateCategory(this.from.id, this.targetId);
      let removed = false;
      if (this.removeAfter && store2.countEntriesOfCategory(this.from.id) === 0) {
        removed = store2.deleteCategory(this.from.id);
      }
      new Notice(`\u5DF2\u628A ${n} \u7B14\u8BB0\u5F55\u8FC1\u5230\u300C${target.name}\u300D${removed ? `\uFF0C\u5E76\u5220\u6389\u4E86\u300C${this.from.name}\u300D` : ""}`);
      this.onDone?.();
      this.close();
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/ui/category-manager.ts
  var PALETTE = [
    "#E8836B",
    "#5B9BD5",
    "#C77DBB",
    "#E0B44A",
    "#8E7CC3",
    "#4FB3A8",
    "#E06C75",
    "#6FA8DC",
    "#D98BA0",
    "#52A675",
    "#7F8C9B",
    "#9AA0A6"
  ];
  function nextPaletteColor(used) {
    const taken = new Set(used.map((c) => (c || "").toLowerCase()));
    const free = PALETTE.find((c) => !taken.has(c.toLowerCase()));
    if (free) return free;
    return PALETTE[used.length % PALETTE.length];
  }
  var AskDeleteModal = class extends Modal {
    constructor(app, message, onYes) {
      super(app);
      this.message = message;
      this.onYes = onYes;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText(t("\u5220\u9664\u5206\u7C7B"));
      this.contentEl.createEl("p", { text: this.message });
      const row = el("div", { cls: "lg-modal-footer" });
      const no = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("\u53D6\u6D88") });
      no.addEventListener("click", () => this.close());
      const yes = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: t("\u5220\u9664") });
      yes.addEventListener("click", () => {
        this.close();
        this.onYes();
      });
      row.appendChild(no);
      row.appendChild(yes);
      this.contentEl.appendChild(row);
    }
    onClose() {
      clear(this.contentEl);
    }
  };
  var CategoryManagerModal = class extends Modal {
    constructor(app, plugin2, opts = {}) {
      super(app);
      this.plugin = plugin2;
      this.opts = opts;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-catm-modal");
      this.titleEl.setText(this.opts.goods ? t("\u7269\u54C1\u5206\u7C7B") : t("\u5206\u7C7B"));
      this.body();
    }
    onClose() {
      clear(this.contentEl);
      this.opts.onChange?.();
    }
    get isGoods() {
      return this.opts.goods === true;
    }
    body() {
      const lead = el("div", {
        cls: "lg-catm-lead",
        text: this.isGoods ? "\u8FD9\u91CC\u7684\u5355\u4F4D\u51B3\u5B9A\u300C\u7269\u54C1\u300D\u9875\u600E\u4E48\u6BD4\u4EF7\uFF1A\u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\u3002\u6539\u5B8C\u56DE\u539F\u9875\u9762\u7EE7\u7EED\u586B\uFF0C\u4E0D\u4F1A\u4E22\u3002" : "\u6539\u5B8C\u56DE\u539F\u9875\u9762\u7EE7\u7EED\u586B\uFF0C\u4E0D\u4F1A\u4E22\u3002"
      });
      this.contentEl.appendChild(lead);
      this.listEl = el("div", { cls: "lg-catm-list" });
      this.contentEl.appendChild(this.listEl);
      this.contentEl.appendChild(this.buildAddRow());
      this.paint();
    }
    paint() {
      const store2 = this.plugin.store;
      clear(this.listEl);
      const counts = this.countMap();
      const rows = this.isGoods ? store2.goodsCategoriesOf(true).map((c) => ({ id: c.id, name: c.name, color: c.color, icon: c.icon, unit: c.unit, archived: c.archived })) : store2.categoriesOf(this.opts.kind || "expense", true).map((c) => ({ id: c.id, name: c.name, color: c.color, icon: c.icon, archived: c.archived }));
      if (!rows.length) {
        this.listEl.appendChild(el("div", { cls: "lg-field-note", text: t("\u8FD8\u6CA1\u6709\u5206\u7C7B\u3002\u4E0B\u9762\u8D77\u4E2A\u540D\u5B57\u5C31\u80FD\u52A0\u4E00\u4E2A\u3002") }));
      }
      rows.forEach((cat, idx) => {
        const row = el("div", { cls: "lg-catm-row" + (cat.id === this.opts.focusId ? " is-focus" : "") });
        const count = counts.get(cat.id) || 0;
        const ico = el("button", {
          cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
          attr: { type: "button", title: cat.icon ? "\u6362\u56FE\u6807" : "\u7ED9\u8FD9\u4E2A\u5206\u7C7B\u6311\u4E2A\u56FE\u6807" },
          text: cat.icon || "\uFF0B"
        });
        ico.addEventListener("click", (ev) => {
          ev.preventDefault();
          openIconPicker(ico, cat.icon || "", (icon) => {
            this.patch(cat.id, { icon: icon || void 0 });
            this.paint();
          });
        });
        const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "\u989C\u8272" } });
        color.value = cat.color;
        color.addEventListener("change", () => {
          this.patch(cat.id, { color: color.value });
          this.opts.onChange?.();
        });
        const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "\u5206\u7C7B\u540D\u79F0" } });
        name.value = cat.name;
        name.addEventListener("change", () => {
          const v = name.value.trim();
          if (!v) {
            name.value = cat.name;
            return;
          }
          if (this.duplicateOf(v, cat.id)) {
            new Notice(`\u5DF2\u7ECF\u6709\u53EB\u300C${v}\u300D\u7684\u5206\u7C7B\u4E86`);
            name.value = cat.name;
            return;
          }
          this.patch(cat.id, { name: v });
          this.opts.onChange?.();
        });
        row.appendChild(ico);
        row.appendChild(color);
        row.appendChild(name);
        if (this.isGoods) {
          const unit = el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "\u5355\u4F4D\uFF08g / ml / \u5305\uFF09", autocomplete: "off" } });
          unit.value = cat.unit || "";
          unit.addEventListener("change", () => {
            this.patch(cat.id, { unit: unit.value.trim() || void 0 });
            this.opts.onChange?.();
          });
          row.appendChild(unit);
        }
        row.appendChild(
          el("span", {
            cls: "lg-set-count" + (cat.archived ? " is-archived" : ""),
            text: cat.archived ? `\u5DF2\u505C\u7528 \xB7 ${count}` : `${count}`
          })
        );
        const up = iconBtn("chevron-up", "\u4E0A\u79FB", () => this.move(cat.id, -1), "lg-icon-btn lg-icon-btn-sm");
        const down = iconBtn("chevron-down", "\u4E0B\u79FB", () => this.move(cat.id, 1), "lg-icon-btn lg-icon-btn-sm");
        if (idx === 0) up.disabled = true;
        if (idx === rows.length - 1) down.disabled = true;
        row.appendChild(up);
        row.appendChild(down);
        const arch = el("button", {
          cls: "lg-link-btn",
          attr: { type: "button", title: cat.archived ? "\u6062\u590D\u542F\u7528\uFF0C\u8BB0\u8D26\u65F6\u91CD\u65B0\u51FA\u73B0" : "\u505C\u7528\uFF1A\u4FDD\u7559\u5386\u53F2\uFF0C\u8BB0\u8D26\u65F6\u4E0D\u518D\u51FA\u73B0" },
          text: cat.archived ? t("\u6062\u590D\u542F\u7528") : t("\u505C\u7528")
        });
        arch.addEventListener("click", () => {
          this.patch(cat.id, { archived: !cat.archived });
          this.paint();
        });
        row.appendChild(arch);
        if (!this.isGoods && count > 0) {
          const move = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u628A\u8FD9\u4E2A\u5206\u7C7B\u4E0B\u7684\u8BB0\u5F55\u6574\u6279\u632A\u5230\u53E6\u4E00\u4E2A\u5206\u7C7B" }, text: t("\u5E76\u5165") });
          move.addEventListener("click", () => {
            const full = this.plugin.store.category(cat.id);
            if (!full) return;
            new MigrateCategoryModal(this.app, this.plugin, full, () => {
              this.paint();
              this.opts.onChange?.();
            }).open();
          });
          row.appendChild(move);
        }
        const del = iconBtn(
          "trash-2",
          "\u5220\u9664\u5206\u7C7B",
          () => this.askDelete(cat.id, cat.name, count),
          "lg-icon-btn lg-icon-btn-sm"
        );
        row.appendChild(del);
        this.listEl.appendChild(row);
      });
    }
    buildAddRow() {
      const wrap = el("div", { cls: "lg-catm-add" });
      const name = el("input", { cls: "lg-input", attr: { type: "text", placeholder: this.isGoods ? "\u65B0\u5206\u7C7B\u540D\u79F0\uFF08\u5BA0\u7269 / \u62A4\u80A4 / \u65E5\u7528\uFF09" : "\u65B0\u5206\u7C7B\u540D\u79F0", autocomplete: "off" } });
      const unit = this.isGoods ? el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "\u5355\u4F4D\uFF08g / ml\uFF09", autocomplete: "off" } }) : null;
      const add = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("\u6DFB\u52A0") });
      const commit = () => {
        const v = name.value.trim();
        if (!v) {
          name.focus();
          return;
        }
        const existing = this.duplicateOf(v);
        if (existing) {
          new Notice(`\u5DF2\u7ECF\u6709\u53EB\u300C${v}\u300D\u7684\u5206\u7C7B\u4E86\uFF0C\u76F4\u63A5\u7528\u90A3\u4E2A\u5C31\u884C`);
          this.opts.focusId = existing;
          this.paint();
          return;
        }
        const used = this.isGoods ? this.plugin.store.goodsCategoriesOf(true).map((c) => c.color) : this.plugin.store.categoriesOf(this.opts.kind || "expense", true).map((c) => c.color);
        const color = nextPaletteColor(used);
        const created = this.isGoods ? this.plugin.store.addGoodsCategory(v, color, "\u2728", unit?.value || "") : this.plugin.store.addCategory(v, this.opts.kind || "expense", color, "\u2728");
        name.value = "";
        if (unit) unit.value = "";
        this.opts.focusId = created.id;
        this.opts.onChange?.();
        this.paint();
        window.setTimeout(() => this.listEl.querySelector(".is-focus")?.scrollIntoView({ block: "nearest" }), 30);
      };
      add.addEventListener("click", commit);
      name.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          commit();
        }
      });
      wrap.appendChild(name);
      if (unit) wrap.appendChild(unit);
      wrap.appendChild(add);
      return wrap;
    }
    duplicateOf(name, exceptId) {
      const key = name.trim();
      if (!key) return null;
      const list = this.isGoods ? this.plugin.store.goodsCategoriesOf(true) : this.plugin.store.categoriesOf(this.opts.kind || "expense", true);
      const hit = list.find((c) => c.id !== exceptId && c.name.trim() === key);
      return hit ? hit.id : null;
    }
    countMap() {
      const map = /* @__PURE__ */ new Map();
      if (this.isGoods) {
        for (const g of this.plugin.store.data.goods) {
          if (!g.categoryId) continue;
          map.set(g.categoryId, (map.get(g.categoryId) || 0) + 1);
        }
        return map;
      }
      for (const e of this.plugin.store.data.entries) {
        map.set(e.categoryId, (map.get(e.categoryId) || 0) + 1);
      }
      return map;
    }
    patch(id, p) {
      if (this.isGoods) this.plugin.store.updateGoodsCategory(id, p);
      else this.plugin.store.updateCategory(id, p);
    }
    move(id, delta) {
      if (this.isGoods) this.plugin.store.moveGoodsCategory(id, delta);
      else this.plugin.store.moveCategory(id, delta);
      this.opts.onChange?.();
      this.paint();
    }
    askDelete(id, name, count) {
      if (this.isGoods) {
        new AskDeleteModal(this.app, `\u5220\u9664\u300C${name}\u300D\u5417\uFF1F${count ? `\u5B83\u4E0B\u9762 ${count} \u6B21\u8BB0\u5F55\u4F1A\u53D8\u56DE\u300C\u672A\u5206\u7C7B\u300D\uFF0C\u8BB0\u5F55\u672C\u8EAB\u4E0D\u5220\u3002` : ""}`, () => {
          const n = this.plugin.store.deleteGoodsCategory(id);
          new Notice(n ? `\u5DF2\u5220\u9664\uFF0C${n} \u6B21\u8BB0\u5F55\u53D8\u56DE\u672A\u5206\u7C7B` : "\u5DF2\u5220\u9664");
          this.opts.onChange?.();
          this.paint();
        }).open();
        return;
      }
      if (count > 0) {
        new Notice(`\u300C${name}\u300D\u4E0B\u6709 ${count} \u7B14\u8BB0\u5F55\uFF0C\u4E0D\u80FD\u76F4\u63A5\u5220\u9664\u3002\u5148\u7528\u300C\u5E76\u5165\u300D\u628A\u8BB0\u5F55\u632A\u8D70\uFF0C\u6216\u8005\u6539\u6210\u505C\u7528\u3002`);
        return;
      }
      new AskDeleteModal(this.app, `\u786E\u5B9A\u5220\u9664\u300C${name}\u300D\u5417\uFF1F`, () => {
        this.plugin.store.deleteCategory(id);
        this.opts.onChange?.();
        this.paint();
      }).open();
    }
  };

  // src/ui/modals.ts
  var emptyMultiRow = () => ({ note: "", amount: "", date: "" });
  var EntryModal = class _EntryModal extends Modal {
    constructor(app, plugin2, opts = {}) {
      super(app);
      this.plugin = plugin2;
      this.memo = "";
      this.icon = "";
      this.amountRaw = "";
      this.wantService = false;
      /** 「糟糕的支出」记号（仅支出） */
      this.wantBad = false;
      /** 糟糕的原因：为什么这钱花得不值。只在 wantBad 时有意义 */
      this.badReason = "";
      /** 「好运多多」记号（仅收入） */
      this.wantLucky = false;
      /**
       * 多项录入：一屏一列表格，一次记一串零碎。
       * 攒了一堆小钱（早饭、奶茶、地铁、水果）时，一条一条开弹窗太费劲。
       * 同一类型、同一分类、同一天，只写「名称 + 金额」，下面自动汇总。
       */
      this.multi = false;
      /** 多项录入的行。DOM 才是真相，重绘前会先同步回来 */
      this.multiRows = [];
      /** 行输入框的引用：重绘前把还在这儿敲的值收回 multiRows，否则改个日期就白填 */
      this.multiRowEls = [];
      /** 正在编辑的这条原本带明细：编辑时也得摆出表格，否则一保存明细就没了 */
      this.editingItems = false;
      /** 订阅周期：空 = 不是订阅（仅支出）。按月/按年扣的固定开销 */
      this.sub = "";
      /**
       * 临时支出：买了还会二手出掉（卡带、相机、票）。
       * 和订阅共用同一栏 —— 都是「钱先出去、之后有下文」，只是下文不一样。
       */
      this.temp = false;
      /**
       * 出差待报销：这笔钱先垫着，公司会给报回来 —— 勾上就先不算支出。
       * 报销一般要等到下个月月底，不勾的话这个月的支出会被一趟出差撑爆。
       */
      this.wantPending = false;
      /** 回收价：原样存输入（可能是算式），提交时再算 */
      this.resaleRaw = "";
      /** 从哪张储值卡里扣：空 = 不关联（现金/其他） */
      this.cardId = "";
      /** 这笔用掉多少赠金。原样存输入（可能是算式），提交时再算 */
      this.cardBonusRaw = "";
      /** 分次：一次付掉、按次摊开 */
      this.spreadOn = false;
      this.spreadCount = "16";
      this.spreadFreq = "week";
      /** 重画前记一下焦点在哪一格，画完还回去 —— 不然一改分类/日期手就被踢走 */
      this.focusSlot = null;
      /** 自定义属性的值。键是字段 id，只存标量 */
      this.custom = {};
      const entry = opts.entry;
      this.editingId = entry?.id;
      this.kind = entry?.kind || opts.kind || "expense";
      this.date = entry?.date || opts.date || todayISO();
      const netEntry = entry?.items?.some((it) => it.amount < 0) === true;
      if (this.kind === "income" && this.date.length > 7 && !netEntry) this.date = this.date.slice(0, 7);
      this.categoryId = entry?.categoryId || "";
      this.note = entry?.note || "";
      this.memo = entry?.memo || "";
      this.icon = entry?.icon || "";
      this.amountRaw = entry ? String(entry.amount) : "";
      this.wantService = entry ? this.plugin.store.isService(entry.id) : false;
      this.wantBad = entry?.mark === "bad";
      this.badReason = entry?.badReason || "";
      this.wantLucky = entry?.mark === "lucky";
      this.sub = entry?.sub || "";
      this.temp = entry?.temp === true;
      this.wantPending = entry?.pendingReimb === true;
      this.resaleRaw = entry?.resale ? String(entry.resale) : "";
      this.cardId = entry?.cardId || opts.cardId || "";
      this.cardBonusRaw = entry?.cardBonus ? String(entry.cardBonus) : "";
      this.custom = { ...entry?.custom || {} };
      if (entry?.spread) {
        this.spreadOn = true;
        this.spreadCount = String(entry.spread.count);
        this.spreadFreq = entry.spread.freq;
      }
      if (entry?.items?.length) {
        this.editingItems = true;
        this.multi = true;
        this.multiRows = entry.items.map((it) => ({
          note: it.note,
          amount: String(it.amount),
          // 存的是完整日期，表格里也照原样摆，不动它就不会丢年份
          date: it.date || ""
        }));
        this.multiRows.push(emptyMultiRow());
      }
    }
    /**
     * 这条是不是按天记的。**不只看 kind**：净额账（打牌赢了）会从支出翻成收入，
     * 但它仍然是几场牌各有各的日子，日期那一列不能因为翻成收入就消失。
     * 判断依据就一条：日期长到 10 位就是按天记的（收入按月记只有 7 位）。
     */
    get dayPrecision() {
      return this.date.length >= 10;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-entry");
      this.titleEl.setText(this.editingId ? "\u7F16\u8F91\u8BB0\u5F55" : "\u8BB0\u4E00\u7B14");
      this.renderForm({ focus: true });
    }
    onClose() {
      closeIconPicker();
      clear(this.contentEl);
    }
    defaultCategory() {
      const list = this.plugin.store.categoriesOf(this.kind);
      if (!list.length) return "";
      const recents = recentCategories(this.plugin.store.data, this.kind, 6);
      const hit = recents.map((id) => list.find((c) => c.id === id)).find(Boolean);
      return hit ? hit.id : list[0].id;
    }
    /**
     * 切「支出 / 收入」时，原来那个分类该跟着走到另一边去哪。
     *
     * 支出分类和收入分类是两套 id：收入那侧本来就有个「兼职」，从支出切回收入时
     * 该落回那个「兼职」，而不是随手跳到「最近用过的收入分类」。找不到同名的才退回默认分类。
     * **这里不新建分类** —— 用户可能切过去看一眼又切回来，不该在设置里凭空多一个空分类。
     */
    categoryAcrossKind(kind) {
      const cat = this.categoryId ? this.plugin.store.category(this.categoryId) : void 0;
      if (cat) {
        if (cat.kind === kind) return cat.id;
        const name = cat.name.trim();
        const same = this.plugin.store.categoriesOf(kind).find((c) => c.name.trim() === name);
        if (same) return same.id;
      }
      return this.defaultCategory();
    }
    renderForm(opts = {}) {
      const c = this.contentEl;
      if (this.amountInput) this.amountRaw = this.amountInput.value;
      if (this.resaleInput) this.resaleRaw = this.resaleInput.value;
      const active = document.activeElement;
      this.focusSlot = !active ? null : active === this.noteInput ? "note" : active === this.amountInput ? "amount" : active === this.dateInput ? "date" : active === this.memoInput ? "memo" : null;
      this.syncMulti();
      if (this.temp) this.wantService = false;
      clear(c);
      if (!this.categoryId || !this.plugin.store.category(this.categoryId)) this.categoryId = this.defaultCategory();
      const segRow = el("div", { cls: "lg-seg-row" });
      const seg = el("div", { cls: "lg-seg" });
      ["expense", "income"].forEach((k) => {
        const btn = el("button", {
          cls: "lg-seg-btn" + (this.kind === k ? " is-active" : ""),
          attr: { type: "button" },
          text: k === "expense" ? "\u652F\u51FA" : "\u6536\u5165",
          on: {
            click: () => {
              if (this.kind === k) return;
              this.kind = k;
              this.categoryId = this.categoryAcrossKind(k);
              this.date = k === "income" ? this.date.slice(0, 7) : this.date.length === 7 ? this.date + "-01" : this.date;
              this.renderForm();
            }
          }
        });
        seg.appendChild(btn);
      });
      segRow.appendChild(seg);
      if (!this.multi) segRow.appendChild(this.buildIconButton());
      if (!this.editingId || this.editingItems) segRow.appendChild(this.buildMultiToggle());
      c.appendChild(segRow);
      if (this.multi) {
        this.focusSlot = null;
        this.renderMulti(c);
        return;
      }
      const cur = this.plugin.store.data.settings.currency;
      const hero = el("div", { cls: "lg-hero" });
      this.noteInput = el("input", {
        cls: "lg-hero-name",
        attr: { type: "text", placeholder: "\u540D\u79F0\uFF0C\u6BD4\u5982\u5348\u996D", autocomplete: "off" }
      });
      this.noteInput.value = this.note;
      this.noteInput.addEventListener("input", () => this.note = this.noteInput.value);
      this.noteInput.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        if (!this.amountInput.value.trim()) {
          this.amountInput.focus();
          return;
        }
        this.submit(ev.metaKey || ev.ctrlKey);
      });
      hero.appendChild(this.noteInput);
      const amountWrap = el("div", { cls: "lg-amount-wrap" });
      amountWrap.appendChild(el("span", { cls: "lg-amount-cur", text: cur }));
      this.amountInput = el("input", {
        cls: "lg-amount-input",
        attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off", spellcheck: "false" }
      });
      this.amountInput.value = this.amountRaw;
      this.amountInput.addEventListener("input", () => {
        this.amountRaw = this.amountInput.value;
        this.amountInput.removeClass("is-error");
        this.updateHint();
      });
      this.amountInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          this.submit(ev.metaKey || ev.ctrlKey);
        }
      });
      amountWrap.appendChild(this.amountInput);
      hero.appendChild(amountWrap);
      c.appendChild(hero);
      this.hintEl = el("div", { cls: "lg-amount-hint" });
      c.appendChild(this.hintEl);
      c.appendChild(this.buildDateBlock());
      c.appendChild(this.buildCategoryBlock());
      const memoRow = el("div", { cls: "lg-field" });
      memoRow.appendChild(el("label", { cls: "lg-field-label", text: t("\u5907\u6CE8") }));
      this.memoInput = el("input", {
        cls: "lg-input",
        attr: { type: "text", placeholder: t("\u53EF\u4EE5\u7A7A\u7740\u3002\u5199\u70B9\u7EC6\u8282\uFF1A\u548C\u8C01\u3001\u5728\u54EA\u3001\u4E3A\u4EC0\u4E48"), autocomplete: "off" }
      });
      this.memoInput.value = this.memo;
      this.memoInput.addEventListener("input", () => this.memo = this.memoInput.value);
      this.memoInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          this.submit(ev.metaKey || ev.ctrlKey);
        }
      });
      memoRow.appendChild(this.memoInput);
      c.appendChild(memoRow);
      if (!this.multi) c.appendChild(this.buildCustomBlock());
      if (this.kind === "expense") c.appendChild(this.buildSpreadBlock());
      const checkRow = el("div", { cls: "lg-check-row" });
      if (this.kind === "expense") {
        checkRow.appendChild(
          this.buildCheckChip("\u{1F9F0}", "\u5927\u4EF6", this.wantService, "\u6536\u7F16\u4E3A\u8010\u7528\u54C1\uFF0C\u6309\u5929/\u6309\u6B21\u644A\u672C\u94B1", (v) => this.wantService = v)
        );
        checkRow.appendChild(
          this.buildCheckChip(
            "\u{1F9F3}",
            "\u51FA\u5DEE\u5F85\u62A5\u9500",
            this.wantPending,
            "\u4EA4\u901A\u3001\u4F4F\u5BBF\u8FD9\u79CD\u5148\u57AB\u7740\u3001\u56DE\u5934\u516C\u53F8\u62A5\u7684 \u2014\u2014 \u52FE\u4E0A\u5C31\u5148\u4E0D\u8BA1\u5165\u652F\u51FA\uFF0C\u62A5\u9500\u5230\u8D26\u540E\u518D\u6838\u9500\uFF08\u660E\u7EC6\u91CC\u968F\u65F6\u80FD\u53D6\u6D88\uFF09",
            (v) => this.wantPending = v
          )
        );
        checkRow.appendChild(
          this.buildCheckChip(
            "\u{1F4B8}",
            "\u7CDF\u7CD5\u7684\u652F\u51FA",
            this.wantBad,
            "\u8FD9\u94B1\u82B1\u5F97\u4E0D\u503C \u2014\u2014 \u4F1A\u51FA\u73B0\u5728\u9876\u90E8\u300C\u7CDF\u7CD5\u7684\u652F\u51FA\u300D\u5361\u7247\u91CC",
            (v) => {
              this.wantBad = v;
              this.syncBadReason(v);
            }
          )
        );
      } else {
        checkRow.appendChild(
          this.buildCheckChip(
            "\u{1F340}",
            "\u597D\u8FD0\u591A\u591A",
            this.wantLucky,
            "\u610F\u5916\u4E4B\u8D22 \u2014\u2014 \u4F1A\u51FA\u73B0\u5728\u9876\u90E8\u300C\u597D\u8FD0\u591A\u591A\u300D\u5361\u7247\u91CC",
            (v) => this.wantLucky = v
          )
        );
      }
      c.appendChild(checkRow);
      if (this.kind === "expense") c.appendChild(this.buildBadReasonBlock());
      if (this.kind === "expense") {
        c.appendChild(this.buildSubBlock());
        c.appendChild(this.buildCardBlock());
      }
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.editingId) footer.appendChild(this.buildDeleteButton());
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      if (!this.editingId) {
        const again = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u4FDD\u5B58\u5E76\u7EE7\u7EED" });
        again.addEventListener("click", () => this.submit(true));
        footer.appendChild(again);
      }
      const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      save.addEventListener("click", () => this.submit(false));
      footer.appendChild(save);
      c.appendChild(footer);
      const tip = el("div", { cls: "lg-modal-tip", text: "Enter \u8DF3\u5230\u4E0B\u4E00\u683C\uFF08\u91D1\u989D\u91CC\u6309 Enter \u76F4\u63A5\u4FDD\u5B58\uFF09\xB7 \u91D1\u989D\u652F\u6301 12+8 \u8FD9\u6837\u7684\u7B97\u5F0F" });
      c.appendChild(tip);
      this.updateHint();
      const restore = this.focusSlot;
      this.focusSlot = null;
      if (opts.focus) {
        window.setTimeout(() => {
          const now = document.activeElement;
          if (now && now !== document.body && this.contentEl.contains(now)) return;
          if (!this.noteInput.value.trim()) {
            this.noteInput.focus();
            return;
          }
          this.amountInput.focus();
          this.amountInput.select();
        }, 30);
        return;
      }
      if (!restore) return;
      const target = restore === "note" ? this.noteInput : restore === "amount" ? this.amountInput : restore === "date" ? this.dateInput : this.memoInput;
      target.focus();
      if (restore === "amount") this.amountInput.select();
      else if (restore === "note") this.noteInput.setSelectionRange?.(this.noteInput.value.length, this.noteInput.value.length);
    }
    /** 编辑态的删除按钮：第一次点变成「确认删除？」，三秒内再点才真删 */
    buildDeleteButton() {
      const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u9664" });
      let armed = false;
      del.addEventListener("click", () => {
        if (!armed) {
          armed = true;
          del.setText("\u786E\u8BA4\u5220\u9664\uFF1F");
          window.setTimeout(() => {
            armed = false;
            del.setText("\u5220\u9664");
          }, 3e3);
          return;
        }
        this.plugin.store.deleteEntry(this.editingId);
        new Notice("\u5DF2\u5220\u9664");
        this.close();
      });
      return del;
    }
    /* ---------------- 日期 / 分类（单项和多项共用） ---------------- */
    /**
     * 日期框里那个值靠不靠得住。
     *
     * 年份敲到一半时浏览器也会给出一个「合法」值 —— 敲一个 2 就是 `0002-11-14`，
     * 以前这个数会直接写进 this.date 然后整张表重画，于是那一年就停在了 0002，
     * 焦点还被抢到金额上。所以年份不像年份的一律不认。
     */
    static saneDay(raw) {
      const text = (raw || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
      const y = Number(text.slice(0, 4));
      const m = Number(text.slice(5, 7));
      const d = Number(text.slice(8, 10));
      if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
      return text;
    }
    static saneMonth(raw) {
      const text = (raw || "").trim();
      if (!/^\d{4}-\d{2}$/.test(text)) return null;
      const y = Number(text.slice(0, 4));
      const m = Number(text.slice(5, 7));
      return y >= 1900 && y <= 2100 && m >= 1 && m <= 12 ? text : null;
    }
    /**
     * 换日期但**不重画整张表**。
     *
     * 重画会把正在输入的那个日期框一起换掉：焦点丢了、刚敲的年也被打断。
     * 日期真正牵动的只有两处 —— 周条上的高亮、下面那句提示。
     */
    setDate(next, opts = {}) {
      this.date = next;
      if (opts.syncInput !== false && this.dateInput) this.dateInput.value = this.dayPrecision ? next.slice(0, 10) : next.slice(0, 7);
      const stale = this.weekStrip && !this.weekStrip.querySelector(`.lg-week-pill[title="${next}"]`);
      if (stale) {
        const fresh = this.buildWeekStrip();
        this.weekStrip.replaceWith(fresh);
        this.weekStrip = fresh;
      }
      this.paintDateDeps();
    }
    paintDateDeps() {
      if (this.weekStrip) {
        for (const pill of Array.from(this.weekStrip.querySelectorAll(".lg-week-pill"))) {
          pill.classList.toggle("is-active", pill.getAttribute("title") === this.date);
        }
      }
      if (this.spreadOn) this.paintSpread();
      if (this.multi) {
        const hint = this.date.slice(5, 10);
        for (const input of Array.from(this.contentEl.querySelectorAll(".lg-multi-date"))) {
          input.placeholder = hint || "\u540C\u6574\u6761";
        }
      }
      this.updateHint();
    }
    buildDateBlock() {
      const wrap = el("div");
      if (this.dayPrecision) {
        const strip = this.buildWeekStrip();
        this.weekStrip = strip;
        wrap.appendChild(strip);
        const row2 = el("div", { cls: "lg-field" });
        row2.appendChild(el("label", { cls: "lg-field-label", text: "\u65E5\u671F" }));
        this.dateInput = el("input", { cls: "lg-input", attr: { type: "date" } });
        this.dateInput.value = this.date;
        this.dateInput.addEventListener("change", () => {
          const day = _EntryModal.saneDay(this.dateInput.value);
          if (day) {
            this.dateInput.removeClass("is-error");
            this.setDate(day, { syncInput: false });
            return;
          }
          if (!this.dateInput.value) this.setDate(todayISO());
        });
        this.dateInput.addEventListener("blur", () => {
          if (!_EntryModal.saneDay(this.dateInput.value)) this.dateInput.value = this.date;
        });
        row2.appendChild(this.dateInput);
        wrap.appendChild(row2);
        return wrap;
      }
      const row = el("div", { cls: "lg-field" });
      row.appendChild(el("label", { cls: "lg-field-label", text: "\u6708\u4EFD" }));
      this.dateInput = el("input", { cls: "lg-input", attr: { type: "month" } });
      this.dateInput.value = this.date.slice(0, 7);
      this.dateInput.addEventListener("change", () => {
        const month = _EntryModal.saneMonth(this.dateInput.value);
        if (month) {
          this.dateInput.removeClass("is-error");
          this.setDate(month, { syncInput: false });
          return;
        }
        if (!this.dateInput.value) this.setDate(todayISO().slice(0, 7));
      });
      this.dateInput.addEventListener("blur", () => {
        if (!_EntryModal.saneMonth(this.dateInput.value)) this.dateInput.value = this.date.slice(0, 7);
      });
      row.appendChild(this.dateInput);
      wrap.appendChild(row);
      wrap.appendChild(el("div", { cls: "lg-field-note", text: "\u6536\u5165\u6309\u6708\u8BB0\u5F55\u5373\u53EF\uFF0C\u4E0D\u7528\u7CBE\u786E\u5230\u67D0\u4E00\u5929\u3002" }));
      return wrap;
    }
    buildCategoryBlock() {
      const catBlock = el("div", { cls: "lg-field lg-field-block" });
      const catHead = el("div", { cls: "lg-field-head" });
      catHead.appendChild(el("label", { cls: "lg-field-label", text: this.kind === "expense" ? t("\u652F\u51FA\u5206\u7C7B") : t("\u6536\u5165\u5206\u7C7B") }));
      catHead.appendChild(
        el("button", {
          cls: "lg-group-manage",
          attr: { type: "button", title: "\u6539\u540D\u3001\u989C\u8272\u3001\u56FE\u6807\u3001\u6392\u5E8F\u3001\u505C\u7528\u3001\u5E76\u5165\u5176\u4ED6\u5206\u7C7B" },
          text: "\u7BA1\u7406",
          on: { click: () => this.openCategoryManager() }
        })
      );
      catBlock.appendChild(catHead);
      const grid = el("div", { cls: "lg-cat-grid" });
      const list = this.plugin.store.categoriesOf(this.kind, true).filter((cat) => !cat.archived || cat.id === this.categoryId);
      list.forEach((cat) => {
        const active = cat.id === this.categoryId;
        const chip = el("button", {
          cls: "lg-cat-chip" + (active ? " is-active" : "") + (cat.archived ? " is-archived" : ""),
          attr: { type: "button" },
          style: { "--chip": cat.color },
          on: {
            click: () => {
              if (this.kind === "income" && isTravelCategoryName(cat.name)) {
                this.switchToTrip(cat.id);
                return;
              }
              this.categoryId = cat.id;
              grid.querySelectorAll(".lg-cat-chip").forEach((n) => n.removeClass("is-active"));
              chip.addClass("is-active");
              this.updateHint();
            }
          }
        });
        chip.appendChild(el("span", { cls: "lg-cat-emoji", text: cat.icon || "\u2022" }));
        chip.appendChild(el("span", { cls: "lg-cat-name", text: cat.name }));
        chip.setAttribute("title", `${cat.name}${cat.archived ? "\uFF08\u5DF2\u505C\u7528\uFF09" : ""} \xB7 \u9009\u5B83\u8BB0\u8D26\uFF1B\u6539\u540D\u6216\u6362\u8272\u70B9\u4E0A\u9762\u300C\u7BA1\u7406\u300D`);
        chip.addEventListener("dblclick", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.openCategoryManager(cat.id);
        });
        chip.addEventListener("contextmenu", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openIconPicker(chip, cat.icon || "", (icon) => {
            this.plugin.store.updateCategory(cat.id, { icon: icon || void 0 });
            this.renderForm();
          });
        });
        grid.appendChild(chip);
      });
      const addChip = el("button", { cls: "lg-cat-chip lg-cat-add", attr: { type: "button", title: "\u5C31\u5730\u65B0\u5EFA\u4E00\u4E2A\u5206\u7C7B\uFF0C\u4E0D\u7528\u79BB\u5F00\u8FD9\u4E00\u9875" } });
      addChip.appendChild(el("span", { cls: "lg-cat-emoji", text: "\uFF0B" }));
      addChip.appendChild(el("span", { cls: "lg-cat-name", text: "\u65B0\u5EFA" }));
      addChip.addEventListener("click", () => {
        addChip.replaceWith(this.buildCategoryCreator());
      });
      grid.appendChild(addChip);
      catBlock.appendChild(grid);
      if (this.multi === false && this.kind === "income") {
        const cat = this.plugin.store.category(this.categoryId);
        const linked = this.editingId ? this.plugin.store.tripOfEntry(this.editingId) : void 0;
        if (cat && isTravelCategoryName(cat.name) && !linked) {
          const note = el("div", { cls: "lg-field-note is-block" });
          const link = el("a", {
            cls: "lg-trip-jump",
            attr: { href: "#" },
            text: "\u6309\u62A5\u9500\u5355\u8BB0\uFF1A\u586B\u884C\u7A0B\u3001\u6311\u57AB\u4ED8\uFF0C\u5230\u8D26\u540E\u53EA\u7B97\u51C0\u6536\u5165 \u2192",
            on: {
              click: (ev) => {
                ev.preventDefault();
                this.switchToTrip(cat.id);
              }
            }
          });
          note.appendChild(link);
          catBlock.appendChild(note);
        }
      }
      return catBlock;
    }
    openCategoryManager(focusId) {
      new CategoryManagerModal(this.app, this.plugin, {
        kind: this.kind,
        focusId,
        // 关掉浮层之后把芯片重画一遍：改名、换色、停用、排序都在那边改的
        onChange: () => this.renderForm()
      }).open();
    }
    /**
    	 * 自定义属性这一组。
    	 *
    	 * 和「分类」不一样：分类是选已有的，属性是填值。所以这里不是一排芯片，
    	 * 是「标签 + 输入框」的格子；最后一个格子永远是虚线框的「+ 自定义属性」，
    	 * 点开就在原地起名、选类型，和截图里那个入口是一个意思。
    	 */
    buildCustomBlock() {
      const block = el("div", { cls: "lg-field lg-field-block" });
      const head = el("div", { cls: "lg-field-head" });
      head.appendChild(el("label", { cls: "lg-field-label", text: t("\u81EA\u5B9A\u4E49\u5C5E\u6027") }));
      head.appendChild(el("span", { cls: "lg-field-note", text: t("\u53F3\u952E\u5B57\u6BB5\u53EF\u4EE5\u5220\u6389\u5B83") }));
      block.appendChild(head);
      const grid = el("div", { cls: "lg-custom-grid" });
      for (const f of this.plugin.store.customFieldsOf(this.kind)) grid.appendChild(this.buildCustomCell(f));
      const add = el("button", { cls: "lg-custom-add", attr: { type: "button", title: t("\u52A0\u4E00\u4E2A\u81EA\u5DF1\u7684\u5B57\u6BB5\uFF08\u652F\u4ED8\u65B9\u5F0F\u3001\u62A5\u9500\u4EBA\u3001\u9879\u76EE\u4EE3\u53F7\u2026\uFF09") } });
      add.appendChild(el("span", { cls: "lg-custom-add-plus", text: "\uFF0B" }));
      add.appendChild(el("span", { text: "\u81EA\u5B9A\u4E49\u5C5E\u6027" }));
      add.addEventListener("click", () => add.replaceWith(this.buildFieldCreator()));
      grid.appendChild(add);
      block.appendChild(grid);
      return block;
    }
    buildCustomCell(field) {
      const cell = el("div", { cls: "lg-custom-cell", attr: { title: `${field.name} \xB7 \u53F3\u952E\u5220\u9664\u8FD9\u4E2A\u5B57\u6BB5` } });
      cell.appendChild(el("span", { cls: "lg-custom-label", text: field.name }));
      let input;
      const cur = this.custom[field.id];
      if (field.type === "checkbox") {
        const on = cur === true;
        const btn = el("button", {
          cls: "lg-custom-check" + (on ? " is-on" : ""),
          attr: { type: "button" },
          text: on ? "\u2713" : "\u2014"
        });
        btn.addEventListener("click", () => {
          const next = cur !== true;
          if (next) this.custom[field.id] = true;
          else delete this.custom[field.id];
          btn.toggleClass("is-on", next);
          btn.setText(next ? "\u2713" : "\u2014");
        });
        input = btn;
      } else if (field.type === "select") {
        const sel = el("select", { cls: "lg-input lg-custom-input" });
        sel.appendChild(el("option", { attr: { value: "" }, text: "\u2014" }));
        for (const o of field.options || []) sel.appendChild(el("option", { attr: { value: o }, text: o }));
        sel.value = typeof cur === "string" ? cur : "";
        sel.addEventListener("change", () => {
          if (sel.value) this.custom[field.id] = sel.value;
          else delete this.custom[field.id];
        });
        input = sel;
      } else {
        const inp = el("input", {
          cls: "lg-input lg-custom-input",
          attr: {
            type: field.type === "number" || field.type === "money" ? "number" : field.type === "date" ? "date" : "text",
            inputmode: field.type === "money" ? "decimal" : void 0,
            placeholder: field.type === "money" ? "\u91D1\u989D" : field.type === "date" ? "" : "\u586B\u70B9"
          }
        });
        inp.value = cur === void 0 || cur === null ? "" : String(cur);
        inp.addEventListener("input", () => {
          const v = inp.value.trim();
          if (!v) {
            delete this.custom[field.id];
            return;
          }
          if (field.type === "number" || field.type === "money") {
            const n = Number(v);
            if (Number.isFinite(n)) this.custom[field.id] = n;
            return;
          }
          this.custom[field.id] = v;
        });
        input = inp;
      }
      cell.appendChild(input);
      cell.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const menu = new Menu();
        menu.addItem(
          (item) => item.setTitle("\u5220\u9664\u8FD9\u4E2A\u5B57\u6BB5\uFF08\u8BB0\u5F55\u91CC\u7684\u503C\u4FDD\u7559\uFF09").onClick(() => {
            this.plugin.store.deleteCustomField(field.id);
            delete this.custom[field.id];
            this.renderForm();
          })
        );
        menu.showAtMouseEvent(ev);
      });
      return cell;
    }
    /** 就地起一个字段：名字 + 类型（下拉得填选项），加完立刻出现在上面那排格子里 */
    buildFieldCreator() {
      const wrap = el("div", { cls: "lg-custom-creator" });
      const name = el("input", { cls: "lg-input", attr: { type: "text", placeholder: t("\u5B57\u6BB5\u540D\uFF08\u652F\u4ED8\u65B9\u5F0F / \u62A5\u9500\u4EBA\uFF09"), autocomplete: "off" } });
      const type = el("select", { cls: "lg-input" });
      const TYPES = [
        ["text", "\u6587\u672C"],
        ["number", "\u6570\u5B57"],
        ["money", "\u91D1\u989D"],
        ["date", "\u65E5\u671F"],
        ["checkbox", "\u52FE\u9009"],
        ["select", "\u4E0B\u62C9"]
      ];
      for (const [v, label] of TYPES) type.appendChild(el("option", { attr: { value: v }, text: label }));
      const options = el("input", { cls: "lg-input", attr: { type: "text", placeholder: t("\u9009\u9879\uFF0C\u7528\u9017\u53F7\u9694\u5F00\uFF08\u73B0\u91D1,\u5237\u5361,\u8F6C\u8D26\uFF09"), autocomplete: "off" } });
      options.addClass("is-hidden");
      const commit = () => {
        const n = name.value.trim();
        if (!n) {
          name.focus();
          return;
        }
        const ftype = type.value;
        const opts = options.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
        if (ftype === "select" && !opts.length) {
          new Notice(t("\u4E0B\u62C9\u5B57\u6BB5\u81F3\u5C11\u8981\u6709\u4E24\u4E2A\u9009\u9879"));
          options.focus();
          return;
        }
        this.plugin.store.addCustomField(n, ftype, { options: opts, scope: this.kind });
        this.renderForm();
      };
      type.addEventListener("change", () => options.toggleClass("is-hidden", type.value !== "select"));
      name.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          commit();
        }
      });
      const ok = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u52A0" });
      ok.addEventListener("click", commit);
      wrap.appendChild(name);
      wrap.appendChild(type);
      wrap.appendChild(options);
      wrap.appendChild(ok);
      window.setTimeout(() => name.focus(), 20);
      return wrap;
    }
    /* ---------------- 多项录入 ---------------- */
    /** 单项 / 多项的切换。放在类型右边，一眼就知道记账还有另一种写法 */
    buildMultiToggle() {
      const btn = el("button", {
        cls: "lg-multi-toggle" + (this.multi ? " is-on" : ""),
        attr: { type: "button" },
        text: this.multi ? "\u4E00\u7B14\u4E00\u7B14" : "\u591A\u9879"
      });
      btn.setAttribute("title", this.multi ? "\u56DE\u5230\u5355\u7B14\u8BB0\u8D26" : "\u4E00\u6B21\u8BB0\u4E00\u4E32\u96F6\u788E\uFF1A\u5DE6\u8FB9\u540D\u79F0\u3001\u53F3\u8FB9\u91D1\u989D\uFF0C\u4E0B\u9762\u81EA\u52A8\u6C47\u603B");
      btn.addEventListener("click", () => {
        this.syncMulti();
        if (this.multi) {
          this.multi = false;
          const filled = this.multiRows.filter((r) => r.note.trim() || r.amount.trim());
          if (filled.length === 1) {
            this.note = filled[0].note;
            this.amountRaw = filled[0].amount;
          } else if (filled.length > 1) {
            this.amountRaw = String(Math.abs(this.multiTotal().total));
          }
          this.renderForm();
          return;
        }
        if (!this.multiRows.length) this.multiRows = [emptyMultiRow()];
        if (!this.multiRows.some((r) => r.note.trim() || r.amount.trim()) && (this.note.trim() || this.amountRaw.trim())) {
          this.multiRows = [{ note: this.note, amount: this.amountRaw, date: "" }, emptyMultiRow()];
        }
        this.multi = true;
        this.renderForm();
      });
      return btn;
    }
    /**
     * 表格里的每一行都在 input 事件里写回了 multiRows（DOM 是唯一的真相），
     * 所以这里不用抄值，只把旧节点的引用丢掉 —— 重绘之后它们就不属于任何一行了。
     */
    syncMulti() {
      this.multiRowEls = [];
    }
    renderMulti(c) {
      this.multiRowEls = [];
      c.appendChild(this.buildDateBlock());
      c.appendChild(this.buildCategoryBlock());
      const cur = this.plugin.store.data.settings.currency;
      const dated = this.dayPrecision;
      const hero = el("div", { cls: "lg-hero" + (dated ? " is-dated" : "") });
      this.noteInput = el("input", {
        cls: "lg-hero-name",
        attr: { type: "text", placeholder: "\u8FD9\u4E00\u7B14\u53EB\u4EC0\u4E48\uFF08\u53EF\u4E0D\u586B\uFF0C\u7528\u7B2C\u4E00\u9879\uFF09", autocomplete: "off" }
      });
      this.noteInput.value = this.note;
      this.noteInput.addEventListener("input", () => this.note = this.noteInput.value);
      hero.appendChild(this.noteInput);
      const sumWrap = el("div", { cls: "lg-hero-sum" });
      sumWrap.appendChild(el("span", { cls: "lg-hero-sum-cur", text: cur }));
      this.multiSumEl = el("span", { cls: "lg-hero-sum-num", text: "0" });
      sumWrap.appendChild(this.multiSumEl);
      hero.appendChild(sumWrap);
      c.appendChild(hero);
      const box = el("div", { cls: "lg-multi" + (dated ? " is-dated" : "") });
      const head = el("div", { cls: "lg-multi-head" });
      head.appendChild(el("span", { text: "\u660E\u7EC6 \xB7 \u540D\u79F0" }));
      const amtHead = el("span", { cls: "lg-multi-head-amt", text: "\u91D1\u989D" });
      amtHead.setAttribute("title", this.kind === "income" ? "\u8FD9\u4E00\u9879\u591A\u5C11\u94B1\uFF0C\u6574\u6761\u8BB0\u6210\u6536\u5165" : "\u6709\u8F93\u6709\u8D62\u7684\u4E8B\uFF08\u6253\u724C\u3001\u8DD1\u5355\uFF09\u5C31\u5199\u6210 -58\u300186 \u8FD9\u6837\uFF0C\u5408\u8BA1\u6309\u51C0\u989D\u7B97");
      head.appendChild(amtHead);
      if (dated) head.appendChild(el("span", { cls: "lg-multi-head-date", text: "\u65E5\u671F" }));
      head.appendChild(el("span"));
      box.appendChild(head);
      this.multiRowBox = el("div", { cls: "lg-multi-rows" });
      box.appendChild(this.multiRowBox);
      this.multiRows.forEach((row, i) => this.appendMultiRow(i));
      const foot = el("div", { cls: "lg-multi-foot" });
      const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\uFF0B \u52A0\u4E00\u884C" });
      add.addEventListener("click", () => {
        this.syncMulti();
        this.multiRows.push(emptyMultiRow());
        const idx = this.multiRows.length - 1;
        this.renderMultiRows();
        this.multiRowEls[idx]?.name.focus();
      });
      foot.appendChild(add);
      this.multiTotalEl = el("div", { cls: "lg-multi-total" });
      foot.appendChild(this.multiTotalEl);
      box.appendChild(foot);
      c.appendChild(box);
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.editingId) footer.appendChild(this.buildDeleteButton());
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      if (!this.editingId) {
        const again = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u4FDD\u5B58\u5E76\u7EE7\u7EED" });
        again.addEventListener("click", () => this.submitMulti(true));
        footer.appendChild(again);
      }
      const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      save.addEventListener("click", () => this.submitMulti(false));
      footer.appendChild(save);
      c.appendChild(footer);
      c.appendChild(
        el("div", {
          cls: "lg-modal-tip",
          text: dated ? "Enter \u8DF3\u5230\u4E0B\u4E00\u9879 \xB7 \u7A7A\u884C\u81EA\u52A8\u8DF3\u8FC7 \xB7 \u65E5\u671F\u7559\u7A7A\u5C31\u8DDF\u4E0A\u9762\u90A3\u5929 \xB7 \u91D1\u989D\u524D\u9762\u52A0 \u2212 \u662F\u8FDB\u8D26" : "Enter \u8DF3\u5230\u4E0B\u4E00\u9879 \xB7 \u7A7A\u884C\u81EA\u52A8\u8DF3\u8FC7 \xB7 \u4E0A\u9762\u662F\u51E0\u884C\u52A0\u51FA\u6765\u7684\u51C0\u989D\uFF0C\u8BB0\u6210\u4E00\u6761"
        })
      );
      this.paintMultiTotal();
      window.setTimeout(() => this.multiRowEls[0]?.name.focus(), 30);
    }
    /** 只重画表格：加一行、删一行时不用把日期和分类也拆了重搭 */
    renderMultiRows() {
      const box = this.multiRowBox;
      if (!box) return;
      clear(box);
      this.multiRowEls = [];
      this.multiRows.forEach((_, i) => this.appendMultiRow(i));
      this.paintMultiTotal();
    }
    appendMultiRow(i) {
      const box = this.multiRowBox;
      const row = this.multiRows[i];
      if (!box || !row) return;
      const dated = this.dayPrecision;
      const line = el("div", { cls: "lg-multi-row" });
      const name = el("input", {
        cls: "lg-multi-name",
        attr: {
          type: "text",
          placeholder: i === 0 ? this.kind === "income" ? "\u517C\u804C\u3001\u7A3F\u8D39\u3001\u5356\u4E8C\u624B\u2026" : "\u65E9\u996D\u3001\u5976\u8336\u3001\u5730\u94C1\u2026" : "",
          autocomplete: "off"
        }
      });
      name.value = row.note;
      name.addEventListener("input", () => {
        row.note = name.value;
      });
      const amount = el("input", {
        cls: "lg-multi-amt",
        attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off", spellcheck: "false" }
      });
      amount.value = row.amount;
      amount.setAttribute(
        "title",
        this.kind === "income" ? "\u8FD9\u4E00\u9879\u591A\u5C11\u94B1\u3002\u6574\u6761\u8BB0\u6210\u6536\u5165\uFF0C\u8D1F\u6570\u8868\u793A\u8FD9\u4E00\u9879\u51B2\u51CF\uFF08\u9000\u6B3E\u3001\u6253\u6298\uFF09" : "\u8FD9\u4E00\u9879\u591A\u5C11\u94B1\u3002\u524D\u9762\u52A0\u4E2A \u2212 \u5C31\u662F\u8FDB\u8D26\uFF08\u6253\u724C\u8D62\u7684\u90A3\u51E0\u573A\u3001\u9000\u56DE\u6765\u7684\u94B1\uFF09\uFF0C\u6574\u6761\u6309\u8F93\u8D62\u51C0\u989D\u8BB0"
      );
      const paintSign = () => amount.toggleClass("is-credit", (evalAmount(amount.value) ?? 0) < -5e-3);
      paintSign();
      amount.addEventListener("input", () => {
        row.amount = amount.value;
        amount.removeClass("is-error");
        paintSign();
        this.paintMultiTotal();
      });
      name.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        if (ev.metaKey || ev.ctrlKey) {
          this.submitMulti(false);
          return;
        }
        amount.focus();
      });
      amount.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        if (ev.metaKey || ev.ctrlKey) {
          this.submitMulti(false);
          return;
        }
        this.focusNextMultiRow(i);
      });
      name.addEventListener("keydown", (ev) => {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          amount.focus();
        }
      });
      const del = el("button", { cls: "lg-multi-del", attr: { type: "button", title: "\u5220\u6389\u8FD9\u884C" }, text: "\u2715" });
      del.addEventListener("click", () => {
        this.syncMulti();
        this.multiRows.splice(i, 1);
        if (!this.multiRows.length) this.multiRows.push(emptyMultiRow());
        this.renderMultiRows();
      });
      line.appendChild(name);
      line.appendChild(amount);
      let date;
      if (dated) {
        const base = _EntryModal.saneDay(this.dateInput?.value || "") || this.date;
        const d = el("input", {
          cls: "lg-multi-date",
          attr: { type: "text", placeholder: base.slice(5, 10) || "\u540C\u6574\u6761", autocomplete: "off", spellcheck: "false" }
        });
        d.value = row.date;
        d.setAttribute(
          "title",
          `\u8FD9\u4E00\u9879\u662F\u54EA\u5929\u53D1\u751F\u7684\u3002\u7559\u7A7A\u5C31\u662F ${base}\uFF1B\u4E5F\u53EF\u4EE5\u5199 11-10\u30012026-11-10\uFF0C\u6216\u8005\u53EA\u5199 10\uFF08\u8FD9\u4E2A\u6708\u7684 10 \u53F7\uFF09\u3002\u53EA\u4F5C\u8BB0\u5F55\uFF0C\u65E5\u5386\u4E0A\u6574\u6761\u8FD8\u662F\u843D\u5728 ${base} \u8FD9\u4E00\u683C`
        );
        d.addEventListener("input", () => {
          row.date = d.value;
          d.removeClass("is-error");
        });
        d.addEventListener("blur", () => {
          const typed = d.value.trim();
          if (!typed) return;
          const day = parseItemDate(typed, base);
          if (day === null) return;
          const next = day && day !== base.slice(0, 10) ? day : "";
          d.value = next;
          row.date = next;
        });
        d.addEventListener("keydown", (ev) => {
          if (ev.key !== "Enter") return;
          ev.preventDefault();
          if (ev.metaKey || ev.ctrlKey) {
            this.submitMulti(false);
            return;
          }
          this.focusNextMultiRow(i);
        });
        line.appendChild(d);
        date = d;
      }
      line.appendChild(del);
      box.appendChild(line);
      this.multiRowEls[i] = { name, amount, date };
    }
    focusNextMultiRow(i) {
      const next = this.multiRowEls[i + 1];
      if (next) {
        next.name.focus();
        return;
      }
      this.syncMulti();
      this.multiRows.push(emptyMultiRow());
      this.renderMultiRows();
      this.multiRowEls[this.multiRows.length - 1]?.name.focus();
    }
    /**
     * 合计：只数算得出来的行，空行不参与。
     *
     * 正负一起加 —— 这是「净额」。打牌那种事一局一局有输有赢，
     * 摆一堆绝对值再加起来，得到的既不是赢的也不是输的，是个没人要的数。
     */
    multiTotal() {
      let count = 0;
      let total = 0;
      let credit = false;
      for (const row of this.multiRows) {
        const v = evalAmount(row.amount);
        if (v === null || Math.abs(v) < 5e-3) continue;
        count++;
        total += v;
        if (v < 0) credit = true;
      }
      return { count, total: Math.round(total * 100) / 100, credit };
    }
    paintMultiTotal() {
      const { count, total, credit } = this.multiTotal();
      const { decimal } = this.plugin.store.data.settings;
      const abs = Math.abs(total);
      if (this.multiSumEl) {
        this.multiSumEl.setText(fmtMoney(abs, "", decimal));
        this.multiSumEl.toggleClass("is-credit", this.kind === "income" ? total > 5e-3 : total < -5e-3);
      }
      if (!this.multiTotalEl) return;
      if (!count) {
        this.multiTotalEl.setText("\u8FD8\u6CA1\u586B\u91D1\u989D");
        return;
      }
      if (!credit) {
        this.multiTotalEl.setText(`\u5171 ${count} \u9879`);
        return;
      }
      const net = Math.abs(total) < 5e-3 ? "\u8FD9\u4E00\u7EC4\u6B63\u597D\u62B5\u5E73" : this.kind === "income" ? (
        // 收入这侧正数合计仍是收入，只有净流出才会翻成支出
        total < -5e-3 ? `\u51C0\u4ED8\u51FA ${fmtMoney(abs, "", decimal)} \u2192 \u8BB0\u6210\u652F\u51FA` : `\u5408\u8BA1 ${fmtMoney(abs, "", decimal)}`
      ) : total > 0 ? `\u51C0\u8F93 ${fmtMoney(abs, "", decimal)} \u2192 \u8BB0\u6210\u652F\u51FA` : `\u51C0\u8D62 ${fmtMoney(abs, "", decimal)} \u2192 \u8BB0\u6210\u6536\u5165`;
      this.multiTotalEl.setText(`\u5171 ${count} \u9879 \xB7 ${net}`);
    }
    /**
     * 多项保存：一行都算不出来的直接跳过，但整条至少得有一项有钱。
     *
     * 注意这里写的是**一条**记录 —— 金额是几项之和，几项本身挂在 items 上。
     * 不是一批记录：明细里只有一行，删一次全删，改分类也是整条一起改。
     *
     * 有负数行的时候金额取**净额**。方向听顶上选的类型：
     * 收入那一侧正数合计还是收入（兼职一堆零碎、卖了几件东西），
     * 只有支出侧净流出/净流入反过来时才跟着翻（打牌那种）。
     * 分类跟着换到另一个方向去（支出分类和收入分类是两套 id，直接挂过去重载就丢了）。
     */
    submitMulti(keepOpen) {
      this.syncMulti();
      const typed = (this.dateInput?.value || "").trim();
      const typedOk = this.dayPrecision ? _EntryModal.saneDay(typed) : _EntryModal.saneMonth(typed);
      if (typed && !typedOk) {
        this.dateInput.addClass("is-error");
        this.dateInput.focus();
        new Notice("\u65E5\u671F\u770B\u7740\u4E0D\u5BF9 \u2014\u2014 \u5E74\u4EFD\u5199\u56DB\u4F4D\uFF0C\u6BD4\u5982 2026-11-14");
        return;
      }
      const rawDate = typedOk || this.date;
      const date = this.dayPrecision ? rawDate.slice(0, 10) : rawDate.slice(0, 7);
      if (!this.categoryId) {
        new Notice("\u8BF7\u9009\u62E9\u4E00\u4E2A\u5206\u7C7B");
        return;
      }
      if (!date) {
        new Notice("\u8BF7\u9009\u62E9\u65E5\u671F");
        return;
      }
      const rows = [];
      for (const row of this.multiRows) {
        const v = evalAmount(row.amount);
        if (v === null) {
          if (row.amount.trim()) {
            new Notice(`\u300C${row.note || row.amount}\u300D\u7684\u91D1\u989D\u770B\u4E0D\u61C2`);
            return;
          }
          continue;
        }
        if (Math.abs(v) < 5e-3) continue;
        const day = this.dayPrecision ? parseItemDate(row.date, date) : void 0;
        if (day === null) {
          new Notice(`\u300C${row.note || fmtMoney(v)}\u300D\u7684\u65E5\u671F\u770B\u4E0D\u61C2\uFF08\u5199\u6210 11-10 \u6216 2026-11-10\uFF09`);
          const idx = this.multiRows.indexOf(row);
          this.multiRowEls[idx]?.date?.addClass("is-error");
          this.multiRowEls[idx]?.date?.focus();
          return;
        }
        const one = { note: row.note.trim(), amount: v };
        if (day && day !== date) one.date = day;
        rows.push(one);
      }
      if (!rows.length) {
        new Notice("\u81F3\u5C11\u586B\u4E00\u884C\u91D1\u989D");
        return;
      }
      const sum = Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100;
      if (Math.abs(sum) < 5e-3) {
        new Notice("\u8FD9\u51E0\u9879\u52A0\u8D77\u6765\u6B63\u597D\u662F 0\uFF0C\u8F93\u8D62\u62B5\u5E73\u4E86 \u2014\u2014 \u8FD9\u6761\u4E0D\u7528\u8BB0");
        return;
      }
      const kind = this.kind === "income" ? "income" : sum > 0 ? "expense" : "income";
      const amount = Math.abs(sum);
      const categoryId = this.categoryId;
      this.plugin.store.upsertEntry({
        id: this.editingId,
        kind,
        amount,
        date,
        categoryId,
        note: this.multiAutoNote(rows),
        items: rows,
        // 多项表格里没有备注框：没写过就别拿空串把原来的备注抹掉
        memo: this.memo.trim() || void 0,
        pendingReimb: kind === "expense" ? this.wantPending : false
      });
      const { currency, decimal } = this.plugin.store.data.settings;
      const flipped = kind !== this.kind;
      const tail = !flipped ? "" : kind === "income" ? `\u51C0\u8D62 ${fmtMoney(amount, currency, decimal)}\uFF0C\u8BB0\u6210\u6536\u5165\u4E86` : `\u51C0\u4ED8\u51FA ${fmtMoney(amount, currency, decimal)}\uFF0C\u8BB0\u6210\u652F\u51FA\u4E86`;
      if (this.editingId) {
        new Notice(tail ? `\u5DF2\u4FDD\u5B58 \xB7 ${tail}` : "\u5DF2\u4FDD\u5B58");
        this.close();
        return;
      }
      new Notice(tail ? `${tail} \xB7 ${rows.length} \u9879\u660E\u7EC6` : `\u5DF2\u8BB0 ${fmtMoney(amount, currency, decimal)} \xB7 ${rows.length} \u9879\u660E\u7EC6`);
      if (keepOpen) {
        this.multiRows = [emptyMultiRow(), emptyMultiRow(), emptyMultiRow()];
        this.date = date;
        this.note = "";
        this.renderForm();
        return;
      }
      this.close();
    }
    /**
     * 这一条叫什么。自己写了就用自己写的；没写就拿第一项顶上，
     * 一项都没有名字就写「N 项零碎」—— 明细里总得有个能认出来的标题。
     */
    multiAutoNote(rows) {
      const typed = this.note.trim();
      if (typed) return typed;
      return autoNoteOf(rows);
    }
    /* ---------------- 分次 ---------------- */
    /** 分次的开关 + 展开的三行小表单（只给支出用） */
    buildSpreadBlock() {
      const wrap = el("div", { cls: "lg-spread" });
      const head = el("label", { cls: "lg-check-chip lg-spread-toggle" + (this.spreadOn ? " is-on" : "") });
      head.setAttribute("title", "\u4E00\u6B21\u4ED8\u6389\u3001\u6309\u6B21\u644A\u5F00\uFF1A\u7F51\u7403\u73ED\u3001\u623F\u79DF\u3001\u5E74\u5361\u8FD9\u7C7B\u3002\u8D26\u672C\u91CC\u53EA\u7559\u4E00\u7B14\u6574\u7684\uFF0C\u65E5\u5386\u4E0A\u6309\u6B21\u51FA\u73B0");
      const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
      cb.checked = this.spreadOn;
      cb.addEventListener("change", () => {
        this.spreadOn = cb.checked;
        head.toggleClass("is-on", cb.checked);
        this.paintSpread();
        this.updateHint();
      });
      head.appendChild(cb);
      head.appendChild(el("span", { cls: "lg-check-chip-ico", text: "\u27F3" }));
      head.appendChild(el("span", { text: "\u5206\u6B21" }));
      wrap.appendChild(head);
      this.spreadPane = el("div", { cls: "lg-spread-pane" });
      wrap.appendChild(this.spreadPane);
      this.paintSpread();
      return wrap;
    }
    spreadCountNum() {
      const digits = (this.spreadCount || "").replace(/[^\d]/g, "");
      const n = digits ? Number(digits) : 0;
      return Number.isFinite(n) ? clamp(n, 0, 999) : 0;
    }
    /** 从结束日期反推次数（改「到几号结束」时用） */
    countFromUntil(until) {
      const from = this.date.slice(0, 10);
      if (!until || until <= from) return 0;
      if (this.spreadFreq === "month") {
        const months = (Number(until.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + (Number(until.slice(5, 7)) - Number(from.slice(5, 7)));
        return clamp(months + 1, 0, 999);
      }
      const step = this.spreadFreq === "day" ? 1 : this.spreadFreq === "week" ? 7 : 14;
      return clamp(Math.floor(gapDays(from, until) / step) + 1, 0, 999);
    }
    paintSpread() {
      const pane = this.spreadPane;
      if (!pane) return;
      clear(pane);
      pane.toggleClass("is-off", !this.spreadOn);
      this.spreadRepaint = void 0;
      if (!this.spreadOn) return;
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const from = this.date.slice(0, 10);
      const row1 = el("div", { cls: "lg-spread-row" });
      row1.appendChild(el("span", { cls: "lg-spread-label", text: "\u4E00\u5171" }));
      const countInput = el("input", {
        cls: "lg-input lg-spread-count",
        attr: { type: "number", min: "2", max: "999", step: "1", inputmode: "numeric" }
      });
      countInput.value = this.spreadCount;
      row1.appendChild(countInput);
      row1.appendChild(el("span", { cls: "lg-spread-label", text: "\u6B21\uFF0C\u8282\u594F" }));
      const freqSel = el("select", { cls: "lg-input lg-spread-freq" });
      [
        ["week", "\u6BCF\u5468"],
        ["biweek", "\u6BCF\u4E24\u5468"],
        ["month", "\u6BCF\u6708"],
        ["day", "\u6BCF\u5929"]
      ].forEach(([v, t2]) => {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = t2;
        if (v === this.spreadFreq) opt.selected = true;
        freqSel.appendChild(opt);
      });
      row1.appendChild(freqSel);
      pane.appendChild(row1);
      const row2 = el("div", { cls: "lg-spread-row" });
      row2.appendChild(el("span", { cls: "lg-spread-label", text: "\u4ECE" }));
      row2.appendChild(el("span", { cls: "lg-spread-from", text: from }));
      row2.appendChild(el("span", { cls: "lg-spread-label", text: "\u5230" }));
      const untilInput = el("input", { cls: "lg-input lg-spread-until", attr: { type: "date" } });
      row2.appendChild(untilInput);
      pane.appendChild(row2);
      const sumEl = el("div", { cls: "lg-spread-sum" });
      pane.appendChild(sumEl);
      const paintSum = () => {
        const n = this.spreadCountNum();
        const total = evalAmount(this.amountRaw) ?? 0;
        sumEl.removeClass("is-error");
        if (n < 2) {
          sumEl.setText("\u81F3\u5C11 2 \u6B21\u624D\u7B97\u5206\u6B21\uFF1B1 \u6B21\u5C31\u662F\u666E\u901A\u4E00\u7B14");
          sumEl.addClass("is-error");
          return;
        }
        if (!(total > 0)) {
          sumEl.setText(`\u5171 ${n} \u6B21 \u2014\u2014 \u4E0A\u9762\u586B\u7684\u662F\u6574\u7B14\u91D1\u989D\uFF0C\u6BD4\u5982\u7F51\u7403\u73ED\u4E00\u5171 2600`);
          return;
        }
        const each = total / n;
        sumEl.setText(`\u6BCF\u6B21 ${fmtMoney(each, cur, dec)} \xB7 \u6574\u7B14 ${fmtMoney(total, cur, dec)} \xB7 \u5230 ${untilInput.value || "\u2014"} \u7ED3\u675F`);
      };
      const syncUntil = () => {
        const n = this.spreadCountNum();
        untilInput.value = n >= 2 ? spreadDate(from, n - 1, this.spreadFreq) : "";
        paintSum();
      };
      countInput.addEventListener("input", () => {
        this.spreadCount = countInput.value;
        syncUntil();
        this.updateHint();
      });
      freqSel.addEventListener("change", () => {
        this.spreadFreq = freqSel.value;
        syncUntil();
      });
      untilInput.addEventListener("change", () => {
        const n = this.countFromUntil(untilInput.value);
        if (n >= 2) {
          this.spreadCount = String(n);
          countInput.value = this.spreadCount;
        }
        paintSum();
        this.updateHint();
      });
      if (this.spreadCountNum() >= 2) untilInput.value = spreadDate(from, this.spreadCountNum() - 1, this.spreadFreq);
      paintSum();
      this.spreadRepaint = paintSum;
    }
    /** 一个带勾选框的小胶囊。勾上以后变成主题色，比一个裸复选框更容易扫到 */
    buildCheckChip(icon, label, checked, title, onChange) {
      const chip = el("label", { cls: "lg-check-chip" + (checked ? " is-on" : "") });
      chip.setAttribute("title", title);
      const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
      cb.checked = checked;
      cb.addEventListener("change", () => {
        chip.toggleClass("is-on", cb.checked);
        onChange(cb.checked);
      });
      chip.appendChild(cb);
      chip.appendChild(el("span", { cls: "lg-check-chip-ico", text: icon }));
      chip.appendChild(el("span", { text: label }));
      return chip;
    }
    /**
     * 「糟糕的支出」的原因。
     *
     * 只勾记号不写原因，回头看只记得「这笔亏了」，想不起来亏在哪。写成一句话，
     * 顶部卡片和明细里直接能看到，下次才躲得开。
     * 输入框只建一次、勾选变化只切可见性，不重建表单 —— 免得中文输入法打到一半被拆。
     */
    buildBadReasonBlock() {
      const wrap = el("div", { cls: "lg-bad-reason" });
      const row = el("div", { cls: "lg-field" });
      row.appendChild(el("label", { cls: "lg-field-label", text: "\u4E3A\u4EC0\u4E48\u7CDF\u7CD5" }));
      const input = el("input", {
        cls: "lg-input",
        attr: { type: "text", placeholder: "\u529E\u4E86\u5361\u4E00\u6B21\u6CA1\u53BB / \u51D1\u5355\u51D1\u51FA\u6765\u7684 / \u7528\u4E86\u4E24\u6B21\u5C31\u5403\u7070", autocomplete: "off" }
      });
      input.value = this.badReason;
      input.addEventListener("input", () => this.badReason = input.value);
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          this.submit(ev.metaKey || ev.ctrlKey);
        }
      });
      row.appendChild(input);
      wrap.appendChild(row);
      this.badPane = wrap;
      wrap.toggleClass("is-hidden", !this.wantBad);
      return wrap;
    }
    /** 勾/取消「糟糕的支出」时，展开或收起原因输入框 */
    syncBadReason(focus) {
      if (!this.badPane) return;
      this.badPane.toggleClass("is-hidden", !this.wantBad);
      if (this.wantBad && focus) this.badPane.querySelector("input")?.focus();
    }
    /**
     * 「订阅」这一栏：不是 / 每月扣 / 每年扣 / 会出掉。
     *
     * 前三项是「到点扣一笔，会反复发生」；会出掉是另一类 —— 钱先垫出去，
     * 之后二手卖掉抵回来一部分，真正花掉的是差价。两类放一栏，因为
     * 想记的时候都在想同一件事：「这笔钱不是白花的，后面还有下文」。
     */
    buildSubBlock() {
      const wrap = el("div", { cls: "lg-sub-pick" });
      const row = el("div", { cls: "lg-field" });
      row.appendChild(el("label", { cls: "lg-field-label", text: "\u8BA2\u9605" }));
      const seg = el("div", { cls: "lg-seg lg-seg-sm" });
      const noteEl = el("div", { cls: "lg-field-note is-block" });
      const btns = [];
      const resaleRow = el("div", { cls: "lg-field lg-resale is-hidden" });
      resaleRow.appendChild(el("label", { cls: "lg-field-label", text: "\u56DE\u6536\u4EF7" }));
      const cur0 = this.plugin.store.data.settings.currency;
      resaleRow.appendChild(el("span", { cls: "lg-resale-cur", text: cur0 }));
      const resaleInput = el("input", {
        cls: "lg-input lg-resale-input",
        attr: { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "\u7B97\u51FA\u6389\u80FD\u6536\u56DE\u591A\u5C11\uFF0C\u53EF\u5148\u7A7A\u7740" }
      });
      resaleInput.value = this.resaleRaw;
      this.resaleInput = resaleInput;
      resaleInput.addEventListener("input", () => {
        this.resaleRaw = resaleInput.value;
        paint();
      });
      resaleRow.appendChild(resaleInput);
      const paint = () => {
        const mode = this.mode();
        btns.forEach(({ v, btn }) => btn.toggleClass("is-active", mode === v));
        resaleRow.toggleClass("is-hidden", mode !== "temp");
        noteEl.setText(this.subNoteText());
        noteEl.toggleClass("is-hidden", !mode);
      };
      this.subRepaint = paint;
      const opts = [
        { v: "", label: "\u4E0D\u662F", tip: "\u666E\u901A\u7684\u4E00\u7B14\uFF0C\u4E0D\u8FDB\u8BA2\u9605\u5361\u7247" },
        { v: "month", label: "\u6BCF\u6708\u6263", tip: "\u89C6\u9891\u4F1A\u5458\u3001\u97F3\u4E50\u4F1A\u5458\u8FD9\u79CD\u6708\u4ED8" },
        { v: "year", label: "\u6BCF\u5E74\u6263", tip: "88VIP\u3001\u57DF\u540D\u3001\u5404\u7C7B\u5E74\u8D39" },
        { v: "temp", label: "\u4F1A\u51FA\u6389", tip: "\u4E70\u4E86\u8FD8\u4F1A\u4E8C\u624B\u5356\u6389\uFF08\u5361\u5E26\u3001\u76F8\u673A\u3001\u7968\uFF09\u3002\u5B9E\u9645\u652F\u51FA = \u4E70\u4EF7 \u2212 \u56DE\u6536\u4EF7" }
      ];
      opts.forEach((o) => {
        const btn = el("button", {
          cls: "lg-seg-btn",
          attr: { type: "button" },
          text: o.label
        });
        btn.setAttribute("title", o.tip);
        btn.addEventListener("click", () => {
          if (this.mode() === o.v) return;
          this.amountRaw = this.amountInput?.value ?? this.amountRaw;
          this.resaleRaw = resaleInput.value;
          if (o.v === "temp") {
            this.temp = true;
            this.sub = "";
          } else {
            this.temp = false;
            this.sub = o.v;
          }
          if (o.v === "temp" && this.wantService) this.renderForm();
          else paint();
        });
        btns.push({ v: o.v, btn });
        seg.appendChild(btn);
      });
      row.appendChild(seg);
      wrap.appendChild(row);
      wrap.appendChild(resaleRow);
      wrap.appendChild(noteEl);
      paint();
      return wrap;
    }
    /** 这一栏现在是哪一种：会出掉优先，其次才是扣费周期 */
    mode() {
      return this.temp ? "temp" : this.sub;
    }
    /** 订阅 / 会出掉 那句折算提示。金额改了要跟着变，所以在 updateHint 里也会调 */
    subNoteText() {
      const amount = evalAmount(this.amountRaw);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      if (this.temp) {
        if (amount === null || amount <= 0) return "\u586B\u4E0A\u4E70\u4EF7\uFF0C\u8FD9\u513F\u4F1A\u7B97\u51FA\u5B9E\u9645\u82B1\u4E86\u591A\u5C11\u3002";
        const back = evalAmount(this.resaleInput?.value ?? "");
        if (back === null || back <= 0) {
          return `\u8FD8\u6CA1\u586B\u56DE\u6536\u4EF7\uFF0C\u5148\u6309\u4E70\u4EF7 ${fmtMoney(amount, cur, dec)} \u7B97\u3002\u5356\u6389\u4E86\u56DE\u6765\u628A\u56DE\u6536\u4EF7\u8865\u4E0A\u5C31\u884C\u3002`;
        }
        const net = Math.round((amount - back) * 100) / 100;
        if (net < 0) return `\u4E70 ${fmtMoney(amount, cur, dec)}\u3001\u56DE\u6536 ${fmtMoney(back, cur, dec)} \u2014\u2014 \u5356\u5F97\u6BD4\u4E70\u4EF7\u9AD8\uFF0C\u7B49\u4E8E\u5012\u8D5A ${fmtMoney(-net, cur, dec)}\u3002`;
        return `\u4E70 ${fmtMoney(amount, cur, dec)} \u2212 \u56DE\u6536 ${fmtMoney(back, cur, dec)} \uFF1D \u5B9E\u9645\u82B1\u4E86 ${fmtMoney(net, cur, dec)}\u3002\u4F1A\u5217\u8FDB\u300C\u8BA2\u9605/\u5145\u503C\u300D\u7684\u300C\u4F1A\u51FA\u6389\u300D\u3002`;
      }
      if (!this.sub) return "";
      if (amount === null || amount <= 0) return "\u586B\u4E0A\u91D1\u989D\uFF0C\u5C31\u80FD\u770B\u5230\u6298\u5408\u6BCF\u6708\u591A\u5C11\u3002";
      const perMonth = this.sub === "month" ? amount : amount / 12;
      const perYear = this.sub === "month" ? amount * 12 : amount;
      return this.sub === "year" ? `\u4E00\u5E74\u6263\u4E00\u6B21\uFF0C\u6298\u5408\u6BCF\u6708 ${fmtMoney(perMonth, cur, dec)}\u3001\u6BCF\u5E74 ${fmtMoney(perYear, cur, dec)}\u3002\u4F1A\u8FDB\u9876\u90E8\u300C\u8BA2\u9605\u300D\u5361\u7247\u3002` : `\u4E00\u4E2A\u6708\u6263\u4E00\u6B21\uFF0C\u6298\u5408\u6BCF\u5E74 ${fmtMoney(perYear, cur, dec)}\u3002\u4F1A\u8FDB\u9876\u90E8\u300C\u8BA2\u9605\u300D\u5361\u7247\u3002`;
    }
    /**
     * 从储值卡里扣：选一张卡，这笔钱就从那张卡的余额里出。
     *
     * 卡里有赠金的话再多一格「赠金抵消」：赠金是买卡时白送的，花掉它不算支出，
     * 所以金额那栏照旧只写真金白银（从本金里扣的那部分），赠金抵掉多少单独填。
     * 两笔加起来才是这张卡实际少掉的钱。
     */
    buildCardBlock() {
      const wrap = el("div", { cls: "lg-card-pick" });
      const data2 = this.plugin.store.data;
      const rows = cardRows(this.editingId ? { ...data2, entries: data2.entries.filter((e) => e.id !== this.editingId) } : data2);
      if (!rows.length) return wrap;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const row = el("div", { cls: "lg-field" });
      row.appendChild(el("label", { cls: "lg-field-label", text: "\u4ECE\u5361\u91CC\u6263" }));
      const sel = el("select", { cls: "lg-input lg-select lg-card-select" });
      const none = el("option", { attr: { value: "" }, text: "\u4E0D\u5173\u8054\uFF08\u73B0\u91D1 / \u5176\u4ED6\uFF09" });
      sel.appendChild(none);
      rows.forEach((r) => {
        const opt = el("option", {
          attr: { value: r.card.id },
          text: `${r.card.icon ? r.card.icon + " " : ""}${r.card.name} \xB7 ${cardBalanceLabel(r, (n) => fmtMoney(n, cur, dec))}`
        });
        sel.appendChild(opt);
      });
      sel.value = rows.some((r) => r.card.id === this.cardId) ? this.cardId : "";
      this.cardId = sel.value;
      row.appendChild(sel);
      wrap.appendChild(row);
      const bonusRow = el("div", { cls: "lg-field is-hidden" });
      bonusRow.appendChild(el("label", { cls: "lg-field-label", text: "\u8D60\u91D1\u62B5\u6D88" }));
      const bonusInput = el("input", {
        cls: "lg-input lg-card-bonus",
        attr: { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "\u8FD9\u7B14\u7528\u8D60\u91D1\u62B5\u4E86\u591A\u5C11" }
      });
      bonusInput.value = this.cardBonusRaw;
      this.bonusInput = bonusInput;
      bonusInput.addEventListener("input", () => {
        this.cardBonusRaw = bonusInput.value;
        paint();
      });
      bonusRow.appendChild(bonusInput);
      wrap.appendChild(bonusRow);
      const note = el("div", { cls: "lg-field-note is-block" });
      const paint = () => {
        const picked = rows.find((r) => r.card.id === sel.value);
        if (!picked) {
          bonusRow.addClass("is-hidden");
          note.setText("");
          note.addClass("is-hidden");
          return;
        }
        const amount = evalAmount(this.amountInput?.value ?? "") ?? 0;
        const canBonus = picked.bonus > 0;
        bonusRow.toggleClass("is-hidden", !canBonus);
        if (!canBonus) {
          this.cardBonusRaw = "";
          bonusInput.value = "";
        }
        const bonus = canBonus ? evalAmount(bonusInput.value) ?? 0 : 0;
        bonusInput.placeholder = canBonus ? `\u6700\u591A ${fmtMoney(Math.max(0, picked.bonusLeft), cur, dec)}\uFF08\u8D60\u91D1\u8FD8\u5269\u8FD9\u4E9B\uFF09` : "\u8FD9\u7B14\u7528\u8D60\u91D1\u62B5\u4E86\u591A\u5C11";
        bonusInput.toggleClass("is-over", bonus > picked.bonusLeft);
        const spent = amount + bonus;
        const after = picked.remaining - spent;
        const parts = [];
        if (amount > 0 && bonus > 0) {
          parts.push(`\u672C\u91D1\u6263 ${fmtMoney(amount, cur, dec)} \uFF0B \u8D60\u91D1\u62B5 ${fmtMoney(bonus, cur, dec)} \uFF1D \u5B9E\u9645\u82B1\u4E86 ${fmtMoney(spent, cur, dec)}`);
        }
        parts.push(
          after >= 0 ? `\u8FD9\u5F20\u5361\u5237\u5B8C\u8FD8\u5269 ${fmtMoney(after, cur, dec)}` : `\u8FD9\u5F20\u5361\u53EA\u5269 ${fmtMoney(picked.remaining, cur, dec)}\uFF0C\u8FD9\u6B21\u5237\u8D85\u4E86\u4F59\u989D`
        );
        if (bonus > picked.bonusLeft) parts.push(`\u8D60\u91D1\u53EA\u5269 ${fmtMoney(Math.max(0, picked.bonusLeft), cur, dec)}`);
        if (picked.expired) parts.push("\u5361\u5DF2\u8FC7\u671F");
        note.removeClass("is-hidden");
        note.setText(parts.join(" \xB7 "));
      };
      this.cardRepaint = paint;
      sel.addEventListener("change", () => {
        this.cardId = sel.value;
        const picked = rows.find((r) => r.card.id === sel.value);
        if (!picked || picked.bonus <= 0) {
          this.cardBonusRaw = "";
          bonusInput.value = "";
        }
        paint();
      });
      wrap.appendChild(note);
      paint();
      return wrap;
    }
    /** 图标按钮：空着是虚线方框，选了就显示那个表情 */
    buildIconButton() {
      const btn = el("button", { cls: "lg-icon-pick", attr: { type: "button" } });
      const paint = () => {
        btn.setText(this.icon || "\uFF0B");
        btn.toggleClass("is-set", !!this.icon);
        btn.setAttribute("title", this.icon ? "\u6362\u4E2A\u56FE\u6807" : "\u7ED9\u8FD9\u4E00\u7B14\u52A0\u4E2A\u56FE\u6807");
        btn.setAttribute("aria-label", this.icon ? "\u6362\u4E2A\u56FE\u6807" : "\u7ED9\u8FD9\u4E00\u7B14\u52A0\u4E2A\u56FE\u6807");
      };
      paint();
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openIconPicker(btn, this.icon, (icon) => {
          this.icon = icon;
          paint();
        });
      });
      return btn;
    }
    /** 本周日期快捷条：一周集中记账时不用反复点日期 */
    buildWeekStrip() {
      const weekStart = this.plugin.store.data.settings.weekStart;
      const base = /* @__PURE__ */ new Date(this.date + "T00:00:00");
      if (Number.isNaN(base.getTime())) base.setTime(Date.now());
      const offset = (base.getDay() - weekStart + 7) % 7;
      const monday2 = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
      const labels = weekdayLabel(weekStart);
      const strip = el("div", { cls: "lg-week-strip" });
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday2.getFullYear(), monday2.getMonth(), monday2.getDate() + i);
        const iso = todayISO(d);
        const active = iso === this.date;
        const isToday = iso === todayISO();
        const pill = el("button", {
          cls: "lg-week-pill" + (active ? " is-active" : "") + (isToday ? " is-today" : ""),
          attr: { type: "button", title: iso },
          on: {
            click: () => {
              this.setDate(iso);
            }
          }
        });
        pill.appendChild(el("span", { cls: "lg-week-pill-label", text: labels[i] }));
        pill.appendChild(el("span", { cls: "lg-week-pill-day", text: String(d.getDate()) }));
        strip.appendChild(pill);
      }
      return strip;
    }
    buildCategoryCreator() {
      const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator" });
      const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: t("\u5206\u7C7B\u540D") } });
      const commit = () => {
        const name = input.value.trim();
        if (!name) {
          this.renderForm();
          return;
        }
        const existing = this.plugin.store.categoriesOf(this.kind, true).find((c) => c.name.trim() === name);
        if (existing) {
          this.categoryId = existing.id;
          new Notice(`\u5DF2\u7ECF\u6709\u300C${name}\u300D\u4E86\uFF0C\u76F4\u63A5\u7528\u8FD9\u4E2A`);
          this.renderForm();
          return;
        }
        const used = this.plugin.store.categoriesOf(this.kind, true).map((c) => c.color);
        const cat = this.plugin.store.addCategory(name, this.kind, nextPaletteColor(used));
        this.categoryId = cat.id;
        this.renderForm();
      };
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          commit();
        }
        if (ev.key === "Escape") {
          ev.stopPropagation();
          this.renderForm();
        }
      });
      input.addEventListener("blur", () => {
        if (input.value.trim()) commit();
      });
      wrap.appendChild(input);
      window.setTimeout(() => input.focus(), 20);
      return wrap;
    }
    updateHint() {
      if (this.multi || !this.hintEl || !this.amountInput) return;
      const raw = this.amountInput.value;
      const value = evalAmount(raw);
      const parts = [];
      if (raw && /[+\-*/]/.test(raw) && value !== null) parts.push(`= ${fmtMoney(value, this.plugin.store.data.settings.currency)}`);
      const cat = this.plugin.store.category(this.categoryId);
      if (cat) {
        parts.push(cat.kind === "income" && cat.extra ? `${cat.name}\uFF08\u7B97\u8FDB\u9884\u7B97\u6C60\uFF09` : cat.name);
      }
      if (this.savedHint) parts.push(this.savedHint);
      this.hintEl.setText(parts.join(" \xB7 "));
      this.hintEl.toggleClass("is-saved", !!this.savedHint);
      this.spreadRepaint?.();
      this.subRepaint?.();
      this.cardRepaint?.();
    }
    /**
     * 收入分类选中「出差 / 差旅」：这笔钱不是普通进账，里面混着垫付的交通住宿。
     * 不在这儿存一条光秃秃的收入 —— 直接把界面换成报销单（行程、垫付、到账、净收入），
     * 刚填的金额 / 日期 / 备注带过去，保存时收入和单子一起落地。
     */
    switchToTrip(categoryId) {
      const amount = evalAmount(this.amountInput?.value ?? this.amountRaw) ?? 0;
      const typed = (this.dateInput?.value || "").trim();
      const date = typed.length >= 10 ? typed.slice(0, 10) : this.date;
      const note = this.note.trim();
      const memo = this.memo.trim();
      this.close();
      this.plugin.openTripDraft({ amount: Math.max(0, amount), date, note, memo, categoryId, editingId: this.editingId });
    }
    submit(keepOpen) {
      const amount = evalAmount(this.amountInput.value);
      if (amount === null || amount < 0) {
        this.amountInput.addClass("is-error");
        this.amountInput.focus();
        new Notice("\u8BF7\u8F93\u5165\u91D1\u989D\uFF08\u53EF\u4EE5\u662F 0\uFF09");
        return;
      }
      if (!this.categoryId) {
        new Notice("\u8BF7\u9009\u62E9\u4E00\u4E2A\u5206\u7C7B");
        return;
      }
      const typedDate = (this.dateInput?.value || "").trim();
      const day = this.kind === "expense" ? _EntryModal.saneDay(typedDate) : _EntryModal.saneMonth(typedDate);
      if (typedDate && !day) {
        this.dateInput.addClass("is-error");
        this.dateInput.focus();
        new Notice(this.kind === "expense" ? "\u65E5\u671F\u770B\u7740\u4E0D\u5BF9 \u2014\u2014 \u5E74\u4EFD\u5199\u56DB\u4F4D\uFF0C\u6BD4\u5982 2026-11-14" : "\u6708\u4EFD\u770B\u7740\u4E0D\u5BF9 \u2014\u2014 \u5199\u6210 2026-11");
        return;
      }
      const date = this.kind === "expense" ? day || this.date : (day || this.date).slice(0, 7);
      if (!date) {
        new Notice("\u8BF7\u9009\u62E9\u65E5\u671F");
        return;
      }
      if (this.kind === "expense" && this.spreadOn && this.spreadCountNum() < 2) {
        new Notice("\u5206\u6B21\u81F3\u5C11\u8981 2 \u6B21\uFF1B\u53EA\u60F3\u8BB0\u4E00\u7B14\u5C31\u628A\u300C\u5206\u6B21\u300D\u7684\u52FE\u53BB\u6389");
        return;
      }
      const saved = this.plugin.store.upsertEntry({
        id: this.editingId,
        kind: this.kind,
        amount,
        date,
        categoryId: this.categoryId,
        note: this.note.trim(),
        // 单笔表单里没有明细：一条带明细的记录切回这里保存，就等于并成一笔整的
        items: [],
        memo: this.memo.trim(),
        icon: this.icon,
        // 空串 = 明确清掉记号；这里不用 undefined，否则取消勾选不会生效
        mark: this.kind === "expense" ? this.wantBad ? "bad" : "" : this.wantLucky ? "lucky" : "",
        // 只有真标成糟糕才写原因；取消勾选时 store 那边会自动清掉
        badReason: this.kind === "expense" ? this.badReason.trim() : void 0,
        // 空串 = 变回普通一笔（把分次拆掉），undefined 只是「没改」——新建时两者都等于没有
        spread: this.kind === "expense" ? this.spreadOn ? { count: this.spreadCountNum(), freq: this.spreadFreq, from: date.slice(0, 10) } : "" : void 0,
        // 订阅：空串 = 取消标记（收入一律没有）。会出掉的时候让位给 temp
        sub: this.kind === "expense" ? this.temp ? "" : this.sub : "",
        // 临时支出：买了还会二手卖掉。取消勾选要明确传 false，不然取消不掉
        temp: this.kind === "expense" ? this.temp : false,
        // 回收价：只有会出掉才有意义。空 = 0（一分钱收不回来），store 那边会清掉
        resale: this.kind === "expense" && this.temp ? evalAmount(this.resaleInput?.value ?? "") ?? 0 : 0,
        cardId: this.kind === "expense" ? this.cardId : "",
        // 赠金抵掉多少：空 = 一分没用，传 0 让 store 清掉
        cardBonus: this.kind === "expense" ? evalAmount(this.bonusInput?.value ?? "") ?? 0 : 0,
        // 出差待报销：明确传 false 才能取消勾选
        pendingReimb: this.kind === "expense" ? this.wantPending : false,
        // 自定义属性：整体替换，空值在 store 里会被丢掉
        custom: this.custom
      });
      if (this.kind === "expense") {
        if (this.wantService) this.plugin.store.addServices([saved.id]);
        else this.plugin.store.removeService(saved.id);
      }
      if (this.editingId) {
        new Notice("\u5DF2\u4FDD\u5B58");
        this.close();
        return;
      }
      if (keepOpen) {
        this.savedHint = `\u5DF2\u8BB0 ${fmtMoney(amount, this.plugin.store.data.settings.currency)}`;
        this.amountRaw = "";
        this.note = "";
        this.memo = "";
        this.icon = "";
        this.sub = "";
        this.temp = false;
        this.resaleRaw = "";
        this.cardBonusRaw = "";
        this.badReason = "";
        this.date = date;
        this.renderForm({ focus: true });
        return;
      }
      new Notice("\u5DF2\u8BB0\u8D26");
      this.close();
    }
  };
  var ConfirmModal = class extends Modal {
    constructor(app, opts) {
      super(app);
      this.opts = opts;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText(this.opts.title);
      this.contentEl.appendChild(el("div", { cls: "lg-confirm-msg", text: this.opts.message }));
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      if (this.opts.extraAction) {
        const extra = el("button", { cls: "lg-btn lg-btn-link", attr: { type: "button" }, text: this.opts.extraAction.text });
        extra.addEventListener("click", () => this.opts.extraAction?.onClick());
        footer.appendChild(extra);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", {
        cls: "lg-btn " + (this.opts.danger === false ? "lg-btn-primary" : "lg-btn-danger"),
        attr: { type: "button" },
        text: this.opts.confirmText || "\u786E\u5B9A"
      });
      ok.addEventListener("click", () => {
        void this.opts.onConfirm();
        this.close();
      });
      footer.appendChild(ok);
      this.contentEl.appendChild(footer);
      window.setTimeout(() => ok.focus(), 30);
    }
    onClose() {
      clear(this.contentEl);
    }
  };
  var CsvPasteModal = class extends Modal {
    constructor(app, onSubmit) {
      super(app);
      this.onSubmit = onSubmit;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText("\u7C98\u8D34\u8868\u683C");
      const c = this.contentEl;
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: "\u4ECE Excel / Numbers / Notion \u91CC\u8FDE\u8868\u5934\u4E00\u8D77\u590D\u5236\uFF0C\u7C98\u8D34\u5230\u4E0B\u9762\u3002\u652F\u6301\u9017\u53F7\u6216 Tab \u5206\u9694\u3002"
        })
      );
      this.textarea = el("textarea", {
        cls: "lg-textarea",
        attr: {
          rows: "10",
          spellcheck: "false",
          placeholder: "name,money,date,type\n\u79DF\u623F,CN\xA52,300.-,2025/05/3,Rent"
        }
      });
      c.appendChild(this.textarea);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u89E3\u6790" });
      ok.addEventListener("click", () => {
        const text = this.textarea.value.trim();
        if (!text) {
          new Notice("\u5148\u7C98\u8D34\u70B9\u5185\u5BB9");
          return;
        }
        this.close();
        this.onSubmit(text);
      });
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => this.textarea.focus(), 40);
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/ui/menu.ts
  var opened = null;
  function closeMenu() {
    if (!opened) return;
    opened.off();
    opened.node.remove();
    opened = null;
  }
  function openMenu(x, y, items) {
    closeMenu();
    if (!items.length) return;
    const menu = el("div", { cls: "lg-menu" });
    items.forEach((item) => {
      if (item.divider) {
        menu.appendChild(el("div", { cls: "lg-menu-sep" }));
        return;
      }
      const row = el("button", { cls: "lg-menu-item" + (item.danger ? " is-danger" : ""), attr: { type: "button" } });
      row.appendChild(el("span", { cls: "lg-menu-label", text: item.label }));
      if (item.hint) row.appendChild(el("span", { cls: "lg-menu-hint", text: item.hint }));
      row.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeMenu();
        item.onClick();
      });
      menu.appendChild(row);
    });
    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - rect.width - 8);
    const top = Math.min(y, window.innerHeight - rect.height - 8);
    menu.style.left = `${Math.max(6, left)}px`;
    menu.style.top = `${Math.max(6, top)}px`;
    const onDown = (ev) => {
      if (menu.contains(ev.target)) return;
      closeMenu();
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") closeMenu();
    };
    window.setTimeout(() => {
      document.addEventListener("mousedown", onDown);
      document.addEventListener("contextmenu", onDown);
      document.addEventListener("keydown", onKey);
    }, 0);
    opened = {
      node: menu,
      off: () => {
        document.removeEventListener("mousedown", onDown);
        document.removeEventListener("contextmenu", onDown);
        document.removeEventListener("keydown", onKey);
      }
    };
  }

  // src/ui/entry-menu.ts
  function openEntryMenu(plugin2, entry, x, y) {
    const cur = plugin2.store.data.settings.currency;
    const dec = plugin2.store.data.settings.decimal;
    const copy = (shift, tail = "") => () => {
      const made = plugin2.store.duplicateEntry(entry.id, shift);
      if (!made) return;
      new Notice(`\u5DF2\u590D\u5236\u4E00\u7B14\u5230 ${made.date}${tail}`);
    };
    const project = plugin2.store.projectOfEntry(entry.id);
    const trip = plugin2.store.tripOfEntry(entry.id);
    const items = [
      { label: "\u7F16\u8F91\u8FD9\u4E00\u7B14", onClick: () => plugin2.openEntry({ entry }) },
      {
        // 拔牙、装修这种一趟趟花钱的事：一笔一笔归进去，看的是整件事的净支出
        label: project ? `\u9879\u76EE\uFF1A${project.name}` : "\u5F52\u5230\u9879\u76EE\u2026",
        hint: project ? "\u6539\u5F52\u5C5E" : "\u4E00\u4E32\u652F\u51FA\u653E\u4E00\u8D77",
        onClick: () => plugin2.openProjectPicker(entry)
      },
      {
        // 出差：垫付的交通住宿挂到报销单上，到账后核销；到账的收入挂上去，只算净收入
        label: trip ? `\u51FA\u5DEE\uFF1A${trip.name}` : "\u5F52\u5230\u51FA\u5DEE\u62A5\u9500\u2026",
        hint: trip ? "\u6539\u5F52\u5C5E" : entry.kind === "income" ? "\u5230\u8D26\u6302\u5230\u5355\u5B50\u4E0A" : "\u57AB\u4ED8\u6838\u9500",
        onClick: () => plugin2.openTripForEntry(entry)
      },
      { label: "\u590D\u5236\u4E00\u7B14", hint: "\u540C\u4E00\u5929", onClick: copy("same", "\uFF08\u540C\u4E00\u5929\uFF09") },
      { label: "\u590D\u5236\u5230\u4E0B\u4E00\u5929", hint: "+1 \u5929", onClick: copy("day") },
      { label: "\u590D\u5236\u5230\u4E0B\u5468", hint: "+7 \u5929", onClick: copy("week", "\uFF08\u4E0B\u5468\u540C\u4E00\u5929\uFF09") },
      { label: "\u590D\u5236\u5230\u4E0B\u4E2A\u6708", hint: "+1 \u6708", onClick: copy("month", "\uFF08\u4E0B\u4E2A\u6708\u540C\u4E00\u5929\uFF09") }
    ];
    if (entry.kind === "expense") {
      const total = entry.items?.length || 0;
      const recorded = total ? [...plugin2.store.goodsOfEntryItems(entry.id).keys()].filter((i) => i < total).length : 0;
      const already = total ? void 0 : plugin2.store.goodsOfEntry(entry.id);
      items.splice(1, 0, {
        // 分项全记过了再进来就是挑一条改
        label: already || total > 0 && recorded === total ? "\u6539\u7269\u54C1\u8BB0\u5F55" : "\u8BB0\u6210\u7269\u54C1",
        hint: total ? `${recorded}/${total} \u5DF2\u8BB0` : already ? "\u8BB0\u8FC7\u4E86" : "\u6BD4\u5355\u4EF7",
        onClick: () => plugin2.openGoods({ entry })
      });
      const tripAt = items.findIndex((i) => i.label === "\u5F52\u5230\u51FA\u5DEE\u62A5\u9500\u2026" || i.label.startsWith("\u51FA\u5DEE\uFF1A"));
      const markPending = {
        label: entry.pendingReimb ? "\u53D6\u6D88\u300C\u51FA\u5DEE\u5F85\u62A5\u9500\u300D" : "\u6807\u4E3A\u51FA\u5DEE\u5F85\u62A5\u9500",
        hint: entry.pendingReimb ? "\u91CD\u65B0\u7B97\u8FDB\u652F\u51FA" : "\u5148\u4E0D\u8BA1\u652F\u51FA",
        onClick: () => {
          const on = !entry.pendingReimb;
          if (!plugin2.store.setPendingReimb(entry.id, on)) return;
          new Notice(on ? "\u5DF2\u6807\u4E3A\u51FA\u5DEE\u5F85\u62A5\u9500\uFF1A\u8FD9\u7B14\u5148\u4E0D\u8BA1\u5165\u652F\u51FA" : "\u5DF2\u53D6\u6D88\uFF1A\u8FD9\u7B14\u91CD\u65B0\u7B97\u8FDB\u652F\u51FA");
        }
      };
      if (tripAt >= 0) items.splice(tripAt + 1, 0, markPending);
      else items.push(markPending);
    }
    if (entry.spread) {
      const occ = spreadOccurrences(entry);
      items.push({
        label: "\u62C6\u5F00\u6210\u4E00\u6761\u4E00\u6761",
        hint: `${occ.length} \u6761`,
        onClick: () => {
          new ConfirmModal(plugin2.app, {
            title: "\u62C6\u5F00\u8FD9\u4E00\u7B14\uFF1F",
            message: `\u300C${entry.note || "\u8FD9\u7B14"}\u300D\u4F1A\u53D8\u6210 ${occ.length} \u6761\u72EC\u7ACB\u8BB0\u5F55\uFF0C\u6BCF\u6761 ${fmtMoney(entry.amount / occ.length, cur, dec)}\uFF0C\u65E5\u671F\u6309\u73B0\u5728\u7684\u8282\u594F\u6392\u3002
\u5408\u8BA1\u91D1\u989D\u4E0D\u53D8\uFF0C\u4F46\u4E4B\u540E\u5C31\u5F53\u6210\u666E\u901A\u652F\u51FA\u4E86\uFF0C\u65E5\u5386\u4E0A\u4E0D\u518D\u6709\u865A\u7EBF\u548C 3/16 \u7684\u89D2\u6807\u3002`,
            confirmText: "\u62C6\u5F00",
            onConfirm: () => {
              const n = plugin2.store.unmergeSpread(entry.id);
              new Notice(`\u5DF2\u62C6\u6210 ${n} \u6761`);
            }
          }).open();
        }
      });
    }
    items.push({ label: "", divider: true, onClick: () => void 0 });
    items.push({
      label: "\u5220\u9664\u8FD9\u4E00\u7B14",
      danger: true,
      onClick: () => {
        new ConfirmModal(plugin2.app, {
          title: "\u5220\u9664\u8BB0\u5F55",
          message: entry.spread ? `\u300C${entry.note || "\u8FD9\u7B14"}\u300D\u662F\u4E00\u7B14\u5206 ${entry.spread.count} \u6B21\u7684\u652F\u51FA\uFF08\u6574\u7B14 ${fmtMoney(entry.amount, cur, dec)}\uFF09\uFF0C\u5220\u6389\u5B83\u4F1A\u4E00\u8D77\u4ECE\u65E5\u5386\u91CC\u6D88\u5931\u3002` : entry.items?.length ? `\u300C${entry.note || "\u8FD9\u7B14"}\u300D\u662F ${entry.items.length} \u9879\u6512\u6210\u7684\u4E00\u7B14\uFF08\u5408\u8BA1 ${fmtMoney(entry.amount, cur, dec)}\uFF09\uFF0C\u5220\u6389\u4F1A\u8FDE\u91CC\u9762\u90A3\u51E0\u9879\u4E00\u8D77\u6CA1\u3002` : `\u786E\u5B9A\u5220\u6389\u300C${entry.note || "\u8FD9\u7B14"}\u300D\u5417\uFF1F`,
          confirmText: "\u5220\u9664",
          danger: true,
          onConfirm: () => {
            plugin2.store.deleteEntry(entry.id);
            new Notice("\u5DF2\u5220\u9664");
          }
        }).open();
      }
    });
    openMenu(x, y, items);
  }
  function attachEntryMenu(plugin2, node, getEntry) {
    node.addEventListener("contextmenu", (ev) => {
      const entry = getEntry();
      if (!entry) return;
      ev.preventDefault();
      ev.stopPropagation();
      openEntryMenu(plugin2, entry, ev.clientX, ev.clientY);
    });
  }

  // src/ui/goal-modal.ts
  var GoalModal = class extends Modal {
    constructor(app, plugin2, year, onDone) {
      super(app);
      this.plugin = plugin2;
      this.year = year;
      this.onDone = onDone;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-goal");
      this.titleEl.setText(`${this.year} \u5E74\uFF0C\u60F3\u5E72\u70B9\u4EC0\u4E48`);
      const c = this.contentEl;
      const ta = el("textarea", {
        cls: "lg-textarea lg-goal-input",
        attr: { rows: "5", placeholder: "\u6BD4\u5982\uFF1A\u5B58\u4E0B 3 \u4E07 / \u5C11\u70B9\u5916\u5356 / \u628A\u76F8\u673A\u4E70\u4E86\n\u60F3\u5199\u51E0\u884C\u5199\u51E0\u884C\uFF0C\u6362\u884C\u4F1A\u4FDD\u7559" }
      });
      ta.value = this.plugin.store.goal(this.year);
      c.appendChild(ta);
      c.appendChild(el("div", { cls: "lg-field-note", text: "\u8FD9\u6BB5\u5B57\u4F1A\u663E\u793A\u5728\u6708\u5386\u6700\u4E0A\u9762\u7684\u5361\u7247\u91CC\uFF0C\u968F\u65F6\u80FD\u6539\u3002" }));
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      const clearBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u6E05\u7A7A" });
      clearBtn.addEventListener("click", () => {
        ta.value = "";
        ta.focus();
      });
      footer.appendChild(clearBtn);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => {
        this.plugin.store.setGoal(this.year, ta.value);
        this.onDone();
        this.close();
      });
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => ta.focus(), 30);
      ta.addEventListener("keydown", (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
          ev.preventDefault();
          ok.click();
        }
      });
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/ui/service-picker.ts
  var ServicePickerModal = class extends Modal {
    constructor(app, plugin2) {
      super(app);
      this.plugin = plugin2;
      this.selected = /* @__PURE__ */ new Set();
      this.query = "";
      this.mode = "untracked";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-picker");
      this.titleEl.setText("\u6311\u51E0\u4E2A\u5927\u4EF6");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    candidates() {
      const tracked = new Set(this.plugin.store.data.services.map((s) => s.entryId));
      const q = this.query.trim().toLowerCase();
      return this.plugin.store.data.entries.filter((e) => e.kind === "expense" && e.precision === "day").filter((e) => this.mode === "all" ? true : !tracked.has(e.id)).filter((e) => {
        if (!q) return true;
        const cat = this.plugin.store.category(e.categoryId)?.name || "";
        return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
      }).sort((a, b) => b.amount - a.amount);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: "\u52FE\u9009\u300C\u4E00\u6B21\u4E70\u3001\u5929\u5929\u7528\u300D\u7684\u652F\u51FA\u3002\u4EF7\u683C\u548C\u65E5\u671F\u76F4\u63A5\u53D6\u90A3\u6761\u8BB0\u5F55\uFF0C\u4EE5\u540E\u6539\u8BB0\u5F55\u8FD9\u91CC\u4F1A\u8DDF\u7740\u53D8\u3002"
        })
      );
      const bar = el("div", { cls: "lg-pick-bar" });
      const search = el("input", { cls: "lg-input", attr: { type: "search", placeholder: "\u641C\u540D\u79F0 / \u5206\u7C7B / \u91D1\u989D" } });
      search.value = this.query;
      search.addEventListener("input", () => {
        this.query = search.value;
        this.renderList();
      });
      bar.appendChild(search);
      const seg = el("div", { cls: "lg-seg lg-seg-sm" });
      ["untracked", "all"].forEach((m) => {
        const b = el("button", {
          cls: "lg-seg-btn" + (this.mode === m ? " is-active" : ""),
          attr: { type: "button" },
          text: m === "untracked" ? "\u672A\u6536\u7F16" : "\u5168\u90E8"
        });
        b.addEventListener("click", () => {
          this.mode = m;
          this.render();
        });
        seg.appendChild(b);
      });
      bar.appendChild(seg);
      c.appendChild(bar);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.summaryEl = el("div", { cls: "lg-pick-summary" });
      c.appendChild(this.summaryEl);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u6536\u7F16" });
      ok.addEventListener("click", () => {
        if (!this.selected.size) {
          new Notice("\u5148\u52FE\u9009\u51E0\u4E2A");
          return;
        }
        const n = this.plugin.store.addServices([...this.selected]);
        new Notice(`\u6536\u7F16\u4E86 ${n} \u4E2A\u5927\u4EF6`);
        this.close();
      });
      footer.appendChild(ok);
      c.appendChild(footer);
      this.renderList();
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const tracked = new Set(this.plugin.store.data.services.map((s) => s.entryId));
      const all = this.candidates();
      const shown = all.slice(0, 200);
      if (!shown.length) {
        list.appendChild(el("div", { cls: "lg-empty-desc", text: this.query ? "\u6CA1\u6709\u5339\u914D\u7684\u652F\u51FA" : "\u6CA1\u6709\u53EF\u6536\u7F16\u7684\u652F\u51FA\u4E86" }));
        this.updateSummary();
        return;
      }
      for (const e of shown) {
        const cat = this.plugin.store.category(e.categoryId);
        const isTracked = tracked.has(e.id);
        const row = el("label", { cls: "lg-pick-row" + (isTracked ? " is-tracked" : "") });
        const cb = el("input", { cls: "lg-pick-cb", attr: { type: "checkbox" } });
        cb.checked = isTracked || this.selected.has(e.id);
        cb.disabled = isTracked;
        cb.addEventListener("change", () => {
          if (cb.checked) this.selected.add(e.id);
          else this.selected.delete(e.id);
          this.updateSummary();
          row.toggleClass("is-selected", cb.checked);
        });
        row.toggleClass("is-selected", cb.checked);
        row.appendChild(cb);
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(2).replace(/-/g, "/") }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "\u652F\u51FA" }));
        row.appendChild(el("span", { cls: "lg-pick-cat", text: cat?.name || "\u672A\u5206\u7C7B" }));
        row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
        if (isTracked) row.appendChild(el("span", { cls: "lg-pick-tag", text: "\u5DF2\u6536\u7F16" }));
        list.appendChild(row);
      }
      if (all.length > shown.length) {
        list.appendChild(
          el("div", { cls: "lg-pick-more", text: `\u53EA\u663E\u793A\u91D1\u989D\u6700\u5927\u7684 ${shown.length} \u6761\uFF0C\u7528\u641C\u7D22\u7F29\u5C0F\u8303\u56F4` })
        );
      }
      this.updateSummary();
    }
    updateSummary() {
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const entries = this.plugin.store.data.entries;
      const byId = new Map(entries.map((e) => [e.id, e]));
      const today = todayISO();
      let total = 0;
      let daily = 0;
      for (const id of this.selected) {
        const e = byId.get(id);
        if (!e) continue;
        total += e.amount;
        const days = Math.max(1, daysBetween(e.date, today) + 1);
        daily += e.amount / days;
      }
      this.summaryEl.setText(
        this.selected.size ? `\u5DF2\u9009 ${this.selected.size} \u4EF6 \xB7 \u5408\u8BA1 ${fmtMoney(total, cur, dec)} \xB7 \u644A\u5230\u6BCF\u5929 ${fmtMoney(daily, cur, dec)}` : "\u8FD8\u6CA1\u9009\u3002\u6311\u90A3\u4E9B\u4E70\u5B8C\u4E00\u76F4\u5728\u7528\u7684\u4E1C\u897F\u3002"
      );
      this.summaryEl.toggleClass("is-active", this.selected.size > 0);
    }
  };
  var RetireModal = class extends Modal {
    constructor(app, plugin2, entry, onDone) {
      super(app);
      this.plugin = plugin2;
      this.entry = entry;
      this.onDone = onDone;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.titleEl.setText("\u8BA9\u5B83\u9000\u5F79");
      const c = this.contentEl;
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: "\u9000\u5F79\u540E\u670D\u5F79\u5929\u6570\u505C\u6B62\u7D2F\u8BA1\uFF0C\u65E5\u5747\u672C\u94B1\u5C31\u56FA\u5B9A\u4E0B\u6765\u3002\u6BD4\u5982\u9001\u4EBA\u3001\u574F\u4E86\u3001\u4E22\u4E86\u7684\u90A3\u5929\u3002"
        })
      );
      const row = el("div", { cls: "lg-field" });
      row.appendChild(el("label", { cls: "lg-field-label", text: "\u9000\u5F79\u65E5\u671F" }));
      const input = el("input", { cls: "lg-input", attr: { type: "date", min: this.entry.date.slice(0, 10), max: todayISO() } });
      input.value = todayISO();
      row.appendChild(input);
      c.appendChild(row);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u9000\u5F79" });
      ok.addEventListener("click", () => {
        this.plugin.store.retireService(this.entry.id, input.value || todayISO());
        new Notice("\u5DF2\u9000\u5F79");
        this.onDone?.();
        this.close();
      });
      footer.appendChild(ok);
      c.appendChild(footer);
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/ui/pool-banner.ts
  function buildPoolBanner(pool, cur, dec, onClick) {
    if (!pool.setCount) return null;
    const money = (n) => fmtMoney(n, cur, dec);
    const saved = pool.balance >= 0;
    const past = pool.state === "past";
    const title = past ? `${pool.year} \u5E74` : "\u4ECA\u5E74";
    const box = el("div", { cls: "lg-pool " + (saved ? "is-saved" : "is-over") });
    box.appendChild(el("span", { cls: "lg-pool-ico", text: saved ? "\u{1F381}" : "\u{1FAD9}" }));
    const body = el("div", { cls: "lg-pool-main" });
    const bits = [];
    if (pool.extra > 0) bits.push(offsetText(pool, money));
    const subText = saved ? savedSub(pool, money) : overSub(pool, money);
    if (subText) bits.push(subText);
    if (saved) {
      body.appendChild(el("div", { cls: "lg-pool-title", text: pool.balance > 0 ? `${title}\u8FD8\u6512\u4E0B ${money(pool.balance)} \u53EF\u4EE5\u82B1` : `${title}\u521A\u597D\u82B1\u5B8C\uFF0C\u4E00\u5206\u4E0D\u5DEE` }));
    } else {
      const lead = pool.extra > 0 ? `${title}\u62B5\u6D88\u540E\u8FD8\u591A\u82B1` : `${title}\u5DF2\u7ECF\u591A\u82B1\u4E86`;
      body.appendChild(el("div", { cls: "lg-pool-title", text: `${lead} ${money(-pool.balance)}` }));
    }
    body.appendChild(el("div", { cls: "lg-pool-sub", text: bits.join(" \xB7 ") }));
    box.appendChild(body);
    if (onClick) {
      const go = el("button", { cls: "lg-pool-go", attr: { type: "button" }, text: "\u8C03\u9884\u7B97" });
      go.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onClick();
      });
      box.appendChild(go);
      box.classList.add("is-clickable");
      box.addEventListener("click", onClick);
    }
    return box;
  }
  function offsetText(pool, money) {
    const before = pool.grossBalance;
    const say = (n) => n >= 0 ? `\u6512\u4E0B ${money(n)}` : `\u591A\u82B1 ${money(-n)}`;
    if (before < 0 && pool.balance < 0) return `\u62B5\u6D88\u524D\u591A\u82B1 ${money(-before)} \xB7 \u517C\u804C\u8865\u4E86 ${money(pool.extra)}`;
    if (before < 0) {
      return pool.balance > 0 ? `\u62B5\u6D88\u524D\u591A\u82B1 ${money(-before)} \xB7 \u517C\u804C\u8865\u4E86 ${money(pool.extra)}\uFF0C\u62B5\u5B8C\u8FD8${say(pool.balance)}` : `\u62B5\u6D88\u524D\u591A\u82B1 ${money(-before)} \xB7 \u517C\u804C\u8865\u4E86 ${money(pool.extra)}\uFF0C\u6B63\u597D\u62B5\u5E73`;
    }
    return `\u62B5\u6D88\u524D${say(before)} \xB7 \u517C\u804C ${money(pool.extra)} \u4E5F\u7B97\u4E86\u8FDB\u6765`;
  }
  function savedSub(pool, money) {
    if (pool.balance <= 0) return pool.saved > 0 || pool.over > 0 ? `\u7701\u4E0B ${money(pool.saved)}\u3001\u8D85\u652F ${money(pool.over)}\uFF0C\u4E24\u4E0B\u62B5\u5E73\u4E86` : "";
    if (pool.state === "past") return `\u7701\u4E0B\u6765\u7684\u8FD9\u7B14\uFF0C\u672C\u6765\u5C31\u662F\u7ED9\u81EA\u5DF1\u7684\u5956\u52B1`;
    if (pool.leftMonths > 1) {
      const per = pool.balance / pool.leftMonths;
      return `\u5269 ${pool.leftMonths} \u4E2A\u6708\uFF0C\u6BCF\u6708\u80FD\u591A\u82B1 ${money(per)} \xB7 \u6709\u5FC3\u613F\u5355\u7684\u8BDD\uFF0C\u73B0\u5728\u662F\u65F6\u5019\u4E86`;
    }
    if (pool.leftMonths === 1) return "\u5269\u4E0B\u7684\u65E5\u5B50\u4E0D\u591A\u4E86\uFF0C\u8FD9\u7B14\u94B1\u53EF\u4EE5\u62FF\u6765\u5956\u52B1\u81EA\u5DF1";
    return "\u8FD9\u4E00\u5E74\u8D70\u5230\u5934\u4E86\uFF0C\u8FD9\u7B14\u94B1\u600E\u4E48\u82B1\u90FD\u7B97\u5956\u52B1";
  }
  function overSub(pool, money) {
    if (pool.state === "past") return `\u8FD9\u4E00\u5E74\u82B1\u5192\u4E86 ${money(pool.over)}\uFF0C\u6765\u5E74\u6311\u51E0\u4E2A\u5927\u5934\u6536\u4E00\u6536`;
    if (pool.leftMonths > 1) {
      const per = -pool.balance / pool.leftMonths;
      return `\u5269 ${pool.leftMonths} \u4E2A\u6708\uFF0C\u6BCF\u6708\u5F97\u6BD4\u9884\u7B97\u5C11\u82B1 ${money(per)} \xB7 \u5148\u62A0\u641C\u4E00\u70B9\uFF0C\u7F13\u8FC7\u6765\u518D\u8BF4`;
    }
    if (pool.leftMonths === 1) return "\u63A5\u4E0B\u6765\u6536\u7D27\u4E00\u70B9\uFF0C\u522B\u518D\u8BA9\u8FD9\u4E2A\u6D1E\u53D8\u5927";
    return "\u5DF2\u7ECF\u5230\u5E74\u5E95\u4E86\uFF0C\u8BB0\u4E0B\u4E3A\u4EC0\u4E48\u8D85\uFF0C\u660E\u5E74\u4ECE\u8FD9\u91CC\u7701\u56DE\u6765";
  }

  // src/ui/toolbar.ts
  var TABS = [
    { key: "month", label: "\u6708", title: "\u6309\u6708\u8BB0\u8D26" },
    { key: "year", label: "\u5E74", title: "\u5E74\u5EA6\u6C47\u603B" },
    { key: "stats", label: "\u7EDF\u8BA1", title: "\u7EDF\u8BA1\u5206\u6790" },
    { key: "saving", label: "\u50A8\u84C4", title: "\u50A8\u84C4\uFF1A\u6BCF\u6708\u6284\u4E00\u6B21\u4F59\u989D\uFF0C\u770B\u6512\u94B1\u548C\u6295\u8D44\u6DA8\u8DCC" },
    { key: "goods", label: "\u7269\u54C1", title: "\u7269\u54C1\uFF1A\u957F\u671F\u8981\u4E70\u7684\u4E1C\u897F\uFF0C\u6298\u6210\u5355\u4EF7\u548C\u4E0A\u6B21\u6BD4" },
    { key: "list", label: "\u660E\u7EC6", title: "\u5168\u90E8\u8BB0\u5F55\uFF0C\u53EF\u7B5B\u9009\u3001\u53EF\u6279\u91CF\u6539" }
  ];
  var TAB_VIEW = {
    month: VIEW_TYPE_MONTH,
    year: VIEW_TYPE_YEAR,
    stats: VIEW_TYPE_STATS,
    saving: VIEW_TYPE_SAVING,
    goods: VIEW_TYPE_GOODS,
    trip: VIEW_TYPE_TRIP,
    list: VIEW_TYPE_LIST,
    service: VIEW_TYPE_SERVICE
  };
  function buildToolbar(plugin2, leaf, active, cfg) {
    const bar = el("div", { cls: "lg-toolbar" });
    const nav = el("div", { cls: "lg-nav" });
    if (cfg.onPrev) nav.appendChild(iconBtn("chevron-left", "\u4E0A\u4E00\u671F", cfg.onPrev));
    nav.appendChild(el("div", { cls: "lg-title", text: cfg.title }));
    if (cfg.onNext) nav.appendChild(iconBtn("chevron-right", "\u4E0B\u4E00\u671F", cfg.onNext));
    if (cfg.onToday) {
      const today = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u4ECA\u5929" });
      today.addEventListener("click", cfg.onToday);
      nav.appendChild(today);
    }
    bar.appendChild(nav);
    const tabs = el("div", { cls: "lg-tabs" });
    TABS.forEach((t2) => {
      const btn = el("button", {
        cls: "lg-tab" + (t2.key === active ? " is-active" : ""),
        attr: { type: "button", title: t2.title },
        text: t2.label
      });
      btn.addEventListener("click", () => {
        if (t2.key === active) return;
        void plugin2.switchView(leaf, TAB_VIEW[t2.key]);
      });
      tabs.appendChild(btn);
    });
    bar.appendChild(tabs);
    const actions = el("div", { cls: "lg-actions" });
    if (cfg.onSearch) actions.appendChild(iconBtn("search", "\u641C\u7D22\u8D26\u76EE\uFF08/\uFF09", () => cfg.onSearch?.()));
    (cfg.extra || []).forEach((node) => actions.appendChild(node));
    if (cfg.onAdd) {
      const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" } });
      add.appendChild(el("span", { cls: "lg-plus", text: "\uFF0B" }));
      add.appendChild(el("span", { text: cfg.addLabel || "\u8BB0\u4E00\u7B14" }));
      add.addEventListener("click", cfg.onAdd);
      actions.appendChild(add);
    }
    bar.appendChild(actions);
    return bar;
  }

  // src/ui/month-view.ts
  var MonthView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
      this.filterCategoryId = null;
      /** 从搜索跳过来时，要圈出来的那条记录 */
      this.hitId = null;
      /* 日历里拖着记录换日子 */
      this.drag = null;
      this.ghost = null;
      this.dropCell = null;
      /** 刚拖完的那一下 click 要吞掉，否则会顺带弹出编辑框 */
      this.swallowClick = false;
      /** 右侧「订阅 / 充值」看哪一栏。切了会整页重画，所以存在视图上而不是 DOM 上 */
      this.recurTab = "sub";
    }
    getViewType() {
      return VIEW_TYPE_MONTH;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C";
    }
    getIcon() {
      return "calendar-days";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.contentEl.tabIndex = -1;
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.registerDomEvent(this.contentEl, "keydown", (ev) => {
        if (ev.target.closest("input, textarea, select")) return;
        if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          this.goto(shiftMonth(this.plugin.ui.month, -1));
        } else if (ev.key === "ArrowRight") {
          ev.preventDefault();
          this.goto(shiftMonth(this.plugin.ui.month, 1));
        } else if (ev.key.toLowerCase() === "n" && !ev.metaKey && !ev.ctrlKey) {
          ev.preventDefault();
          this.plugin.openEntry({ date: this.defaultAddDate(this.plugin.ui.month) });
        } else if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey) {
          ev.preventDefault();
          this.plugin.openSearch();
        }
      });
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    goto(key) {
      this.plugin.ui.month = key;
      this.filterCategoryId = null;
      this.hitId = null;
      this.render();
    }
    /**
     * 从搜索结果跳过来：切到对应月份，把那条记录圈出来并滚到视野中间。
     * 高亮几秒后自动消失，免得每次重绘都闪。
     */
    focusEntry(entryId) {
      this.hitId = entryId;
      this.filterCategoryId = null;
      this.render();
      const node = this.contentEl.querySelector(`[data-entry-id="${entryId}"]`);
      if (!node) return;
      node.scrollIntoView({ block: "center", behavior: "smooth" });
      window.setTimeout(() => {
        node.classList.remove("is-hit");
        if (this.hitId === entryId) this.hitId = null;
      }, 6e3);
    }
    defaultAddDate(key) {
      const now = todayISO().slice(0, 7);
      if (key === now) return todayISO();
      return `${key}-01`;
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const key = this.plugin.ui.month;
      const { year, month } = parseKey(key);
      const data2 = this.plugin.store.data;
      const agg = monthAgg(data2, key);
      const budgetBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u9884\u7B97" });
      budgetBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, year, key).open());
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "month", {
          title: `${year}\u5E74${month + 1}\u6708`,
          onPrev: () => this.goto(shiftMonth(key, -1)),
          onNext: () => this.goto(shiftMonth(key, 1)),
          onToday: () => this.goto(todayISO().slice(0, 7)),
          onAdd: () => this.plugin.openEntry({ date: this.defaultAddDate(key) }),
          onSearch: () => this.plugin.openSearch(),
          extra: [budgetBtn]
        })
      );
      c.appendChild(this.buildTopCards(year));
      const pool = buildPoolBanner(
        budgetPool(data2, year),
        data2.settings.currency,
        data2.settings.decimal,
        () => new BudgetTableModal(this.app, this.plugin, year).open()
      );
      if (pool) c.appendChild(pool);
      const body = el("div", { cls: "lg-body" });
      body.appendChild(this.buildCalendar(agg, year, month));
      body.appendChild(this.buildSide(agg));
      c.appendChild(body);
    }
    /* ---------------- 最上面四张卡片 ---------------- */
    buildTopCards(year) {
      const wrap = el("div", { cls: "lg-topcards" });
      wrap.appendChild(this.buildGoalCard(year));
      wrap.appendChild(this.buildWuCard());
      wrap.appendChild(this.buildFlagCard("bad"));
      wrap.appendChild(this.buildFlagCard("lucky"));
      return wrap;
    }
    /**
     * 「订阅 / 充值」面板：挂在日历右边栏的最上头。
     *
     * 两块东西放一起，因为它们是同一类事 —— 钱先出去、之后慢慢用掉：
     * - 订阅：到点扣一笔，会反复发生，怕忘了续费
     * - 充值卡：一次充进去，之后刷卡慢慢花，怕过期、怕忘了还有余额
     * 两块的共同点是「不盯着就吃亏」，所以放最上面，用两个小标签切换。
     */
    buildRecurBoard() {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const board = subscriptionBoard(data2);
      const cards = cardRows(data2);
      const temps = tempRows(data2);
      if (!board.items.length && !temps.length && cards.length) this.recurTab = "card";
      const tab = this.recurTab;
      const card = el("div", { cls: "lg-card lg-sub-board" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u{1F501} \u8BA2\u9605/\u5145\u503C" }));
      const tabs = el("div", { cls: "lg-recur-tabs" });
      [
        ["sub", `\u8BA2\u9605 ${board.items.length + temps.length}`],
        ["card", `\u5145\u503C ${cards.length}`]
      ].forEach(([key, label]) => {
        const btn = el("button", { cls: "lg-recur-tab" + (tab === key ? " is-on" : ""), attr: { type: "button" }, text: label });
        btn.addEventListener("click", () => {
          if (this.recurTab === key) return;
          this.recurTab = key;
          this.render();
        });
        tabs.appendChild(btn);
      });
      head.appendChild(tabs);
      const add = el("button", { cls: "lg-icon-btn", attr: { type: "button", title: tab === "card" ? "\u65B0\u589E\u4E00\u5F20\u5145\u503C\u5361" : "\u8BB0\u4E00\u7B14\u8BA2\u9605" }, text: "\uFF0B" });
      add.addEventListener("click", () => {
        if (tab === "card") new CardModal(this.app, this.plugin).open();
        else this.plugin.openEntry({ date: this.defaultAddDate(this.plugin.ui.month) });
      });
      head.appendChild(add);
      card.appendChild(head);
      if (tab === "card") this.renderCardBody(card, cards, cur, dec);
      else this.renderSubBody(card, board, cur, dec);
      return card;
    }
    /** 订阅那一半：上月/本月 + 清单 + 折算合计；下面再接一段「会出掉」的临时支出 */
    renderSubBody(card, board, cur, dec) {
      const temps = tempRows(this.plugin.store.data);
      if (!board.items.length && !temps.length) {
        card.appendChild(
          el("div", {
            cls: "lg-empty-desc",
            text: "\u8BB0\u8D26\u65F6\u628A\u300C\u8BA2\u9605\u300D\u9009\u6210\u6BCF\u6708/\u6BCF\u5E74\uFF0C\u8FD9\u513F\u4F1A\u66FF\u4F60\u76EF\u7740\u7EED\u8D39\u65E5\uFF1B\u4E70\u4E86\u8FD8\u4F1A\u4E8C\u624B\u5356\u6389\u7684\uFF08\u5361\u5E26\u3001\u76F8\u673A\uFF09\u9009\u300C\u4F1A\u51FA\u6389\u300D"
          })
        );
        return;
      }
      if (!board.items.length) {
        this.renderTempBody(card, temps, cur, dec);
        return;
      }
      const nets = el("div", { cls: "lg-sub-nets" });
      [board.lastMonth, board.thisMonth].forEach((s, i) => {
        const cell = el("div", { cls: "lg-sub-net" + (i ? " is-now" : "") });
        const top = el("div", { cls: "lg-sub-net-top" });
        top.appendChild(el("span", { cls: "lg-sub-net-k", text: i ? `\u672C\u6708 ${s.label}` : `\u4E0A\u6708 ${s.label}` }));
        top.appendChild(el("span", { cls: "lg-sub-net-count", text: s.count ? `${s.count} \u9879` : "\u65E0" }));
        cell.appendChild(top);
        cell.appendChild(el("div", { cls: "lg-sub-net-amt" + (s.count ? "" : " is-none"), text: s.count ? fmtMoney(s.total, cur, dec) : "\u2014" }));
        cell.setAttribute("title", s.count ? `${s.label}\u7EED\u4E86\uFF1A${s.names.join("\u3001")}` : `${s.label}\u6CA1\u6709\u8BB0\u8BA2\u9605`);
        nets.appendChild(cell);
      });
      card.appendChild(nets);
      const list = el("div", { cls: "lg-sub-items" });
      board.items.forEach((it) => list.appendChild(this.buildSubRow(it, cur, dec)));
      card.appendChild(list);
      const alive = board.items.filter((i) => !i.stale).length;
      const foot = alive < board.items.length ? `\u5728\u7EED ${alive} \u9879 \xB7 \u6298\u5408\u6BCF\u5E74 ${fmtMoney(board.yearlyTotal, cur, dec)}` : `\u6298\u5408\u6BCF\u5E74 ${fmtMoney(board.yearlyTotal, cur, dec)}`;
      card.appendChild(el("div", { cls: "lg-sub-foot", text: foot }));
      if (temps.length) this.renderTempBody(card, temps, cur, dec);
    }
    /**
     * 「会出掉」：买了还会二手卖的临时支出（卡带、相机、票）。
     *
     * 和订阅放同一栏，因为它们是同一类事 —— 钱先出去、之后有下文。
     * 订阅的下文是「还会再扣」，这里的下文是「卖掉能抵回来一笔」，
     * 所以每行给的是净额，不是买价：买 300 卖 250，这笔开销就是 50。
     */
    renderTempBody(card, rows, cur, dec) {
      const buys = rows.reduce((s, r) => s + r.amount, 0);
      const backs = rows.reduce((s, r) => s + r.resale, 0);
      const net = Math.round((buys - backs) * 100) / 100;
      const head = el("div", { cls: "lg-sub-sep" });
      head.appendChild(el("span", { text: "\u{1F9FE} \u4F1A\u51FA\u6389" }));
      head.appendChild(el("span", { cls: "lg-sub-sep-n", text: `${rows.length} \u7B14` }));
      card.appendChild(head);
      const list = el("div", { cls: "lg-sub-items lg-temp-items" });
      rows.forEach((r) => list.appendChild(this.buildTempRow(r, cur, dec)));
      card.appendChild(list);
      card.appendChild(
        el("div", {
          cls: "lg-sub-foot",
          text: backs === 0 ? `${rows.length} \u7B14 \xB7 \u4E70 ${fmtMoney(buys, cur, dec)} \xB7 \u56DE\u6536\u4EF7\u8FD8\u6CA1\u586B\uFF0C\u5148\u6309\u4E70\u4EF7\u8BA1` : net < 0 ? `${rows.length} \u7B14 \xB7 \u4E70 ${fmtMoney(buys, cur, dec)} \xB7 \u5356\u5F97\u6BD4\u4E70\u4EF7\u9AD8\uFF0C\u5012\u8D5A ${fmtMoney(-net, cur, dec)}` : `${rows.length} \u7B14 \xB7 \u4E70 ${fmtMoney(buys, cur, dec)} \xB7 \u9884\u8BA1\u80FD\u56DE ${fmtMoney(backs, cur, dec)} \xB7 \u5B9E\u9645 ${fmtMoney(net, cur, dec)}`
        })
      );
    }
    /** 「会出掉」的一行：左边名字，右边净额；第二行写买价、回收价和日期 */
    buildTempRow(r, cur, dec) {
      const e = r.entry;
      const cat = this.plugin.store.category(e.categoryId);
      const row = el("div", { cls: "lg-sub-item lg-temp-item" });
      row.appendChild(el("span", { cls: "lg-sub-emo", text: e.icon || cat?.icon || "\u{1F9FE}" }));
      const main2 = el("div", { cls: "lg-sub-main" });
      const l1 = el("div", { cls: "lg-sub-l1" });
      l1.appendChild(el("span", { cls: "lg-sub-name", text: e.note || cat?.name || "\u4E34\u65F6\u652F\u51FA" }));
      const amt = el("span", { cls: "lg-sub-amt" });
      amt.appendChild(
        el("b", { cls: r.net < 0 ? "is-plus" : "", text: r.net < 0 ? `+${fmtMoney(-r.net, cur, dec)}` : fmtMoney(r.net, cur, dec) })
      );
      amt.appendChild(el("i", { text: r.resale ? `/\u4E70 ${fmtMoney(r.amount, cur, dec)}` : "/\u4E70\u4EF7" }));
      l1.appendChild(amt);
      main2.appendChild(l1);
      const l2 = el("div", { cls: "lg-sub-l2" });
      l2.appendChild(el("span", { cls: "lg-sub-date", text: e.date.slice(5) }));
      l2.appendChild(
        el("span", {
          cls: "lg-sub-tip" + (r.resale ? "" : " is-stale"),
          text: r.resale ? `\u51FA\u6389\u80FD\u56DE ${fmtMoney(r.resale, cur, dec)}` : "\u8FD8\u6CA1\u586B\u56DE\u6536\u4EF7"
        })
      );
      main2.appendChild(l2);
      row.appendChild(main2);
      row.setAttribute(
        "title",
        `\u4E70 ${fmtMoney(r.amount, cur, dec)} \xB7 \u56DE\u6536 ${fmtMoney(r.resale, cur, dec)} \xB7 \u5B9E\u9645 ${fmtMoney(r.net, cur, dec)}
\u8FD9\u7B14\u5DF2\u7ECF\u6309\u51C0\u989D\u7B97\u8FDB\u5F53\u6708\u652F\u51FA\u4E86 \xB7 \u70B9\u4E00\u4E0B\u6539`
      );
      row.addClass("is-clickable");
      row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
      return row;
    }
    /** 充值那一半：每张卡还剩多少、什么时候过期 */
    renderCardBody(card, rows, cur, dec) {
      if (!rows.length) {
        card.appendChild(
          el("div", { cls: "lg-empty-desc", text: "\u4E70\u4E86\u50A8\u503C\u5361/\u793C\u54C1\u5361\uFF0C\u70B9\u53F3\u4E0A\u89D2 \uFF0B \u8BB0\u4E00\u5F20\uFF0C\u8FD9\u513F\u4F1A\u66FF\u4F60\u76EF\u7740\u4F59\u989D\u548C\u8FC7\u671F\u65E5" })
        );
        return;
      }
      const list = el("div", { cls: "lg-sub-items lg-card-items" });
      rows.forEach((r) => list.appendChild(this.buildCardRow(r, cur, dec)));
      card.appendChild(list);
      const usable = rows.filter((r) => !r.expired);
      const left = usable.reduce((s, r) => s + Math.max(0, r.remaining), 0);
      const soon = rows.filter((r) => r.soon).length;
      const foot = soon ? `${usable.length} \u5F20\u53EF\u7528 \xB7 \u4F59\u989D ${fmtMoney(left, cur, dec)} \xB7 ${soon} \u5F20 30 \u5929\u5185\u5230\u671F` : `${usable.length} \u5F20\u53EF\u7528 \xB7 \u4F59\u989D ${fmtMoney(left, cur, dec)}`;
      card.appendChild(el("div", { cls: "lg-sub-foot", text: foot }));
    }
    /** 一张卡：名称 + 余额，第二行是过期日，下面一条细进度条表示花掉多少 */
    buildCardRow(r, cur, dec) {
      const row = el("div", { cls: "lg-sub-item lg-card-item" + (r.expired ? " is-expired" : "") + (r.low ? " is-low" : "") });
      const main2 = el("div", { cls: "lg-sub-main" });
      const l1 = el("div", { cls: "lg-sub-l1" });
      l1.appendChild(el("span", { cls: "lg-sub-emo", text: r.card.icon || "\u{1F3AB}" }));
      l1.appendChild(el("span", { cls: "lg-sub-name", text: r.card.name }));
      const amt = el("span", { cls: "lg-sub-amt" + (r.expired ? " is-dead" : "") });
      amt.appendChild(el("b", { text: fmtMoney(Math.max(0, r.remaining), cur, dec) }));
      amt.appendChild(el("i", { text: "/" + fmtMoney(r.total, cur, dec) }));
      l1.appendChild(amt);
      main2.appendChild(l1);
      const l2 = el("div", { cls: "lg-sub-l2" });
      if (r.daysLeft === null) {
        l2.appendChild(el("span", { cls: "lg-sub-date", text: "\u4E0D\u8FC7\u671F" }));
      } else if (r.expired) {
        l2.appendChild(el("span", { cls: "lg-sub-tip is-over", text: `\u5DF2\u8FC7\u671F ${r.card.expiresAt}` }));
      } else {
        l2.appendChild(el("span", { cls: "lg-sub-date", text: r.card.expiresAt || "" }));
        l2.appendChild(
          el("span", { cls: `lg-sub-tip${r.soon ? " is-soon" : ""}`, text: r.daysLeft === 0 ? "\u4ECA\u5929\u5230\u671F" : `${r.daysLeft} \u5929` })
        );
      }
      if (r.usedCount) l2.appendChild(el("span", { cls: "lg-sub-used", text: `\u5DF2\u7528 ${r.usedCount} \u7B14` }));
      main2.appendChild(l2);
      if (r.total > 0) {
        const bar = el("div", { cls: "lg-card-bar" });
        const fill = el("i");
        fill.style.width = `${Math.round(r.ratio * 100)}%`;
        bar.appendChild(fill);
        main2.appendChild(bar);
      }
      row.appendChild(main2);
      row.setAttribute(
        "title",
        `\u672C\u91D1 ${fmtMoney(r.card.amount, cur, dec)}${r.card.bonus ? ` \uFF0B \u8D60\u91D1 ${fmtMoney(r.card.bonus, cur, dec)}` : ""} \xB7 \u5DF2\u7528 ${fmtMoney(r.consumed, cur, dec)}\uFF08${r.usedCount} \u7B14\uFF09${r.bonusUsed ? `\uFF0C\u5176\u4E2D\u8D60\u91D1 ${fmtMoney(r.bonusUsed, cur, dec)}` : ""}
\u4E70\u4E8E ${r.card.purchasedAt}${r.card.expiresAt ? ` \xB7 \u8FC7\u671F ${r.card.expiresAt}` : " \xB7 \u4E0D\u8FC7\u671F"}
\u70B9\u4E00\u4E0B\u770B\u8FD9\u5F20\u5361\u7684\u660E\u7EC6`
      );
      row.addClass("is-clickable");
      row.addEventListener("click", () => new CardDetailModal(this.app, this.plugin, r.card).open());
      return row;
    }
    /** 订阅清单里的一行：名字、价格、续订日。日期才是最要紧的那一栏 */
    buildSubRow(it, cur, dec) {
      const cat = this.plugin.store.category(it.entry.categoryId);
      const row = el("div", { cls: "lg-sub-item" + (it.stale ? " is-stale" : "") });
      row.appendChild(el("span", { cls: "lg-sub-emo", text: it.entry.icon || cat?.icon || "\u{1F501}" }));
      const main2 = el("div", { cls: "lg-sub-main" });
      const l1 = el("div", { cls: "lg-sub-l1" });
      l1.appendChild(el("span", { cls: "lg-sub-name", text: it.name }));
      const amt = el("span", { cls: "lg-sub-amt" });
      amt.appendChild(el("b", { text: fmtMoney(it.amount, cur, dec) }));
      amt.appendChild(el("i", { text: it.cycle === "year" ? "/\u5E74" : "/\u6708" }));
      l1.appendChild(amt);
      main2.appendChild(l1);
      const thisYear = todayISO().slice(0, 4);
      const short = (d) => d.startsWith(thisYear) ? d.slice(5) : d;
      const l2 = el("div", { cls: "lg-sub-l2" });
      let tip = "";
      let tipCls = "";
      if (it.stale) {
        l2.appendChild(el("span", { cls: "lg-sub-date", text: `\u4E0A\u6B21 ${short(it.lastDate)}` }));
        tip = "\u53EF\u80FD\u6CA1\u7EED\u4E86";
        tipCls = " is-stale";
      } else {
        l2.appendChild(el("span", { cls: "lg-sub-date", text: `${short(it.nextDate)} \u7EED` }));
        if (it.daysLeft < 0) {
          tip = `\u5DF2\u8FC7 ${-it.daysLeft} \u5929`;
          tipCls = " is-over";
        } else if (it.daysLeft === 0) {
          tip = "\u5C31\u662F\u4ECA\u5929";
          tipCls = " is-soon";
        } else if (it.daysLeft <= 7) {
          tip = `${it.daysLeft} \u5929\u540E`;
          tipCls = " is-soon";
        } else {
          tip = `${it.daysLeft} \u5929\u540E`;
        }
      }
      const renew = el("button", { cls: "lg-sub-act", attr: { type: "button" }, text: "\u7EED\u4E86" });
      renew.setAttribute("title", `\u6309\u4ECA\u5929\u7684\u65E5\u671F\u518D\u8BB0\u4E00\u7B14 ${fmtMoney(it.amount, cur, dec)}`);
      if (!it.stale && it.daysLeft <= 7) row.classList.add("is-due");
      renew.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const copy = this.plugin.store.duplicateEntry(it.entry.id, "today");
        if (copy) new Notice(`\u5DF2\u8BB0\u4E00\u7B14 \xB7 ${it.name} ${fmtMoney(it.amount, cur, dec)}`);
      });
      if (tip) l2.appendChild(el("span", { cls: "lg-sub-tip" + tipCls, text: tip }));
      if (it.periods > 1) {
        l2.appendChild(
          el("span", {
            cls: "lg-sub-years",
            attr: { title: `${it.firstDate.replace(/-/g, "/")} \u8D77 \xB7 \u5171\u8BB0 ${it.periods} \u671F` },
            text: it.cycle === "year" ? `\u5DF2\u7EED ${it.periods} \u5E74` : `\u5DF2\u8BB0 ${it.periods} \u671F`
          })
        );
      }
      l2.appendChild(renew);
      main2.appendChild(l2);
      row.appendChild(main2);
      row.setAttribute(
        "title",
        `${it.cycle === "year" ? "\u6BCF\u5E74" : "\u6BCF\u6708"} ${fmtMoney(it.amount, cur, dec)} \xB7 \u4E0A\u6B21 ${it.lastDate} \xB7 \u4E0B\u6B21 ${it.nextDate} \xB7 \u5171 ${it.periods} \u671F\uFF08${it.firstDate} \u8D77\uFF09
\u70B9\u4E00\u4E0B\u6539\u8FD9\u6761`
      );
      row.addEventListener("click", () => this.plugin.openEntry({ entry: it.entry }));
      return row;
    }
    /**
     * 年度目标：一段自由文本。
     * 不做成「数字目标 + 进度条」，因为真正想记下来的往往是「今年要存 3 万」
     * 「少点外卖」这种没法算成百分比的话。
     */
    buildGoalCard(year) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const goal = this.plugin.store.goal(year).trim();
      const open = () => new GoalModal(this.app, this.plugin, year, () => this.render()).open();
      const card = el("div", { cls: "lg-goal-card" + (goal ? "" : " is-empty") });
      card.setAttribute("title", goal ? "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6BB5\u5B57" : "\u70B9\u4E00\u4E0B\u5199\u4E0B\u4ECA\u5E74\u7684\u76EE\u6807");
      const head = el("div", { cls: "lg-goal-head" });
      const title = el("div", { cls: "lg-goal-title" });
      const label = cardLabel(this.plugin, "goal");
      title.appendChild(el("span", { cls: "lg-goal-ico", text: label.icon }));
      title.appendChild(el("span", { text: `${year} ${label.title}` }));
      title.appendChild(
        iconBtn(
          "pencil",
          "\u6539\u8FD9\u5F20\u5361\u7247\u7684\u6807\u9898\u548C\u56FE\u6807",
          () => new CardTitleModal(this.app, this.plugin, "goal", () => this.render(), { withYear: year }).open(),
          "lg-title-pencil"
        )
      );
      head.appendChild(title);
      card.appendChild(head);
      card.appendChild(
        goal ? el("div", { cls: "lg-goal-text", text: goal }) : el("div", {
          cls: "lg-goal-text is-placeholder",
          text: "\u5199\u4E00\u53E5\u4ECA\u5E74\u60F3\u5E72\u7684\u4E8B\u2014\u2014\u5B58\u4E0B 3 \u4E07\u3001\u5C11\u70B9\u5916\u5356\u3001\u628A\u76F8\u673A\u4E70\u4E86\uFF0C\u90FD\u884C"
        })
      );
      const ya = yearAgg(data2, year);
      const exp = ya.expense;
      const inc = ya.income;
      const net = inc - exp;
      const foot = el("div", { cls: "lg-goal-foot" });
      foot.appendChild(el("span", { text: `${year} \u5E74\u5DF2\u82B1 ` }));
      foot.appendChild(el("b", { cls: "is-expense", text: fmtMoney(exp, cur, dec) }));
      foot.appendChild(el("span", { text: " \xB7 \u5DF2\u5B58 " }));
      foot.appendChild(el("b", { cls: net >= 0 ? "is-income" : "is-expense", text: fmtMoney(net, cur, dec) }));
      card.appendChild(foot);
      card.addEventListener("click", (ev) => {
        if (ev.target.closest("button")) return;
        open();
      });
      return card;
    }
    /** 「大件」：从账本里的支出中挑出来的耐用品，这里只看每天摊多少钱 */
    buildWuCard() {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const rows = serviceRows(data2);
      const sum = serviceSummary(rows);
      const card = el("div", { cls: "lg-wu-card" });
      const head = el("div", { cls: "lg-wu-head" });
      const title = el("div", { cls: "lg-wu-title" });
      const label = cardLabel(this.plugin, "service");
      title.appendChild(el("span", { cls: "lg-wu-ico", text: label.icon }));
      title.appendChild(el("span", { text: label.title }));
      title.appendChild(
        iconBtn(
          "pencil",
          "\u6539\u8FD9\u5F20\u5361\u7247\u7684\u6807\u9898\u548C\u56FE\u6807",
          () => new CardTitleModal(this.app, this.plugin, "service", () => this.render()).open(),
          "lg-title-pencil"
        )
      );
      head.appendChild(title);
      const all = el("button", {
        cls: "lg-link-btn",
        attr: { type: "button" },
        text: sum.count ? `\u5168\u90E8 ${sum.count} \u4EF6 \u2192` : "\u7BA1\u7406 \u2192"
      });
      all.addEventListener("click", () => void this.plugin.activateView(VIEW_TYPE_SERVICE));
      head.appendChild(all);
      card.appendChild(head);
      if (!sum.ownedCount) {
        const empty = el("div", { cls: "lg-wu-empty" });
        empty.appendChild(
          el("span", {
            cls: "lg-wu-empty-text",
            text: sum.count ? "\u5168\u90FD\u7ED3\u675F\u4E86\uFF0C\u73B0\u5728\u6CA1\u4EBA\u5728\u5C97" : "\u628A\u4E00\u6B21\u4E70\u3001\u5929\u5929\u7528\u7684\u4E1C\u897F\u6536\u7F16\u8FDB\u6765\uFF0C\u770B\u5B83\u6BCF\u5929\u82B1\u4F60\u591A\u5C11\u94B1"
          })
        );
        const pick = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "\u6311\u51E0\u4E2A" });
        pick.addEventListener("click", () => new ServicePickerModal(this.app, this.plugin).open());
        empty.appendChild(pick);
        card.appendChild(empty);
        return card;
      }
      const active = rows.filter((r) => r.active).sort((a, b) => b.per - a.per);
      const body = el("div", { cls: "lg-wu-body" });
      const big = el("div", { cls: "lg-wu-big" });
      big.appendChild(el("div", { cls: "lg-wu-big-num", text: fmtMoney(sum.dailyTotal, cur, dec) }));
      big.appendChild(el("div", { cls: "lg-wu-big-unit", text: "\u6BCF\u5929\u5408\u8BA1" }));
      big.appendChild(el("div", { cls: "lg-wu-big-sub", text: `${sum.ownedCount} \u4EF6\u5728\u5F79 \xB7 \u6295\u5165 ${fmtMoney(sum.ownedTotal, cur, dec)}` }));
      body.appendChild(big);
      const list = el("div", { cls: "lg-wu-list" });
      active.slice(0, 3).forEach((r) => {
        const cat = this.plugin.store.category(r.entry.categoryId);
        const row = el("div", { cls: "lg-wu-row" });
        row.appendChild(el("span", { cls: "lg-wu-emo", text: r.entry.icon || cat?.icon || "\u{1F4E6}" }));
        row.appendChild(el("span", { cls: "lg-wu-row-name", text: r.entry.note || cat?.name || "\u672A\u547D\u540D" }));
        row.appendChild(el("span", { cls: "lg-wu-row-daily", text: fmtMoney(r.per, cur, dec) }));
        row.appendChild(el("span", { cls: "lg-wu-row-days", text: `${r.units} ${r.unitLabel}` }));
        row.setAttribute("title", "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6761\u652F\u51FA");
        row.addEventListener("click", () => this.plugin.openEntry({ entry: r.entry }));
        list.appendChild(row);
      });
      body.appendChild(list);
      card.appendChild(body);
      return card;
    }
    /**
     * 「糟糕的支出 / 好运多多」：记完账顺手打的一个记号。
     * 不分月份，全部历史一起看 —— 这两个卡片是用来「回头看」的，
     * 攒了多少坑、碰了多少运气，跨月才看得清。
     */
    buildFlagCard(mark) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const bad = mark === "bad";
      const rows = markedEntries(data2, mark);
      const total = rows.reduce((s, e) => s + e.amount, 0);
      const card = el("div", { cls: "lg-flag-card" + (bad ? " is-bad" : " is-lucky") });
      const head = el("div", { cls: "lg-flag-head" });
      const title = el("div", { cls: "lg-flag-title" });
      const label = cardLabel(this.plugin, bad ? "bad" : "lucky");
      title.appendChild(el("span", { cls: "lg-flag-ico", text: label.icon }));
      title.appendChild(el("span", { text: label.title }));
      title.appendChild(
        iconBtn(
          "pencil",
          "\u6539\u8FD9\u5F20\u5361\u7247\u7684\u6807\u9898\u548C\u56FE\u6807",
          () => new CardTitleModal(this.app, this.plugin, bad ? "bad" : "lucky", () => this.render()).open(),
          "lg-title-pencil"
        )
      );
      head.appendChild(title);
      head.appendChild(el("span", { cls: "lg-flag-count", text: rows.length ? `${rows.length} \u7B14` : "\u8FD8\u6CA1\u6709" }));
      card.appendChild(head);
      if (!rows.length) {
        card.appendChild(
          el("div", {
            cls: "lg-flag-empty",
            text: bad ? "\u8BB0\u8D26\u65F6\u52FE\u4E00\u4E0B\uFF0C\u8E29\u8FC7\u7684\u5751\u90FD\u8BB0\u5728\u8FD9\u513F" : "\u8BB0\u8D26\u65F6\u52FE\u4E00\u4E0B\uFF0C\u8FD0\u6C14\u90FD\u6512\u5728\u8FD9\u513F"
          })
        );
        return card;
      }
      const body = el("div", { cls: "lg-flag-body" });
      const big = el("div", { cls: "lg-flag-big" });
      big.appendChild(el("div", { cls: "lg-flag-num", text: fmtMoney(total, cur, dec) }));
      big.appendChild(el("div", { cls: "lg-flag-unit", text: bad ? "\u7D2F\u8BA1\u8E29\u5751" : "\u7D2F\u8BA1\u8FD0\u6C14" }));
      body.appendChild(big);
      const list = el("div", { cls: "lg-flag-list" });
      rows.slice(0, 3).forEach((e) => {
        const cat = this.plugin.store.category(e.categoryId);
        const row = el("div", { cls: "lg-flag-row" });
        row.appendChild(el("span", { cls: "lg-flag-emo", text: e.icon || cat?.icon || (bad ? "\u{1F4B8}" : "\u{1F340}") }));
        const name = el("span", { cls: "lg-flag-name" });
        name.appendChild(el("span", { cls: "lg-flag-note", text: e.note || cat?.name || "\u8BB0\u5F55" }));
        if (e.badReason) name.appendChild(el("span", { cls: "lg-flag-reason", text: e.badReason }));
        row.appendChild(name);
        row.appendChild(el("span", { cls: "lg-flag-amt", text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, cur, dec) }));
        row.setAttribute("title", [`\u6700\u8FD1\u7684\u4E00\u7B14\uFF1A${e.date}`, e.badReason ? `\u539F\u56E0\uFF1A${e.badReason}` : "", "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6761\uFF08\u53EF\u5728\u8FD9\u91CC\u53D6\u6D88\u8BB0\u53F7\uFF09"].filter(Boolean).join("\n"));
        row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
        list.appendChild(row);
      });
      body.appendChild(list);
      card.appendChild(body);
      return card;
    }
    /* ---------------- 日历 ---------------- */
    buildCalendar(agg, year, month) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const weekStart = data2.settings.weekStart;
      const today = todayISO();
      const wrap = el("div", { cls: "lg-main" });
      if (this.filterCategoryId) {
        const cat = this.plugin.store.category(this.filterCategoryId);
        if (!cat) this.filterCategoryId = null;
        else {
          const bar = el("div", { cls: "lg-filter-bar" });
          bar.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat.color } }));
          bar.appendChild(el("span", { text: `\u53EA\u663E\u793A\u300C${cat.name}\u300D` }));
          const clearBtn = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u6E05\u9664\u7B5B\u9009" });
          clearBtn.addEventListener("click", () => {
            this.filterCategoryId = null;
            this.render();
          });
          bar.appendChild(clearBtn);
          wrap.appendChild(bar);
        }
      }
      const head = el("div", { cls: "lg-week-head" });
      weekdayLabel(weekStart).forEach((label, i) => {
        const wd = (i + weekStart) % 7;
        head.appendChild(el("div", { cls: "lg-week-cell" + (wd === 0 || wd === 6 ? " is-weekend" : ""), text: label }));
      });
      wrap.appendChild(head);
      const grid = el("div", { cls: "lg-grid" });
      const cells = monthGrid(year, month, weekStart);
      const dailyBudget = agg.budget > 0 ? agg.budget / daysInMonth(year, month) : 0;
      const weekRange = currentWeekRange(weekStart);
      const byDay = dayItemsMap(data2);
      cells.forEach((cell) => {
        const cellEl = el("div", { cls: "lg-cell", attr: { "data-date": cell.date } });
        if (!cell.inMonth) cellEl.addClass("is-out");
        if (cell.date === today) cellEl.addClass("is-today");
        const wd = (/* @__PURE__ */ new Date(cell.date + "T00:00:00")).getDay();
        if (wd === 0 || wd === 6) cellEl.addClass("is-weekend");
        if (cell.date > today) cellEl.addClass("is-future");
        if (cell.date >= weekRange[0] && cell.date <= weekRange[1]) cellEl.addClass("is-current-week");
        let items = (byDay.get(cell.date) || []).slice();
        if (!data2.settings.showIncomeInCalendar) items = items.filter((it) => it.entry.kind === "expense");
        if (this.filterCategoryId) items = items.filter((it) => it.entry.categoryId === this.filterCategoryId);
        const headEl = el("div", { cls: "lg-cell-head" });
        headEl.appendChild(el("span", { cls: "lg-daynum", text: String(cell.day) }));
        const totalEl = el("span", { cls: "lg-daytotal" });
        const advancedTotal = items.reduce((s, it) => s + (it.advanced && it.entry.kind === "expense" ? it.amount : 0), 0);
        const pendingTotal = items.reduce((s, it) => s + (it.pending && it.entry.kind === "expense" ? it.amount : 0), 0);
        const total = items.reduce(
          (s, it) => s + (it.entry.kind === "expense" && !it.advanced && !it.pending ? it.amount : 0),
          0
        );
        const inc = items.reduce((s, it) => s + (it.entry.kind === "income" ? it.amount : 0), 0);
        const skipped = [];
        if (advancedTotal > 0) skipped.push(`\u5DF2\u62A5\u9500\u7684\u57AB\u4ED8 ${fmtMoney(advancedTotal, cur, dec)}`);
        if (pendingTotal > 0) skipped.push(`\u5F85\u62A5\u9500\u7684\u57AB\u4ED8 ${fmtMoney(pendingTotal, cur, dec)}`);
        if (skipped.length) totalEl.setAttribute("title", `\u4E0D\u542B${skipped.join("\u3001")}\uFF08\u51FA\u5DEE\u57AB\u4ED8\uFF0C\u62A5\u56DE\u6765\u624D\u7B97\uFF09`);
        if (total > 0) {
          totalEl.setText(fmtMoney(total, cur, dec));
          if (dailyBudget && total > dailyBudget && data2.settings.dailyBudgetHint) totalEl.addClass("is-over");
        } else if (inc > 0) {
          totalEl.setText("+" + fmtMoney(inc, cur, dec));
          totalEl.addClass("is-income");
        } else if (total < 0) {
          totalEl.setText("+" + fmtMoney(-total, cur, dec));
          totalEl.addClass("is-income");
        } else if (inc < 0) {
          totalEl.setText(fmtMoney(inc, cur, dec));
          totalEl.addClass("is-expense");
        } else if (pendingTotal > 0) {
          totalEl.setText(`\u5F85\u62A5 ${fmtMoney(pendingTotal, cur, dec)}`);
          totalEl.addClass("is-pending");
        }
        headEl.appendChild(totalEl);
        cellEl.appendChild(headEl);
        const itemsEl = el("div", { cls: "lg-cell-items" });
        items.forEach((it) => itemsEl.appendChild(this.buildChip(it, cur, dec)));
        cellEl.appendChild(itemsEl);
        const addBtn = el("button", { cls: "lg-cell-add", attr: { type: "button", title: "\u8BB0\u4E00\u7B14" }, text: "\uFF0B" });
        addBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.plugin.openEntry({ date: cell.date });
        });
        cellEl.appendChild(addBtn);
        cellEl.addEventListener("click", (ev) => {
          if (this.swallowClick) return;
          if (ev.target.closest(".lg-chip")) return;
          this.plugin.openEntry({ date: cell.date });
        });
        grid.appendChild(cellEl);
      });
      wrap.appendChild(grid);
      const foot = el("div", { cls: "lg-cal-foot" });
      foot.appendChild(el("span", { text: `\u70B9\u4EFB\u610F\u4E00\u5929\u8BB0\u4E00\u7B14 \xB7 \u62D6\u52A8\u8BB0\u5F55\u53EF\u4EE5\u6362\u65E5\u5B50 \xB7 \u2190 \u2192 \u5207\u6362\u6708\u4EFD` }));
      wrap.appendChild(foot);
      return wrap;
    }
    buildChip(item, cur, dec) {
      const e = item.entry;
      const cat = this.plugin.store.category(e.categoryId);
      const spread = !!e.spread;
      const chip = el("div", {
        cls: "lg-chip" + (e.kind === "income" ? " is-income" : "") + (spread ? " is-spread" : "") + (item.advanced ? " is-advanced" : item.pending ? " is-pending" : "") + (this.hitId === e.id ? " is-hit" : ""),
        attr: { "data-entry-id": e.id }
      });
      chip.style.setProperty("--chip", cat?.color || "#9AA0A6");
      const titleParts = [cat?.name, e.note, e.memo].filter(Boolean).join(" \xB7 ");
      const titleLines = [titleParts];
      if (spread) titleLines.push(`\u7B2C ${item.index}/${item.count} \u6B21 \xB7 \u6BCF\u6B21 ${fmtMoney(item.amount, cur, dec)}\uFF0C\u6574\u7B14 ${fmtMoney(e.amount, cur, dec)}`);
      if (item.items?.length) {
        const names = item.items.map((it) => `${it.note || "\u2014"} ${fmtMoney(it.amount, cur, dec)}`).join("\u3001");
        const netted = item.items.some((it) => it.amount < 0);
        titleLines.push(
          `\u{1F9FE} \u91CC\u9762 ${item.items.length} \u9879\uFF1A${names}\uFF08${netted ? "\u6709\u8FDB\u6709\u51FA\uFF0C\u6309\u51C0\u989D\u7B97" : "\u5408\u8BA1"} ${fmtMoney(item.amount, cur, dec)}\uFF09`
        );
      }
      if (e.temp) {
        titleLines.push(
          `\u{1F9FE} \u4F1A\u51FA\u6389\uFF1A\u4E70 ${fmtMoney(e.amount, cur, dec)} \u2212 \u56DE\u6536 ${fmtMoney(e.resale || 0, cur, dec)} \uFF1D \u5B9E\u9645 ${fmtMoney(item.amount, cur, dec)}`
        );
      }
      if (item.advanced) {
        titleLines.push(`\u{1F9F3} \u51FA\u5DEE\u57AB\u4ED8\uFF1A\u5DF2\u7ECF\u62A5\u9500\uFF0C\u4E0D\u8BA1\u5165\u4F60\u7684\u652F\u51FA\uFF08\u6838\u9500\u5728\u300C\u51FA\u5DEE\u300D\u9875\uFF09`);
      } else if (item.pending) {
        titleLines.push(`\u{1F9F3} \u51FA\u5DEE\u57AB\u4ED8\uFF1A\u8FD8\u6CA1\u62A5\u56DE\u6765\uFF0C\u5148\u4E0D\u8BA1\u5165\u652F\u51FA\uFF08\u62A5\u9500\u5230\u8D26\u540E\u5728\u300C\u51FA\u5DEE\u300D\u9875\u6838\u9500\uFF09`);
      }
      chip.setAttribute("title", titleLines.filter(Boolean).join("\n"));
      if (item.advanced) chip.appendChild(el("span", { cls: "lg-chip-adv", text: "\u5DF2\u62A5" }));
      else if (item.pending) chip.appendChild(el("span", { cls: "lg-chip-adv is-pending", text: "\u5F85\u62A5" }));
      else if (spread) chip.appendChild(el("span", { cls: "lg-chip-loop", text: "\u27F3" }));
      else if (e.temp) chip.appendChild(el("span", { cls: "lg-chip-loop", text: "\u21A9" }));
      else if (item.items?.length) chip.appendChild(el("span", { cls: "lg-chip-ico", text: "\u{1F9FE}" }));
      else if (e.icon) chip.appendChild(el("span", { cls: "lg-chip-ico", text: e.icon }));
      else chip.appendChild(el("span", { cls: "lg-chip-dot" }));
      chip.appendChild(el("span", { cls: "lg-chip-name", text: e.note || cat?.name || "\u8BB0\u5F55" }));
      if (e.memo) chip.appendChild(el("span", { cls: "lg-chip-memo", text: "\u270E" }));
      const amt = item.amount;
      chip.appendChild(
        el("span", {
          cls: "lg-chip-amt" + (amt < 0 ? " is-credit" : ""),
          text: (e.kind === "income" && amt > 0 ? "+" : "") + fmtMoney(amt, cur, dec)
        })
      );
      chip.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (this.swallowClick) return;
        this.plugin.openEntry({ entry: e });
      });
      if (!spread) chip.addEventListener("pointerdown", (ev) => this.startDrag(ev, e, chip));
      attachEntryMenu(this.plugin, chip, () => e);
      return chip;
    }
    /* ---------------- 拖着记录换日子 ---------------- */
    startDrag(ev, e, chip) {
      if (ev.button !== 0 || this.drag) return;
      this.drag = { id: e.id, date: e.date, el: chip, startX: ev.clientX, startY: ev.clientY, offX: 0, offY: 0, active: false };
      try {
        chip.setPointerCapture(ev.pointerId);
      } catch {
      }
      const move = (me) => this.onDragMove(me);
      const end = (ue) => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", end);
        document.removeEventListener("pointercancel", end);
        void ue;
        this.endDrag();
      };
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", end);
      document.addEventListener("pointercancel", end);
    }
    onDragMove(ev) {
      const d = this.drag;
      if (!d) return;
      if (!d.active) {
        if (Math.abs(ev.clientX - d.startX) < 5 && Math.abs(ev.clientY - d.startY) < 5) return;
        d.active = true;
        const rect = d.el.getBoundingClientRect();
        d.offX = d.startX - rect.left;
        d.offY = d.startY - rect.top;
        const ghost = d.el.cloneNode(true);
        ghost.addClass("lg-chip-ghost");
        ghost.style.width = `${rect.width}px`;
        document.body.appendChild(ghost);
        this.ghost = ghost;
        d.el.addClass("is-dragging");
        document.body.addClass("lg-dragging-chip");
      }
      if (this.ghost) {
        this.ghost.style.left = `${ev.clientX - d.offX}px`;
        this.ghost.style.top = `${ev.clientY - d.offY}px`;
      }
      this.markDrop(ev.clientX, ev.clientY);
      this.autoScroll(ev.clientY);
    }
    markDrop(x, y) {
      const d = this.drag;
      if (!d) return;
      const hit = document.elementFromPoint(x, y);
      const cell = hit?.closest(".lg-cell") || null;
      const next = cell && cell.dataset.date !== d.date ? cell : null;
      if (next === this.dropCell) return;
      this.dropCell?.removeClass("is-drop-target");
      this.dropCell = next;
      this.dropCell?.addClass("is-drop-target");
    }
    /** 日历装不下时（小窗口），拖到上下边缘自动滚 */
    autoScroll(clientY) {
      const box = this.contentEl.querySelector(".lg-main");
      if (!box) return;
      const r = box.getBoundingClientRect();
      const edge = 48;
      if (clientY < r.top + edge) box.scrollTop -= 12;
      else if (clientY > r.bottom - edge) box.scrollTop += 12;
    }
    endDrag() {
      const d = this.drag;
      this.drag = null;
      if (!d || !d.active) return;
      this.swallowClick = true;
      window.setTimeout(() => this.swallowClick = false, 150);
      const target = this.dropCell;
      this.dropCell = null;
      target?.removeClass("is-drop-target");
      this.ghost?.remove();
      this.ghost = null;
      d.el.removeClass("is-dragging");
      document.body.removeClass("lg-dragging-chip");
      if (!target) return;
      const date = target.dataset.date;
      if (!date || date === d.date) return;
      if (this.plugin.store.moveEntryToDate(d.id, date)) {
        new Notice(`\u632A\u5230 ${date.replace(/-/g, "/")} \u4E86`);
      }
    }
    /* ---------------- 右侧汇总 ---------------- */
    buildSide(agg) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const side = el("aside", { cls: "lg-side" });
      side.appendChild(this.buildRecurBoard());
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u672C\u6708\u6982\u89C8" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: monthLabel(agg.key) }));
      card.appendChild(head);
      const rows = el("div", { cls: "lg-stat-list" });
      const acct = tripAccounting(data2);
      const advancedHere = data2.entries.filter((e) => e.kind === "expense" && e.month === agg.key && acct.advanced.has(e.id)).reduce((s, e) => s + netOf(e), 0);
      const nettedHere = data2.entries.filter((e) => e.kind === "income" && e.month === agg.key && acct.incomeNet.has(e.id)).reduce((s, e) => s + (e.amount - acct.incomeNet.get(e.id)), 0);
      const expRow = statRow("\u652F\u51FA", fmtMoney(agg.expense, cur, dec), "is-expense");
      if (advancedHere > 0) expRow.setAttribute("title", `\u5DF2\u6263\u6389\u5DF2\u62A5\u9500\u7684\u51FA\u5DEE\u57AB\u4ED8 ${fmtMoney(advancedHere, cur, dec)}`);
      rows.appendChild(expRow);
      const pend = pendingReimb(data2, agg.key);
      if (pend.total > 0) {
        rows.appendChild(
          el("div", {
            cls: "lg-stat-sub",
            // 只含垫付：补贴本来就没发过，不算「少算了支出」。
            // 别和「出差」页那个「待报销」（应报 − 已到账，含补贴）混成一个数
            attr: {
              title: `\u8FD9\u51E0\u7B14\u6807\u4E86\u300C\u51FA\u5DEE\u5F85\u62A5\u9500\u300D\uFF0C\u5148\u6CA1\u7B97\u8FDB\u652F\u51FA\u3002\u8FD9\u4E2A\u6570\u53EA\u542B\u57AB\u4ED8 \u2014\u2014 \u8865\u8D34\u672C\u6765\u5C31\u8FD8\u6CA1\u53D1\uFF0C\u4E0D\u662F\u6F0F\u7B97\u3002\u62A5\u9500\u5230\u8D26\u540E\u6302\u8FDB\u62A5\u9500\u5355\u6838\u9500\uFF0C\u8FD9\u884C\u5C31\u6D88\u6389\u4E86`
            },
            text: `\u5176\u4E2D ${fmtMoney(pend.total, cur, dec)}\uFF08${pend.count}\u7B14\uFF09\u662F\u51FA\u5DEE\u57AB\u4ED8\uFF0C\u5F85\u62A5\u9500`
          })
        );
      }
      const incRow = statRow("\u6536\u5165", fmtMoney(agg.income, cur, dec), "is-income");
      if (nettedHere > 0) incRow.setAttribute("title", `\u5230\u8D26\u5168\u989D ${fmtMoney(agg.income + nettedHere, cur, dec)}\uFF0C\u5176\u4E2D ${fmtMoney(nettedHere, cur, dec)} \u662F\u57AB\u4ED8\u56DE\u6536\uFF0C\u51C0\u6536\u5165 ${fmtMoney(agg.income, cur, dec)}`);
      rows.appendChild(incRow);
      rows.appendChild(statRow("\u7ED3\u4F59", fmtMoney(agg.net, cur, dec), agg.net >= 0 ? "is-income" : "is-expense", true));
      card.appendChild(rows);
      const budgetBox = el("div", { cls: "lg-budget" });
      const budget = agg.budget;
      const budgetSkipped = this.plugin.store.data.budgetSkip?.[agg.key] === true;
      if (budgetSkipped) {
        const tip = el("div", { cls: "lg-budget-skip", attr: { title: "\u70B9\u4E00\u4E0B\u6539" } });
        tip.appendChild(el("div", { cls: "lg-budget-skip-t", text: "\u672C\u6708\u4E0D\u7B97\u9884\u7B97" }));
        tip.appendChild(el("div", { cls: "lg-budget-skip-s", text: "\u4E0D\u5224\u65AD\u8D85\u652F\uFF0C\u4E5F\u4E0D\u8FDB\u5E74\u5EA6\u5E74\u5EA6\u7ED3\u4F59" }));
        tip.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key).open());
        budgetBox.appendChild(tip);
      } else if (budget > 0) {
        const used = pct(agg.expense, budget);
        const over = agg.expense > budget;
        const top = el("div", { cls: "lg-budget-top" });
        const label = el("span", { cls: "lg-budget-label" });
        label.appendChild(el("span", { text: "\u9884\u7B97 " }));
        label.appendChild(el("b", { text: fmtMoney(budget, cur, dec) }));
        top.appendChild(label);
        top.appendChild(el("span", { cls: "lg-budget-pct" + (over ? " is-over" : ""), text: `${Math.round(agg.expense / budget * 100)}%` }));
        budgetBox.appendChild(top);
        const bar = el("div", { cls: "lg-bar" });
        const fill = el("i", { cls: over ? "is-over" : used > 80 ? "is-warn" : "" });
        fill.style.width = `${Math.min(100, used)}%`;
        bar.appendChild(fill);
        budgetBox.appendChild(bar);
        const remaining = budget - agg.expense;
        const foot = el("div", { cls: "lg-budget-foot" });
        foot.appendChild(
          el("span", {
            text: over ? `\u5DF2\u8D85\u652F ${fmtMoney(-remaining, cur, dec)}` : `\u8FD8\u53EF\u82B1 ${fmtMoney(remaining, cur, dec)}`
          })
        );
        budgetBox.appendChild(foot);
        const now = /* @__PURE__ */ new Date();
        const isCurrent = agg.key === todayISO().slice(0, 7);
        const left = isCurrent ? daysInMonth(agg.year, agg.month) - now.getDate() + 1 : 0;
        if (isCurrent && !over && left > 0) {
          budgetBox.appendChild(el("div", { cls: "lg-budget-hint", text: `\u5269 ${left} \u5929 \xB7 \u6BCF\u5929\u7EA6 ${fmtMoney(remaining / left, cur, dec)}` }));
        }
        if (isCurrent && over) {
          budgetBox.appendChild(el("div", { cls: "lg-budget-hint is-over", text: "\u8FD9\u4E2A\u6708\u8D85\u9884\u7B97\u4E86\uFF0C\u63A5\u4E0B\u6765\u7701\u7740\u70B9" }));
        }
        if (over) {
          const reason = this.plugin.store.budgetNoteOf(agg.key);
          if (reason) {
            const why = el("div", { cls: "lg-budget-why", attr: { title: "\u70B9\u4E00\u4E0B\u6539" } });
            why.appendChild(el("span", { cls: "lg-budget-why-k", text: "\u8D85\u652F\u539F\u56E0" }));
            why.appendChild(el("span", { cls: "lg-budget-why-v", text: reason }));
            why.addEventListener(
              "click",
              () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key, "note").open()
            );
            budgetBox.appendChild(why);
          } else {
            const why = el("button", { cls: "lg-btn lg-btn-link lg-budget-why-add", attr: { type: "button" }, text: "\uFF0B \u8BB0\u4E0B\u8D85\u652F\u539F\u56E0" });
            why.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key, "note").open());
            budgetBox.appendChild(why);
          }
        }
      } else {
        const setBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-block", attr: { type: "button" }, text: "\u8BBE\u7F6E\u672C\u6708\u9884\u7B97" });
        setBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key).open());
        budgetBox.appendChild(setBtn);
      }
      card.appendChild(budgetBox);
      const meta = el("div", { cls: "lg-meta" });
      const avg = agg.activeDays ? agg.expense / agg.activeDays : 0;
      meta.setText(`${agg.count} \u7B14 \xB7 \u8BB0\u8D26\u65E5\u5747 ${fmtMoney(avg, cur, dec)}`);
      card.appendChild(meta);
      side.appendChild(card);
      const catCard = el("div", { cls: "lg-card" });
      const catHead = el("div", { cls: "lg-card-head" });
      catHead.appendChild(el("h3", { text: "\u652F\u51FA\u5206\u7C7B" }));
      catHead.appendChild(el("span", { cls: "lg-card-sub", text: `${agg.byCategory.length} \u7C7B` }));
      catCard.appendChild(catHead);
      if (!agg.byCategory.length) {
        catCard.appendChild(el("div", { cls: "lg-empty-desc", text: "\u672C\u6708\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55" }));
      } else {
        const max = agg.byCategory[0].amount || 1;
        const list = el("div", { cls: "lg-cat-list" });
        agg.byCategory.slice(0, 8).forEach((item) => {
          const row = el("div", { cls: "lg-cat-row" + (this.filterCategoryId === item.id ? " is-active" : "") });
          row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": item.color } }));
          const main2 = el("div", { cls: "lg-cat-main" });
          const top = el("div", { cls: "lg-cat-top" });
          top.appendChild(el("span", { cls: "lg-cat-name", text: item.name }));
          top.appendChild(el("span", { cls: "lg-cat-amount", text: fmtMoney(item.amount, cur, dec) }));
          main2.appendChild(top);
          const bar = el("div", { cls: "lg-cat-bar" });
          const fill = el("i");
          fill.style.width = `${Math.max(2, item.amount / max * 100)}%`;
          fill.style.background = item.color;
          bar.appendChild(fill);
          main2.appendChild(bar);
          row.appendChild(main2);
          row.appendChild(el("span", { cls: "lg-cat-pct", text: `${Math.round(item.amount / (agg.expense || 1) * 100)}%` }));
          row.addEventListener("click", () => {
            this.filterCategoryId = this.filterCategoryId === item.id ? null : item.id;
            this.render();
          });
          list.appendChild(row);
        });
        catCard.appendChild(list);
      }
      side.appendChild(catCard);
      side.appendChild(this.buildTop5(agg));
      const incCard = el("div", { cls: "lg-card" });
      const incHead = el("div", { cls: "lg-card-head" });
      incHead.appendChild(el("h3", { text: "\u672C\u6708\u6536\u5165" }));
      incHead.appendChild(
        iconBtn("plus", "\u8BB0\u4E00\u7B14\u6536\u5165", () => this.plugin.openEntry({ kind: "income", date: agg.key }), "lg-icon-btn lg-icon-btn-sm")
      );
      incCard.appendChild(incHead);
      const incomes = data2.entries.filter((e) => e.month === agg.key && e.kind === "income").sort((a, b) => b.amount - a.amount);
      if (!incomes.length) {
        incCard.appendChild(el("div", { cls: "lg-empty-desc", text: "\u8FD8\u6CA1\u6709\u8BB0\u5F55\u6536\u5165\uFF0C\u70B9\u53F3\u4E0A\u89D2 \uFF0B \u6DFB\u52A0" }));
      } else {
        const list = el("div", { cls: "lg-inc-list" });
        const tripByIncome = /* @__PURE__ */ new Map();
        for (const r of tripRows(data2)) for (const e of r.incomes) tripByIncome.set(e.id, r);
        incomes.forEach((e) => {
          const cat = this.plugin.store.category(e.categoryId);
          const row = el("div", {
            cls: "lg-inc-row" + (this.hitId === e.id ? " is-hit" : ""),
            attr: { "data-entry-id": e.id }
          });
          row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat?.color || "#3FA37A" } }));
          const nameBox = el("span", { cls: "lg-inc-namebox" });
          nameBox.appendChild(el("span", { cls: "lg-inc-name", text: (e.icon ? e.icon + " " : "") + (e.note || cat?.name || "\u6536\u5165") }));
          const net = acct.incomeNet.get(e.id);
          const trip = tripByIncome.get(e.id);
          if (net !== void 0) {
            const back = Math.round((e.amount - net) * 100) / 100;
            nameBox.appendChild(
              el("span", {
                cls: "lg-inc-trip",
                attr: { title: `\u300C${trip?.trip.name || "\u51FA\u5DEE"}\u300D\u5230\u8D26 ${fmtMoney(e.amount, cur, dec)}\uFF0C\u5176\u4E2D ${fmtMoney(back, cur, dec)} \u662F\u57AB\u4ED8\u56DE\u6536\uFF0C\u51C0\u6536\u5165 ${fmtMoney(net, cur, dec)}` },
                text: `\u{1F9F3} \u57AB\u4ED8\u56DE\u6536 ${fmtMoney(back, cur, dec)} \xB7 \u51C0 ${fmtMoney(net, cur, dec)}`
              })
            );
          }
          row.appendChild(nameBox);
          row.appendChild(el("span", { cls: "lg-inc-amt", text: "+" + fmtMoney(e.amount, cur, dec) }));
          row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
          list.appendChild(row);
        });
        incCard.appendChild(list);
      }
      side.appendChild(incCard);
      return side;
    }
    /** 本月最贵的 5 笔 —— 这个月钱都砸哪儿了 */
    buildTop5(agg) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u652F\u51FA\u6392\u540D\u524D 5" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: agg.expenseCount ? `${agg.expenseCount} \u7B14\u91CC\u6700\u8D35\u7684` : monthLabel(agg.key) }));
      card.appendChild(head);
      const top = entryShares(data2).filter((s) => s.month === agg.key && s.entry.kind === "expense").sort((a, b) => b.amount - a.amount).slice(0, 5);
      if (!top.length) {
        card.appendChild(el("div", { cls: "lg-empty-desc", text: "\u672C\u6708\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55" }));
        return card;
      }
      const max = top[0].amount || 1;
      const list = el("div", { cls: "lg-top5" });
      top.forEach((sh, i) => {
        const e = sh.entry;
        const cat = this.plugin.store.category(e.categoryId);
        const color = cat?.color || "#9AA0A6";
        const row = el("div", { cls: "lg-top5-row" });
        row.style.setProperty("--cat", color);
        const fill = el("i", { cls: "lg-top5-fill" });
        fill.style.width = `${Math.max(4, sh.amount / max * 100)}%`;
        row.appendChild(fill);
        row.appendChild(el("span", { cls: "lg-top5-rank", text: String(i + 1) }));
        row.appendChild(el("span", { cls: "lg-top5-name", text: (e.icon ? e.icon + " " : "") + (e.note || cat?.name || "\u8BB0\u5F55") }));
        row.appendChild(el("span", { cls: "lg-top5-amt", text: fmtMoney(sh.amount, cur, dec) }));
        row.appendChild(
          el("span", {
            cls: "lg-top5-sub",
            text: e.spread ? `${cat?.name || "\u672A\u5206\u7C7B"} \xB7 \u5206 ${e.spread.count} \u6B21` : `${cat?.name || "\u672A\u5206\u7C7B"} \xB7 ${e.precision === "day" ? e.date.slice(5).replace("-", "/") : "\u6574\u6708"}`
          })
        );
        row.setAttribute("title", e.spread ? `\u6574\u7B14 ${fmtMoney(e.amount, cur, dec)}\uFF0C\u672C\u6708\u644A\u5230 ${fmtMoney(sh.amount, cur, dec)}` : "\u70B9\u4E00\u4E0B\u6539\u8FD9\u7B14");
        row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
        list.appendChild(row);
      });
      card.appendChild(list);
      return card;
    }
  };
  function statRow(label, value, cls, strong = false) {
    const row = el("div", { cls: "lg-stat-row" + (strong ? " is-strong" : "") });
    row.appendChild(el("span", { cls: "lg-stat-label", text: label }));
    row.appendChild(el("span", { cls: `lg-stat-value ${cls}`, text: value }));
    return row;
  }
  function currentWeekRange(weekStart) {
    const today = /* @__PURE__ */ new Date(todayISO() + "T00:00:00");
    const offset = (today.getDay() - weekStart + 7) % 7;
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return [todayISO(start), todayISO(end)];
  }

  // src/ui/year-view.ts
  var YearView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
    }
    getViewType() {
      return VIEW_TYPE_YEAR;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C \xB7 \u5E74";
    }
    getIcon() {
      return "calendar-range";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const year = this.plugin.ui.year;
      const agg = yearAgg(data2, year);
      const prev = yearAgg(data2, year - 1);
      const pool = budgetPool(data2, year);
      const poolRows = new Map(pool.rows.map((r) => [r.key, r]));
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "year", {
          title: `${year}\u5E74`,
          onPrev: () => this.setYear(year - 1),
          onNext: () => this.setYear(year + 1),
          onToday: () => this.setYear((/* @__PURE__ */ new Date()).getFullYear()),
          onAdd: () => this.plugin.openEntry({ date: todayISO() }),
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      const kpis = el("div", { cls: "lg-kpi-row" + (pool.setCount ? " lg-kpi-row-5" : "") });
      const monthsWithData = agg.months.filter((m) => m.count > 0).length;
      kpis.appendChild(
        kpiCard("\u5E74\u5EA6\u652F\u51FA", fmtMoney(agg.expense, cur, dec), this.deltaText(agg.expense, prev.expense, cur, dec), "is-expense")
      );
      kpis.appendChild(kpiCard("\u5E74\u5EA6\u6536\u5165", fmtMoney(agg.income, cur, dec), this.deltaText(agg.income, prev.income, cur, dec), "is-income"));
      kpis.appendChild(kpiCard("\u5E74\u5EA6\u7ED3\u4F59", fmtMoney(agg.net, cur, dec), agg.income ? `\u50A8\u84C4\u7387 ${Math.round(agg.net / agg.income * 100)}%` : "", agg.net >= 0 ? "is-income" : "is-expense"));
      kpis.appendChild(kpiCard("\u6708\u5747\u652F\u51FA", fmtMoney(monthsWithData ? agg.expense / monthsWithData : 0, cur, dec), `${monthsWithData} \u4E2A\u6708\u6709\u8BB0\u5F55`));
      if (pool.setCount) {
        kpis.appendChild(
          kpiCard(
            "\u9884\u7B97\u6C60",
            fmtMoney(pool.balance, cur, dec),
            // 五张卡并排时这里最容易被截，省/超给整数就够看了
            `${pool.setCount} \u4E2A\u6708 \xB7 \u7701 ${fmtMoney(Math.round(pool.saved), cur, dec)} \u62B5 ${fmtMoney(Math.round(pool.over), cur, dec)}`,
            pool.balance >= 0 ? "is-income" : "is-expense",
            // 兼职收入塞不进这行小字，挂在 tooltip 上：想知道这个正数是怎么来的，鼠标停一下就看见。
            // 挨着把「抵消前」也写出来 —— 卡片上是抵消后的数，两个数一起看才知道外快补了多少
            pool.extra > 0 ? `\u9884\u7B97 ${fmtMoney(pool.budget, cur, dec)} \u2212 \u652F\u51FA ${fmtMoney(pool.expense, cur, dec)} = ${pool.grossBalance >= 0 ? "\u6512\u4E0B" : "\u591A\u82B1"} ${fmtMoney(Math.abs(pool.grossBalance), cur, dec)}\uFF1B\u517C\u804C ${fmtMoney(pool.extra, cur, dec)} \u8865\u8FDB\u6765 \u2192 ${pool.balance >= 0 ? "\u6512\u4E0B" : "\u591A\u82B1"} ${fmtMoney(Math.abs(pool.balance), cur, dec)}` : ""
          )
        );
      }
      page.appendChild(kpis);
      const banner = buildPoolBanner(pool, cur, dec, () => new BudgetTableModal(this.app, this.plugin, year).open());
      if (banner) page.appendChild(banner);
      const gridCard = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u6708\u5EA6\u660E\u7EC6" }));
      const pendingCount = pool.rows.filter((r) => r.future && !r.skip && r.budget > 0).length;
      const budgetBits = [];
      if (pool.setCount) budgetBits.push(`\u5DF2\u8FC7 ${pool.setCount} \u4E2A\u6708 \xB7 \u9884\u7B97 ${fmtMoney(pool.budget, cur, dec)}`);
      if (pendingCount) budgetBits.push(`${pendingCount} \u4E2A\u6708\u672A\u5230`);
      if (pool.skipped) budgetBits.push(`${pool.skipped} \u4E2A\u6708\u4E0D\u7B97`);
      const budgetNote = budgetBits.join(" \xB7 ");
      const tools = el("div", { cls: "lg-bgt-tools" });
      tools.appendChild(el("span", { cls: "lg-card-sub", text: [budgetNote, "\u70B9\u6708\u4EFD\u8FDB\u5165\u6708\u5386"].filter(Boolean).join(" \xB7 ") }));
      const editBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-bgt-open", attr: { type: "button" }, text: "\u6539\u9884\u7B97" });
      editBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, year).open());
      tools.appendChild(editBtn);
      head.appendChild(tools);
      gridCard.appendChild(head);
      const grid = el("div", { cls: "lg-month-grid" });
      const scale = Math.max(1, ...agg.months.map((m) => Math.max(m.expense, m.budget)));
      agg.months.forEach((m) => grid.appendChild(this.buildMonthCard(m, poolRows.get(m.key), scale, cur, dec)));
      gridCard.appendChild(grid);
      page.appendChild(gridCard);
      page.appendChild(this.buildYearCategories(agg, cur, dec));
      c.appendChild(page);
      restoreScroll();
    }
    setYear(year) {
      this.plugin.ui.year = year;
      this.render();
    }
    deltaText(current2, prev, cur, dec) {
      if (!prev) return "";
      const diff = current2 - prev;
      if (Math.abs(diff) < 1) return "\u4E0E\u53BB\u5E74\u6301\u5E73";
      const p = Math.round(Math.abs(diff) / prev * 100);
      const head = `\u8F83\u53BB\u5E74${diff > 0 ? "\u591A" : "\u5C11"} ${fmtMoney(Math.abs(diff), cur, dec)}`;
      return p > 999 ? head : `${head}\uFF08${p}%\uFF09`;
    }
    buildMonthCard(m, row, scale, cur, dec) {
      const isCurrent = m.key === todayISO().slice(0, 7);
      const card = el("div", { cls: "lg-month-card" + (isCurrent ? " is-current" : "") + (m.count ? "" : " is-empty") });
      const top = el("div", { cls: "lg-month-top" });
      top.appendChild(el("span", { cls: "lg-month-name", text: `${m.month + 1}\u6708` }));
      const extra = row?.extra || 0;
      if (row?.skip) top.appendChild(el("span", { cls: "lg-badge is-skip", text: "\u4E0D\u7B97" }));
      else if (m.budget > 0 && m.expense > m.budget) top.appendChild(el("span", { cls: "lg-badge is-over", text: "\u8D85\u9884\u7B97" }));
      else if (m.expenseCount) top.appendChild(el("span", { cls: "lg-month-count", text: `${m.expenseCount} \u7B14` }));
      card.appendChild(top);
      const amount = el("div", { cls: "lg-month-amount" });
      amount.appendChild(el("span", { cls: "lg-month-exp", text: fmtMoney(m.expense, cur, dec) }));
      card.appendChild(amount);
      const bud = el("div", { cls: "lg-month-budget" });
      if (m.budget > 0) {
        const over = m.expense > m.budget;
        const diff = m.budget - m.expense;
        bud.appendChild(el("span", { cls: "lg-month-budget-label", text: `\u9884\u7B97 ${fmtMoney(m.budget, cur, dec)}` }));
        if (extra > 0 && !row?.skip) {
          const tag = el("span", { cls: "lg-month-extra", text: `+\u517C\u804C ${fmtMoney(extra, cur, dec)}` });
          tag.setAttribute(
            "title",
            `\u8FD9\u4E2A\u6708\u8D85\u4E86\u4E5F\u8865\u5F97\u56DE\u6765\uFF1A\u9884\u7B97 ${fmtMoney(m.budget, cur, dec)} \u2212 \u652F\u51FA ${fmtMoney(m.expense, cur, dec)} \uFF0B \u517C\u804C ${fmtMoney(extra, cur, dec)}`
          );
          bud.appendChild(tag);
        }
        const right = el("span", { cls: "lg-month-budget-right" });
        if (row?.skip) {
          right.appendChild(el("span", { cls: "lg-month-diff", text: "\u4E0D\u8BA1\u5165" }));
        } else if (row?.future && !m.count) {
          right.appendChild(el("span", { cls: "lg-month-diff", text: "\u672A\u5230" }));
        } else {
          right.appendChild(el("span", { cls: "lg-month-diff " + (over ? "is-over" : "is-saved"), text: over ? `\u8D85 ${fmtMoney(-diff, cur, dec)}` : `\u7701 ${fmtMoney(diff, cur, dec)}` }));
          right.appendChild(el("span", { cls: "lg-month-budget-pct" + (over ? " is-over" : ""), text: `${Math.round(m.expense / m.budget * 100)}%` }));
        }
        bud.appendChild(right);
      } else {
        bud.appendChild(el("span", { cls: "lg-month-budget-label is-none", text: "\u672A\u8BBE\u9884\u7B97" }));
      }
      card.appendChild(bud);
      if (row?.over && row.note) {
        card.appendChild(el("div", { cls: "lg-month-why", attr: { title: row.note }, text: row.note }));
      }
      const sub = el("div", { cls: "lg-month-sub" });
      sub.appendChild(el("span", { text: `\u6536\u5165 ${fmtMoney(m.income, cur, dec)}` }));
      sub.appendChild(el("span", { cls: m.net >= 0 ? "is-income" : "is-expense", text: `\u7ED3\u4F59 ${fmtMoney(m.net, cur, dec)}` }));
      card.appendChild(sub);
      const bar = el("div", { cls: "lg-month-bar" });
      const fill = el("i");
      fill.style.width = `${Math.max(m.expense ? 3 : 0, m.expense / scale * 100)}%`;
      bar.appendChild(fill);
      if (m.budget > 0) {
        const mark = el("span", { cls: "lg-month-mark" });
        mark.style.left = `${Math.min(100, m.budget / scale * 100)}%`;
        bar.appendChild(mark);
      }
      card.appendChild(bar);
      card.addEventListener("click", () => {
        this.plugin.ui.month = m.key;
        void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH);
      });
      return card;
    }
    buildYearCategories(agg, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: `${agg.year} \u5E74\u652F\u51FA\u5206\u7C7B` }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: `${agg.byCategory.length} \u7C7B \xB7 \u5171 ${agg.count} \u7B14` }));
      card.appendChild(head);
      if (!agg.byCategory.length) {
        card.appendChild(el("div", { cls: "lg-empty-desc", text: "\u8FD9\u4E00\u5E74\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55" }));
        return card;
      }
      const wrap = el("div", { cls: "lg-rank" });
      const max = agg.byCategory[0].amount || 1;
      agg.byCategory.slice(0, 12).forEach((item, idx) => {
        const row = el("div", { cls: "lg-rank-row" });
        row.appendChild(el("span", { cls: "lg-rank-idx", text: String(idx + 1) }));
        row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": item.color } }));
        row.appendChild(el("span", { cls: "lg-rank-name", text: item.name }));
        const bar = el("div", { cls: "lg-rank-bar" });
        const fill = el("i");
        fill.style.width = `${Math.max(2, item.amount / max * 100)}%`;
        fill.style.background = item.color;
        bar.appendChild(fill);
        row.appendChild(bar);
        row.appendChild(el("span", { cls: "lg-rank-amount", text: fmtMoney(item.amount, cur, dec) }));
        row.appendChild(el("span", { cls: "lg-rank-pct", text: `${Math.round(item.amount / (agg.expense || 1) * 100)}%` }));
        wrap.appendChild(row);
      });
      card.appendChild(wrap);
      return card;
    }
  };
  function kpiCard(label, value, sub, cls = "", title = "") {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    if (title) card.setAttribute("title", title);
    return card;
  }

  // src/ui/saving-chart.ts
  function buildSavingTrend(points, cur, dec) {
    const wrap = el("div", { cls: "lg-sav-wrap" });
    const chart = el("div", { cls: "lg-sav-chart" });
    const labels = el("div", { cls: "lg-sav-labels" });
    const max = Math.max(1, ...points.map((p) => Math.max(0, p.total)));
    points.forEach((p) => {
      const col = el("div", { cls: "lg-sav-col" });
      col.appendChild(el("div", { cls: "lg-sav-tip", text: p.total > 0 ? fmtCompact(p.total) : "\u2014" }));
      const bar = el("div", { cls: "lg-sav-bar" });
      bar.style.height = p.total > 0 ? `calc((100% - 14px) * ${Math.max(0.02, Math.min(1, p.total / max))})` : "1px";
      const investShare = p.total > 0 ? Math.max(0, Math.min(1, p.invest / p.total)) : 0;
      const cash = el("div", { cls: "lg-sav-seg is-cash" });
      cash.style.flex = `${Math.max(investShare > 0 ? 1e-4 : 1, 1 - investShare)} 1 0`;
      bar.appendChild(cash);
      if (investShare > 0) {
        const inv = el("div", { cls: "lg-sav-seg is-invest" });
        inv.style.flex = `${investShare} 1 0`;
        bar.appendChild(inv);
      }
      const diff = p.delta === void 0 ? "" : `
\u8F83\u4E0A\u6B21 ${p.delta >= 0 ? "+" : ""}${fmtMoney(p.delta, cur, dec)}`;
      col.setAttribute(
        "title",
        `${p.date} \xB7 \u603B\u50A8\u84C4 ${fmtMoney(p.total, cur, dec)}
\u73B0\u91D1 ${fmtMoney(p.cash, cur, dec)} + \u6295\u8D44 ${fmtMoney(p.invest, cur, dec)}${diff}`
      );
      col.appendChild(bar);
      chart.appendChild(col);
      const label = el("div", { cls: "lg-sav-label", text: monthTick(p) });
      if (p.month.endsWith("-01")) label.addClass("is-year");
      labels.appendChild(label);
    });
    wrap.appendChild(chart);
    wrap.appendChild(labels);
    return wrap;
  }
  function monthTick(p) {
    const month = Number(p.month.slice(5));
    return month === 1 ? `${p.month.slice(2, 4)}/1` : `${month}\u6708`;
  }
  function buildInvestPL(points, cur, dec) {
    const wrap = el("div", { cls: "lg-pl-wrap" });
    const rows = points.filter((p) => p.investDelta !== void 0);
    if (!rows.length) {
      wrap.appendChild(
        el("div", { cls: "lg-empty-desc", text: "\u81F3\u5C11\u8981\u8BB0\u4E24\u6B21\u624D\u6709\u6DA8\u8DCC\u53EF\u770B \u2014\u2014 \u6DA8\u8DCC\u662F\u8FD9\u4E00\u6B21\u548C\u4E0A\u4E00\u6B21\u4E4B\u95F4\u5DEE\u51FA\u6765\u7684\u3002" })
      );
      return wrap;
    }
    const chart = el("div", { cls: "lg-pl-chart" });
    const labels = el("div", { cls: "lg-pl-labels" });
    const max = Math.max(1, ...rows.map((p) => Math.abs(p.investDelta || 0)));
    rows.forEach((p) => {
      const v = p.investDelta || 0;
      const col = el("div", { cls: "lg-pl-col" });
      if (v !== 0) {
        const bar = el("div", { cls: `lg-pl-bar ${v > 0 ? "is-gain" : "is-loss"}` });
        bar.style.height = `${Math.max(1.5, Math.abs(v) / max * 50)}%`;
        if (v > 0) bar.style.bottom = "50%";
        else bar.style.top = "50%";
        col.appendChild(bar);
      } else {
        col.appendChild(el("div", { cls: "lg-pl-zero" }));
      }
      const gap = p.gap > 1 ? `\uFF08\u9694\u4E86 ${p.gap} \u4E2A\u6708\uFF09` : "";
      col.setAttribute("title", `${p.date}${gap}
\u6295\u8D44${v >= 0 ? "\u6DA8" : "\u8DCC"} ${fmtMoney(Math.abs(v), cur, dec)}${p.investIn ? `
\u5176\u4E2D\u65B0\u6295\u8FDB\u53BB ${fmtMoney(p.investIn, cur, dec)}\uFF08\u5DF2\u6263\u6389\uFF09` : ""}`);
      chart.appendChild(col);
      labels.appendChild(el("div", { cls: "lg-pl-label", text: monthTick(p) }));
    });
    wrap.appendChild(chart);
    wrap.appendChild(labels);
    return wrap;
  }

  // src/ui/stats-view.ts
  var StatsView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
    }
    getViewType() {
      return VIEW_TYPE_STATS;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C \xB7 \u7EDF\u8BA1";
    }
    getIcon() {
      return "pie-chart";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const all = allTimeAgg(data2);
      const series = yearlySeries(data2);
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "stats", {
          title: all.years.length ? `${all.years[0]}\u2013${all.years[all.years.length - 1]} \u5168\u90E8` : "\u8FD8\u6CA1\u6709\u6570\u636E",
          onAdd: () => this.plugin.openEntry({ date: todayISO() }),
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      if (!data2.entries.length) {
        const box = el("div", { cls: "lg-empty" });
        box.appendChild(el("div", { cls: "lg-empty-icon", text: "\u{1F4C8}" }));
        box.appendChild(el("div", { cls: "lg-empty-title", text: "\u8FD8\u6CA1\u6709\u8BB0\u5F55" }));
        box.appendChild(el("div", { cls: "lg-empty-desc", text: "\u8BB0\u51E0\u7B14\u4E4B\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u5E74\u5EA6\u5BF9\u6BD4\u3001\u5206\u7C7B\u8D8B\u52BF\u548C\u5B63\u8282\u6027\u3002" }));
        page.appendChild(box);
        page.appendChild(this.buildSavingCard(cur, dec));
        c.appendChild(page);
        restoreScroll();
        return;
      }
      page.appendChild(this.buildKpis(all, cur, dec));
      page.appendChild(this.buildSavingCard(cur, dec));
      page.appendChild(this.buildYearChart(series, cur, dec));
      page.appendChild(this.buildYearTable(series, cur, dec));
      page.appendChild(this.buildCategoryTrend(cur, dec));
      page.appendChild(this.buildSeasonality(cur, dec));
      page.appendChild(this.buildHighlights(cur, dec));
      c.appendChild(page);
      restoreScroll();
    }
    /* ---------------- 全期概览 ---------------- */
    buildKpis(all, cur, dec) {
      const row = el("div", { cls: "lg-kpi-row lg-kpi-row-5" });
      const pend = pendingReimb(this.plugin.store.data);
      row.appendChild(
        kpi(
          "\u603B\u652F\u51FA",
          fmtMoney(all.expense, cur, dec),
          "is-expense",
          pend.total > 0 ? `${all.expenseCount} \u7B14 \xB7 \u53E6\u6709 ${fmtMoney(pend.total, cur, dec)} \u5F85\u62A5\u9500` : `${all.expenseCount} \u7B14`
        )
      );
      row.appendChild(kpi("\u603B\u6536\u5165", fmtMoney(all.income, cur, dec), "is-income", `${all.incomeCount} \u7B14`));
      row.appendChild(
        kpi("\u51C0\u7ED3\u4F59", fmtMoney(all.net, cur, dec), all.net >= 0 ? "is-income" : "is-expense", all.income ? `\u50A8\u84C4\u7387 ${Math.round(all.net / all.income * 100)}%` : "")
      );
      row.appendChild(kpi("\u5E74\u5747\u652F\u51FA", fmtMoney(all.avgYearExpense, cur, dec), "", `\u6309 ${all.years.length} \u4E2A\u6709\u8BB0\u5F55\u7684\u5E74\u4EFD`));
      row.appendChild(
        kpi("\u8BB0\u8D26\u8DE8\u5EA6", `${all.yearSpan} \u5E74`, "", `${all.monthSpan} \u4E2A\u6708 \xB7 ${all.activeDays} \u5929\u6709\u652F\u51FA`)
      );
      return row;
    }
    /* ---------------- 总储蓄（每月一次的余额快照） ---------------- */
    /**
     * 汇总页里放一条储蓄曲线。
     *
     * 为什么放在这里：支出收入是「流水」，储蓄是「存量」—— 看完成绩单该看一眼家底。
     * 数据来自「储蓄」页的快照，这边只读，要改去那边。
     */
    buildSavingCard(cur, dec) {
      const s = savingSummary(this.plugin.store.data);
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u603B\u50A8\u84C4" }));
      const go = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u53BB\u50A8\u84C4\u9875 \u2192" });
      go.addEventListener("click", () => void this.plugin.switchView(this.leaf, VIEW_TYPE_SAVING));
      head.appendChild(go);
      card.appendChild(head);
      if (!s.latest) {
        card.appendChild(
          el("div", {
            cls: "lg-empty-desc",
            text: "\u8FD8\u6CA1\u8BB0\u8FC7\u3002\u50A8\u84C4\u4E0D\u9760\u4E00\u7B14\u4E00\u7B14\u6512\u6D41\u6C34\uFF0C\u4E00\u4E2A\u6708\u6284\u4E00\u6B21\u4F59\u989D\u5C31\u591F\u4E86 \u2014\u2014 \u6512\u4E0B\u591A\u5C11\u3001\u6295\u8D44\u6DA8\u8DCC\u591A\u5C11\uFF0C\u4E24\u6B21\u4E4B\u95F4\u5DEE\u51FA\u6765\u3002"
          })
        );
        return card;
      }
      const grid = el("div", { cls: "lg-stat-grid" });
      grid.appendChild(this.statTile("\u6700\u65B0\u4E00\u6B21", fmtMoney(s.total, cur, dec), `${s.latest.date} \xB7 \u542B\u6295\u8D44 ${fmtMoney(s.invest, cur, dec)}`));
      grid.appendChild(
        this.statTile(
          "\u8F83\u4E0A\u6B21",
          s.delta === void 0 ? "\u2014" : `${s.delta >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(s.delta), cur, dec)}`,
          s.delta === void 0 ? "\u53EA\u6709\u4E00\u6B21\u5FEB\u7167" : `\u8DDD\u4E0A\u6B21 ${s.latest.gap} \u4E2A\u6708`
        )
      );
      grid.appendChild(
        this.statTile(
          "\u6295\u8D44\u6DA8\u8DCC",
          s.investDelta === void 0 ? "\u2014" : `${s.investDelta >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(s.investDelta), cur, dec)}`,
          s.points.length > 1 ? `\u7D2F\u8BA1 ${s.pl >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(s.pl), cur, dec)}` : "\u8BB0\u7B2C\u4E8C\u6B21\u624D\u6709\u5F97\u770B"
        )
      );
      grid.appendChild(this.statTile("\u5728\u6295\u8D44\u91CC", `${Math.round(s.investRatio * 100)}%`, `\u73B0\u91D1 ${fmtMoney(s.cash, cur, dec)}`));
      card.appendChild(grid);
      if (s.points.length > 1) {
        card.appendChild(buildSavingTrend(s.points, cur, dec));
        card.appendChild(
          el("div", {
            cls: "lg-chart-foot",
            text: `${s.points[0].date} \u2192 ${s.latest.date}\uFF1A${s.growth >= 0 ? "\u591A" : "\u5C11"}\u4E86 ${fmtMoney(Math.abs(s.growth), cur, dec)}${s.growthPct !== void 0 ? `\uFF08${s.growth >= 0 ? "+" : "\u2212"}${Math.abs(Math.round(s.growthPct * 100))}%\uFF09` : ""}`
          })
        );
      }
      return card;
    }
    /* ---------------- 年度对比柱状图 ---------------- */
    buildYearChart(series, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u9010\u5E74\u5BF9\u6BD4" }));
      const legend = el("div", { cls: "lg-legend" });
      legend.appendChild(el("span", { cls: "lg-legend-item is-expense", text: "\u652F\u51FA" }));
      legend.appendChild(el("span", { cls: "lg-legend-item is-income", text: "\u6536\u5165" }));
      head.appendChild(legend);
      card.appendChild(head);
      const max = Math.max(1, ...series.map((p) => Math.max(p.expense, p.income)));
      const chart = el("div", { cls: "lg-chart lg-chart-yearly" });
      const labels = el("div", { cls: "lg-chart-labels lg-chart-yearly" });
      series.forEach((p) => {
        const col = el("div", { cls: "lg-chart-col" });
        const bars = el("div", { cls: "lg-chart-bars" });
        const exp = el("div", { cls: "lg-chart-bar is-expense" });
        exp.style.height = `${p.expense / max * 100}%`;
        exp.setAttribute("title", `${p.year} \u5E74\u652F\u51FA ${fmtMoney(p.expense, cur, dec)}`);
        const inc = el("div", { cls: "lg-chart-bar is-income" });
        inc.style.height = `${p.income / max * 100}%`;
        inc.setAttribute("title", `${p.year} \u5E74\u6536\u5165 ${fmtMoney(p.income, cur, dec)}`);
        bars.appendChild(exp);
        bars.appendChild(inc);
        col.appendChild(bars);
        col.addEventListener("click", () => this.openYear(p.year));
        col.style.cursor = "pointer";
        chart.appendChild(col);
        labels.appendChild(el("div", { cls: "lg-chart-label", text: String(p.year).slice(2) }));
      });
      card.appendChild(chart);
      card.appendChild(labels);
      const peak = series.slice().sort((a, b) => b.expense - a.expense)[0];
      card.appendChild(
        el("div", {
          cls: "lg-chart-foot",
          text: peak ? `\u82B1\u94B1\u6700\u591A\u7684\u662F ${peak.year} \u5E74\uFF0C${fmtMoney(peak.expense, cur, dec)} \xB7 \u70B9\u67F1\u5B50\u8FDB\u5165\u90A3\u4E00\u5E74` : ""
        })
      );
      return card;
    }
    /* ---------------- 年度明细表 ---------------- */
    buildYearTable(series, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u5E74\u5EA6\u660E\u7EC6" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: "\u540C\u6BD4\u770B\u7684\u662F\u652F\u51FA\uFF0C\u70B9\u4E00\u884C\u8FDB\u5165\u90A3\u4E00\u5E74" }));
      card.appendChild(head);
      const table = el("div", { cls: "lg-table lg-table-6" });
      const header = el("div", { cls: "lg-table-row is-head" });
      ["\u5E74\u4EFD", "\u652F\u51FA", "\u6536\u5165", "\u7ED3\u4F59", "\u7B14\u6570", "\u540C\u6BD4"].forEach((t2, i) => header.appendChild(el("span", { cls: i ? "is-num" : "", text: t2 })));
      table.appendChild(header);
      series.forEach((p, i) => {
        const prev = i > 0 ? series[i - 1] : void 0;
        const row = el("div", { cls: "lg-table-row" });
        row.appendChild(el("span", { text: String(p.year) }));
        row.appendChild(el("span", { cls: "is-num is-expense", text: fmtMoney(p.expense, cur, dec) }));
        row.appendChild(el("span", { cls: "is-num is-income", text: fmtMoney(p.income, cur, dec) }));
        row.appendChild(el("span", { cls: "is-num " + (p.net >= 0 ? "is-income" : "is-expense"), text: fmtMoney(p.net, cur, dec) }));
        row.appendChild(el("span", { cls: "is-num", text: String(p.count) }));
        const cell = el("span", { cls: "is-num" });
        if (!prev || !prev.expense) {
          cell.setText("\u2014");
        } else {
          const diff = p.expense - prev.expense;
          const pct2 = Math.round(Math.abs(diff) / prev.expense * 100);
          const up = diff > 0;
          cell.addClass(up ? "is-expense" : "is-income");
          cell.setText(`${up ? "\u2191" : "\u2193"}${pct2 > 999 ? "999+" : pct2}%`);
          cell.setAttribute("title", `\u6BD4 ${prev.year} \u5E74${up ? "\u591A" : "\u5C11"} ${fmtMoney(Math.abs(diff), cur, dec)}`);
        }
        row.appendChild(cell);
        row.addEventListener("click", () => this.openYear(p.year));
        table.appendChild(row);
      });
      card.appendChild(table);
      return card;
    }
    /* ---------------- 分类跨年趋势 ---------------- */
    buildCategoryTrend(cur, dec) {
      const { years, rows, total } = categoryTrend(this.plugin.store.data, 6);
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u5206\u7C7B\u7684\u8FD9\u4E9B\u5E74" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: `\u524D 6 \u7C7B \xB7 ${years[0] || ""}\u2013${years[years.length - 1] || ""}` }));
      card.appendChild(head);
      if (!rows.length) {
        card.appendChild(el("div", { cls: "lg-empty-desc", text: "\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55" }));
        return card;
      }
      const peak = Math.max(1, ...rows.flatMap((r) => r.byYear));
      const cols = `9px minmax(56px, 104px) repeat(${years.length}, minmax(52px, 1fr)) 92px 46px`;
      const wrap = el("div", { cls: "lg-heat" });
      const axis = el("div", { cls: "lg-heat-row is-head" });
      axis.style.gridTemplateColumns = cols;
      axis.appendChild(el("span"));
      axis.appendChild(el("span", { text: "\u5206\u7C7B" }));
      years.forEach((y) => axis.appendChild(el("span", { cls: "is-num", text: String(y) })));
      axis.appendChild(el("span", { cls: "is-num", text: "\u5408\u8BA1" }));
      axis.appendChild(el("span", { cls: "is-num", text: "\u5360\u6BD4" }));
      wrap.appendChild(axis);
      rows.forEach((r) => wrap.appendChild(this.buildTrendRow(r, years, cols, peak, total, cur, dec)));
      card.appendChild(wrap);
      card.appendChild(
        el("div", { cls: "lg-chart-foot", text: "\u6BCF\u4E00\u683C\u662F\u90A3\u4E00\u5E74\u8FD9\u4E00\u7C7B\u82B1\u6389\u7684\u94B1\uFF0C\u5E95\u8272\u8D8A\u957F\u82B1\u5F97\u8D8A\u591A\uFF1B\u70B9\u4E00\u683C\u8FDB\u5165\u90A3\u4E00\u5E74\u3002" })
      );
      return card;
    }
    buildTrendRow(r, years, cols, peak, total, cur, dec) {
      const row = el("div", { cls: "lg-heat-row" });
      row.style.gridTemplateColumns = cols;
      row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": r.color } }));
      row.appendChild(el("span", { cls: "lg-heat-name", text: r.name }));
      r.byYear.forEach((v, i) => {
        const cell = el("div", { cls: "lg-heat-cell" + (v ? "" : " is-zero") });
        if (v) {
          const fill = el("i", { cls: "lg-heat-fill" });
          fill.style.width = `${Math.max(6, v / peak * 100)}%`;
          fill.style.background = r.color;
          cell.appendChild(fill);
        }
        cell.appendChild(el("span", { cls: "lg-heat-val", text: v ? fmtMoney(v, cur, dec) : "\u2014" }));
        cell.setAttribute("title", `${years[i]} \u5E74 ${r.name} ${fmtMoney(v, cur, dec)}`);
        if (v) cell.addEventListener("click", () => this.openYear(years[i]));
        row.appendChild(cell);
      });
      row.appendChild(el("span", { cls: "is-num lg-heat-total", text: fmtMoney(r.total, cur, dec) }));
      row.appendChild(el("span", { cls: "is-num lg-heat-pct", text: `${Math.round(r.total / (total || 1) * 100)}%` }));
      return row;
    }
    /* ---------------- 月度季节性 ---------------- */
    buildSeasonality(cur, dec) {
      const points = seasonality(this.plugin.store.data);
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u4E00\u5E74\u91CC\u54EA\u4E2A\u6708\u6700\u70E7\u94B1" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: "\u5404\u5E74\u540C\u6708\u5E73\u5747" }));
      card.appendChild(head);
      const max = Math.max(1, ...points.map((p) => p.avgExpense));
      const peak = points.slice().sort((a, b) => b.avgExpense - a.avgExpense)[0];
      const chart = el("div", { cls: "lg-chart lg-chart-season" });
      const labels = el("div", { cls: "lg-chart-labels lg-chart-labels-season" });
      points.forEach((p) => {
        const col = el("div", { cls: "lg-chart-col" });
        const bars = el("div", { cls: "lg-chart-bars" });
        const bar = el("div", { cls: "lg-chart-bar is-expense" + (peak && p.month === peak.month ? " is-peak" : "") });
        bar.style.height = `${p.avgExpense / max * 100}%`;
        bar.setAttribute("title", `${p.month} \u6708\uFF1A\u5E73\u5747 ${fmtMoney(p.avgExpense, cur, dec)}\uFF08${p.years} \u5E74\u6709\u8BB0\u5F55\uFF09`);
        bars.appendChild(bar);
        col.appendChild(bars);
        chart.appendChild(col);
        labels.appendChild(el("div", { cls: "lg-chart-label", text: `${p.month}` }));
      });
      card.appendChild(chart);
      card.appendChild(labels);
      if (peak) {
        const low = points.filter((p) => p.avgExpense > 0).sort((a, b) => a.avgExpense - b.avgExpense)[0];
        card.appendChild(
          el("div", {
            cls: "lg-chart-foot",
            text: `${peak.month} \u6708\u6700\u72E0\uFF0C\u5E73\u5747 ${fmtMoney(peak.avgExpense, cur, dec)}${low && low.month !== peak.month ? `\uFF1B${low.month} \u6708\u6700\u7701\uFF0C\u5E73\u5747 ${fmtMoney(low.avgExpense, cur, dec)}` : ""}`
          })
        );
      }
      return card;
    }
    /* ---------------- 全期之最 ---------------- */
    buildHighlights(cur, dec) {
      const h = highlights(this.plugin.store.data);
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u5168\u671F\u4E4B\u6700" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: "\u56DE\u5934\u770B\u4F1A\u300C\u54C7\u300D\u4E00\u4E0B\u7684\u51E0\u4E2A\u6570\u5B57" }));
      card.appendChild(head);
      const grid = el("div", { cls: "lg-stat-grid" });
      grid.appendChild(this.statTile("\u6700\u5927\u5355\u7B14", h.maxEntry ? fmtMoney(h.maxEntry.amount, cur, dec) : "\u2014", h.maxEntry ? `${h.maxEntry.note || h.maxEntryCategory || "\u8BB0\u5F55"} \xB7 ${h.maxEntry.date}` : ""));
      grid.appendChild(this.statTile("\u6700\u8D35\u7684\u4E00\u4E2A\u6708", h.maxMonth ? fmtMoney(h.maxMonth.amount, cur, dec) : "\u2014", h.maxMonth ? monthLabel(h.maxMonth.key) : ""));
      grid.appendChild(this.statTile("\u5355\u65E5\u6700\u9AD8", h.busiestDay ? fmtMoney(h.busiestDay.amount, cur, dec) : "\u2014", h.busiestDay ? `${h.busiestDay.date} \xB7 ${h.busiestDay.count} \u7B14` : ""));
      grid.appendChild(this.statTile("\u6700\u957F\u8FDE\u7EED\u8BB0\u8D26", `${h.longestStreak} \u5929`, h.avgActiveDay ? `\u6709\u652F\u51FA\u7684\u65E5\u5B50\u5E73\u5747 ${fmtMoney(h.avgActiveDay, cur, dec)}/\u5929` : ""));
      card.appendChild(grid);
      return card;
    }
    statTile(label, value, sub) {
      const tile = el("div", { cls: "lg-stat-tile" });
      tile.appendChild(el("div", { cls: "lg-stat-tile-label", text: label }));
      tile.appendChild(el("div", { cls: "lg-stat-tile-value", text: value }));
      if (sub) tile.appendChild(el("div", { cls: "lg-stat-tile-sub", text: sub }));
      return tile;
    }
    openYear(year) {
      this.plugin.ui.year = year;
      void this.plugin.switchView(this.leaf, VIEW_TYPE_YEAR);
    }
  };
  function kpi(label, value, cls, sub) {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    return card;
  }

  // src/ui/service-config.ts
  var BASIS_OPTIONS = [
    { key: "calendar", title: "\u6309\u5929", desc: "\u4E70\u4E86\u5C31\u4E00\u76F4\u5728\u7528\uFF1A\u8BA2\u9605\u3001\u623F\u79DF\u3001\u5BBD\u5E26" },
    { key: "active", title: "\u6309\u6D3B\u8DC3\u5929", desc: "\u53EA\u6709\u771F\u7EC3\u8FC7\u624D\u7B97\uFF1A\u5065\u8EAB\u623F\u3001\u7F51\u7403\u79C1\u6559" },
    { key: "count", title: "\u6309\u6B21", desc: "\u4E00\u5171\u7528\u51E0\u6B21\uFF1A\u6B21\u5361\u3001\u7F51\u7403\u73ED\u3001\u6D17\u8F66\u5361" }
  ];
  var ServiceConfigModal = class extends Modal {
    constructor(app, plugin2, row, onDone) {
      super(app);
      this.plugin = plugin2;
      this.row = row;
      this.onDone = onDone;
      this.basis = row.basis;
      this.periods = row.item.periods.length ? row.item.periods.map((p) => ({ ...p })) : [{ from: row.startDate }];
      this.totalCount = row.countTotal ? String(row.countTotal) : "";
      this.target = row.item.target ? String(row.item.target) : "";
      this.soldPrice = row.item.soldPrice ? String(row.item.soldPrice) : "";
      this.extras = row.item.extraEntryIds ? [...row.item.extraEntryIds] : [];
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-service");
      this.titleEl.setText(`\u8BBE\u7F6E \xB7 ${this.row.entry.note || "\u5927\u4EF6"}`);
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const amount = this.row.entry.amount;
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: `\u5747\u4EF7 = \u51C0\u6210\u672C \xF7 \u7528\u91CF\u3002\u7528\u91CF\u53EA\u7EDF\u8BA1\u300C\u771F\u7684\u7528\u8FC7\u300D\u7684\u90E8\u5206\uFF0C\u6240\u4EE5\u5148\u9009\u5206\u6BCD\u662F\u4EC0\u4E48\uFF0C\u518D\u8BF4\u4EC0\u4E48\u65F6\u5019\u5728\u7528\u3002`
        })
      );
      const isPaused = !this.row.retiredAt && !!this.periods.length && !!this.periods[this.periods.length - 1].to;
      if (isPaused) {
        const lastTo = this.periods[this.periods.length - 1].to;
        const bar = el("div", { cls: "lg-cfg-paused" });
        const txt = el("div", { cls: "lg-cfg-paused-text" });
        txt.setText(
          `\u73B0\u5728\u662F\u6682\u505C\u72B6\u6001${lastTo ? `\uFF08\u6700\u540E\u4E00\u6BB5\u505C\u5728 ${lastTo.replace(/-/g, "/")}\uFF09` : ""} \u2014\u2014 \u5206\u6BCD\u5C31\u505C\u5728\u90A3\u513F\uFF0C\u4E0D\u4F1A\u7EE7\u7EED\u6DA8\u3002`
        );
        bar.appendChild(txt);
        const go = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "\u4ECE\u73B0\u5728\u7EE7\u7EED\u7528" });
        go.addEventListener("click", () => {
          const day = todayISO();
          const last = this.periods[this.periods.length - 1];
          if (last && !last.to) return;
          this.periods.push({ from: day });
          this.render();
        });
        bar.appendChild(go);
        c.appendChild(bar);
      }
      c.appendChild(el("div", { cls: "lg-cfg-label", text: "\u5206\u6BCD\u6309\u4EC0\u4E48\u7B97" }));
      const seg = el("div", { cls: "lg-cfg-seg" });
      BASIS_OPTIONS.forEach((opt) => {
        const btn = el("button", {
          cls: "lg-cfg-opt" + (this.basis === opt.key ? " is-on" : ""),
          attr: { type: "button" }
        });
        btn.appendChild(el("span", { cls: "lg-cfg-opt-title", text: opt.title }));
        btn.appendChild(el("span", { cls: "lg-cfg-opt-desc", text: opt.desc }));
        btn.addEventListener("click", () => {
          this.basis = opt.key;
          this.render();
        });
        seg.appendChild(btn);
      });
      c.appendChild(seg);
      if (this.basis === "count") {
        const source = this.row.entry.spread ? `\u8FD9\u7B14\u8BB0\u5F55\u672C\u8EAB\u662F\u5206\u6B21\u7684\uFF0C\u4E00\u5171 ${this.row.entry.spread.count} \u6B21` : "\u586B\u4F60\u4E70\u7684\u6B21\u6570\uFF0C\u6BD4\u5982 16 \u6B21";
        const row = el("div", { cls: "lg-field" });
        row.appendChild(el("label", { cls: "lg-field-label", text: "\u4E00\u5171\u51E0\u6B21" }));
        const input = el("input", { cls: "lg-input lg-cfg-num", attr: { type: "number", min: "1", max: "999", placeholder: "16" } });
        input.value = this.totalCount;
        input.addEventListener("input", () => this.totalCount = input.value);
        row.appendChild(input);
        row.appendChild(el("div", { cls: "lg-field-note is-block", text: source }));
        c.appendChild(row);
      }
      const two = el("div", { cls: "lg-field-pair" });
      const targetRow = el("div", { cls: "lg-field" });
      targetRow.appendChild(el("label", { cls: "lg-field-label", text: "\u56DE\u672C\u7EBF" }));
      const targetInput = el("input", {
        cls: "lg-input",
        attr: { type: "number", min: "1", step: "1", placeholder: `\u6BCF${this.basis === "count" ? "\u6B21" : "\u5929"}\u591A\u5C11\u7B97\u503C` }
      });
      targetInput.value = this.target;
      targetInput.addEventListener("input", () => this.target = targetInput.value);
      targetRow.appendChild(targetInput);
      targetRow.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: this.target && Number(this.target) > 0 ? `\u5230\u7EBF\u9700\u8981 ${Math.ceil(amount / Number(this.target))} ${this.basis === "count" ? "\u6B21" : "\u5929"}` : "\u8BBE\u4E00\u4E2A\u5FC3\u7406\u4EF7\u4F4D\uFF0C\u5361\u7247\u4E0A\u4F1A\u663E\u793A\u300C\u8FD8\u5DEE\u51E0\u6B21\u56DE\u672C\u300D"
        })
      );
      two.appendChild(targetRow);
      const soldRow = el("div", { cls: "lg-field" });
      soldRow.appendChild(el("label", { cls: "lg-field-label", text: "\u5356\u51FA\u56DE\u6536\u7684\u94B1" }));
      const soldInput = el("input", { cls: "lg-input", attr: { type: "number", min: "0", step: "1", placeholder: "\u8FD8\u6CA1\u5356\u5C31\u7559\u7A7A" } });
      soldInput.value = this.soldPrice;
      soldInput.addEventListener("input", () => this.soldPrice = soldInput.value);
      soldRow.appendChild(soldInput);
      soldRow.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: Number(this.soldPrice) > 0 ? `\u51C0\u6210\u672C ${cur}${Math.max(0, amount - Number(this.soldPrice)).toFixed(2)}` : "\u5356\u4E86\u3001\u8F6C\u624B\u4E86\u586B\u8FD9\u91CC\uFF0C\u6210\u672C\u4F1A\u8DDF\u7740\u964D"
        })
      );
      two.appendChild(soldRow);
      c.appendChild(two);
      c.appendChild(el("div", { cls: "lg-cfg-label", text: "\u989D\u5916\u652F\u51FA\uFF08\u914D\u4EF6 / \u7EF4\u4FEE / \u52A0\u88C5\uFF09" }));
      const extraList = el("div", { cls: "lg-extra-list" });
      this.extras.forEach((id, i) => {
        const e = this.plugin.store.getEntry(id);
        if (!e) return;
        const line = el("div", { cls: "lg-extra-row" });
        line.appendChild(el("span", { cls: "lg-extra-name", text: e.note || "\u672A\u547D\u540D" }));
        line.appendChild(el("span", { cls: "lg-extra-amt", text: `${cur}${e.amount}` }));
        const del = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u5220" });
        del.addEventListener("click", () => {
          this.extras.splice(i, 1);
          this.render();
        });
        line.appendChild(del);
        extraList.appendChild(line);
      });
      if (!this.extras.length) extraList.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u6CA1\u6709\u5C31\u4E0D\u7528\u586B\u3002\u52A0\u4E86\u786C\u76D8\u3001\u6362\u8FC7\u7535\u6C60\u3001\u4E70\u8FC7\u914D\u4EF6\u7684\u8BDD\u4ECE\u8D26\u672C\u91CC\u6311\u8FDB\u6765\uFF0C\u51C0\u6210\u672C\u624D\u7B97\u5F97\u51C6\u3002" }));
      c.appendChild(extraList);
      const addExtra = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u4ECE\u8D26\u672C\u6311\u4E00\u7B14" });
      addExtra.addEventListener("click", () => {
        new ExtraPickerModal(this.app, this.plugin, [this.row.entry.id, ...this.extras], (id) => {
          if (!this.extras.includes(id)) this.extras.push(id);
          this.render();
        }).open();
      });
      c.appendChild(addExtra);
      c.appendChild(
        el("div", {
          cls: "lg-cfg-label",
          text: this.basis === "count" ? "\u7528\u4E86\u51E0\u6BB5\u65F6\u95F4\uFF08\u5BF9\u6309\u6B21\u4E0D\u5F71\u54CD\uFF0C\u8BB0\u5F55\u4E00\u4E0B\u4E5F\u884C\uFF09" : "\u4EC0\u4E48\u65F6\u5019\u771F\u7684\u5728\u7528"
        })
      );
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u7559\u5728\u7528\u7684\u90A3\u51E0\u6BB5\uFF0C\u4E2D\u95F4\u7684\u6401\u7F6E\u671F\u4E0D\u8981\u5305\u8FDB\u6765 \u2014\u2014 \u90A3\u6BB5\u65F6\u95F4\u4E0D\u8BA1\u4EF7\u3002\u7ED3\u675F\u65E5\u671F\u7559\u7A7A = \u5230\u73B0\u5728\u8FD8\u5728\u7528\u3002\u4EE5\u524D\u5C31\u6401\u7F6E\u4E86\u7684\uFF0C\u628A\u7ED3\u675F\u65E5\u586B\u5230\u6401\u7F6E\u90A3\u5929\u3002"
        })
      );
      const list = el("div", { cls: "lg-period-list" });
      this.periods.forEach((p, i) => {
        const row = el("div", { cls: "lg-period-row" });
        row.appendChild(el("span", { cls: "lg-period-idx", text: String(i + 1) }));
        const from = el("input", { cls: "lg-input", attr: { type: "date" } });
        from.value = p.from;
        from.addEventListener("change", () => this.periods[i].from = from.value);
        row.appendChild(from);
        row.appendChild(el("span", { cls: "lg-period-dash", text: "\u2192" }));
        const to = el("input", { cls: "lg-input", attr: { type: "date" } });
        to.value = p.to || "";
        to.addEventListener("change", () => {
          this.periods[i].to = to.value || void 0;
        });
        row.appendChild(to);
        const del = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u5220" });
        del.addEventListener("click", () => {
          if (this.periods.length <= 1) {
            new Notice("\u81F3\u5C11\u8981\u7559\u4E00\u6BB5");
            return;
          }
          this.periods.splice(i, 1);
          this.render();
        });
        row.appendChild(del);
        list.appendChild(row);
      });
      c.appendChild(list);
      const add = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u52A0\u4E00\u6BB5\uFF08\u6BD4\u5982\u540E\u6765\u53C8\u5F00\u59CB\u7528\u4E86\uFF09" });
      add.addEventListener("click", () => {
        const last = this.periods[this.periods.length - 1];
        const start = last?.to ? nextDay(last.to) : todayISO();
        this.periods.push({ from: start });
        this.render();
      });
      c.appendChild(add);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
    }
    save() {
      const periods = this.periods.filter((p) => p.from).map((p) => p.to && p.to >= p.from ? { from: p.from, to: p.to } : { from: p.from });
      if (!periods.length) {
        new Notice("\u81F3\u5C11\u8981\u6709\u4E00\u6BB5\u5728\u4F7F\u7528\u7684\u65F6\u95F4");
        return;
      }
      const count = Number(this.totalCount);
      const target = Number(this.target);
      const sold = Number(this.soldPrice);
      this.plugin.store.updateService(this.row.entry.id, {
        basis: this.basis,
        periods,
        totalCount: this.basis === "count" && count > 0 ? Math.round(count) : void 0,
        target: target > 0 ? target : void 0,
        soldPrice: sold > 0 ? sold : void 0,
        extraEntryIds: this.extras.length ? this.extras : void 0
      });
      new Notice("\u5DF2\u4FDD\u5B58");
      this.onDone?.();
      this.close();
    }
  };
  function nextDay(date) {
    const d = /* @__PURE__ */ new Date(date + "T00:00:00");
    if (!Number.isFinite(d.getTime())) return todayISO();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  var ExtraPickerModal = class extends Modal {
    constructor(app, plugin2, exclude, onPick) {
      super(app);
      this.plugin = plugin2;
      this.exclude = exclude;
      this.onPick = onPick;
      this.query = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-extra");
      this.titleEl.setText("\u6311\u4E00\u7B14\u7B97\u8FDB\u6210\u672C");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u52A0\u88C5\u786C\u76D8\u3001\u6362\u7535\u6C60\u3001\u4E70\u914D\u4EF6\u8FD9\u7C7B\u82B1\u5728\u5B83\u8EAB\u4E0A\u7684\u94B1\uFF0C\u6311\u8FDB\u6765\u4F1A\u7B97\u8FDB\u51C0\u6210\u672C\u3002" }));
      const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u641C\u5907\u6CE8\u2026" } });
      search.value = this.query;
      let composing = false;
      search.addEventListener("compositionstart", () => {
        composing = true;
      });
      search.addEventListener("compositionend", () => {
        composing = false;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("input", () => {
        if (composing) return;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("keydown", (ev) => ev.stopPropagation());
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.renderList();
      window.setTimeout(() => search.focus(), 20);
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const cur = this.plugin.store.data.settings.currency;
      const q = this.query.trim().toLowerCase();
      const rows = this.plugin.store.data.entries.filter((e) => e.kind === "expense").filter((e) => !this.exclude.includes(e.id)).filter((e) => !q || (e.note || "").toLowerCase().includes(q)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).slice(0, 60);
      if (!rows.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "\u6CA1\u6709\u5339\u914D\u7684\u652F\u51FA" : "\u6CA1\u6709\u53EF\u6311\u7684\u652F\u51FA\u4E86" }));
        return;
      }
      rows.forEach((e) => {
        const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(0, 10) }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(el("span", { cls: "lg-pick-amt", text: `${cur}${e.amount}` }));
        row.addEventListener("click", () => {
          this.onPick(e.id);
          this.close();
        });
        list.appendChild(row);
      });
    }
  };

  // src/ui/service-view.ts
  var BASIS_LABEL = {
    calendar: "\u6309\u5929",
    active: "\u6309\u6D3B\u8DC3\u5929",
    count: "\u6309\u6B21"
  };
  var ServiceView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
      this.filter = "active";
      this.sort = "per";
    }
    getViewType() {
      return VIEW_TYPE_SERVICE;
    }
    getDisplayText() {
      return "\u5927\u4EF6";
    }
    getIcon() {
      return "package";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    openPicker() {
      new ServicePickerModal(this.app, this.plugin).open();
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const rows = serviceRows(data2);
      const summary = serviceSummary(rows);
      const living = rows.filter((r) => !r.retiredAt);
      const pausedCount = living.filter((r) => !r.active).length;
      const endedCount = rows.length - living.length;
      const filterSel = el("select", { cls: "dropdown lg-select" });
      [
        ["active", "\u5728\u5F79"],
        ["idle", "\u7591\u4F3C\u95F2\u7F6E"],
        ["all", "\u5168\u90E8"],
        ["retired", "\u5DF2\u7ED3\u675F"]
      ].forEach(([v, label]) => {
        const opt = el("option", { attr: { value: v }, text: label });
        if (v === this.filter) opt.selected = true;
        filterSel.appendChild(opt);
      });
      filterSel.addEventListener("change", () => {
        this.filter = filterSel.value;
        this.render();
      });
      const sortSel = el("select", { cls: "dropdown lg-select" });
      [
        ["per", "\u6309\u5747\u4EF7"],
        ["progress", "\u6309\u56DE\u672C\u8FDB\u5EA6"],
        ["units", "\u6309\u7528\u91CF"],
        ["amount", "\u6309\u91D1\u989D"]
      ].forEach(([v, label]) => {
        const opt = el("option", { attr: { value: v }, text: label });
        if (v === this.sort) opt.selected = true;
        sortSel.appendChild(opt);
      });
      sortSel.addEventListener("change", () => {
        this.sort = sortSel.value;
        this.render();
      });
      const back = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u2190 \u6708\u5386" });
      back.addEventListener("click", () => void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH));
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "service", {
          title: `${living.length} \u4F4D\u5728\u5F79`,
          extra: [back, filterSel, sortSel],
          onAdd: () => this.openPicker(),
          addLabel: "\u6311\u51E0\u4E2A",
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      if (!rows.length) {
        page.appendChild(this.buildEmpty());
        c.appendChild(page);
        restoreScroll();
        return;
      }
      const kpis = el("div", { cls: "lg-kpi-row" });
      kpis.appendChild(
        kpi2(
          "\u5728\u5F79",
          `${summary.ownedCount} \u4EF6`,
          `\u5171\u6536\u7F16 ${summary.count} \u4EF6${pausedCount ? ` \xB7 \u6682\u505C ${pausedCount} \u4EF6` : ""}${endedCount ? ` \xB7 \u5DF2\u7ED3\u675F ${endedCount} \u4EF6` : ""}`
        )
      );
      kpis.appendChild(kpi2("\u5728\u5F79\u6295\u5165", fmtMoney(summary.ownedTotal, cur, dec), `\u5168\u90E8\u5408\u8BA1 ${fmtMoney(summary.total, cur, dec)}`, "is-expense"));
      kpis.appendChild(kpi2("\u6BCF\u5929\u5408\u8BA1", fmtMoney(summary.dailyTotal, cur, dec), "\u540C\u4E00\u5929\u7EC3\u51E0\u79CD\u53EA\u7B97\u4E00\u5929"));
      kpis.appendChild(
        summary.idle.length ? kpi2("\u7591\u4F3C\u95F2\u7F6E", `${summary.idle.length} \u4EF6`, `\u6700\u4E45 ${summary.idle[0].idleDays} \u5929\u6CA1\u52A8`, "is-warn") : kpi2("\u5DF2\u56DE\u672C", `${summary.reachedCount} \u4EF6`, "\u5747\u4EF7\u5230\u4E86\u4F60\u8BBE\u7684\u7EBF")
      );
      page.appendChild(kpis);
      let list = rows.filter(
        (r) => this.filter === "active" ? !r.retiredAt : this.filter === "retired" ? !!r.retiredAt : this.filter === "idle" ? r.active && r.idleDays >= IDLE_DAYS : true
      );
      list = list.slice().sort((a, b) => {
        if (this.sort === "units") return b.units - a.units;
        if (this.sort === "amount") return b.netCost - a.netCost;
        if (this.sort === "progress") return b.progress - a.progress;
        return b.per - a.per;
      });
      if (!list.length) {
        page.appendChild(
          el("div", {
            cls: "lg-empty-desc",
            text: this.filter === "retired" ? "\u8FD8\u6CA1\u6709\u7ED3\u675F\u7684\u5927\u4EF6" : this.filter === "idle" ? "\u6CA1\u6709\u770B\u8D77\u6765\u95F2\u7F6E\u7684\u4E1C\u897F \u2014\u2014 \u90FD\u8FD8\u5728\u7528" : "\u6CA1\u6709\u7B26\u5408\u6761\u4EF6\u7684\u8BB0\u5F55"
          })
        );
      } else {
        const grid = el("div", { cls: "lg-svc-grid" });
        list.forEach((r) => grid.appendChild(this.buildCard(r, cur, dec)));
        page.appendChild(grid);
      }
      page.appendChild(
        el("div", {
          cls: "lg-svc-foot",
          text: `\u5747\u4EF7 = \u51C0\u6210\u672C \xF7 \u7528\u8FC7\u7684\u5929\u6570\uFF1A\u540C\u4E00\u5929\u7EC3\u51E0\u79CD\u3001\u4E0A\u51E0\u8282\u8BFE\u90FD\u53EA\u7B97\u4E00\u5929\uFF1B\u8BFE\u7A0B\u6309\u7EA6\u597D\u7684\u4E0A\u8BFE\u65E5\u7B97\uFF0C\u6CA1\u6709\u65E5\u671F\u53EF\u7B97\u7684\u5361\u624D\u6309\u6B21\u3002\u6309\u5929\u57FA\u51C6\u53EA\u6570\u300C\u5728\u7528\u300D\u7684\u65E5\u5B50\uFF0C\u6401\u7F6E\u671F\u95F4\u5206\u6BCD\u4E0D\u6DA8\u3002${IDLE_DAYS} \u5929\u6CA1\u6709\u4F7F\u7528\u8BB0\u5F55\u4F1A\u63D0\u793A\u95F2\u7F6E\uFF0C\u8981\u4E0D\u8981\u6682\u505C\u7531\u4F60\u51B3\u5B9A\u3002`
        })
      );
      c.appendChild(page);
      restoreScroll();
    }
    buildEmpty() {
      const box = el("div", { cls: "lg-empty-state" });
      box.appendChild(el("div", { cls: "lg-empty-emoji", text: "\u{1F9F0}" }));
      box.appendChild(el("h3", { text: "\u8FD8\u6CA1\u6709\u5927\u4EF6" }));
      box.appendChild(
        el("p", {
          text: "\u628A\u300C\u4E00\u6B21\u4E70\u3001\u5929\u5929\u7528\u300D\u7684\u652F\u51FA\u6536\u7F16\u8FDB\u6765\u2014\u2014\u624B\u673A\u3001\u8033\u673A\u3001\u6295\u5F71\u4EEA\u3001\u7403\u62CD\u3002\n\u4E0D\u53E6\u5B58\u4EF7\u683C\u548C\u65E5\u671F\uFF0C\u76F4\u63A5\u52FE\u9009\u5DF2\u6709\u7684\u652F\u51FA\u8BB0\u5F55\u3002"
        })
      );
      const btn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u6311\u51E0\u4E2A\u5927\u4EF6" });
      btn.addEventListener("click", () => this.openPicker());
      box.appendChild(btn);
      return box;
    }
    buildCard(r, cur, dec) {
      const cat = this.plugin.store.category(r.entry.categoryId);
      const small = (n) => n >= 100 ? fmtMoney(n, cur, 0) : fmtMoney(n, cur, dec);
      const paused = !r.active && !r.retiredAt;
      const lastTo = r.item.periods[r.item.periods.length - 1]?.to;
      const pausedDays = paused && lastTo ? Math.max(0, daysBetween(lastTo, todayISO())) : 0;
      const card = el(
        "div",
        {
          cls: "lg-svc-card" + (r.retiredAt ? " is-retired" : paused ? " is-paused" : "") + (r.idleDays >= IDLE_DAYS && r.active ? " is-idle" : "")
        }
      );
      card.style.setProperty("--cat", cat?.color || "#9AA0A6");
      const top = el("div", { cls: "lg-svc-top" });
      top.appendChild(el("span", { cls: "lg-svc-emoji", text: r.entry.icon || cat?.icon || "\u{1F4E6}" }));
      top.appendChild(el("span", { cls: "lg-svc-name", text: r.entry.note || cat?.name || "\u672A\u547D\u540D" }));
      top.appendChild(
        el("span", {
          cls: "lg-svc-badge" + (r.retiredAt ? r.autoEnded ? " is-expired" : " is-retired" : paused ? " is-paused" : ""),
          text: r.retiredAt ? r.autoEnded ? "\u5DF2\u5230\u671F" : "\u5DF2\u9000\u5F79" : paused ? `\u5DF2\u6682\u505C${pausedDays ? ` \xB7 ${pausedDays} \u5929` : ""}` : "\u5728\u5F79"
        })
      );
      card.appendChild(top);
      const daily = el("div", { cls: "lg-svc-daily" });
      daily.appendChild(el("span", { cls: "lg-svc-daily-num", text: r.units > 0 ? fmtMoney(r.per, cur, dec) : "\u2014" }));
      daily.appendChild(el("span", { cls: "lg-svc-unit", text: `/ ${r.unitLabel}` }));
      daily.appendChild(el("span", { cls: "lg-svc-basis", text: BASIS_LABEL[r.basis] || "\u6309\u5929" }));
      card.appendChild(daily);
      const fromCheckin = this.plugin.store.activeDaysOf(r.entry.id).length > 0;
      const denom = r.basis === "count" ? r.countTotal ? `\u5DF2\u4E0A ${r.usedCount || 0} / \u5171 ${r.countTotal} \u6B21` : `\u5DF2\u7528 ${r.units} \u6B21` : r.basis === "active" ? fromCheckin ? `\u7EC3\u8FC7 ${r.units} \u5929 \xB7 \u6765\u81EA\u8BAD\u7EC3\u6253\u5361` : `\u6309\u4E0A\u8BFE\u65E5 ${r.units} \u5929` : `\u5728\u7528 ${r.units} \u5929`;
      card.appendChild(el("div", { cls: "lg-svc-meta", text: `${denom} \xB7 \u51C0\u6210\u672C ${fmtMoney(r.netCost, cur, dec)}` }));
      card.appendChild(
        el("div", {
          cls: "lg-svc-sub",
          text: `${r.startDate.replace(/-/g, "/")} \u8D77 \xB7 ${cat?.name || "\u672A\u5206\u7C7B"}${r.retiredAt ? ` \xB7 ${r.retiredAt.replace(/-/g, "/")} ${r.autoEnded ? "\u5230\u671F" : "\u9000\u5F79"}` : paused && lastTo ? ` \xB7 ${lastTo.replace(/-/g, "/")} \u8D77\u6682\u505C` : ""}${r.item.soldPrice ? ` \xB7 \u5356\u51FA ${small(r.item.soldPrice)}` : ""}${r.item.extraEntryIds?.length ? ` \xB7 \u542B ${r.item.extraEntryIds.length} \u7B14\u7EF4\u62A4` : ""}`
        })
      );
      if (r.autoEnded) {
        const left = r.basis === "count" && r.countTotal ? r.countTotal - (r.usedCount || 0) : 0;
        card.appendChild(
          el("div", {
            cls: "lg-svc-ended-hint",
            text: left > 0 ? `\u8FD9\u5F20\u5361\u5230 ${r.retiredAt.replace(/-/g, "/")} \u8FC7\u671F\u4E86\uFF0C\u8FD8\u5269 ${left} \u6B21\u6CA1\u7528\u5B8C\u3002\u60F3\u63A5\u7740\u7528\u5C31\u6539\u90A3\u7B14\u8BB0\u5F55\u7684\u6B21\u6570\u6216\u9891\u7387\u3002` : "\u8FD9\u7B14\u5206\u6B21\u8BB0\u5F55\u5DF2\u7ECF\u7528\u5B8C\u4E86\uFF0C\u6240\u4EE5\u81EA\u52A8\u7ED3\u8D26\u3002\u8FD8\u60F3\u63A5\u7740\u7528\u5C31\u6539\u90A3\u7B14\u8BB0\u5F55\u7684\u6B21\u6570\u6216\u9891\u7387\uFF0C\u6216\u8005\u53E6\u8BB0\u4E00\u7B14\u3002"
          })
        );
      }
      if (r.item.target) {
        const bar = el("div", { cls: "lg-svc-target" });
        const track = el("div", { cls: "lg-svc-target-track" });
        const fill = el("i", { cls: "lg-svc-target-fill" });
        fill.style.width = `${Math.max(2, Math.min(100, r.progress * 100))}%`;
        track.appendChild(fill);
        bar.appendChild(track);
        const hint = r.reached ? `\u5DF2\u56DE\u672C \xB7 \u4F4E\u4E8E ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}` : r.wontReach ? `\u5230\u4E0D\u4E86 ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}\uFF08\u4E00\u5171\u53EA\u6709 ${r.countTotal} \u6B21\uFF09` : `\u518D ${r.toTarget} ${r.unitLabel} \u5C31\u5230 ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}`;
        bar.appendChild(el("span", { cls: "lg-svc-target-hint" + (r.reached ? " is-done" : r.wontReach ? " is-warn" : ""), text: hint }));
        card.appendChild(bar);
      }
      if (r.idleDays >= IDLE_DAYS && r.active) {
        card.appendChild(el("div", { cls: "lg-svc-idle-hint", text: `${r.idleDays} \u5929\u6CA1\u6709\u4F7F\u7528\u8BB0\u5F55\uFF0C\u5206\u6BCD\u8FD8\u5728\u6DA8\u5417\uFF1F\u53EF\u4EE5\u6682\u505C\u8BA1\u4EF7` }));
      }
      const actions = el("div", { cls: "lg-svc-actions" });
      const cfg = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u8BBE\u7F6E" });
      cfg.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ServiceConfigModal(this.app, this.plugin, r, () => this.render()).open();
      });
      actions.appendChild(cfg);
      if (!r.retiredAt) {
        const pause = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: r.active ? "\u6682\u505C" : "\u7EE7\u7EED\u7528" });
        pause.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (r.active) {
            this.plugin.store.pauseService(r.entry.id);
            new Notice(`\u5DF2\u6682\u505C\u8BA1\u4EF7\uFF1A${r.entry.note || "\u8FD9\u4EF6\u4E1C\u897F"} \u7684\u5206\u6BCD\u4E0D\u518D\u589E\u957F`);
          } else {
            this.plugin.store.resumeService(r.entry.id);
            new Notice("\u5DF2\u91CD\u65B0\u5F00\u59CB\u7528\uFF0C\u65B0\u5F00\u4E86\u4E00\u6BB5");
          }
        });
        actions.appendChild(pause);
        const retire = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u9000\u5F79" });
        retire.addEventListener("click", (ev) => {
          ev.stopPropagation();
          new RetireModal(this.app, this.plugin, r.entry, () => this.render()).open();
        });
        actions.appendChild(retire);
      } else if (r.autoEnded) {
        const edit = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u6539\u8FD9\u7B14\u8BB0\u5F55" });
        edit.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.plugin.openEntry({ entry: r.entry });
        });
        actions.appendChild(edit);
      } else {
        const back = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u6062\u590D\u670D\u5F79" });
        back.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.plugin.store.restoreService(r.entry.id);
          new Notice("\u53C8\u4E0A\u5C97\u4E86");
        });
        actions.appendChild(back);
      }
      const remove = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u79FB\u51FA" });
      remove.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.plugin.store.removeService(r.entry.id);
        new Notice("\u5DF2\u79FB\u51FA\u5927\u4EF6\uFF08\u652F\u51FA\u8BB0\u5F55\u8FD8\u5728\uFF09");
      });
      actions.appendChild(remove);
      card.appendChild(actions);
      card.addEventListener("click", (ev) => {
        if (ev.target.closest("button")) return;
        this.plugin.openEntry({ entry: r.entry });
      });
      card.setAttribute("title", "\u70B9\u5361\u7247\u53EF\u4EE5\u6539\u8FD9\u6761\u652F\u51FA");
      return card;
    }
  };
  function kpi2(label, value, sub, cls = "") {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    return card;
  }

  // src/ui/batch-modal.ts
  var BatchEditModal = class extends Modal {
    constructor(app, plugin2, ids, onDone, initial = "category") {
      super(app);
      this.plugin = plugin2;
      this.ids = ids;
      this.onDone = onDone;
      this.categoryId = "";
      this.dateMode = "set";
      this.dateValue = todayISO();
      this.shiftDays = 0;
      this.mode = initial;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-batch");
      this.titleEl.setText(`\u6279\u91CF\u4FEE\u6539 \xB7 ${this.ids.length} \u7B14`);
      this.renderBody();
    }
    onClose() {
      clear(this.contentEl);
    }
    kinds() {
      const set = /* @__PURE__ */ new Set();
      const ids = new Set(this.ids);
      for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) set.add(e.kind);
      return set;
    }
    sum() {
      const ids = new Set(this.ids);
      return this.plugin.store.data.entries.filter((e) => ids.has(e.id)).reduce((s, e) => s + e.amount, 0);
    }
    renderBody() {
      const c = this.contentEl;
      clear(c);
      const { currency, decimal } = this.plugin.store.data.settings;
      const kinds = this.kinds();
      const mixed = kinds.size > 1;
      c.appendChild(
        el("div", {
          cls: "lg-batch-sum",
          text: `\u5408\u8BA1 ${fmtMoney(this.sum(), currency, decimal)} \xB7 ${[...kinds].map((k) => k === "income" ? "\u6536\u5165" : "\u652F\u51FA").join(" + ")}`
        })
      );
      const seg = el("div", { cls: "lg-seg" });
      [
        ["category", "\u6539\u5206\u7C7B"],
        ["date", "\u6539\u65E5\u671F"]
      ].forEach(([k, label]) => {
        const b = el("button", {
          cls: "lg-seg-btn" + (this.mode === k ? " is-active" : ""),
          attr: { type: "button" },
          text: label
        });
        b.addEventListener("click", () => {
          this.mode = k;
          this.renderBody();
        });
        seg.appendChild(b);
      });
      c.appendChild(seg);
      if (this.mode === "category") this.renderCategory(mixed, kinds);
      else this.renderDate(kinds);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u5E94\u7528" });
      ok.addEventListener("click", () => this.apply(mixed));
      footer.appendChild(ok);
      c.appendChild(footer);
    }
    renderCategory(mixed, kinds) {
      const c = this.contentEl;
      if (mixed) {
        c.appendChild(
          el("div", {
            cls: "lg-field-note is-warn",
            text: "\u9009\u4E2D\u7684\u8BB0\u5F55\u91CC\u65E2\u6709\u652F\u51FA\u4E5F\u6709\u6536\u5165\uFF0C\u5206\u7C7B\u662F\u4E24\u5957\u4F53\u7CFB\uFF0C\u6CA1\u6CD5\u4E00\u8D77\u6362\u3002\u5148\u6309\u7C7B\u578B\u7B5B\u4E00\u4E0B\u518D\u6539\u3002"
          })
        );
        return;
      }
      const kind = [...kinds][0] || "expense";
      const list = this.plugin.store.categoriesOf(kind).filter((x) => !x.archived);
      const counts = /* @__PURE__ */ new Map();
      const ids = new Set(this.ids);
      for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) counts.set(e.categoryId, (counts.get(e.categoryId) || 0) + 1);
      if (!this.categoryId && counts.size === 1) this.categoryId = [...counts.keys()][0];
      c.appendChild(el("div", { cls: "lg-field-note", text: `\u6539\u6210${kind === "expense" ? "\u652F\u51FA" : "\u6536\u5165"}\u5206\u7C7B\uFF1A` }));
      const grid = el("div", { cls: "lg-cat-grid" });
      list.forEach((cat) => {
        const hit = counts.get(cat.id) || 0;
        const chip = el("button", {
          cls: "lg-cat-chip" + (this.categoryId === cat.id ? " is-active" : ""),
          attr: { type: "button" },
          style: { "--chip": cat.color }
        });
        chip.appendChild(el("span", { cls: "lg-cat-emoji", text: cat.icon || "\u2022" }));
        chip.appendChild(el("span", { cls: "lg-cat-name", text: cat.name }));
        if (hit) chip.appendChild(el("span", { cls: "lg-cat-hit", text: String(hit) }));
        chip.addEventListener("click", () => {
          this.categoryId = cat.id;
          grid.querySelectorAll(".lg-cat-chip").forEach((n) => n.removeClass("is-active"));
          chip.addClass("is-active");
        });
        grid.appendChild(chip);
      });
      c.appendChild(grid);
    }
    renderDate(kinds) {
      const c = this.contentEl;
      const incomeOnly = kinds.size === 1 && kinds.has("income");
      const seg = el("div", { cls: "lg-seg lg-seg-sm" });
      [
        ["set", "\u8BBE\u4E3A\u540C\u4E00\u5929"],
        ["month", "\u53EA\u6362\u6708\u4EFD"],
        ["shift", "\u6574\u4F53\u5E73\u79FB"]
      ].forEach(([k, label]) => {
        const b = el("button", {
          cls: "lg-seg-btn" + (this.dateMode === k ? " is-active" : ""),
          attr: { type: "button" },
          text: label
        });
        b.addEventListener("click", () => {
          this.dateMode = k;
          this.renderBody();
        });
        seg.appendChild(b);
      });
      c.appendChild(seg);
      const row = el("div", { cls: "lg-field" });
      if (this.dateMode === "set") {
        row.appendChild(el("label", { cls: "lg-field-label", text: incomeOnly ? "\u6708\u4EFD" : "\u65E5\u671F" }));
        const input = el("input", { cls: "lg-input", attr: { type: incomeOnly ? "month" : "date" } });
        input.value = incomeOnly ? this.dateValue.slice(0, 7) : this.dateValue;
        input.addEventListener("change", () => {
          this.dateValue = input.value || todayISO();
        });
        row.appendChild(input);
        c.appendChild(row);
        c.appendChild(
          el("div", {
            cls: "lg-field-note",
            text: incomeOnly ? "\u6536\u5165\u53EA\u8BB0\u5230\u6708\uFF0C\u8FD9\u91CC\u9009\u6708\u4EFD\u5C31\u884C\u3002" : "\u6240\u6709\u9009\u4E2D\u7684\u8BB0\u5F55\u90FD\u4F1A\u53D8\u6210\u8FD9\u4E00\u5929\u3002\u6536\u5165\u8BB0\u5F55\u4F1A\u843D\u5230\u8FD9\u4E2A\u6708\u3002"
          })
        );
      } else if (this.dateMode === "month") {
        row.appendChild(el("label", { cls: "lg-field-label", text: "\u6708\u4EFD" }));
        const input = el("input", { cls: "lg-input", attr: { type: "month" } });
        input.value = this.dateValue.slice(0, 7);
        input.addEventListener("change", () => {
          this.dateValue = (input.value || todayISO().slice(0, 7)) + "-01";
        });
        row.appendChild(input);
        c.appendChild(row);
        c.appendChild(
          el("div", {
            cls: "lg-field-note",
            text: "\u53EA\u628A\u6708\u4EFD\u632A\u8FC7\u53BB\uFF0C\u5404\u81EA\u539F\u672C\u662F\u51E0\u53F7\u8FD8\u7559\u51E0\u53F7\uFF0831 \u53F7\u9047\u5230\u5C0F\u6708\u81EA\u52A8\u843D\u5230\u6708\u672B\uFF09\u3002"
          })
        );
      } else {
        row.appendChild(el("label", { cls: "lg-field-label", text: "\u5929\u6570" }));
        const input = el("input", { cls: "lg-input lg-input-num", attr: { type: "number", step: "1" } });
        input.value = String(this.shiftDays);
        input.addEventListener("input", () => {
          this.shiftDays = Number(input.value) || 0;
        });
        row.appendChild(input);
        const unit = el("span", { cls: "lg-field-suffix", text: "\u5929\uFF08\u8D1F\u6570\u5F80\u524D\u632A\uFF09" });
        row.appendChild(unit);
        c.appendChild(row);
        c.appendChild(el("div", { cls: "lg-field-note", text: "\u4F8B\uFF1A\u586B -1 \u5168\u90E8\u63D0\u524D\u4E00\u5929\uFF1B\u586B 30 \u5168\u90E8\u5F80\u540E\u63A8\u4E00\u4E2A\u6708\u5DE6\u53F3\u3002\u6536\u5165\u6309\u7ED3\u679C\u6240\u5728\u7684\u6708\u4EFD\u5F52\u7C7B\u3002" }));
      }
    }
    apply(mixed) {
      const store2 = this.plugin.store;
      if (this.mode === "category") {
        if (mixed) return;
        if (!this.categoryId) {
          new Notice("\u5148\u9009\u4E00\u4E2A\u76EE\u6807\u5206\u7C7B");
          return;
        }
        const n = store2.updateMany(this.ids, { categoryId: this.categoryId });
        new Notice(`\u5DF2\u628A ${n} \u7B14\u6539\u6210\u300C${store2.category(this.categoryId)?.name || ""}\u300D`);
      } else if (this.dateMode === "set") {
        const n = store2.updateMany(this.ids, { date: this.dateValue });
        new Notice(`\u5DF2\u628A ${n} \u7B14\u7684\u65E5\u671F\u6539\u6210 ${this.dateValue}`);
      } else if (this.dateMode === "month") {
        const month = this.dateValue.slice(0, 7);
        const n = store2.setMonthMany(this.ids, month);
        new Notice(`\u5DF2\u628A ${n} \u7B14\u632A\u5230 ${month}`);
      } else {
        if (!this.shiftDays) {
          new Notice("\u586B\u4E00\u4E2A\u975E 0 \u7684\u5929\u6570");
          return;
        }
        const n = store2.shiftMany(this.ids, this.shiftDays);
        new Notice(`\u5DF2\u628A ${n} \u7B14\u6574\u4F53${this.shiftDays > 0 ? "\u5F80\u540E" : "\u5F80\u524D"}\u632A ${Math.abs(this.shiftDays)} \u5929`);
      }
      this.onDone();
      this.close();
    }
  };

  // src/ui/merge-spread-modal.ts
  var FREQ_LABEL = {
    day: "\u6BCF\u5929",
    week: "\u6BCF\u5468",
    biweek: "\u6BCF\u4E24\u5468",
    month: "\u6BCF\u6708"
  };
  var MergeSpreadModal = class extends Modal {
    constructor(app, plugin2, entries, onDone) {
      super(app);
      this.plugin = plugin2;
      this.entries = entries;
      this.onDone = onDone;
      const sorted = entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
      const total = sorted.reduce((s, e) => s + e.amount, 0);
      this.totalRaw = String(Math.round(total * 100) / 100);
      this.countRaw = String(sorted.length);
      this.from = sorted[0]?.date.slice(0, 10) || "";
      const gaps = [];
      for (let i = 1; i < sorted.length; i++) {
        gaps.push(gapDays(sorted[i - 1].date.slice(0, 10), sorted[i].date.slice(0, 10)));
      }
      gaps.sort((a, b) => a - b);
      this.freq = gaps.length ? guessFreq(gaps[Math.floor(gaps.length / 2)]) : "week";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-merge");
      this.titleEl.setText("\u5E76\u5165\u6210\u4E00\u7B14\u5206\u6B21\u652F\u51FA");
      this.render();
    }
    count() {
      const n = Number((this.countRaw || "").replace(/[^\d]/g, ""));
      return Number.isFinite(n) ? clamp(n, 0, 999) : 0;
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const sorted = this.entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const names = [...new Set(sorted.map((e) => e.note).filter(Boolean))];
      const sumEl = el("div", { cls: "lg-spread-sum" });
      const paint = () => {
        const n = this.count();
        const total = evalAmount(this.totalRaw) ?? 0;
        sumEl.removeClass("is-error");
        if (n < 2) {
          sumEl.setText("\u81F3\u5C11 2 \u6B21\u624D\u7B97\u5206\u6B21");
          sumEl.addClass("is-error");
          return;
        }
        if (!(total > 0)) {
          sumEl.setText("\u91D1\u989D\u8981\u5927\u4E8E 0");
          sumEl.addClass("is-error");
          return;
        }
        const until = spreadDate(this.from, n - 1, this.freq);
        sumEl.setText(`\u6BCF\u6B21 ${fmtMoney(total / n, cur, dec)} \xB7 \u6574\u7B14 ${fmtMoney(total, cur, dec)} \xB7 \u4ECE ${this.from} \u8D77\uFF0C${FREQ_LABEL[this.freq]}\u4E00\u6B21\uFF0C\u5230 ${until} \u7ED3\u675F`);
      };
      c.appendChild(
        el("div", {
          cls: "lg-merge-lead",
          text: `\u628A\u8FD9 ${sorted.length} \u7B14\u5408\u6210\u4E00\u7B14\uFF0C\u4E4B\u540E\u6309\u6B21\u6570\u644A\u56DE\u65E5\u5386 \u2014\u2014 \u6708\u5EA6\u7EDF\u8BA1\u51E0\u4E4E\u4E0D\u53D8\uFF0C\u4F46\u300C\u7B14\u300D\u53D8\u56DE\u4E00\u7B14\u3002`
        })
      );
      const list = el("div", { cls: "lg-merge-list" });
      list.appendChild(
        el("div", {
          cls: "lg-merge-list-head",
          text: `${names.length === 1 ? names[0] : names.slice(0, 3).join(" / ") || "\u672A\u547D\u540D"} \xB7 ${first.date} \u2192 ${last.date}`
        })
      );
      sorted.slice(0, 5).forEach((e) => {
        list.appendChild(el("div", { cls: "lg-merge-row", text: `${e.date}\u3000${e.note || "\u2014"}\u3000${fmtMoney(e.amount, cur, dec)}` }));
      });
      if (sorted.length > 5) list.appendChild(el("div", { cls: "lg-merge-more", text: `\u2026\u8FD8\u6709 ${sorted.length - 5} \u7B14` }));
      c.appendChild(list);
      const totalRow = el("div", { cls: "lg-field" });
      totalRow.appendChild(el("label", { cls: "lg-field-label", text: "\u6574\u7B14\u91D1\u989D" }));
      const totalInput = el("input", { cls: "lg-input", attr: { type: "text", inputmode: "decimal" } });
      totalInput.value = this.totalRaw;
      totalInput.addEventListener("input", () => {
        this.totalRaw = totalInput.value;
        paint();
      });
      totalRow.appendChild(totalInput);
      totalRow.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u9ED8\u8BA4\u662F\u8FD9\u4E9B\u8BB0\u5F55\u7684\u5408\u8BA1\uFF0C\u4E00\u822C\u4E0D\u7528\u6539\uFF1B\u6539\u4E86\u5C31\u6309\u65B0\u91D1\u989D\u644A\u3002" }));
      c.appendChild(totalRow);
      const countRow = el("div", { cls: "lg-spread-row lg-merge-row-line" });
      countRow.appendChild(el("span", { cls: "lg-spread-label", text: "\u4E00\u5171" }));
      const countInput = el("input", { cls: "lg-input lg-spread-count", attr: { type: "number", min: "2", max: "999" } });
      countInput.value = this.countRaw;
      countInput.addEventListener("input", () => {
        this.countRaw = countInput.value;
        paint();
      });
      countRow.appendChild(countInput);
      countRow.appendChild(el("span", { cls: "lg-spread-label", text: "\u6B21\uFF0C\u8282\u594F" }));
      const freqSel = el("select", { cls: "lg-input lg-spread-freq" });
      ["week", "biweek", "month", "day"].forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f;
        opt.textContent = FREQ_LABEL[f];
        if (f === this.freq) opt.selected = true;
        freqSel.appendChild(opt);
      });
      freqSel.addEventListener("change", () => {
        this.freq = freqSel.value;
        paint();
      });
      countRow.appendChild(freqSel);
      c.appendChild(countRow);
      const fromRow = el("div", { cls: "lg-field" });
      fromRow.appendChild(el("label", { cls: "lg-field-label", text: "\u7B2C\u4E00\u6B21\u7684\u65E5\u671F" }));
      const fromInput = el("input", { cls: "lg-input", attr: { type: "date" } });
      fromInput.value = this.from;
      fromInput.addEventListener("change", () => {
        this.from = fromInput.value || this.from;
        paint();
      });
      fromRow.appendChild(fromInput);
      c.appendChild(fromRow);
      c.appendChild(sumEl);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u5E76\u5165\u6210\u4E00\u7B14" });
      ok.addEventListener("click", () => {
        const n = this.count();
        const total = evalAmount(this.totalRaw);
        if (n < 2) {
          new Notice("\u81F3\u5C11 2 \u6B21");
          return;
        }
        if (total === null || total <= 0) {
          new Notice("\u91D1\u989D\u4E0D\u5BF9\u52B2");
          return;
        }
        const made = this.plugin.store.mergeIntoSpread(
          this.entries.map((e) => e.id),
          { count: n, freq: this.freq, from: this.from, total }
        );
        if (!made) {
          new Notice("\u5E76\u5165\u5931\u8D25\uFF1A\u9700\u8981\u81F3\u5C11 2 \u7B14\u652F\u51FA");
          return;
        }
        new Notice(`\u5DF2\u5E76\u5165\u6210\u4E00\u7B14\uFF0C\u5206 ${n} \u6B21`);
        this.onDone?.();
        this.close();
      });
      footer.appendChild(ok);
      c.appendChild(footer);
      paint();
    }
  };

  // src/ui/merge-items-modal.ts
  var MergeItemsModal = class extends Modal {
    constructor(app, plugin2, entries, onDone) {
      super(app);
      this.plugin = plugin2;
      this.entries = entries;
      this.onDone = onDone;
      const sorted = entries.slice().sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      this.entries = sorted;
      this.kind = sorted[0]?.kind || "expense";
      this.items = itemsFromRecords(sorted);
      this.note = autoNoteOf(this.items);
      const latest = sorted.map((e) => e.date).slice().sort().pop();
      this.date = this.kind === "income" ? (latest || "").slice(0, 7) : (latest || "").slice(0, 10);
      const top = sorted.slice().sort((a, b) => b.amount - a.amount)[0];
      this.categoryId = top?.categoryId || "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-merge");
      this.titleEl.setText("\u5E76\u6210\u4E00\u6761");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    total() {
      return Math.round(this.items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const n = this.entries.length;
      c.appendChild(
        el("div", {
          cls: "lg-merge-lead",
          text: `\u628A\u8FD9 ${n} \u7B14\u5E76\u6210\u4E00\u6761\uFF08${this.items.length} \u9879\u660E\u7EC6\uFF09\uFF1A\u660E\u7EC6\u91CC\u53EA\u5360\u4E00\u884C ${fmtMoney(Math.abs(this.total()), cur, dec)}${this.items.some((it) => it.amount < 0) ? "\uFF08\u51C0\u989D\uFF09" : ""}\uFF0C\u70B9\u5F00\u80FD\u770B\u5230\u91CC\u9762\u6BCF\u4E00\u9879\u3002`
        })
      );
      const list = el("div", { cls: "lg-merge-list" });
      list.appendChild(el("div", { cls: "lg-merge-list-head", text: `\u660E\u7EC6 \xB7 ${this.items.length} \u9879` }));
      const showDate = this.items.some((it) => it.date);
      this.items.slice(0, 8).forEach((it) => {
        const stamp = showDate ? `${it.date ? it.date.slice(5) : "\u2014\u2014"}\u3000` : "";
        list.appendChild(el("div", { cls: "lg-merge-row", text: `${stamp}${it.note || "\u2014"}\u3000${fmtMoney(it.amount, cur, dec)}` }));
      });
      if (this.items.length > 8) {
        list.appendChild(el("div", { cls: "lg-merge-more", text: `\u2026\u8FD8\u6709 ${this.items.length - 8} \u9879` }));
      }
      c.appendChild(list);
      const nameRow = el("div", { cls: "lg-field" });
      nameRow.appendChild(el("label", { cls: "lg-field-label", text: "\u8FD9\u4E00\u7B14\u53EB\u4EC0\u4E48" }));
      const nameInput = el("input", {
        cls: "lg-input",
        attr: { type: "text", placeholder: "\u7559\u7A7A\u5C31\u81EA\u52A8\u7528\u7B2C\u4E00\u9879", autocomplete: "off" }
      });
      nameInput.value = this.note;
      nameInput.addEventListener("input", () => {
        this.note = nameInput.value;
      });
      nameRow.appendChild(nameInput);
      c.appendChild(nameRow);
      const meta = el("div", { cls: "lg-merge-meta" });
      const dateField = el("div", { cls: "lg-field" });
      dateField.appendChild(el("label", { cls: "lg-field-label", text: this.kind === "income" ? "\u6708\u4EFD" : "\u65E5\u671F" }));
      const dateInput = el("input", {
        cls: "lg-input",
        attr: { type: this.kind === "income" ? "month" : "date" }
      });
      dateInput.value = this.date;
      dateInput.addEventListener("change", () => {
        this.date = dateInput.value || this.date;
      });
      dateField.appendChild(dateInput);
      meta.appendChild(dateField);
      const catField = el("div", { cls: "lg-field" });
      catField.appendChild(el("label", { cls: "lg-field-label", text: "\u5206\u7C7B" }));
      const sel = el("select", { cls: "lg-input" });
      this.plugin.store.categoriesOf(this.kind).forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.id;
        opt.textContent = cat.name;
        if (cat.id === this.categoryId) opt.selected = true;
        sel.appendChild(opt);
      });
      if (!sel.value && sel.options.length) sel.selectedIndex = 0;
      this.categoryId = sel.value;
      sel.addEventListener("change", () => {
        this.categoryId = sel.value;
      });
      catField.appendChild(sel);
      const catIds = new Set(this.entries.map((e) => e.categoryId));
      if (catIds.size > 1) {
        catField.appendChild(
          el("div", { cls: "lg-field-note is-block", text: `\u8FD9\u51E0\u7B14\u539F\u672C\u5206\u5C5E ${catIds.size} \u4E2A\u5206\u7C7B\uFF0C\u5E76\u5B8C\u90FD\u7B97\u5728\u9009\u4E2D\u7684\u8FD9\u4E2A\u91CC\u3002` })
        );
      }
      meta.appendChild(catField);
      c.appendChild(meta);
      const lost = [];
      if (this.entries.some((e) => this.plugin.store.isService(e.id))) lost.push("\u5927\u4EF6\u6536\u7F16");
      if (this.entries.some((e) => e.temp)) lost.push("\u4F1A\u51FA\u6389\uFF08\u6309\u5B9E\u9645\u652F\u51FA\u5E76\u8FDB\u6765\uFF09");
      if (this.entries.some((e) => e.sub)) lost.push("\u8BA2\u9605\u6807\u8BB0");
      if (this.entries.some((e) => e.spread)) lost.push("\u5206\u6B21\u7684\u644A\u6CD5");
      if (this.entries.some((e) => e.cardId)) lost.push("\u50A8\u503C\u5361\u5F52\u5C5E");
      if (this.entries.some((e) => e.mark)) lost.push("\u7CDF\u4E86 / \u8D5A\u4E86 \u7684\u8BB0\u53F7");
      if (this.entries.some((e) => e.memo)) lost.push("\u5907\u6CE8");
      if (lost.length) {
        c.appendChild(el("div", { cls: "lg-field-note is-block", text: `\u8FD9\u51E0\u7B14\u4E0A\u7684${lost.join("\u3001")}\u5E76\u5B8C\u5C31\u6CA1\u6709\u4E86 \u2014\u2014 \u4E00\u6761\u8BB0\u5F55\u53EA\u80FD\u6709\u4E00\u79CD\u8BB0\u6CD5\u3002` }));
      }
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u5E76\u6210\u4E00\u6761" });
      ok.addEventListener("click", () => this.commit());
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => {
        nameInput.focus();
        nameInput.select();
      }, 30);
    }
    commit() {
      const made = this.plugin.store.mergeIntoItems(
        this.entries.map((e) => e.id),
        { note: this.note, date: this.date, categoryId: this.categoryId }
      );
      if (!made) {
        new Notice("\u5E76\u5165\u5931\u8D25\uFF1A\u8981\u81F3\u5C11 2 \u7B14\u3001\u540C\u4E00\u7C7B\u578B\uFF0C\u800C\u4E14\u5408\u8D77\u6765\u7684\u65B9\u5411\u4E0D\u80FD\u548C\u539F\u6765\u76F8\u53CD");
        return;
      }
      new Notice(`\u5DF2\u5E76\u6210\u4E00\u6761 \xB7 ${made.items?.length || 0} \u9879\u660E\u7EC6`);
      this.onDone?.();
      this.close();
    }
  };

  // src/ui/project-modal.ts
  var ProjectModal = class extends Modal {
    constructor(app, plugin2, project, seed2, onDone) {
      super(app);
      this.plugin = plugin2;
      this.project = project;
      this.onDone = onDone;
      this.name = project?.name || seed2?.note || "";
      this.note = project?.note || "";
      this.refund = project?.refund ? String(project.refund) : "";
      this.refundDate = project?.refundDate || "";
      this.entryIds = project ? [...project.entryIds] : seed2 ? [seed2.id] : [];
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-project");
      this.titleEl.setText(this.project ? `\u9879\u76EE \xB7 ${this.project.name}` : "\u65B0\u5EFA\u9879\u76EE");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u4E00\u4EF6\u4E8B\u5206\u597D\u51E0\u6B21\u82B1\u94B1\uFF08\u62CD\u7247 \u2192 \u62D4\u7259 \u2192 \u590D\u8BCA\uFF09\uFF0C\u628A\u5B83\u4EEC\u5F52\u5230\u4E00\u8D77\u770B\u603B\u8D26\u3002\u62A5\u9500\u586B\u5728\u8FD9\u91CC\uFF0C\u4E0D\u7528\u518D\u8BB0\u4E00\u7B14\u6536\u5165\u3002"
        })
      );
      const nameField = el("div", { cls: "lg-field" });
      nameField.appendChild(el("label", { cls: "lg-field-label", text: "\u8FD9\u4EF6\u4E8B\u53EB\u4EC0\u4E48" }));
      const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u62D4\u667A\u9F7F\u3001\u88C5\u4FEE\u3001\u5A5A\u793C\u2026", autocomplete: "off" } });
      nameInput.value = this.name;
      nameInput.addEventListener("input", () => this.name = nameInput.value);
      nameInput.addEventListener("keydown", (ev) => ev.stopPropagation());
      nameField.appendChild(nameInput);
      c.appendChild(nameField);
      const noteField = el("div", { cls: "lg-field" });
      noteField.appendChild(el("label", { cls: "lg-field-label", text: "\u5907\u6CE8" }));
      const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u6BD4\u5982\u300C\u5355\u4F4D\u8865\u5145\u533B\u7597\u62A5\u4E00\u534A\u300D", autocomplete: "off" } });
      noteInput.value = this.note;
      noteInput.addEventListener("input", () => this.note = noteInput.value);
      noteInput.addEventListener("keydown", (ev) => ev.stopPropagation());
      noteField.appendChild(noteInput);
      c.appendChild(noteField);
      const refundRow = el("div", { cls: "lg-project-refund" });
      const amountField = el("div", { cls: "lg-field" });
      amountField.appendChild(el("label", { cls: "lg-field-label", text: "\u62A5\u9500 / \u9000\u56DE\u6765\u7684\u94B1" }));
      const refundInput = el("input", { cls: "lg-input", attr: { type: "number", min: "0", step: "0.01", placeholder: "\u6CA1\u6709\u5C31\u7559\u7A7A" } });
      refundInput.value = this.refund;
      refundInput.addEventListener("input", () => {
        this.refund = refundInput.value;
        this.paintTotals(cur, dec);
      });
      amountField.appendChild(refundInput);
      refundRow.appendChild(amountField);
      const dateField = el("div", { cls: "lg-field" });
      dateField.appendChild(el("label", { cls: "lg-field-label", text: "\u5230\u8D26\u65E5\u671F" }));
      const dateInput = el("input", { cls: "lg-input", attr: { type: "date" } });
      dateInput.value = this.refundDate;
      dateInput.addEventListener("change", () => this.refundDate = dateInput.value);
      dateField.appendChild(dateInput);
      refundRow.appendChild(dateField);
      c.appendChild(refundRow);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u62A5\u56DE\u6765\u7684\u94B1\u4ECE\u51C0\u652F\u51FA\u91CC\u62B5\u6389\uFF0C\u4E0D\u8BB0\u6210\u6536\u5165 \u2014\u2014 \u4E0D\u7136\u8FD9\u4E2A\u6708\u7684\u6536\u5165\u4F1A\u663E\u5F97\u51ED\u7A7A\u591A\u4E86\u4E00\u7B14\u3002"
        })
      );
      c.appendChild(el("div", { cls: "lg-cfg-label", text: "\u8FD9\u4EF6\u4E8B\u82B1\u4E86\u54EA\u51E0\u7B14" }));
      this.listEl = el("div", { cls: "lg-project-list" });
      c.appendChild(this.listEl);
      this.paintMembers(cur, dec);
      const add = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u4ECE\u8D26\u672C\u6311\u4E00\u7B14" });
      add.addEventListener("click", () => {
        new ProjectEntryPickerModal(this.app, this.plugin, this.entryIds, (id) => {
          if (!this.entryIds.includes(id)) this.entryIds.push(id);
          this.paintMembers(cur, dec);
        }).open();
      });
      c.appendChild(add);
      this.totalEl = el("div", { cls: "lg-project-total" });
      c.appendChild(this.totalEl);
      this.paintTotals(cur, dec);
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.project) {
        const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u9664\u9879\u76EE" });
        del.addEventListener("click", () => {
          new ConfirmModal(this.app, {
            title: "\u5220\u9664\u8FD9\u4E2A\u9879\u76EE\uFF1F",
            message: `\u300C${this.project?.name || "\u8FD9\u4E2A\u9879\u76EE"}\u300D\u4F1A\u88AB\u5220\u6389\uFF0C\u91CC\u9762\u7684\u8BB0\u5F55**\u4E0D\u4F1A**\u8DDF\u7740\u5220\uFF0C\u53EA\u662F\u4E0D\u518D\u5F52\u5728\u4E00\u8D77\u3002\u62A5\u9500\u91D1\u989D\u4E5F\u4F1A\u4E00\u8D77\u6CA1\u3002`,
            confirmText: "\u5220\u9664",
            danger: true,
            onConfirm: () => {
              if (this.project) this.plugin.store.deleteProject(this.project.id);
              new Notice("\u5DF2\u5220\u9664\u9879\u76EE");
              this.onDone?.();
              this.close();
            }
          }).open();
        });
        footer.appendChild(del);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: this.project ? "\u4FDD\u5B58" : "\u5EFA\u597D" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => nameInput.focus(), 20);
    }
    paintMembers(cur, dec) {
      const list = this.listEl;
      clear(list);
      const entries = this.entryIds.map((id) => this.plugin.store.getEntry(id)).filter((e) => !!e).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      if (!entries.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u6709\u5F52\u8FDB\u6765\u7684\u8BB0\u5F55\u3002\u4E0B\u9762\u6311\u51E0\u7B14\uFF0C\u6216\u8005\u4ECE\u4EFB\u610F\u4E00\u6761\u8BB0\u5F55\u7684\u53F3\u952E\u83DC\u5355\u8FDB\u6765\u3002" }));
        return;
      }
      entries.forEach((e) => {
        const row = el("div", { cls: "lg-project-row" });
        row.appendChild(el("span", { cls: "lg-project-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-project-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(
          el("span", {
            cls: "lg-project-amt " + (e.kind === "income" ? "is-income" : "is-expense"),
            text: (e.kind === "income" ? "+" : "\u2212") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
          })
        );
        const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u79FB\u51FA\u8FD9\u4E2A\u9879\u76EE\uFF08\u8BB0\u5F55\u672C\u8EAB\u4E0D\u5220\uFF09" }, text: "\u79FB\u51FA" });
        rm.addEventListener("click", () => {
          this.entryIds = this.entryIds.filter((id) => id !== e.id);
          this.paintMembers(cur, dec);
          this.paintTotals(cur, dec);
        });
        row.appendChild(rm);
        list.appendChild(row);
      });
    }
    paintTotals(cur, dec) {
      if (!this.totalEl) return;
      const host = this.totalEl;
      clear(host);
      const entries = this.entryIds.map((id) => this.plugin.store.getEntry(id)).filter((e) => !!e);
      let expense = 0;
      let income = 0;
      for (const e of entries) {
        if (e.kind === "income") income += e.amount;
        else expense += netOf(e);
      }
      const refund = Math.max(0, Number(this.refund) || 0);
      const recovered = Math.round((income + refund) * 100) / 100;
      const net = Math.round((expense - recovered) * 100) / 100;
      host.appendChild(el("span", { cls: "lg-project-total-item", text: `\u652F\u51FA ${fmtMoney(expense, cur, dec)}` }));
      if (recovered > 0) {
        host.appendChild(el("span", { cls: "lg-project-total-item is-recovered", text: `\u56DE\u6536 ${fmtMoney(recovered, cur, dec)}` }));
      }
      host.appendChild(
        el("span", {
          cls: "lg-project-total-item is-net" + (net < 0 ? " is-income" : ""),
          text: `\u51C0\u652F\u51FA ${fmtMoney(net, cur, dec)}`
        })
      );
    }
    save() {
      const refund = Number(this.refund);
      const patch = {
        name: this.name,
        refund: Number.isFinite(refund) && refund > 0 ? refund : void 0,
        refundDate: this.refundDate || void 0,
        note: this.note || void 0
      };
      const project = this.project ? this.plugin.store.updateProject(this.project.id, patch) : this.plugin.store.addProject(patch);
      if (!project) return;
      this.plugin.store.setProjectEntries(project.id, this.entryIds);
      new Notice(this.project ? "\u5DF2\u4FDD\u5B58\u9879\u76EE" : `\u5DF2\u5F52\u5230\u300C${project.name}\u300D`);
      this.onDone?.();
      this.close();
    }
  };
  var ProjectPickerModal = class extends Modal {
    constructor(app, plugin2, entry, onDone) {
      super(app);
      this.plugin = plugin2;
      this.entry = entry;
      this.onDone = onDone;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-project-pick");
      this.titleEl.setText(`\u5F52\u5230\u9879\u76EE \xB7 ${this.entry.note || "\u8FD9\u7B14"}`);
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const rows = projectRows(this.plugin.store.data);
      const current2 = this.plugin.store.projectOfEntry(this.entry.id);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u4E00\u7B14\u8BB0\u5F55\u53EA\u5F52\u4E00\u4E2A\u9879\u76EE\u3002\u6311\u4E00\u4EF6\u5DF2\u6709\u7684\u4E8B\uFF0C\u5B83\u5C31\u4ECE\u539F\u6765\u7684\u5730\u65B9\u632A\u8FC7\u6765\u3002"
        })
      );
      const create = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u65B0\u5EFA\u4E00\u4E2A\u9879\u76EE" });
      create.addEventListener("click", () => {
        this.close();
        new ProjectModal(this.app, this.plugin, void 0, this.entry, this.onDone).open();
      });
      c.appendChild(create);
      const list = el("div", { cls: "lg-pick-list" });
      c.appendChild(list);
      if (!rows.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u6709\u9879\u76EE\u3002\u4E0A\u9762\u65B0\u5EFA\u4E00\u4E2A\uFF0C\u8FD9\u7B14\u5C31\u5F52\u8FDB\u53BB\u4E86\u3002" }));
        return;
      }
      rows.forEach((r) => {
        const on = current2?.id === r.project.id;
        const row = el("button", { cls: "lg-pick-row is-project" + (on ? " is-selected" : ""), attr: { type: "button" } });
        row.appendChild(el("span", { cls: "lg-pick-name", text: r.project.name }));
        row.appendChild(el("span", { cls: "lg-project-pick-meta", text: `${r.count} \u7B14 \xB7 \u51C0\u652F\u51FA ${fmtMoney(r.net, cur, dec)}` }));
        if (on) row.appendChild(el("span", { cls: "lg-project-pick-tag", text: "\u5F53\u524D" }));
        row.addEventListener("click", () => {
          if (on) {
            this.close();
            return;
          }
          const ids = [...r.project.entryIds, this.entry.id];
          this.plugin.store.setProjectEntries(r.project.id, ids);
          new Notice(`\u5DF2\u5F52\u5230\u300C${r.project.name}\u300D`);
          this.onDone?.();
          this.close();
        });
        list.appendChild(row);
      });
      if (current2) {
        const out = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "\u79FB\u51FA\u9879\u76EE" });
        out.addEventListener("click", () => {
          this.plugin.store.removeFromProject(this.entry.id);
          new Notice("\u5DF2\u79FB\u51FA\u9879\u76EE");
          this.onDone?.();
          this.close();
        });
        c.appendChild(out);
      }
    }
  };
  var ProjectEntryPickerModal = class extends Modal {
    constructor(app, plugin2, exclude, onPick) {
      super(app);
      this.plugin = plugin2;
      this.exclude = exclude;
      this.onPick = onPick;
      this.query = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-extra");
      this.titleEl.setText("\u6311\u4E00\u7B14\u5F52\u8FDB\u8FD9\u4EF6\u4E8B");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u652F\u51FA\u7B97\u8FDB\u8FD9\u4EF6\u4E8B\u7684\u6210\u672C\uFF1B\u6536\u8FDB\u6765\u7684\u94B1\u7B97\u56DE\u6536\uFF0C\u548C\u62A5\u9500\u4E00\u6837\u4ECE\u51C0\u652F\u51FA\u91CC\u62B5\u6389\u3002"
        })
      );
      const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u641C\u540D\u79F0 / \u5907\u6CE8\u2026" } });
      search.value = this.query;
      let composing = false;
      search.addEventListener("compositionstart", () => {
        composing = true;
      });
      search.addEventListener("compositionend", () => {
        composing = false;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("input", () => {
        if (composing) return;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("keydown", (ev) => ev.stopPropagation());
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.renderList();
      window.setTimeout(() => search.focus(), 20);
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const q = this.query.trim().toLowerCase();
      const rows = this.plugin.store.data.entries.filter((e) => !this.exclude.includes(e.id)).filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).slice(0, 80);
      if (!rows.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5F55" : "\u6CA1\u6709\u53EF\u6311\u7684\u8BB0\u5F55\u4E86" }));
        return;
      }
      rows.forEach((e) => {
        const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(
          el("span", {
            cls: "lg-pick-amt " + (e.kind === "income" ? "is-income" : ""),
            text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
          })
        );
        row.addEventListener("click", () => {
          this.onPick(e.id);
          this.close();
        });
        list.appendChild(row);
      });
    }
  };

  // src/ui/trip-settle.ts
  function settleOfRow(r) {
    return {
      cost: r.cost,
      allowance: r.allowance,
      expected: r.expected,
      received: r.received,
      net: r.netIncome,
      diff: r.diff,
      settled: r.settled
    };
  }
  function tripSettleItems(s, cur, dec) {
    const out = [];
    out.push(el("span", { cls: "lg-trip-sum-item", text: `\u57AB\u4ED8 ${fmtMoney(s.cost, cur, dec)}` }));
    out.push(el("span", { cls: "lg-trip-sum-item", text: `\u8865\u8D34 ${fmtMoney(s.allowance, cur, dec)}` }));
    out.push(el("span", { cls: "lg-trip-sum-item", text: `\u5E94\u62A5 ${fmtMoney(s.expected, cur, dec)}` }));
    out.push(
      el("span", { cls: "lg-trip-sum-item" + (s.received ? " is-income" : ""), text: `\u5230\u8D26 ${fmtMoney(s.received, cur, dec)}` })
    );
    if (s.settled) {
      out.push(el("span", { cls: "lg-trip-sum-item is-net", text: `\u51C0\u6536\u5165 ${fmtMoney(s.net, cur, dec)}` }));
      if (Math.abs(s.diff) >= 5e-3) {
        out.push(
          el("span", {
            cls: "lg-trip-sum-item " + (s.diff > 0 ? "is-over" : "is-under"),
            text: (s.diff > 0 ? "\u591A\u62A5 " : "\u5C11\u62A5 ") + fmtMoney(Math.abs(s.diff), cur, dec)
          })
        );
      }
    }
    return out;
  }
  function tripSettleBlock(r, cur, dec) {
    const box = el("div", { cls: "lg-lnote-settle" });
    const s = settleOfRow(r);
    tripSettleItems(s, cur, dec).forEach((n) => box.appendChild(n));
    return box;
  }

  // src/ui/list-view.ts
  var CHUNK = 200;
  var ListView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
      /** 拖拽框选 */
      this.dragging = false;
      this.anchor = null;
      this.lastIdx = null;
      /** 拖拽过程中鼠标最后停在哪一行，松手后用它作为 shift 连选的起点 */
      this.hoverIdx = null;
      this.selected = /* @__PURE__ */ new Set();
      this.rows = [];
      this.visible = CHUNK;
      this.sort = { key: "date", desc: true };
      this.qTimer = null;
      /** 筛选项里的搜索框是不是正在被用着 —— 整页重画后要抢回焦点 */
      this.qFocused = false;
      /** 「自定义」那两个日期框里，哪一个正在被敲 —— 这时候不能整页重画 */
      this.dateFocus = null;
      /** 打字期间被推迟的那次整页重画，等这一格离开再补上 */
      this.pendingRender = false;
      this.listHost = null;
      this.statEl = null;
      /** 明细页顶部的「项目」：哪几件是展开的。只存在内存里，切走再回来恢复原样 */
      this.expandedProjects = /* @__PURE__ */ new Set();
      this.bodyEl = null;
      this.selBarEl = null;
      this.selCountEl = null;
      this.selSumEl = null;
    }
    getViewType() {
      return VIEW_TYPE_LIST;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C \xB7 \u660E\u7EC6";
    }
    getIcon() {
      return "list";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
      this.detachDrag?.();
      if (this.qTimer) window.clearTimeout(this.qTimer);
    }
    get filter() {
      if (!this.plugin.ui.list) {
        this.plugin.ui.list = { kind: "all", cats: [], preset: "all", from: "", to: "", q: "" };
      }
      return this.plugin.ui.list;
    }
    /* ---------------- 渲染 ---------------- */
    render() {
      if (this.dateFocus) {
        this.pendingRender = true;
        this.refreshList();
        return;
      }
      this.pendingRender = false;
      this.detachDrag?.();
      this.detachDrag = void 0;
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const rows = this.filtered();
      this.rows = rows;
      this.pruneSelection();
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "list", {
          title: "\u5168\u90E8\u8BB0\u5F55",
          onAdd: () => this.plugin.openEntry({ date: todayISO() }),
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page lg-list-page" });
      page.appendChild(this.buildProjects(cur, dec));
      page.appendChild(this.buildFilterBar(rows, cur, dec));
      this.listHost = el("div", { cls: "lg-lhost" });
      page.appendChild(this.listHost);
      if (!data2.entries.length) {
        const box = el("div", { cls: "lg-empty" });
        box.appendChild(el("div", { cls: "lg-empty-icon", text: "\u{1F5C2}" }));
        box.appendChild(el("div", { cls: "lg-empty-title", text: "\u8FD8\u6CA1\u6709\u8BB0\u5F55" }));
        box.appendChild(el("div", { cls: "lg-empty-desc", text: "\u5148\u5728\u300C\u6708\u300D\u91CC\u8BB0\u51E0\u7B14\uFF0C\u6216\u8005\u4ECE\u8BBE\u7F6E\u91CC\u5BFC\u5165 CSV\u3002" }));
        this.listHost.appendChild(box);
        this.bodyEl = null;
      } else {
        this.paintList();
      }
      c.appendChild(page);
      restoreScroll();
      c.appendChild(this.buildSelBar(cur, dec));
      this.paint();
    }
    /** 只重画表格（含「再显示 N 条」和页脚），筛选条一律不碰 */
    paintList() {
      const host = this.listHost;
      if (!host) return;
      this.detachDrag?.();
      this.detachDrag = void 0;
      clear(host);
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const rows = this.rows;
      const table = el("div", { cls: "lg-ltable" });
      table.appendChild(this.buildHead());
      const body = el("div", { cls: "lg-lbody" });
      this.bodyEl = body;
      this.renderRows(body, rows, cur, dec);
      table.appendChild(body);
      host.appendChild(table);
      if (rows.length > this.visible) {
        const more = el("button", {
          cls: "lg-btn lg-btn-ghost lg-load-more",
          attr: { type: "button" },
          text: `\u518D\u663E\u793A ${Math.min(CHUNK, rows.length - this.visible)} \u6761\uFF08\u5DF2\u663E\u793A ${this.visible} / ${rows.length}\uFF09`
        });
        more.addEventListener("click", () => {
          this.visible += CHUNK;
          this.paintList();
        });
        host.appendChild(more);
      } else if (rows.length) {
        host.appendChild(
          el("div", {
            cls: "lg-list-foot",
            text: `\u5171 ${rows.length} \u6761 \xB7 \u70B9\u524D\u9762\u5C0F\u65B9\u6846\u53EF\u4EE5\u6311\u7740\u9009\uFF08\u95F4\u9694\u7684\u4E5F\u884C\uFF09\xB7 \u6309\u4F4F\u9F20\u6807\u5F80\u4E0B\u62D6\u53EF\u4EE5\u8FDE\u7EED\u6846\u9009`
          })
        );
      }
      this.bindDrag(body);
      this.paint();
    }
    /** 筛选条件改了一项：重算行、重画表格和「N 笔」那行统计 */
    refreshList() {
      this.rows = this.filtered();
      this.pruneSelection();
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      if (this.statEl) this.paintStat(this.statEl, this.rows, cur, dec);
      this.paintList();
    }
    renderRows(body, rows, cur, dec) {
      if (!rows.length) {
        body.appendChild(
          el("div", {
            cls: "lg-list-empty",
            text: "\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u6761\u4EF6\u7684\u8BB0\u5F55\u3002"
          })
        );
        return;
      }
      const slice = rows.slice(0, this.visible);
      const tripRowsById = new Map(tripRows(this.plugin.store.data).map((r) => [r.trip.id, r]));
      slice.forEach((e, i) => body.appendChild(this.rowEl(e, i, cur, dec, tripRowsById)));
    }
    rowEl(e, idx, cur, dec, tripRowsById) {
      const cat = this.plugin.store.category(e.categoryId);
      const row = el("div", {
        cls: "lg-lrow" + (e.kind === "income" ? " is-income" : ""),
        attr: { "data-id": e.id, "data-idx": String(idx) }
      });
      row.appendChild(el("span", { cls: "lg-lcheck" }));
      const dateCell = el("span", { cls: "lg-ldate" });
      dateCell.appendChild(el("span", { text: e.date }));
      if (e.precision === "month") dateCell.appendChild(el("span", { cls: "lg-ldate-m", text: "\u6708" }));
      dateCell.setAttribute("title", e.precision === "month" ? "\u6536\u5165\u53EA\u8BB0\u5230\u6708\u4EFD" : e.date);
      row.appendChild(dateCell);
      const catCell = el("span", { cls: "lg-lcat" });
      catCell.appendChild(dot(cat?.color || "#9AA0A6"));
      catCell.appendChild(el("span", { cls: "lg-lcat-name", text: cat?.name || "\u672A\u5206\u7C7B" }));
      row.appendChild(catCell);
      const nameCell = el("span", { cls: "lg-lnote" });
      const nameLine = el("span", { cls: "lg-lnote-name" });
      if (e.mark) {
        nameLine.appendChild(
          el("span", { cls: "lg-lnote-tag " + (e.mark === "bad" ? "is-bad" : "is-lucky"), text: e.mark === "bad" ? "\u7CDF\u7CD5" : "\u597D\u8FD0" })
        );
      }
      if (e.kind === "income" && cat?.extra) nameLine.appendChild(el("span", { cls: "lg-lnote-tag is-extra", text: "\u517C\u804C" }));
      nameLine.appendChild(document.createTextNode((e.icon ? e.icon + " " : "") + (e.note || "\u2014")));
      nameCell.appendChild(nameLine);
      if (e.memo) nameCell.appendChild(el("span", { cls: "lg-lnote-memo", text: e.memo }));
      const custom = e.custom && Object.keys(e.custom).length ? e.custom : void 0;
      if (custom) {
        const line = el("span", { cls: "lg-lnote-custom" });
        for (const f of this.plugin.store.data.customFields) {
          const v = custom[f.id];
          if (v === void 0 || v === "") continue;
          line.appendChild(
            el("span", { cls: "lg-lnote-custom-item", attr: { title: `${f.name}` }, text: `${f.name} ${v === true ? "\u2713" : v}` })
          );
        }
        if (line.childElementCount) nameCell.appendChild(line);
      }
      const project = this.plugin.store.projectOfEntry(e.id);
      if (project) {
        nameCell.appendChild(
          el("span", { cls: "lg-lnote-project", attr: { title: "\u5F52\u5728\u9879\u76EE\u91CC\uFF0C\u53F3\u4E0A\u89D2\u300C\u9879\u76EE\u300D\u680F\u53EF\u4EE5\u770B\u6574\u4EF6\u4E8B\u7684\u51C0\u652F\u51FA" }, text: `\u{1F3F7} ${project.name}` })
        );
      }
      const trip = this.plugin.store.tripOfEntry(e.id);
      if (trip) {
        const tr = tripRowsById.get(trip.id);
        nameCell.appendChild(
          el("span", {
            cls: "lg-lnote-project is-trip",
            attr: {
              title: e.kind === "income" ? `\u8FD9\u7B14\u5230\u8D26\u6302\u5728\u300C${trip.name}\u300D\u4E0A\uFF1A\u57AB\u4ED8\u90E8\u5206\u6838\u9500\uFF0C\u53EA\u6709\u51C0\u5269\u7684\u7B97\u6536\u5165` : e.pendingReimb ? `\u8FD9\u7B14\u57AB\u4ED8\u6302\u5728\u300C${trip.name}\u300D\u4E0A\uFF0C\u6807\u4E86\u300C\u51FA\u5DEE\u5F85\u62A5\u9500\u300D\uFF1A\u5148\u6CA1\u7B97\u8FDB\u652F\u51FA\uFF0C\u7B49\u62A5\u9500\u5230\u8D26\u518D\u6838\u9500` : `\u8FD9\u7B14\u57AB\u4ED8\u6302\u5728\u300C${trip.name}\u300D\u4E0A\uFF1A\u62A5\u9500\u5230\u8D26\u540E\u4E0D\u518D\u8BA1\u5165\u4F60\u7684\u652F\u51FA`
            },
            text: `\u{1F9F3} ${trip.name}${e.kind === "income" && !tr ? " \xB7 \u5230\u8D26" : e.kind === "expense" ? e.pendingReimb ? " \xB7 \u5F85\u62A5" : " \xB7 \u57AB\u4ED8" : ""}`
          })
        );
        if (e.kind === "income" && tr) {
          nameCell.appendChild(tripSettleBlock(tr, cur, dec));
        }
      } else if (e.kind === "expense" && e.pendingReimb) {
        nameCell.appendChild(
          el("span", {
            cls: "lg-lnote-project is-trip",
            attr: { title: "\u6807\u4E86\u300C\u51FA\u5DEE\u5F85\u62A5\u9500\u300D\uFF1A\u8FD9\u7B14\u5148\u4E0D\u7B97\u652F\u51FA\u3002\u62A5\u9500\u5230\u8D26\u540E\u6302\u5230\u62A5\u9500\u5355\u91CC\u6838\u9500\uFF0C\u6216\u8005\u53F3\u952E\u53D6\u6D88\u6807\u8BB0" },
            text: "\u{1F9F3} \u51FA\u5DEE\u5F85\u62A5\u9500"
          })
        );
      }
      if (e.mark === "bad" && e.badReason) nameCell.appendChild(el("span", { cls: "lg-lnote-reason", text: e.badReason }));
      if (e.spread) {
        const each = e.amount / e.spread.count;
        nameCell.appendChild(
          el("span", {
            cls: "lg-lnote-spread",
            text: `\u27F3 \u5206 ${e.spread.count} \u6B21 \xB7 \u6BCF\u6B21 ${fmtMoney(each, cur, dec)}${e.spread.until ? ` \xB7 \u5230 ${e.spread.until}` : ""}`
          })
        );
      }
      if (e.sub) {
        const perMonth = e.sub === "month" ? e.amount : e.amount / 12;
        nameCell.appendChild(
          el("span", {
            cls: "lg-lnote-spread is-sub",
            text: e.sub === "year" ? `\u{1F501} \u6BCF\u5E74\u6263 ${fmtMoney(e.amount, cur, dec)} \xB7 \u6298\u5408\u6BCF\u6708 ${fmtMoney(perMonth, cur, dec)}` : `\u{1F501} \u6BCF\u6708\u6263 ${fmtMoney(e.amount, cur, dec)}`
          })
        );
      }
      if (e.cardId) {
        const card = this.plugin.store.card(e.cardId);
        if (card) {
          nameCell.appendChild(
            el("span", {
              cls: "lg-lnote-spread is-card",
              // 金额是本金，赠金抵掉的部分得写出来 —— 不然看这行会以为卡里少的钱对不上
              text: `\u{1F3AB} ${card.name}${e.cardBonus ? ` \xB7 \u8D60\u91D1\u62B5 ${fmtMoney(e.cardBonus, cur, dec)}` : ""}`
            })
          );
        }
      }
      if (e.temp) {
        const back = e.resale && e.resale > 0 ? e.resale : 0;
        nameCell.appendChild(
          el("span", {
            cls: "lg-lnote-spread is-temp",
            text: back ? `\u{1F9FE} \u4F1A\u51FA\u6389 \xB7 \u4E70 ${fmtMoney(e.amount, cur, dec)} \u2212 \u56DE\u6536 ${fmtMoney(back, cur, dec)} \xB7 \u5B9E\u9645 ${fmtMoney(netOf(e), cur, dec)}` : `\u{1F9FE} \u4F1A\u51FA\u6389 \xB7 \u56DE\u6536\u4EF7\u8FD8\u6CA1\u586B\uFF0C\u5148\u6309\u4E70\u4EF7\u7B97`
          })
        );
      }
      if (e.items?.length) {
        const credit = e.items.some((it) => it.amount < 0);
        const line = el("span", { cls: "lg-lnote-spread is-items" });
        line.appendChild(document.createTextNode(`\u{1F9FE} ${e.items.length} \u9879 \xB7 `));
        e.items.forEach((it, i) => {
          if (i) line.appendChild(document.createTextNode("\u3001"));
          const one = el("span", { cls: "lg-lnote-item" + (it.amount < 0 ? " is-credit" : "") });
          if (it.date) one.appendChild(el("span", { cls: "lg-lnote-item-date", text: it.date.slice(5) }));
          one.appendChild(document.createTextNode(`${it.note || "\u2014"} ${fmtMoney(it.amount, cur, dec)}`));
          if (it.amount < 0) one.setAttribute("title", "\u8FD9\u4E00\u9879\u662F\u8FDB\u8D26\uFF0C\u62B5\u6389\u540C\u4E00\u7B14\u91CC\u82B1\u51FA\u53BB\u7684\u94B1");
          line.appendChild(one);
        });
        line.setAttribute(
          "title",
          credit ? `\u8FD9\u51E0\u9879\u6709\u8FDB\u6709\u51FA\uFF0C\u5408\u8BA1\u6309\u51C0\u989D\u7B97\uFF1A${fmtMoney(e.amount, cur, dec)}\uFF08\u65E5\u5386\u4E0A\u6574\u6761\u843D\u5728 ${e.date}\uFF09` : `\u8FD9\u4E00\u7B14\u662F ${e.items.length} \u9879\u52A0\u8D77\u6765\u7684\uFF0C\u6574\u6761\u843D\u5728 ${e.date}\uFF1B\u70B9\u4E00\u4E0B\u5C55\u5F00 / \u6536\u8D77`
        );
        line.addEventListener("click", (ev) => {
          ev.stopPropagation();
          line.classList.toggle("is-open");
        });
        nameCell.appendChild(line);
      }
      nameCell.setAttribute("title", [e.note, e.memo].filter(Boolean).join("\n"));
      row.appendChild(nameCell);
      const amtCell = el("span", {
        cls: "lg-lamt " + (e.kind === "income" ? "is-income" : "is-expense"),
        // 会出掉的写净额：这行金额得和月度统计、日历上的数字对得上
        text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "expense" ? netOf(e) : e.amount, cur, dec)
      });
      if (e.spread) amtCell.setAttribute("title", `\u8FD9\u662F\u6574\u7B14\u91D1\u989D\uFF1B\u65E5\u5386\u548C\u6708\u5EA6\u7EDF\u8BA1\u6309 ${e.spread.count} \u6B21\u644A\u5F00\u7B97`);
      if (e.items?.length) amtCell.setAttribute("title", `\u8FD9\u4E00\u7B14\u662F ${e.items.length} \u9879\u52A0\u8D77\u6765\u7684\uFF0C\u5408\u8BA1 ${fmtMoney(e.amount, cur, dec)}`);
      if (e.temp) amtCell.setAttribute("title", `\u4E70\u4EF7 ${fmtMoney(e.amount, cur, dec)}\uFF0C\u51FA\u6389\u80FD\u56DE ${fmtMoney(e.resale || 0, cur, dec)}\uFF0C\u5B9E\u9645\u82B1\u6389 ${fmtMoney(netOf(e), cur, dec)}`);
      row.appendChild(amtCell);
      const edit = iconBtn("pencil", "\u7F16\u8F91\u8FD9\u4E00\u7B14", () => this.plugin.openEntry({ entry: e }), "lg-icon-btn lg-lrow-edit");
      row.appendChild(edit);
      attachEntryMenu(this.plugin, row, () => this.plugin.store.getEntry(e.id));
      return row;
    }
    /* ---------------- 项目 ---------------- */
    /**
     * 明细页顶上那一栏：跨天的几笔支出归成一件事，报销抵在净支出里。
     * 没有项目时也留着一条说明和「新建」—— 否则这个功能只藏在右键菜单里，没人会发现。
     */
    buildProjects(cur, dec) {
      const box = el("div", { cls: "lg-projects" });
      const head = el("div", { cls: "lg-projects-head" });
      const title = el("div", { cls: "lg-projects-title" });
      title.appendChild(el("span", { text: "\u9879\u76EE" }));
      title.appendChild(el("span", { cls: "lg-projects-sub", text: "\u8DE8\u5929\u7684\u51E0\u7B14\u5F52\u5728\u4E00\u8D77 \xB7 \u62A5\u9500\u4ECE\u51C0\u652F\u51FA\u91CC\u62B5" }));
      head.appendChild(title);
      const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "+ \u65B0\u5EFA\u9879\u76EE" });
      add.addEventListener("click", () => new ProjectModal(this.app, this.plugin).open());
      head.appendChild(add);
      box.appendChild(head);
      const rows = projectRows(this.plugin.store.data);
      if (!rows.length) {
        box.appendChild(
          el("div", {
            cls: "lg-projects-empty",
            text: "\u8FD8\u6CA1\u6709\u9879\u76EE\u3002\u62CD\u7247\u3001\u590D\u8BCA\u8FD9\u79CD\u5206\u51E0\u6B21\u82B1\u7684\u94B1\u53EF\u4EE5\u5F52\u5230\u4E00\u8D77\uFF1B\u62A5\u9500\u8BB0\u5728\u9879\u76EE\u4E0A\uFF0C\u4E0D\u7528\u518D\u8BB0\u4E00\u7B14\u6536\u5165\u3002"
          })
        );
        return box;
      }
      const list = el("div", { cls: "lg-projects-list" });
      rows.forEach((r) => list.appendChild(this.projectCard(r, cur, dec)));
      box.appendChild(list);
      return box;
    }
    projectCard(r, cur, dec) {
      const open = this.expandedProjects.has(r.project.id);
      const card = el("div", { cls: "lg-project-card" + (open ? " is-open" : "") });
      const head = el("div", { cls: "lg-project-card-head" });
      head.appendChild(el("span", { cls: "lg-project-caret", text: open ? "\u25BE" : "\u25B8" }));
      const main2 = el("div", { cls: "lg-project-main" });
      const line = el("div", { cls: "lg-project-line" });
      line.appendChild(
        el("span", {
          cls: "lg-project-name",
          text: r.project.name,
          attr: r.project.note ? { title: r.project.note } : void 0
        })
      );
      line.appendChild(
        el("span", {
          cls: "lg-project-range",
          text: r.from ? `${r.from}${r.to && r.to !== r.from ? ` \u2192 ${r.to}` : ""} \xB7 ${r.count} \u7B14` : "\u8FD8\u6CA1\u6709\u8BB0\u5F55"
        })
      );
      main2.appendChild(line);
      const money = el("div", { cls: "lg-project-money" });
      money.appendChild(el("span", { cls: "is-expense", text: `\u652F\u51FA ${fmtMoney(r.expenseTotal, cur, dec)}` }));
      if (r.recovered > 0) money.appendChild(el("span", { cls: "is-recovered", text: `\u56DE\u6536 ${fmtMoney(r.recovered, cur, dec)}` }));
      money.appendChild(
        el("span", {
          cls: "lg-project-net" + (r.net < 0 ? " is-income" : ""),
          text: `\u51C0\u652F\u51FA ${fmtMoney(r.net, cur, dec)}`
        })
      );
      main2.appendChild(money);
      head.appendChild(main2);
      const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u6539\u540D\u79F0\u3001\u6210\u5458\u548C\u62A5\u9500" }, text: "\u7F16\u8F91" });
      edit.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ProjectModal(this.app, this.plugin, r.project).open();
      });
      head.appendChild(edit);
      head.addEventListener("click", () => {
        if (open) this.expandedProjects.delete(r.project.id);
        else this.expandedProjects.add(r.project.id);
        this.render();
      });
      card.appendChild(head);
      if (!open) return card;
      const body = el("div", { cls: "lg-project-body" });
      if (!r.entries.length) {
        body.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u6709\u5F52\u8FDB\u6765\u7684\u8BB0\u5F55\u3002\u70B9\u300C\u7F16\u8F91\u300D\u4ECE\u8D26\u672C\u91CC\u6311\uFF0C\u6216\u8005\u5728\u4EFB\u610F\u4E00\u7B14\u7684\u53F3\u952E\u83DC\u5355\u91CC\u5F52\u8FDB\u6765\u3002" }));
      }
      r.entries.forEach((e) => {
        const row = el("div", { cls: "lg-project-entry", attr: { title: "\u70B9\u5F00\u8FD9\u4E00\u7B14" } });
        row.appendChild(el("span", { cls: "lg-project-entry-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-project-entry-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(
          el("span", {
            cls: "lg-project-entry-amt " + (e.kind === "income" ? "is-income" : "is-expense"),
            text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
          })
        );
        row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
        body.appendChild(row);
      });
      if (r.refund > 0) {
        const row = el("div", { cls: "lg-project-entry is-refund" });
        row.appendChild(el("span", { cls: "lg-project-entry-date", text: r.project.refundDate || "\u62A5\u9500" }));
        row.appendChild(el("span", { cls: "lg-project-entry-name", text: "\u62A5\u9500 / \u9000\u56DE\u6765\u7684\u94B1" }));
        row.appendChild(el("span", { cls: "lg-project-entry-amt is-income", text: "\u2212" + fmtMoney(r.refund, cur, dec) }));
        body.appendChild(row);
      }
      card.appendChild(body);
      return card;
    }
    buildHead() {
      const head = el("div", { cls: "lg-lhead" });
      const all = el("button", { cls: "lg-lcheck lg-lcheck-all", attr: { type: "button", title: "\u5168\u9009\u5F53\u524D\u7B5B\u9009\u7ED3\u679C" } });
      all.addEventListener("click", () => this.toggleAll());
      head.appendChild(all);
      const dateCell = el("button", { cls: "lg-lsort", attr: { type: "button" }, text: "\u65E5\u671F" + (this.sort.key === "date" ? this.sort.desc ? " \u2193" : " \u2191" : "") });
      dateCell.addEventListener("click", () => this.setSort("date"));
      head.appendChild(dateCell);
      head.appendChild(el("span", { text: "\u5206\u7C7B" }));
      head.appendChild(el("span", { text: "\u540D\u79F0" }));
      const amtCell = el("button", { cls: "lg-lsort is-num", attr: { type: "button" }, text: "\u91D1\u989D" + (this.sort.key === "amount" ? this.sort.desc ? " \u2193" : " \u2191" : "") });
      amtCell.addEventListener("click", () => this.setSort("amount"));
      head.appendChild(amtCell);
      head.appendChild(el("span"));
      return head;
    }
    /* ---------------- 筛选栏 ---------------- */
    buildFilterBar(rows, cur, dec) {
      const f = this.filter;
      const bar = el("div", { cls: "lg-filter" });
      const r1 = el("div", { cls: "lg-filter-row" });
      const kindSeg = el("div", { cls: "lg-seg lg-seg-sm" });
      [
        ["all", "\u5168\u90E8"],
        ["expense", "\u652F\u51FA"],
        ["income", "\u6536\u5165"]
      ].forEach(([k, label]) => {
        const b = el("button", { cls: "lg-seg-btn" + (f.kind === k ? " is-active" : ""), attr: { type: "button" }, text: label });
        b.addEventListener("click", () => {
          f.kind = k;
          f.cats = [];
          this.resetSelection();
          this.render();
        });
        kindSeg.appendChild(b);
      });
      r1.appendChild(kindSeg);
      const timeSeg = el("div", { cls: "lg-seg lg-seg-sm" });
      [
        ["all", "\u5168\u90E8\u65F6\u95F4"],
        ["year", "\u4ECA\u5E74"],
        ["month", "\u672C\u6708"],
        ["custom", "\u81EA\u5B9A\u4E49"]
      ].forEach(([k, label]) => {
        const b = el("button", { cls: "lg-seg-btn" + (f.preset === k ? " is-active" : ""), attr: { type: "button" }, text: label });
        b.addEventListener("click", () => {
          f.preset = k;
          this.resetSelection();
          this.render();
        });
        timeSeg.appendChild(b);
      });
      r1.appendChild(timeSeg);
      if (f.preset === "custom") {
        const range = el("div", { cls: "lg-filter-range" });
        range.appendChild(this.rangeBox("from", "\u8D77\u59CB\u65E5\u671F", f.from, (v) => f.from = v));
        range.appendChild(el("span", { cls: "lg-filter-tilde", text: "\u2192" }));
        range.appendChild(this.rangeBox("to", "\u7ED3\u675F\u65E5\u671F", f.to, (v) => f.to = v));
        r1.appendChild(range);
      }
      const q = el("input", { cls: "lg-input lg-filter-q", attr: { type: "search", placeholder: "\u641C\u540D\u79F0 / \u5907\u6CE8 / \u5206\u7C7B / \u91D1\u989D", autocomplete: "off" } });
      q.value = f.q;
      const queueRender = () => {
        if (this.qTimer) window.clearTimeout(this.qTimer);
        this.qTimer = window.setTimeout(() => {
          this.resetSelection();
          this.render();
        }, 260);
      };
      let composing = false;
      q.addEventListener("compositionstart", () => {
        composing = true;
      });
      q.addEventListener("compositionend", () => {
        composing = false;
        f.q = q.value;
        queueRender();
      });
      q.addEventListener("input", () => {
        f.q = q.value;
        if (!composing) queueRender();
      });
      q.addEventListener("focus", () => this.qFocused = true);
      q.addEventListener("blur", () => this.qFocused = false);
      if (this.qFocused) {
        window.setTimeout(() => {
          q.focus();
          const n = q.value.length;
          q.setSelectionRange(n, n);
        }, 0);
      }
      r1.appendChild(q);
      const stat = el("div", { cls: "lg-filter-stat" });
      this.statEl = stat;
      this.paintStat(stat, rows, cur, dec);
      r1.appendChild(stat);
      bar.appendChild(r1);
      const counts = /* @__PURE__ */ new Map();
      const pool = this.plugin.store.data.entries.filter((e) => f.kind === "all" || e.kind === f.kind);
      pool.forEach((e) => counts.set(e.categoryId, (counts.get(e.categoryId) || 0) + 1));
      const cats = this.plugin.store.data.categories.filter((c) => (f.kind === "all" || c.kind === f.kind) && counts.get(c.id)).sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));
      if (cats.length) {
        const r2 = el("div", { cls: "lg-filter-row lg-filter-cats" });
        cats.forEach((cat) => {
          const on = f.cats.includes(cat.id);
          const chip = el("button", {
            cls: "lg-fchip" + (on ? " is-on" : ""),
            attr: { type: "button" },
            style: { "--chip": cat.color }
          });
          chip.appendChild(dot(cat.color));
          chip.appendChild(el("span", { text: cat.name }));
          chip.appendChild(el("span", { cls: "lg-fchip-n", text: String(counts.get(cat.id) || 0) }));
          chip.addEventListener("click", () => {
            const i = f.cats.indexOf(cat.id);
            if (i >= 0) f.cats.splice(i, 1);
            else f.cats.push(cat.id);
            this.resetSelection();
            this.render();
          });
          r2.appendChild(chip);
        });
        if (f.cats.length) {
          const reset = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u6E05\u9664\u5206\u7C7B" });
          reset.addEventListener("click", () => {
            f.cats = [];
            this.resetSelection();
            this.render();
          });
          r2.appendChild(reset);
        }
        bar.appendChild(r2);
      }
      return bar;
    }
    paintStat(host, rows, cur, dec) {
      clear(host);
      host.appendChild(el("span", { cls: "lg-filter-count", text: `${rows.length} \u7B14` }));
      const sum = rows.reduce((s, e) => s + (e.kind === "expense" ? e.amount : 0), 0);
      const incomeSum = rows.reduce((s, e) => s + (e.kind === "income" ? e.amount : 0), 0);
      const sumTip = "\u6309\u8BB0\u5F55\u7684\u6574\u7B14\u91D1\u989D\u7B97\uFF08\u8D26\u5355\u53E3\u5F84\uFF09\u3002\u5206\u6B21\u8BB0\u5F55\u5728\u6708\u5386\u548C\u9876\u90E8\u5361\u7247\u91CC\u662F\u6309\u6B21\u644A\u5F00\u7684\uFF0C\u90A3\u91CC\u6570\u5B57\u4F1A\u5C0F\u4E00\u4E9B\u3002";
      if (sum) host.appendChild(el("span", { cls: "is-expense", attr: { title: sumTip }, text: `\u652F\u51FA ${fmtMoney(sum, cur, dec)}` }));
      if (incomeSum) host.appendChild(el("span", { cls: "is-income", text: `\u6536\u5165 ${fmtMoney(incomeSum, cur, dec)}` }));
    }
    /**
     * 「自定义」里的日期框。
     *
     * 关键的一点：改完之后**不重画筛选栏**，只让表格跟着变。
     * 之前是 change 里直接 render()，正在敲的那一格会被整块换掉 ——
     * 改一个已经存在的日期时浏览器每敲一位就 change 一次，于是每一位都把框换掉，
     * 光标没了、后面的数字落进新框里，2026 就变成了 0022 / 0002 这种。
     * 另外半截年份不拿去筛（否则一条都筛不出来，还看不出为什么），敲完离开时改回真正生效的值。
     */
    rangeBox(slot, title, value, set) {
      const inp = el("input", {
        cls: "lg-input lg-input-date",
        attr: { type: "date", title, min: "1900-01-01", max: "2100-12-31" }
      });
      inp.value = value;
      const current2 = () => slot === "from" ? this.filter.from : this.filter.to;
      const apply = () => {
        const v = inp.value;
        if (v && !saneDate(v)) return;
        if (v === current2()) return;
        set(v);
        this.resetSelection();
        this.refreshList();
      };
      inp.addEventListener("change", apply);
      inp.addEventListener("focus", () => this.dateFocus = slot);
      inp.addEventListener("blur", () => {
        if (this.dateFocus === slot) this.dateFocus = null;
        if (inp.value && !saneDate(inp.value)) {
          inp.value = current2();
          new Notice("\u8FD9\u6BB5\u65E5\u671F\u5148\u4E0D\u7B97\uFF1A\u5E74\u4EFD\u8981 1900\u20132100");
        }
        if (this.pendingRender) {
          this.pendingRender = false;
          window.setTimeout(() => this.render(), 0);
        }
      });
      return inp;
    }
    /* ---------------- 选中栏 ---------------- */
    buildSelBar(cur, dec) {
      const bar = el("div", { cls: "lg-selbar" });
      this.selBarEl = bar;
      const cancel = el("button", {
        cls: "lg-selbar-x",
        attr: { type: "button", title: "\u53D6\u6D88\u9009\u62E9", "aria-label": "\u53D6\u6D88\u9009\u62E9" },
        text: "\u2715"
      });
      cancel.addEventListener("click", () => {
        this.resetSelection();
        this.paint();
      });
      bar.appendChild(cancel);
      this.selCountEl = el("span", { cls: "lg-selbar-count", text: "" });
      this.selSumEl = el("span", { cls: "lg-selbar-sum", text: "" });
      bar.appendChild(this.selCountEl);
      bar.appendChild(this.selSumEl);
      bar.appendChild(el("div", { cls: "lg-spacer" }));
      const mergeItemsBtn = el("button", {
        cls: "lg-btn lg-btn-sm",
        attr: { type: "button", title: "\u628A\u9009\u4E2D\u7684\u51E0\u7B14\u5E76\u6210\u4E00\u7B14\uFF0C\u6BCF\u4E00\u9879\u90FD\u7559\u5728\u8FD9\u6761\u7684\u660E\u7EC6\u91CC" },
        text: "\u5E76\u6210\u4E00\u6761"
      });
      mergeItemsBtn.addEventListener("click", () => this.openMergeItems());
      bar.appendChild(mergeItemsBtn);
      const mergeBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button", title: "\u628A\u9009\u4E2D\u7684\u51E0\u7B14\u5408\u6210\u4E00\u7B14\u5206\u6B21\u652F\u51FA" }, text: "\u5E76\u5165\u4E3A\u5206\u6B21" });
      mergeBtn.addEventListener("click", () => this.openMerge());
      bar.appendChild(mergeBtn);
      const catBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "\u6539\u5206\u7C7B" });
      catBtn.addEventListener("click", () => this.openBatch("category"));
      bar.appendChild(catBtn);
      const dateBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "\u6539\u65E5\u671F" });
      dateBtn.addEventListener("click", () => this.openBatch("date"));
      bar.appendChild(dateBtn);
      const delBtn = el("button", { cls: "lg-btn lg-btn-sm lg-btn-danger-ghost", attr: { type: "button" }, text: "\u5220\u9664" });
      delBtn.addEventListener("click", () => this.confirmDelete());
      bar.appendChild(delBtn);
      void cur;
      void dec;
      return bar;
    }
    openBatch(mode) {
      if (!this.selected.size) return;
      const ids = [...this.selected];
      new BatchEditModal(
        this.app,
        this.plugin,
        ids,
        () => {
          this.resetSelection();
          this.render();
        },
        mode
      ).open();
    }
    /**
     * 并成一条：选中的几条其实是同一件事（一堆积在一起记的小钱，或者当初拆开来记的），
     * 收成一条记录，几条的名字和钱变成它的明细。支出收入都能并，但不能混着并。
     */
    openMergeItems() {
      if (!this.selected.size) return;
      const picked = [...this.selected].map((id) => this.plugin.store.getEntry(id)).filter((e) => !!e);
      if (picked.length < 2) {
        new Notice("\u81F3\u5C11\u9009 2 \u7B14\u624D\u80FD\u5E76");
        return;
      }
      if (picked.some((e) => e.kind !== picked[0].kind)) {
        new Notice("\u53EA\u80FD\u5E76\u540C\u4E00\u7C7B\u578B\u7684\u8BB0\u5F55\uFF1A\u652F\u51FA\u548C\u6536\u5165\u4E0D\u80FD\u5E76\u6210\u4E00\u6761");
        return;
      }
      if (picked.some((e) => !e.items?.length && !(e.amount > 0))) {
        new Notice("\u6709\u91D1\u989D\u662F 0 \u7684\uFF08\u6216\u8005\u662F\u300C\u4F1A\u51FA\u6389\u300D\u5012\u8D5A\u7684\uFF09\uFF0C\u5148\u5355\u72EC\u5904\u7406\u8FD9\u7B14");
        return;
      }
      new MergeItemsModal(this.app, this.plugin, picked, () => {
        this.resetSelection();
        this.render();
      }).open();
    }
    /**
     * 并入为分次：把选中的一堆「网球 160」收成一笔 2560。
     * 只认支出；收入没有「第几次」这回事。
     */
    openMerge() {
      if (!this.selected.size) return;
      const picked = [...this.selected].map((id) => this.plugin.store.getEntry(id)).filter((e) => !!e && e.kind === "expense");
      if (picked.length < 2) {
        new Notice("\u81F3\u5C11\u9009 2 \u7B14\u652F\u51FA\u624D\u80FD\u5E76\u5165");
        return;
      }
      new MergeSpreadModal(this.app, this.plugin, picked, () => {
        this.resetSelection();
        this.render();
      }).open();
    }
    confirmDelete() {
      const n = this.selected.size;
      if (!n) return;
      const ids = [...this.selected];
      new ConfirmModal(this.app, {
        title: `\u5220\u9664 ${n} \u7B14\u8BB0\u5F55`,
        message: `\u8FD9 ${n} \u7B14\u4F1A\u88AB\u6C38\u4E45\u5220\u9664\uFF0C\u65E0\u6CD5\u64A4\u9500\uFF08\u6BCF\u5929\u81EA\u52A8\u5907\u4EFD\u91CC\u8FD8\u80FD\u627E\u56DE\uFF09\u3002\u786E\u5B9A\u5417\uFF1F`,
        confirmText: `\u5220\u9664 ${n} \u7B14`,
        onConfirm: () => {
          this.plugin.store.deleteMany(ids);
          this.resetSelection();
          this.render();
        }
      }).open();
    }
    /* ---------------- 选择 ---------------- */
    resetSelection() {
      this.selected.clear();
      this.lastIdx = null;
      this.visible = CHUNK;
    }
    pruneSelection() {
      if (!this.selected.size) return;
      const alive = new Set(this.rows.map((e) => e.id));
      for (const id of [...this.selected]) if (!alive.has(id)) this.selected.delete(id);
    }
    toggleAll() {
      const all = this.rows.every((e) => this.selected.has(e.id));
      if (all) this.selected.clear();
      else this.rows.forEach((e) => this.selected.add(e.id));
      this.paint();
    }
    rangeSelect(a, b) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let i = lo; i <= hi; i++) {
        const e = this.rows[i];
        if (e) this.selected.add(e.id);
      }
    }
    paint() {
      if (this.bodyEl) {
        this.bodyEl.querySelectorAll(".lg-lrow").forEach((row) => {
          const on = this.selected.has(row.dataset.id || "");
          row.toggleClass("is-sel", on);
          const box = row.querySelector(".lg-lcheck");
          if (box) box.toggleClass("is-on", on);
        });
      }
      if (this.selBarEl) {
        const n = this.selected.size;
        this.selBarEl.toggleClass("is-empty", n === 0);
        if (this.selCountEl) this.selCountEl.setText(`\u5DF2\u9009 ${n} \u7B14`);
        if (this.selSumEl) {
          const ids = this.selected;
          let sum = 0;
          for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) sum += e.kind === "expense" ? netOf(e) : e.amount;
          const { currency, decimal } = this.plugin.store.data.settings;
          this.selSumEl.setText(n ? `\u5408\u8BA1 ${fmtMoney(sum, currency, decimal)}` : "");
        }
      }
      const headAll = this.contentEl.querySelector(".lg-lcheck-all");
      if (headAll) headAll.toggleClass("is-on", this.rows.length > 0 && this.rows.every((e) => this.selected.has(e.id)));
    }
    bindDrag(body) {
      const onDown = (ev) => {
        if (ev.button !== 0) return;
        const t2 = ev.target;
        if (t2.closest("button")) return;
        const row = t2.closest(".lg-lrow");
        if (!row) return;
        ev.preventDefault();
        const idx = Number(row.dataset.idx);
        const id = row.dataset.id;
        if (t2.closest(".lg-lcheck")) {
          if (ev.shiftKey && this.lastIdx != null) {
            this.rangeSelect(this.lastIdx, idx);
          } else if (this.selected.has(id)) {
            this.selected.delete(id);
          } else {
            this.selected.add(id);
          }
          this.anchor = idx;
          this.lastIdx = idx;
          this.paint();
          return;
        }
        this.anchor = idx;
        this.hoverIdx = idx;
        this.dragging = true;
        body.addClass("is-dragging");
        if (ev.shiftKey && this.lastIdx != null) {
          this.selected.clear();
          this.rangeSelect(this.lastIdx, idx);
        } else if (ev.metaKey || ev.ctrlKey) {
          if (this.selected.has(id)) this.selected.delete(id);
          else this.selected.add(id);
        } else {
          this.selected.clear();
          this.rangeSelect(idx, idx);
        }
        this.paint();
      };
      const onMove = (ev) => {
        if (!this.dragging) return;
        const node = document.elementFromPoint(ev.clientX, ev.clientY);
        const row = node ? node.closest(".lg-lrow") : null;
        if (row && this.anchor != null) {
          const idx = Number(row.dataset.idx);
          this.hoverIdx = idx;
          this.selected.clear();
          this.rangeSelect(this.anchor, idx);
          this.paint();
        }
        this.autoScroll(ev.clientY);
      };
      const onUp = () => {
        if (!this.dragging) return;
        this.dragging = false;
        body.removeClass("is-dragging");
        this.lastIdx = this.hoverIdx ?? this.anchor;
        this.hoverIdx = null;
      };
      const onDbl = (ev) => {
        const t2 = ev.target;
        if (t2.closest("button") || t2.closest(".lg-lcheck")) return;
        const row = t2.closest(".lg-lrow");
        if (!row) return;
        const entry = this.plugin.store.data.entries.find((e) => e.id === row.dataset.id);
        if (entry) this.plugin.openEntry({ entry });
      };
      body.addEventListener("pointerdown", onDown);
      body.addEventListener("dblclick", onDbl);
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
      this.detachDrag = () => {
        body.removeEventListener("pointerdown", onDown);
        body.removeEventListener("dblclick", onDbl);
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
      };
    }
    autoScroll(y) {
      const box = this.contentEl;
      const r = box.getBoundingClientRect();
      const edge = 48;
      if (y < r.top + edge) box.scrollTop -= 16;
      else if (y > r.bottom - edge) box.scrollTop += 16;
    }
    /* ---------------- 数据 ---------------- */
    setSort(key) {
      if (this.sort.key === key) this.sort.desc = !this.sort.desc;
      else {
        this.sort.key = key;
        this.sort.desc = key === "date";
      }
      this.render();
    }
    filtered() {
      const f = this.filter;
      const now = /* @__PURE__ */ new Date();
      let from = f.from;
      let to = f.to;
      if (f.preset === "all") {
        from = "";
        to = "";
      } else if (f.preset === "year") {
        from = `${now.getFullYear()}-01-01`;
        to = `${now.getFullYear()}-12-31`;
      } else if (f.preset === "month") {
        const m = todayISO().slice(0, 7);
        from = `${m}-01`;
        to = `${m}-31`;
      }
      const q = f.q.trim().toLowerCase();
      const cats = new Set(f.cats);
      const out = this.plugin.store.data.entries.filter((e) => {
        if (f.kind !== "all" && e.kind !== f.kind) return false;
        if (cats.size && !cats.has(e.categoryId)) return false;
        const d = e.date.length === 7 ? `${e.date}-01` : e.date;
        if (from && d < from) return false;
        if (to && d > to) return false;
        if (q) {
          const name = this.plugin.store.category(e.categoryId)?.name || "";
          const hay = `${e.note} ${e.memo || ""} ${name} ${e.amount} ${e.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      out.sort((a, b) => {
        let r;
        if (this.sort.key === "amount") r = a.amount - b.amount;
        else if (a.date !== b.date) r = a.date < b.date ? -1 : 1;
        else r = a.createdAt - b.createdAt;
        return this.sort.desc ? -r : r;
      });
      return out;
    }
    /** 外部（比如批量改完）想重新聚焦某一笔时用得上 */
    focusEntry(id) {
      this.selected.clear();
      this.selected.add(id);
      this.paint();
    }
  };

  // src/ui/attributable-modal.ts
  var AttributablePickerModal = class extends Modal {
    constructor(app, plugin2, onDone) {
      super(app);
      this.plugin = plugin2;
      this.onDone = onDone;
      this.selected = /* @__PURE__ */ new Set();
      this.query = "";
      this.selected = new Set(plugin2.store.data.attributableEntryIds);
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-picker");
      this.titleEl.setText("\u53EF\u5F52\u5C5E\u7684\u652F\u51FA");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    rows() {
      const q = this.query.trim().toLowerCase();
      return this.plugin.store.data.entries.filter((e) => e.kind === "expense" && e.precision === "day").filter((e) => {
        if (!q) return true;
        const cat = this.plugin.store.category(e.categoryId)?.name || "";
        return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
      }).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: "\u6311\u51FA\u300C\u7EC3\u4E00\u6B21\u5C31\u644A\u4E00\u6B21\u300D\u7684\u90A3\u4E9B\u652F\u51FA \u2014\u2014 \u5065\u8EAB\u5361\u3001\u7F51\u7403\u73ED\u3001\u79C1\u6559\u8BFE\u3002\u8BB0\u8BAD\u7EC3\u65F6\u53EA\u80FD\u4ECE\u8FD9\u91CC\u9762\u9009\u5F52\u5C5E\u3002"
        })
      );
      const search = el("input", { cls: "lg-input", attr: { type: "search", placeholder: "\u641C\u540D\u79F0 / \u5206\u7C7B / \u91D1\u989D" } });
      search.value = this.query;
      search.addEventListener("input", () => {
        this.query = search.value;
        this.renderList();
      });
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.summaryEl = el("div", { cls: "lg-pick-summary" });
      c.appendChild(this.summaryEl);
      const footer = el("div", { cls: "lg-modal-footer" });
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      this.renderList();
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const all = this.rows();
      const shown = [...all.filter((e) => this.selected.has(e.id)), ...all.filter((e) => !this.selected.has(e.id))].slice(0, 300);
      if (!shown.length) {
        list.appendChild(el("div", { cls: "lg-empty-desc", text: this.query ? "\u6CA1\u6709\u5339\u914D\u7684\u652F\u51FA" : "\u8D26\u672C\u91CC\u8FD8\u6CA1\u6709\u652F\u51FA\u8BB0\u5F55" }));
        this.updateSummary();
        return;
      }
      for (const e of shown) {
        const cat = this.plugin.store.category(e.categoryId);
        const row = el("label", { cls: "lg-pick-row" });
        const cb = el("input", { cls: "lg-pick-cb", attr: { type: "checkbox" } });
        cb.checked = this.selected.has(e.id);
        row.toggleClass("is-selected", cb.checked);
        cb.addEventListener("change", () => {
          if (cb.checked) this.selected.add(e.id);
          else this.selected.delete(e.id);
          row.toggleClass("is-selected", cb.checked);
          this.updateSummary();
        });
        row.appendChild(cb);
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(2).replace(/-/g, "/") }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "\u652F\u51FA" }));
        row.appendChild(el("span", { cls: "lg-pick-cat", text: cat?.name || "\u672A\u5206\u7C7B" }));
        row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
        if (this.plugin.store.isService(e.id)) row.appendChild(el("span", { cls: "lg-pick-tag", text: "\u5DF2\u662F\u5927\u4EF6" }));
        list.appendChild(row);
      }
      if (all.length > shown.length) {
        list.appendChild(el("div", { cls: "lg-pick-more", text: `\u53EA\u663E\u793A ${shown.length} \u6761\uFF0C\u7528\u641C\u7D22\u7F29\u5C0F\u8303\u56F4` }));
      }
      this.updateSummary();
    }
    updateSummary() {
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
      let total = 0;
      for (const id of this.selected) total += byId.get(id)?.amount || 0;
      const summary = this.summaryEl;
      summary.setText(
        this.selected.size ? `\u5DF2\u9009 ${this.selected.size} \u7B14 \xB7 \u5408\u8BA1 ${fmtMoney(total, cur, dec)}` : "\u8FD8\u6CA1\u9009\u3002\u7A7A\u7740\u7684\u8BDD\uFF0C\u8BB0\u8BAD\u7EC3\u65F6\u5C31\u6CA1\u5F97\u5F52\u5C5E\u3002"
      );
      summary.toggleClass("is-active", this.selected.size > 0);
    }
    save() {
      const res = this.plugin.store.setAttributable([...this.selected]);
      const parts = [];
      if (res.madeService.length) parts.push(`\u987A\u624B\u6536\u7F16\u6210 ${res.madeService.length} \u4EF6\u5927\u4EF6`);
      if (res.switched.length) parts.push(`${res.switched.join("\u3001")} \u6539\u6210\u6309\u6D3B\u8DC3\u5929`);
      new Notice(parts.length ? `\u5DF2\u4FDD\u5B58 \xB7 ${parts.join("\uFF0C")}` : "\u5DF2\u4FDD\u5B58", 6e3);
      this.onDone?.();
      this.close();
    }
  };

  // src/ui/train-view.ts
  var TrainView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
    }
    getViewType() {
      return VIEW_TYPE_TRAIN;
    }
    getDisplayText() {
      return "\u8BAD\u7EC3\uFF08\u5DF2\u642C\u5BB6\uFF09";
    }
    getIcon() {
      return "activity";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.render();
    }
    render() {
      const c = this.contentEl;
      c.empty();
      const page = el("div", { cls: "lg-page" });
      const card = el("div", { cls: "lg-moved" });
      card.appendChild(el("div", { cls: "lg-moved-title", text: "\u8BAD\u7EC3\u642C\u5230\u4E86\u300C\u751F\u6D3B\u65E5\u5FD7\u300D" }));
      card.appendChild(
        el("div", {
          cls: "lg-moved-desc",
          text: "\u6253\u5361\u3001\u4F53\u91CD\u3001\u5E74\u5EA6\u6C47\u603B\u73B0\u5728\u90FD\u5728\u72EC\u7ACB\u63D2\u4EF6\u91CC \u2014\u2014 \u8D26\u672C\u53EA\u5269\u94B1\u7684\u4E8B\u3002\u7B2C\u4E00\u6B21\u6253\u5F00\u8BAD\u7EC3\u65E5\u5FD7\u65F6\uFF0C\u4F1A\u628A\u8FD9\u672C\u8D26\u91CC\u7684\u65E7\u6253\u5361\u81EA\u52A8\u63A5\u8FC7\u53BB\u3002"
        })
      );
      card.appendChild(
        el("div", {
          cls: "lg-moved-desc",
          text: "\u300C\u53EF\u5F52\u5C5E\u7684\u652F\u51FA\u300D\u540D\u5355\u8FD8\u5728\u8FD9\u513F\u7EF4\u62A4\uFF1A\u8BAD\u7EC3\u65E5\u5FD7\u91CC\u8BB0\u8BAD\u7EC3\u65F6\u4E5F\u80FD\u76F4\u63A5\u6311\u4E00\u7B14\uFF0C\u4E24\u8FB9\u6539\u7684\u662F\u540C\u4E00\u4EFD\u540D\u5355\u3002"
        })
      );
      const legacy = allWorkouts(this.plugin.store.data).length;
      card.appendChild(
        el("div", {
          cls: "lg-moved-meta",
          text: legacy ? `\u8D26\u672C\u91CC\u8FD8\u6709 ${legacy} \u6761\u65E7\u6253\u5361\u8BB0\u5F55\uFF0C\u53EA\u8BFB\uFF1A\u5927\u4EF6\u300C\u6309\u6D3B\u8DC3\u5929\u300D\u7684\u5206\u6BCD\u8FD8\u5728\u7528\u5B83\u4EEC\u3002` : "\u8FD9\u672C\u8D26\u91CC\u6CA1\u6709\u65E7\u6253\u5361\u8BB0\u5F55\u3002"
        })
      );
      const actions = el("div", { cls: "lg-moved-actions" });
      const open = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u6253\u5F00\u751F\u6D3B\u65E5\u5FD7" });
      open.addEventListener("click", () => {
        const plugins = this.app.plugins?.plugins;
        const fit = plugins?.["life-log"] ?? plugins?.["fit-log"];
        const view = plugins?.["life-log"] ? "life-log-calendar" : "fit-log-calendar";
        if (fit?.activateView) void fit.activateView(view);
        else new Notice("\u8FD8\u6CA1\u542F\u7528\u300C\u751F\u6D3B\u65E5\u5FD7\u300D\u63D2\u4EF6\uFF1A\u8BBE\u7F6E \u2192 \u7B2C\u4E09\u65B9\u63D2\u4EF6 \u2192 \u6253\u5F00\u5B83\u3002", 8e3);
      });
      actions.appendChild(open);
      const back = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u56DE\u8D26\u672C" });
      back.addEventListener("click", () => void this.plugin.activateView("finance-ledger-month"));
      actions.appendChild(back);
      const svc = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u770B\u5927\u4EF6\u5355\u4EF7" });
      svc.addEventListener("click", () => void this.plugin.activateView("finance-ledger-service"));
      actions.appendChild(svc);
      card.appendChild(actions);
      const pick = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u6311\u53EF\u5F52\u5C5E\u7684\u652F\u51FA" });
      pick.addEventListener("click", () => new AttributablePickerModal(this.app, this.plugin, () => this.render()).open());
      actions.appendChild(pick);
      page.appendChild(card);
      c.appendChild(page);
    }
  };

  // src/ui/saving-modal.ts
  var SavingModal = class extends Modal {
    constructor(app, plugin2, editing) {
      super(app);
      this.plugin = plugin2;
      this.editing = editing;
      this.date = todayISO();
      this.rows = [];
      this.investIn = "";
      this.note = "";
      this.rowBoxes = { cash: el("div"), invest: el("div") };
      this.rowEls = [];
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-saving");
      this.titleEl.setText(this.editing ? "\u6539\u8FD9\u6B21\u50A8\u84C4" : "\u8BB0\u4E00\u6B21\u50A8\u84C4");
      const store2 = this.plugin.store;
      const snap = this.editing;
      const prev = store2.lastSnapshot();
      const prevLine = (id) => {
        const line = prev?.lines.find((l) => l.accountId === id);
        return line && line.amount ? String(line.amount) : "";
      };
      this.rows = [];
      for (const a of store2.data.accounts) {
        const line = snap?.lines.find((l) => l.accountId === a.id);
        if (a.archived && !line) continue;
        const amount = snap ? line ? String(line.amount) : "" : prevLine(a.id);
        this.rows.push({
          accountId: a.id,
          name: a.name,
          icon: a.icon,
          invest: !!a.invest,
          amount,
          archived: !!a.archived
        });
      }
      this.date = snap?.date || todayISO();
      this.investIn = snap?.investIn ? String(snap.investIn) : "";
      this.note = snap?.note || "";
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    /* ---------------- 渲染 ---------------- */
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      this.rowEls = [];
      const dateRow = el("div", { cls: "lg-field" });
      dateRow.appendChild(el("label", { cls: "lg-field-label", text: "\u54EA\u5929\u7684\u4F59\u989D" }));
      const dateWrap = el("div", { cls: "lg-sav-date" });
      const dateInput = el("input", { cls: "lg-input", attr: { type: "date" } });
      dateInput.value = this.date;
      dateInput.addEventListener("change", () => {
        this.date = dateInput.value || todayISO();
        this.syncHero();
      });
      dateWrap.appendChild(dateInput);
      const reset = el("button", { cls: "lg-btn lg-btn-ghost lg-sav-reset", attr: { type: "button" }, text: "\u6E05\u7A7A\u91CD\u586B" });
      reset.addEventListener("click", () => {
        this.syncRows();
        for (const r of this.rows) if (!r.isNew) r.amount = "";
        this.render();
      });
      reset.setAttribute("title", "\u628A\u5DF2\u7ECF\u57AB\u597D\u7684\u4F59\u989D\u5168\u6E05\u6389\uFF0C\u4ECE\u8FD9\u91CC\u91CD\u65B0\u6284");
      dateWrap.appendChild(reset);
      dateRow.appendChild(dateWrap);
      c.appendChild(dateRow);
      this.heroEl = el("div", { cls: "lg-sav-hero" });
      c.appendChild(this.heroEl);
      this.rowBoxes = { cash: el("div", { cls: "lg-sav-rows" }), invest: el("div", { cls: "lg-sav-rows" }) };
      c.appendChild(
        this.buildGroup({
          invest: false,
          title: "\u5361\u91CC\u7684\u94B1",
          sub: "\u603B\u50A8\u84C4 = \u8FD9\u4E00\u7EC4\u4E4B\u548C",
          box: this.rowBoxes.cash
        })
      );
      c.appendChild(
        this.buildGroup({
          invest: true,
          title: "\u5176\u4E2D\u6295\u51FA\u53BB\u7684\u94B1",
          sub: "\u5DF2\u7ECF\u7B97\u5728\u4E0A\u9762\u4E86\uFF0C\u522B\u91CD\u590D\u52A0",
          box: this.rowBoxes.invest
        })
      );
      const inRow = el("div", { cls: "lg-field lg-sav-in" });
      inRow.appendChild(el("label", { cls: "lg-field-label", text: "\u65B0\u6295\u8FDB\u53BB" }));
      const inWrap = el("div", { cls: "lg-sav-in-wrap" });
      const inInput = el("input", {
        cls: "lg-input",
        attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off" }
      });
      inInput.value = this.investIn;
      inInput.addEventListener("input", () => {
        this.investIn = inInput.value;
        this.syncHero();
      });
      inInput.setAttribute("title", "\u8FD9\u4E2A\u6708\u5F80\u6295\u8D44\u91CC\u65B0\u653E\u8FDB\u53BB\u591A\u5C11\u94B1\u3002\u53D6\u51FA\u6765\u4E86\u5C31\u586B\u8D1F\u6570\u3002\u586B\u4E86\u5B83\uFF0C\u6DA8\u8DCC\u624D\u53EA\u7B97\u5E02\u573A\u90A3\u90E8\u5206\uFF1B\u4E0D\u586B\u5C31\u5F53 0");
      inWrap.appendChild(inInput);
      inWrap.appendChild(el("span", { cls: "lg-field-note", text: "\u9009\u586B \xB7 \u4E0D\u586B\u5C31\u5F53 0\uFF0C\u65B0\u52A0\u7684\u94B1\u4F1A\u88AB\u7B97\u6210\u300C\u6DA8\u300D" }));
      inRow.appendChild(inWrap);
      c.appendChild(inRow);
      const noteRow = el("div", { cls: "lg-field" });
      noteRow.appendChild(el("label", { cls: "lg-field-label", text: "\u5907\u6CE8" }));
      const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u8FD9\u4E2A\u6708\u600E\u4E48\u53D8\u7684\uFF0C\u4E00\u53E5\u8BDD" } });
      noteInput.value = this.note;
      noteInput.addEventListener("input", () => {
        this.note = noteInput.value;
      });
      noteRow.appendChild(noteInput);
      c.appendChild(noteRow);
      c.appendChild(
        el("div", {
          cls: "lg-modal-tip",
          text: "\u4E00\u4E2A\u6708\u8BB0\u4E00\u6B21\u5C31\u591F \xB7 \u7A7A\u7740\u7684\u8D26\u6237\u8FD9\u6B21\u4E0D\u7B97 \xB7 \u4F59\u989D\u662F\u8D1F\u7684\u5C31\u5E26\u4E2A \u2212 \u8BB0 \xB7 \u4E0D\u4F1A\u751F\u6210\u652F\u51FA\u6216\u6536\u5165"
        })
      );
      this.paintRows();
      this.syncHero();
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.editing) {
        const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u9664" });
        let armed = false;
        del.addEventListener("click", () => {
          if (!armed) {
            armed = true;
            del.setText("\u786E\u8BA4\u5220\u9664\uFF1F");
            window.setTimeout(() => {
              armed = false;
              del.setText("\u5220\u9664");
            }, 3e3);
            return;
          }
          this.plugin.store.deleteSnapshot(this.editing.id);
          new Notice("\u8FD9\u6B21\u5FEB\u7167\u5220\u4E86");
          this.close();
        });
        footer.appendChild(del);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      const onKey = (ev) => {
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault();
          ok.click();
        }
      };
      c.addEventListener("keydown", (ev) => onKey(ev));
      window.setTimeout(() => {
        const first = this.rowEls.find((r) => r.amount);
        first?.amount?.focus();
        first?.amount?.select();
      }, 30);
    }
    buildGroup(opts) {
      const group = el("div", { cls: "lg-sav-group" + (opts.invest ? " is-invest" : "") });
      const head = el("div", { cls: "lg-sav-head" });
      head.appendChild(el("span", { cls: "lg-sav-title", text: opts.title }));
      head.appendChild(el("span", { cls: "lg-sav-sub", text: opts.sub }));
      const sub = el("span", { cls: "lg-sav-sum", text: "\xA50" });
      head.appendChild(sub);
      group.appendChild(head);
      group.appendChild(opts.box);
      const foot = el("div", { cls: "lg-sav-group-foot" });
      const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\uFF0B \u52A0\u4E00\u4E2A\u8D26\u6237" });
      add.addEventListener("click", () => {
        this.syncRows();
        this.rows.push({ name: "", invest: opts.invest, amount: "", isNew: true });
        this.render();
        const last = this.rowEls[this.rowEls.length - 1];
        last?.name?.focus();
      });
      foot.appendChild(add);
      group.appendChild(foot);
      if (opts.invest) this.investSubEl = sub;
      else this.cashSubEl = sub;
      return group;
    }
    /** 只重画行，不动上面已经填好的输入框 */
    paintRows() {
      clear(this.rowBoxes.cash);
      clear(this.rowBoxes.invest);
      this.rowEls = [];
      const head = (box) => {
        const h = el("div", { cls: "lg-sav-row is-head" });
        h.appendChild(el("span", { text: "\u8D26\u6237" }));
        h.appendChild(el("span", { cls: "is-num", text: "\u4F59\u989D" }));
        h.appendChild(el("span"));
        box.appendChild(h);
      };
      if (this.rows.some((r) => !r.invest)) head(this.rowBoxes.cash);
      if (this.rows.some((r) => r.invest)) head(this.rowBoxes.invest);
      this.rows.forEach((row, i) => {
        const line = el("div", { cls: "lg-sav-row" + (row.isNew ? " is-new" : "") });
        const nameWrap = el("div", { cls: "lg-sav-name-wrap" });
        if (row.icon) nameWrap.appendChild(el("span", { cls: "lg-sav-ico", text: row.icon }));
        if (row.isNew) {
          const name = el("input", {
            cls: "lg-sav-name-input",
            attr: { type: "text", placeholder: "\u65B0\u8D26\u6237\u53EB\u4EC0\u4E48", autocomplete: "off" }
          });
          name.value = row.name;
          name.addEventListener("input", () => {
            row.name = name.value;
          });
          nameWrap.appendChild(name);
          this.rowEls[i] = { ...this.rowEls[i] || {}, name };
        } else {
          nameWrap.appendChild(el("span", { cls: "lg-sav-name", text: row.name }));
          if (row.archived) nameWrap.appendChild(el("span", { cls: "lg-sav-tag", text: "\u5DF2\u505C\u7528" }));
        }
        const amount = el("input", {
          cls: "lg-sav-amt",
          attr: { type: "text", inputmode: "decimal", placeholder: "\u2014", autocomplete: "off", spellcheck: "false" }
        });
        amount.value = row.amount;
        const paintNeg = () => amount.classList.toggle("is-neg", parseAmount(amount.value) !== null && parseAmount(amount.value) < 0);
        paintNeg();
        amount.addEventListener("input", () => {
          row.amount = amount.value;
          amount.removeClass("is-error");
          paintNeg();
          this.syncHero();
        });
        amount.addEventListener("keydown", (ev) => {
          if (ev.key !== "Enter") return;
          ev.preventDefault();
          const next = this.rowEls.slice(i + 1).find((r) => r.amount)?.amount;
          if (next) next.focus();
          else amount.blur();
        });
        const del = el("button", { cls: "lg-sav-del", attr: { type: "button", title: "\u8FD9\u6B21\u4E0D\u586B\u5B83\uFF08\u8D26\u6237\u8FD8\u5728\uFF09" }, text: "\u2715" });
        del.addEventListener("click", () => {
          this.syncRows();
          this.rows.splice(i, 1);
          this.render();
        });
        line.appendChild(nameWrap);
        line.appendChild(amount);
        line.appendChild(del);
        (row.invest ? this.rowBoxes.invest : this.rowBoxes.cash).appendChild(line);
        this.rowEls[i] = { ...this.rowEls[i] || {}, amount };
      });
    }
    /* ---------------- 实时合计 ---------------- */
    /** 把还在这儿敲的值收回 rows —— 不然重画一次就白填 */
    syncRows() {
      this.rows.forEach((row, i) => {
        const els = this.rowEls[i];
        if (!els) return;
        if (els.name) row.name = els.name.value;
        if (els.amount) row.amount = els.amount.value;
      });
    }
    totals() {
      let cash = 0;
      let invest = 0;
      for (const row of this.rows) {
        const v = parseAmount(row.amount);
        if (v === null) continue;
        if (row.invest) invest += v;
        else cash += v;
      }
      return { cash: Math.round(cash * 100) / 100, invest: Math.round(invest * 100) / 100, total: Math.round(cash * 100) / 100 };
    }
    syncHero() {
      if (!this.heroEl) return;
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const { cash, invest, total } = this.totals();
      clear(this.heroEl);
      const main2 = el("div", { cls: "lg-sav-hero-main" });
      main2.appendChild(el("span", { cls: "lg-sav-hero-label", text: "\u603B\u50A8\u84C4" }));
      main2.appendChild(el("span", { cls: "lg-sav-hero-num", text: fmtMoney(total, cur, dec) }));
      this.heroEl.appendChild(main2);
      const sub = el("div", { cls: "lg-sav-hero-sub" });
      sub.appendChild(el("span", { text: `\u73B0\u91D1 ${fmtMoney(total - invest, cur, dec)}` }));
      sub.appendChild(el("span", { cls: "lg-sav-hero-sep", text: "\xB7" }));
      sub.appendChild(el("span", { text: `\u6295\u8D44 ${fmtMoney(invest, cur, dec)}` }));
      if (total > 0 && invest > 0) {
        sub.appendChild(el("span", { cls: "lg-sav-hero-pct", text: `${Math.round(invest / total * 100)}% \u5728\u6295\u8D44\u91CC` }));
      }
      this.heroEl.appendChild(sub);
      if (total > 0 && invest > total) {
        this.heroEl.appendChild(
          el("div", { cls: "lg-sav-hero-warn", text: "\u6295\u8D44\u90A3\u7EC4\u6BD4\u5361\u91CC\u7684\u94B1\u8FD8\u591A \u2014\u2014 \u5B83\u662F\u300C\u5DF2\u7ECF\u7B97\u5728\u5361\u91CC\u300D\u7684\u90A3\u90E8\u5206\uFF0C\u68C0\u67E5\u4E00\u4E0B\u91D1\u989D" })
        );
      } else if (total === 0 && invest !== 0) {
        this.heroEl.appendChild(el("div", { cls: "lg-sav-hero-warn", text: "\u5361\u91CC\u90A3\u7EC4\u8FD8\u6CA1\u586B \u2014\u2014 \u603B\u50A8\u84C4\u662F\u5B83\u52A0\u51FA\u6765\u7684" }));
      } else if (invest < 0) {
        this.heroEl.appendChild(
          el("div", { cls: "lg-sav-hero-warn", text: "\u6295\u8D44\u662F\u8D1F\u6570\uFF08\u4E8F\u5230\u672C\u91D1\u4EE5\u4E0B / \u8FD8\u6B20\u7740\uFF09\xB7 \u73B0\u91D1\u90A3\u683C\u4F1A\u8DDF\u7740\u53D8\u5927\uFF0C\u603B\u50A8\u84C4\u4E0D\u53D7\u5F71\u54CD" })
        );
      }
      if (this.cashSubEl) this.cashSubEl.setText(fmtMoney(cash, cur, dec));
      if (this.investSubEl) this.investSubEl.setText(fmtMoney(invest, cur, dec));
    }
    /* ---------------- 保存 ---------------- */
    save() {
      this.syncRows();
      const store2 = this.plugin.store;
      const { currency: cur, decimal: dec } = store2.data.settings;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(this.date)) {
        new Notice("\u5148\u9009\u4E2A\u65E5\u671F");
        return;
      }
      const lines = [];
      let badRow = "";
      for (const row of this.rows) {
        const v = parseAmount(row.amount);
        if (v === null) {
          if (row.amount.trim()) badRow = row.name || row.amount;
          continue;
        }
        let accountId = row.accountId;
        if (!accountId) {
          if (!row.name.trim()) continue;
          accountId = store2.addAccount({ name: row.name, icon: row.icon, invest: row.invest }).id;
        }
        lines.push({ accountId, amount: v });
      }
      if (badRow) {
        new Notice(`\u300C${badRow}\u300D\u7684\u91D1\u989D\u770B\u4E0D\u61C2`);
        return;
      }
      if (!lines.length) {
        new Notice("\u81F3\u5C11\u586B\u4E00\u4E2A\u8D26\u6237\u7684\u4F59\u989D");
        return;
      }
      const investIn = parseAmount(this.investIn);
      store2.upsertSnapshot({
        id: this.editing?.id,
        date: this.date,
        lines,
        // 负数也认：负数 = 这个月从投资里取出来了一些，涨跌要跟着加回去
        investIn: investIn ? investIn : void 0,
        note: this.note
      });
      const { cash, invest } = this.totals();
      new Notice(
        `\u5DF2\u8BB0 ${this.date} \xB7 \u603B\u50A8\u84C4 ${fmtMoney(cash, cur, dec)}${invest > 0 ? `\uFF08\u542B\u6295\u8D44 ${fmtMoney(invest, cur, dec)}\uFF09` : ""}`
      );
      this.close();
    }
  };
  function parseAmount(raw) {
    const text = (raw || "").replace(/[，,\s¥￥]/g, "").replace(/[−–—－]/g, "-").trim();
    if (!text) return null;
    const wan = text.match(/^(-?\d+(?:\.\d+)?)万$/);
    if (wan) return Math.round(Number(wan[1]) * 1e4 * 100) / 100;
    const n = Number(text);
    if (!Number.isFinite(n)) return null;
    return Math.round(n * 100) / 100;
  }
  var AccountsModal = class extends Modal {
    constructor(app, plugin2) {
      super(app);
      this.plugin = plugin2;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-accounts");
      this.titleEl.setText("\u8D26\u6237");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const store2 = this.plugin.store;
      const list = store2.data.accounts.slice().sort((a, b) => Number(!!a.invest) - Number(!!b.invest) || a.createdAt - b.createdAt);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u8FD9\u4E9B\u5C31\u662F\u8BB0\u50A8\u84C4\u65F6\u8981\u586B\u7684\u8D26\u6237\u3002\u6539\u540D\u5B57\u3001\u6362\u5206\u7EC4\u90FD\u4F1A\u4F5C\u7528\u5230\u5386\u53F2\u5FEB\u7167 \u2014\u2014 \u5FEB\u7167\u53EA\u8BB0\u300C\u54EA\u4E2A\u8D26\u6237\u3001\u591A\u5C11\u94B1\u300D\u3002"
        })
      );
      const box = el("div", { cls: "lg-acc-list" });
      list.forEach((a) => box.appendChild(this.buildRow(a)));
      c.appendChild(box);
      const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\uFF0B \u52A0\u4E00\u4E2A\u8D26\u6237" });
      add.addEventListener("click", () => {
        const acc = store2.addAccount({ name: "\u65B0\u8D26\u6237", invest: false });
        this.render();
        const input = this.contentEl.querySelector(`input[data-acc="${acc.id}"]`);
        input?.focus();
        input?.select();
      });
      c.appendChild(add);
      const footer = el("div", { cls: "lg-modal-footer" });
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u597D\u4E86" });
      ok.addEventListener("click", () => this.close());
      footer.appendChild(ok);
      c.appendChild(footer);
    }
    buildRow(a) {
      const store2 = this.plugin.store;
      const row = el("div", { cls: "lg-acc-row" + (a.archived ? " is-archived" : "") });
      const icon = el("input", { cls: "lg-input lg-acc-ico", attr: { type: "text", maxlength: "2", placeholder: "\u{1F3E6}" } });
      icon.value = a.icon || "";
      icon.addEventListener("change", () => {
        store2.updateAccount(a.id, { icon: icon.value });
        this.render();
      });
      row.appendChild(icon);
      const name = el("input", { cls: "lg-input lg-acc-name", attr: { type: "text", placeholder: "\u8D26\u6237\u540D" } });
      name.value = a.name;
      name.dataset.acc = a.id;
      name.addEventListener("change", () => {
        store2.updateAccount(a.id, { name: name.value });
        this.render();
      });
      name.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") name.blur();
      });
      row.appendChild(name);
      const kind = el("button", {
        cls: "lg-acc-kind" + (a.invest ? " is-invest" : ""),
        attr: { type: "button", title: a.invest ? "\u8FD9\u662F\u6295\u8D44\u8D26\u6237\uFF08\u94B1\u5DF2\u7ECF\u5728\u5361\u91CC\uFF0C\u53EA\u6807\u51FA\u6765\uFF09" : "\u8FD9\u662F\u666E\u901A\u8D26\u6237\uFF08\u603B\u50A8\u84C4\u52A0\u5B83\uFF09" },
        text: a.invest ? "\u6295\u8D44" : "\u5361\u91CC"
      });
      kind.addEventListener("click", () => {
        store2.updateAccount(a.id, { invest: !a.invest });
        this.render();
      });
      row.appendChild(kind);
      const used = store2.data.savings.filter((s) => s.lines.some((l) => l.accountId === a.id)).length;
      const arch = el("button", {
        cls: "lg-link-btn lg-acc-arch",
        attr: { type: "button" },
        text: a.archived ? "\u6062\u590D" : "\u505C\u7528"
      });
      arch.setAttribute("title", a.archived ? "\u4EE5\u540E\u53C8\u8981\u5728\u5FEB\u7167\u91CC\u586B\u5B83" : "\u4EE5\u540E\u65B0\u5FEB\u7167\u4E0D\u518D\u95EE\u5B83\uFF0C\u5386\u53F2\u90A3\u51E0\u6B21\u7684\u6570\u7167\u65E7\u7B97");
      arch.addEventListener("click", () => {
        store2.updateAccount(a.id, { archived: !a.archived });
        this.render();
      });
      row.appendChild(arch);
      const del = el("button", { cls: "lg-acc-del", attr: { type: "button", title: "\u5220\u6389\u8FD9\u4E2A\u8D26\u6237" }, text: "\u2715" });
      let armed = false;
      del.addEventListener("click", () => {
        if (!armed) {
          armed = true;
          del.setText("\u5220?");
          window.setTimeout(() => {
            armed = false;
            del.setText("\u2715");
          }, 3e3);
          return;
        }
        store2.deleteAccount(a.id);
        new Notice(used ? `${a.name} \u5220\u4E86\uFF0C${used} \u6B21\u5FEB\u7167\u91CC\u7684\u90A3\u4E00\u884C\u4E5F\u8DDF\u7740\u6CA1\u4E86` : `${a.name} \u5220\u4E86`);
        this.render();
      });
      row.appendChild(del);
      return row;
    }
  };

  // src/ui/saving-view.ts
  var SavingView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
    }
    getViewType() {
      return VIEW_TYPE_SAVING;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C \xB7 \u50A8\u84C4";
    }
    getIcon() {
      return "piggy-bank";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    openSnapshot(editing) {
      new SavingModal(this.app, this.plugin, editing?.snapshot).open();
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const s = savingSummary(data2);
      const accountsBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button", title: "\u52A0\u8D26\u6237\u3001\u6539\u540D\u3001\u505C\u7528" }, text: "\u8D26\u6237" });
      accountsBtn.addEventListener("click", () => new AccountsModal(this.app, this.plugin).open());
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "saving", {
          title: s.latest ? `\u603B\u50A8\u84C4 ${fmtMoney(s.total, cur, dec)}` : "\u50A8\u84C4",
          extra: [accountsBtn],
          onAdd: () => this.openSnapshot(),
          addLabel: "\u8BB0\u4E00\u6B21",
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      if (!s.points.length) {
        page.appendChild(this.buildEmpty());
        c.appendChild(page);
        restoreScroll();
        return;
      }
      const due = this.buildDue(s.latest);
      if (due) page.appendChild(due);
      page.appendChild(this.buildKpis(s, cur, dec));
      page.appendChild(this.buildTrendCard(s, cur, dec));
      page.appendChild(this.buildPLCard(s, cur, dec));
      page.appendChild(this.buildTable(s, cur, dec));
      c.appendChild(page);
      restoreScroll();
    }
    buildEmpty() {
      const box = el("div", { cls: "lg-empty-state" });
      box.appendChild(el("div", { cls: "lg-empty-emoji", text: "\u{1F437}" }));
      box.appendChild(el("h3", { text: "\u8FD8\u6CA1\u8BB0\u8FC7\u50A8\u84C4" }));
      box.appendChild(
        el("p", {
          text: "\u4E00\u4E2A\u6708\u6284\u4E00\u6B21\u4F59\u989D\u5C31\u591F\uFF1A\u628A\u5361\u91CC\u548C\u6295\u8D44\u91CC\u7684\u94B1\u5404\u586B\u4E00\u904D\u3002\n\u4E24\u6B21\u4E4B\u95F4\u7684\u5DEE\u5C31\u662F\u8FD9\u4E2A\u6708\u6512\u4E0B\u7684\u94B1\uFF0C\u6295\u8D44\u6DA8\u8DCC\u4E5F\u5355\u72EC\u770B\u5F97\u51FA\u6765\u3002"
        })
      );
      const row = el("div", { cls: "lg-empty-actions" });
      const go = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u8BB0\u7B2C\u4E00\u6B21" });
      go.addEventListener("click", () => this.openSnapshot());
      row.appendChild(go);
      const acc = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u5148\u770B\u770B\u8D26\u6237" });
      acc.addEventListener("click", () => new AccountsModal(this.app, this.plugin).open());
      row.appendChild(acc);
      box.appendChild(row);
      return box;
    }
    /** 上次记是太久以前了？提醒一下 —— 隔太久，中间那段的涨跌就看不清 */
    buildDue(latest) {
      if (!latest) return null;
      const days = gapDays(latest.date, todayISO());
      if (days < 32) return null;
      const bar = el("div", { cls: "lg-sav-due" });
      bar.appendChild(el("span", { cls: "lg-sav-due-ico", text: "\u{1F552}" }));
      bar.appendChild(el("span", { text: `\u4E0A\u6B21\u8BB0\u662F ${days} \u5929\u524D\uFF08${latest.date}\uFF09\u3002\u8BE5\u518D\u6284\u4E00\u904D\u4F59\u989D\u4E86\u3002` }));
      const go = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "\u73B0\u5728\u8BB0" });
      go.addEventListener("click", () => this.openSnapshot());
      bar.appendChild(go);
      return bar;
    }
    buildKpis(s, cur, dec) {
      const row = el("div", { cls: "lg-kpi-row" });
      const latest = s.latest;
      const daysAgo = gapDays(latest.date, todayISO());
      row.appendChild(
        kpi3("\u603B\u50A8\u84C4", fmtMoney(s.total, cur, dec), "", `${latest.date} \u8BB0\u7684${daysAgo > 0 ? ` \xB7 ${daysAgo} \u5929\u524D` : " \xB7 \u4ECA\u5929"}`)
      );
      row.appendChild(
        kpi3(
          "\u5176\u4E2D\u6295\u8D44",
          fmtMoney(s.invest, cur, dec),
          "",
          s.total > 0 ? `\u5360 ${Math.round(s.investRatio * 100)}% \xB7 \u73B0\u91D1 ${fmtMoney(s.cash, cur, dec)}` : "\u8FD8\u6CA1\u586B\u6295\u8D44"
        )
      );
      if (s.delta === void 0) {
        row.appendChild(kpi3("\u8F83\u4E0A\u6B21", "\u2014", "", "\u53EA\u6709\u4E00\u6B21\uFF0C\u8FD8\u6BD4\u4E0D\u51FA\u53D8\u5316"));
      } else {
        const up = s.delta >= 0;
        row.appendChild(
          kpi3(
            "\u8F83\u4E0A\u6B21",
            `${up ? "+" : "\u2212"}${fmtMoney(Math.abs(s.delta), cur, dec)}`,
            up ? "is-gain" : "is-loss",
            `${up ? "\u591A" : "\u5C11"}\u4E86\u8FD9\u4E9B \xB7 \u8DDD\u4E0A\u6B21 ${latest.gap} \u4E2A\u6708`
          )
        );
      }
      if (s.investDelta === void 0) {
        row.appendChild(kpi3("\u6295\u8D44\u6DA8\u8DCC", "\u2014", "", "\u8BB0\u7B2C\u4E8C\u6B21\u624D\u6709\u5F97\u770B"));
      } else {
        const up = s.investDelta >= 0;
        row.appendChild(
          kpi3(
            "\u6295\u8D44\u6DA8\u8DCC",
            `${up ? "+" : "\u2212"}${fmtMoney(Math.abs(s.investDelta), cur, dec)}`,
            up ? "is-gain" : "is-loss",
            `\u7D2F\u8BA1 ${s.pl >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(s.pl), cur, dec)} \xB7 ${s.points.length - 1} \u6B21`
          )
        );
      }
      return row;
    }
    buildTrendCard(s, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u603B\u50A8\u84C4" }));
      const legend = el("div", { cls: "lg-legend" });
      legend.appendChild(el("span", { cls: "lg-legend-item is-sav-cash", text: "\u73B0\u91D1" }));
      legend.appendChild(el("span", { cls: "lg-legend-item is-sav-invest", text: "\u5176\u4E2D\u6295\u8D44" }));
      head.appendChild(legend);
      card.appendChild(head);
      card.appendChild(buildSavingTrend(s.points, cur, dec));
      const first = s.points[0];
      const last = s.points[s.points.length - 1];
      const span = Math.max(1, s.points.length - 1);
      const avg = s.growth / span;
      card.appendChild(
        el("div", {
          cls: "lg-chart-foot",
          text: s.points.length > 1 ? `${first.date} \u7684 ${fmtMoney(first.total, cur, dec)} \u2192 ${last.date} \u7684 ${fmtMoney(last.total, cur, dec)}\uFF1A${s.growth >= 0 ? "\u591A" : "\u5C11"}\u4E86 ${fmtMoney(Math.abs(s.growth), cur, dec)}${s.growthPct !== void 0 ? `\uFF08${s.growth >= 0 ? "+" : "\u2212"}${Math.abs(Math.round(s.growthPct * 100))}%\uFF09` : ""} \xB7 \u5E73\u5747\u6BCF\u6B21 ${avg >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(avg), cur, dec)}` : "\u518D\u8BB0\u4E00\u6B21\uFF0C\u8FD9\u91CC\u5C31\u4F1A\u8FDE\u6210\u4E00\u6761\u7EBF\u3002"
        })
      );
      return card;
    }
    buildPLCard(s, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u6295\u8D44\u6DA8\u8DCC" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: "\u53EA\u7B97\u5E02\u573A\u90A3\u90E8\u5206\uFF0C\u5DF2\u6263\u6389\u65B0\u6295\u8FDB\u53BB\u7684\u94B1" }));
      card.appendChild(head);
      card.appendChild(buildInvestPL(s.points, cur, dec));
      if (s.plBest && s.plWorst && s.points.length > 1) {
        const best = s.plBest.investDelta || 0;
        const worst = s.plWorst.investDelta || 0;
        const bits = [`\u7D2F\u8BA1 ${s.pl >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(s.pl), cur, dec)}`];
        if (best > 0) bits.push(`\u6700\u597D ${s.plBest.month} +${fmtMoney(best, cur, dec)}`);
        if (worst < 0) bits.push(`\u6700\u60E8 ${s.plWorst.month} \u2212${fmtMoney(-worst, cur, dec)}`);
        card.appendChild(el("div", { cls: "lg-chart-foot", text: bits.join(" \xB7 ") }));
      }
      return card;
    }
    buildTable(s, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u6BCF\u6B21\u5FEB\u7167" }));
      head.appendChild(el("span", { cls: "lg-card-sub", text: "\u70B9\u4E00\u884C\u6539\u90A3\u6B21 \xB7 \u6DA8\u8DCC\u662F\u548C\u4E0A\u4E00\u6B21\u6BD4" }));
      card.appendChild(head);
      const table = el("div", { cls: "lg-sav-table" });
      const header = el("div", { cls: "lg-sav-trow is-head" });
      ["\u65E5\u671F", "\u603B\u50A8\u84C4", "\u5176\u4E2D\u6295\u8D44", "\u8F83\u4E0A\u6B21", "\u6295\u8D44\u6DA8\u8DCC", "\u8BF4\u660E"].forEach(
        (t2, i) => header.appendChild(el("span", { cls: i ? "is-num" : "", text: t2 }))
      );
      table.appendChild(header);
      s.points.slice().reverse().forEach((p) => {
        const row = el("div", { cls: "lg-sav-trow" });
        row.appendChild(el("span", { text: p.date }));
        row.appendChild(el("span", { cls: "is-num", text: fmtMoney(p.total, cur, dec) }));
        row.appendChild(
          el("span", {
            cls: "is-num",
            text: p.invest ? `${fmtMoney(p.invest, cur, dec)}` : "\u2014"
          })
        );
        row.appendChild(this.deltaCell(p.delta, cur, dec));
        row.appendChild(this.deltaCell(p.investDelta, cur, dec, p.investIn));
        const note = el("span", { cls: "lg-sav-note" });
        if (p.snapshot.note) note.setText(p.snapshot.note);
        else if (p.gap > 1) note.setText(`\u8DDD\u4E0A\u6B21 ${p.gap} \u4E2A\u6708`);
        row.appendChild(note);
        row.setAttribute("title", this.rowTitle(p, cur, dec));
        row.addEventListener("click", () => this.openSnapshot(p));
        table.appendChild(row);
      });
      card.appendChild(table);
      return card;
    }
    deltaCell(v, cur, dec, investIn) {
      const cell = el("span", { cls: "is-num" });
      if (v === void 0) {
        cell.setText("\u2014");
        return cell;
      }
      cell.addClass(v >= 0 ? "is-gain" : "is-loss");
      cell.setText(`${v >= 0 ? "+" : "\u2212"}${fmtMoney(Math.abs(v), cur, dec)}`);
      if (investIn) cell.setAttribute("title", `\u5176\u4E2D\u65B0\u6295\u8FDB\u53BB ${fmtMoney(investIn, cur, dec)}\uFF0C\u5DF2\u7ECF\u6263\u6389`);
      return cell;
    }
    rowTitle(p, cur, dec) {
      const store2 = this.plugin.store;
      const parts = p.snapshot.lines.map((l) => {
        const a = store2.account(l.accountId);
        return `${a?.name || "\u5DF2\u5220\u8D26\u6237"} ${fmtMoney(l.amount, cur, dec)}${a?.invest ? "\uFF08\u6295\u8D44\uFF09" : ""}`;
      }).join("\n");
      return `${p.date} \xB7 \u603B\u50A8\u84C4 ${fmtMoney(p.total, cur, dec)}
${parts}
\u70B9\u4E00\u4E0B\u6539\u8FD9\u4E00\u6B21`;
    }
  };
  function kpi3(label, value, cls, sub) {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    return card;
  }

  // src/ui/goods-modal.ts
  var GoodsModal = class extends Modal {
    constructor(app, plugin2, opts = {}) {
      super(app);
      this.plugin = plugin2;
      this.name = "";
      this.qty = "";
      this.unit = "";
      this.price = "";
      this.date = todayISO();
      this.note = "";
      this.batchEls = [];
      const g = opts.goods;
      if (g) {
        this.editing = g;
        this.name = g.name;
        this.qty = String(g.amount);
        this.unit = g.unit;
        this.price = String(g.price);
        this.date = g.date;
        this.note = g.note || "";
        this.entryId = g.entryId;
        this.itemIndex = g.itemIndex;
        this.categoryId = g.categoryId;
        const src = this.linkedSource();
        if (src) {
          this.name = src.name;
          this.price = src.price;
          this.date = src.date;
        }
        return;
      }
      this.categoryId = opts.categoryId;
      if (opts.prefill) {
        this.name = opts.prefill.name;
        this.unit = opts.prefill.unit;
        this.categoryId = opts.prefill.categoryId || this.categoryId;
        return;
      }
      const e = opts.entry;
      if (e) {
        this.entryId = e.id;
        if (e.items?.length) {
          this.setupBatch(e);
          return;
        }
        this.name = e.note || this.plugin.store.category(e.categoryId)?.name || "";
        this.price = String(e.amount);
        this.date = e.precision === "day" ? e.date : `${e.date}-01`;
      }
    }
    /** 把一笔支出的明细铺成表。已经记过的那条把容量、单位、分类带回来，改了就是改那一条 */
    setupBatch(entry) {
      const recorded = this.plugin.store.goodsOfEntryItems(entry.id);
      const entryDate = entry.precision === "day" ? entry.date : `${entry.date}-01`;
      this.batch = (entry.items || []).map((it, i) => {
        const rec = recorded.get(i);
        const last = rec ? void 0 : this.lastOfNameFor(it.note);
        const categoryId = rec?.categoryId || this.categoryId || last?.categoryId;
        return {
          index: i,
          name: (it.note || "").trim() || `\u7B2C ${i + 1} \u9879`,
          amount: it.amount,
          date: it.date || entryDate,
          negative: it.amount < 0,
          recorded: rec,
          categoryId,
          // 记过的接着上次的容量；没记过的照同名上次的规格垫上，不对再改
          qty: rec ? String(rec.amount) : last ? String(last.amount) : "",
          unit: rec?.unit || this.catUnitOf(categoryId) || last?.unit || ""
        };
      });
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-goods");
      this.titleEl.setText(this.editing ? "\u6539\u8FD9\u4E00\u6B21" : this.batch ? "\u8BB0\u8FD9\u7B14\u7684\u660E\u7EC6" : "\u8BB0\u4E00\u4EF6\u7269\u54C1");
      if (!this.editing && !this.batch) this.seedFromHistory();
      this.render();
    }
    seedFromHistory() {
      const name = this.name.trim();
      if (!name || this.qty.trim() && this.unit.trim()) return;
      const list = this.plugin.store.data.goods.filter((g) => g.name === name && (!this.unit.trim() || g.unit === this.unit.trim())).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      const last = list[list.length - 1];
      if (!last) return;
      this.unit = this.unit.trim() || last.unit;
      this.qty = this.qty.trim() || String(last.amount);
      if (!this.categoryId && last.categoryId) this.categoryId = last.categoryId;
      this.unit = this.catUnit() || this.unit;
    }
    /** 当前分类定下的单位。空 = 还没定，这次填的单位会成为它的单位 */
    catUnit() {
      return this.catUnitOf(this.categoryId);
    }
    catUnitOf(categoryId) {
      const cat = categoryId ? this.plugin.store.goodsCategory(categoryId) : void 0;
      return (cat?.unit || "").trim();
    }
    /**
     * 单位输入框该锁成什么。空 = 不锁。
     * 分类定过单位就锁在分类单位上；改的是老记录（当年按别的单位记的）则锁在老单位上 ——
     * 容量是按那个单位填的数，悄悄换成新单位，单价就变成假的了。
     */
    lockedUnit() {
      const u = this.catUnit();
      if (!u) return "";
      if (this.editing && this.editing.unit !== u) return this.editing.unit;
      return u;
    }
    /** 批量表里某一行的单位锁：分类定了单位就锁，老记录留在自己的单位上 */
    lockedBatchUnit(row) {
      const u = this.catUnitOf(row.categoryId);
      if (!u) return "";
      if (row.recorded && row.recorded.categoryId === row.categoryId && row.recorded.unit !== u) return row.recorded.unit;
      return u;
    }
    /**
     * 挂着的这笔支出：名称、价格、日期都从它身上取，不读物品记录里存的那份。
     * 对的是某一项明细就用那一项；明细没了 / 对的是整笔就用整笔。
     */
    linkedSource() {
      const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : void 0;
      if (!entry) return void 0;
      const item = entry.items && this.itemIndex !== void 0 ? entry.items[this.itemIndex] : void 0;
      const name = (item?.note || "").trim() || entry.note || this.plugin.store.category(entry.categoryId)?.name || "";
      const price = item ? Math.abs(item.amount) : entry.amount;
      const date = item?.date || (entry.precision === "day" ? entry.date : `${entry.date}-01`);
      return { name, price: String(Math.round(price * 100) / 100), date };
    }
    /**
     * 从支出收编的：名称、价格、日期跟着那笔账走，锁住不给改 ——
     * 要自己起名字、单独定价，先在来源条上点 ✕ 断开，断开后三个框就恢复可编辑。
     */
    applyLinkedLock() {
      const src = this.linkedSource();
      const lock = !!src;
      if (src) {
        this.name = src.name;
        this.price = src.price;
        this.date = src.date;
      }
      const marks = [
        [this.nameInput, "\u540D\u79F0\u8DDF\u7740\u652F\u51FA\u8D70 \u2014\u2014 \u8981\u81EA\u5DF1\u8D77\u540D\uFF0C\u5148\u5728\u6765\u6E90\u6761\u4E0A\u70B9 \u2715 \u65AD\u5F00\u8FD9\u4E00\u7B14"],
        [this.priceInput, "\u4EF7\u683C\u8DDF\u7740\u652F\u51FA\u8D70 \u2014\u2014 \u8981\u6539\u91D1\u989D\uFF0C\u5148\u53BB\u6539\u90A3\u7B14\u652F\u51FA"]
      ];
      for (const [input, tip] of marks) {
        if (!input) continue;
        input.readOnly = lock;
        input.setAttribute("title", lock ? tip : "");
        if (lock) input.addClass("is-locked");
        else input.removeClass("is-locked");
        if (lock && input === this.nameInput) input.value = this.name;
        if (lock && input === this.priceInput) input.value = this.price;
      }
      const dateInput = this.contentEl.querySelector(".lg-goods-date");
      if (dateInput) {
        dateInput.readOnly = lock;
        dateInput.setAttribute("title", lock ? "\u65E5\u671F\u8DDF\u7740\u652F\u51FA\u8D70 \u2014\u2014 \u8981\u6539\u65E5\u671F\uFF0C\u5148\u53BB\u6539\u90A3\u7B14\u652F\u51FA" : "");
        if (lock) {
          dateInput.addClass("is-locked");
          dateInput.value = this.date;
        } else {
          dateInput.removeClass("is-locked");
        }
      }
      if (lock) this.paintCalc();
    }
    onClose() {
      clear(this.contentEl);
    }
    /* ---------------- 渲染 ---------------- */
    render() {
      const c = this.contentEl;
      clear(c);
      if (this.batch) {
        this.renderBatch();
        return;
      }
      c.appendChild(
        el("div", {
          cls: "lg-field-note lg-goods-lead",
          text: "\u957F\u671F\u8981\u4E70\u7684\u4E1C\u897F\u8BB0\u4E00\u6B21\u5BB9\u91CF\u548C\u4EF7\u683C\uFF0C\u81EA\u52A8\u6298\u6210\u5355\u4EF7 \u2014\u2014 \u4E0B\u6B21\u4E70\u7684\u65F6\u5019\u4E00\u773C\u770B\u51FA\u8D35\u4E86\u8FD8\u662F\u4FBF\u5B9C\u4E86\u3002"
        })
      );
      this.sourceEl = el("div", { cls: "lg-goods-source" });
      c.appendChild(this.sourceEl);
      this.paintSource();
      const nameRow = el("div", { cls: "lg-field" });
      nameRow.appendChild(el("label", { cls: "lg-field-label", text: "\u7269\u54C1" }));
      const nameWrap = el("div", { cls: "lg-goods-name-wrap" });
      this.nameInput = el("input", {
        cls: "lg-input",
        attr: { type: "text", placeholder: "\u732B\u7CAE / \u6C34\u4E73 / \u732B\u7802", autocomplete: "off", list: "lg-goods-names" }
      });
      this.nameInput.value = this.name;
      this.nameInput.addEventListener("input", () => {
        this.name = this.nameInput.value;
        const last = this.lastOfName();
        if (!this.unit.trim() && last) {
          this.unit = last.unit;
          this.unitInput.value = last.unit;
        }
        if (!this.categoryId && last?.categoryId) {
          this.categoryId = last.categoryId;
          this.paintCategoryChips();
        }
        this.applyCategoryUnit();
        this.paintCalc();
      });
      nameWrap.appendChild(this.nameInput);
      nameWrap.appendChild(this.buildNameList());
      nameRow.appendChild(nameWrap);
      c.appendChild(nameRow);
      c.appendChild(this.buildCategoryBlock());
      const line = el("div", { cls: "lg-goods-line" });
      line.appendChild(this.buildQtyBox());
      line.appendChild(this.buildPriceBox());
      c.appendChild(line);
      this.calcEl = el("div", { cls: "lg-goods-calc" });
      c.appendChild(this.calcEl);
      const dateRow = el("div", { cls: "lg-field" });
      dateRow.appendChild(el("label", { cls: "lg-field-label", text: "\u65E5\u671F" }));
      const dateInput = el("input", { cls: "lg-input lg-goods-date", attr: { type: "date" } });
      dateInput.value = this.date;
      dateInput.addEventListener("change", () => {
        if (this.linkedSource()) return;
        this.date = dateInput.value || todayISO();
        this.paintCalc();
      });
      dateInput.addEventListener("click", (ev) => {
        if (this.linkedSource()) ev.preventDefault();
      });
      dateRow.appendChild(dateInput);
      c.appendChild(dateRow);
      const noteRow = el("div", { cls: "lg-field" });
      noteRow.appendChild(el("label", { cls: "lg-field-label", text: "\u5907\u6CE8" }));
      const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u54EA\u4E2A\u5E73\u53F0\u3001\u6709\u6CA1\u6709\u4F18\u60E0\uFF08\u9009\u586B\uFF09" } });
      noteInput.value = this.note;
      noteInput.addEventListener("input", () => {
        this.note = noteInput.value;
      });
      noteRow.appendChild(noteInput);
      c.appendChild(noteRow);
      c.appendChild(
        el("div", {
          cls: "lg-modal-tip",
          text: this.linkedSource() ? "\u540D\u79F0\u3001\u4EF7\u683C\u3001\u65E5\u671F\u8DDF\u7740\u6765\u6E90\u652F\u51FA\u8D70\uFF0C\u8FD9\u91CC\u53EA\u586B\u5BB9\u91CF\u3001\u5355\u4F4D\u548C\u5206\u7C7B \xB7 \u4E0D\u4F1A\u91CD\u590D\u751F\u6210\u652F\u51FA" : "\u5BB9\u91CF\u6309\u5206\u7C7B\u7684\u5355\u4F4D\u586B\uFF08\u732B\u7CAE\u6309 g\u3001\u6C34\u4E73\u6309 ml\uFF09\xB7 \u5355\u4F4D\u5728\u5206\u7C7B\u91CC\u5B9A\uFF0C\u8FD9\u91CC\u4E0D\u7528\u6539 \xB7 \u4E0D\u4F1A\u751F\u6210\u652F\u51FA\uFF0C\u4E5F\u4E0D\u53C2\u4E0E\u6536\u652F\u7EDF\u8BA1"
        })
      );
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.editing) {
        const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u9664" });
        let armed = false;
        del.addEventListener("click", () => {
          if (!armed) {
            armed = true;
            del.setText("\u786E\u8BA4\u5220\u9664\uFF1F");
            window.setTimeout(() => {
              armed = false;
              del.setText("\u5220\u9664");
            }, 3e3);
            return;
          }
          this.plugin.store.deleteGoods(this.editing.id);
          new Notice("\u8FD9\u6B21\u8BB0\u5F55\u5220\u4E86\uFF08\u5BF9\u5E94\u7684\u652F\u51FA\u8FD8\u5728\uFF09");
          this.close();
        });
        footer.appendChild(del);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      c.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault();
          this.save();
        }
      });
      window.setTimeout(() => {
        if (this.linkedSource()) {
          this.qtyInput.focus();
          this.qtyInput.select();
          return;
        }
        if (!this.nameInput.value.trim()) {
          this.nameInput.focus();
          return;
        }
        if (!this.qtyInput.value.trim()) {
          this.qtyInput.focus();
          return;
        }
        if (!this.unitInput.value.trim()) {
          this.unitInput.focus();
          return;
        }
        this.priceInput.focus();
        this.priceInput.select();
      }, 30);
      this.applyLinkedLock();
      this.paintCalc();
    }
    buildNameList() {
      const list = el("datalist", { attr: { id: "lg-goods-names" } });
      for (const n of this.plugin.store.goodsNames()) {
        list.appendChild(el("option", { attr: { value: n.name, label: `${n.unit} \xB7 ${n.count} \u6B21` } }));
      }
      return list;
    }
    /* ---------------- 分类 ---------------- */
    buildCategoryBlock() {
      const block = el("div", { cls: "lg-field lg-field-block lg-goods-cat-block" });
      const head = el("div", { cls: "lg-field-head" });
      head.appendChild(el("label", { cls: "lg-field-label", text: "\u5206\u7C7B" }));
      head.appendChild(
        iconBtn(
          "pencil",
          "\u7BA1\u7406\u7269\u54C1\u5206\u7C7B\uFF1A\u6539\u540D\u3001\u989C\u8272\u3001\u56FE\u6807\u3001\u5355\u4F4D\u3001\u6392\u5E8F\u3001\u505C\u7528",
          () => new CategoryManagerModal(this.app, this.plugin, {
            goods: true,
            onChange: () => {
              this.paintCategoryChips();
              this.applyCategoryUnit();
              this.paintCalc();
            }
          }).open(),
          "lg-group-edit"
        )
      );
      head.appendChild(
        el("span", { cls: "lg-field-note", text: "\u5355\u4F4D\u5728\u5206\u7C7B\u91CC\u5B9A \u2014\u2014 \u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\u4EF7" })
      );
      block.appendChild(head);
      this.catGrid = el("div", { cls: "lg-cat-grid lg-goods-cat-grid" });
      block.appendChild(this.catGrid);
      this.paintCategoryChips();
      return block;
    }
    /** 重画分类芯片。新建分类、右键换图标之后都走这里，不动其他输入框 */
    paintCategoryChips() {
      if (!this.catGrid) return;
      clear(this.catGrid);
      this.catChip("", "\u2022", "\u672A\u5206\u7C7B", "#9AA0A6", !this.categoryId);
      const cats = this.plugin.store.goodsCategoriesOf(true).filter((c) => !c.archived || c.id === this.categoryId);
      for (const cat of cats) this.catChip(cat.id, cat.icon || "\u2022", cat.name, cat.color, this.categoryId === cat.id, cat);
      const add = el("button", { cls: "lg-cat-chip lg-cat-add", attr: { type: "button" } });
      add.appendChild(el("span", { cls: "lg-cat-emoji", text: "\uFF0B" }));
      add.appendChild(el("span", { cls: "lg-cat-name", text: "\u65B0\u5EFA" }));
      add.addEventListener("click", () => add.replaceWith(this.buildCategoryCreator()));
      this.catGrid.appendChild(add);
    }
    catChip(id, icon, name, color, active, cat) {
      const chip = el("button", {
        cls: "lg-cat-chip" + (active ? " is-active" : ""),
        attr: { type: "button" },
        style: { "--chip": color }
      });
      chip.appendChild(el("span", { cls: "lg-cat-emoji", text: icon }));
      chip.appendChild(el("span", { cls: "lg-cat-name", text: name }));
      chip.addEventListener("click", () => {
        this.categoryId = id || void 0;
        this.paintCategoryChips();
        this.applyCategoryUnit();
        this.paintCalc();
      });
      if (cat) {
        chip.setAttribute("title", `${cat.name}${cat.unit ? ` \xB7 \u6309${cat.unit}` : ""}${cat.archived ? "\uFF08\u5DF2\u505C\u7528\uFF09" : ""} \xB7 \u9009\u5B83\u8BB0\u8D26\uFF1B\u6539\u540D\u6216\u6362\u8272\u70B9\u300C\u7BA1\u7406\u7269\u54C1\u5206\u7C7B\u300D`);
        chip.addEventListener("dblclick", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          new CategoryManagerModal(this.app, this.plugin, {
            goods: true,
            focusId: cat.id,
            onChange: () => {
              this.paintCategoryChips();
              this.applyCategoryUnit();
              this.paintCalc();
            }
          }).open();
        });
        chip.addEventListener("contextmenu", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openIconPicker(chip, cat.icon || "", (next) => {
            this.plugin.store.updateGoodsCategory(cat.id, { icon: next || void 0 });
            this.paintCategoryChips();
          });
        });
      }
      this.catGrid.appendChild(chip);
    }
    buildCategoryCreator() {
      const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator" });
      const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: "\u5206\u7C7B\u540D" } });
      let done = false;
      const commit = () => {
        if (done) return;
        done = true;
        const name = input.value.trim();
        if (!name) {
          this.paintCategoryChips();
          return;
        }
        const existing = this.plugin.store.goodsCategoriesOf(true).find((c) => c.name.trim() === name);
        if (existing) {
          this.categoryId = existing.id;
          new Notice(`\u5DF2\u7ECF\u6709\u300C${name}\u300D\u8FD9\u4E2A\u5206\u7C7B\u4E86`);
          this.paintCategoryChips();
          this.applyCategoryUnit();
          this.paintCalc();
          return;
        }
        const color = nextPaletteColor(this.plugin.store.goodsCategoriesOf(true).map((c) => c.color));
        const cat = this.plugin.store.addGoodsCategory(name, color);
        this.categoryId = cat.id;
        this.paintCategoryChips();
        this.applyCategoryUnit();
        this.paintCalc();
      };
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          commit();
        }
        if (ev.key === "Escape") {
          ev.stopPropagation();
          done = true;
          this.paintCategoryChips();
        }
      });
      input.addEventListener("blur", () => {
        if (!done) commit();
      });
      wrap.appendChild(input);
      window.setTimeout(() => input.focus(), 20);
      return wrap;
    }
    buildQtyBox() {
      const box = el("div", { cls: "lg-goods-box" });
      box.appendChild(el("label", { cls: "lg-field-label", text: "\u5BB9\u91CF" }));
      const row = el("div", { cls: "lg-goods-qty" });
      this.qtyInput = el("input", {
        cls: "lg-input lg-goods-qty-input",
        attr: { type: "text", inputmode: "decimal", placeholder: "10", autocomplete: "off" }
      });
      this.qtyInput.value = this.qty;
      this.qtyInput.addEventListener("input", () => {
        this.qty = this.qtyInput.value;
        this.qtyInput.removeClass("is-error");
        this.paintCalc();
      });
      row.appendChild(this.qtyInput);
      this.unitInput = el("input", {
        cls: "lg-input lg-goods-unit",
        attr: { type: "text", placeholder: "\u65A4", autocomplete: "off", list: "lg-goods-units" }
      });
      this.unitInput.value = this.unit;
      this.unitInput.addEventListener("input", () => {
        this.unit = this.unitInput.value;
        this.unitInput.removeClass("is-error");
        this.paintCalc();
      });
      row.appendChild(this.unitInput);
      box.appendChild(row);
      this.unitNoteEl = el("div", { cls: "lg-field-note lg-goods-unit-note" });
      box.appendChild(this.unitNoteEl);
      this.applyCategoryUnit();
      const units = el("datalist", { attr: { id: "lg-goods-units" } });
      for (const u of ["\u65A4", "kg", "g", "ml", "L", "\u4E2A", "\u5305", "\u74F6", "\u7247", "\u5F20"]) {
        units.appendChild(el("option", { attr: { value: u } }));
      }
      box.appendChild(units);
      return box;
    }
    /** 分类的「单位」落到输入框上：定了就锁，没定就让这次填写的定下来 */
    applyCategoryUnit() {
      const lock = this.lockedUnit();
      if (lock) {
        this.unit = lock;
        if (this.unitInput) this.unitInput.value = lock;
      }
      if (this.unitInput) {
        this.unitInput.readOnly = !!lock;
        if (lock) this.unitInput.addClass("is-locked");
        else this.unitInput.removeClass("is-locked");
        this.unitInput.setAttribute("title", lock ? "\u5355\u4F4D\u8DDF\u7740\u5206\u7C7B\u8D70\uFF0C\u8981\u6362\u53BB\u8BBE\u7F6E\u91CC\u6539\u5206\u7C7B" : "");
      }
      this.paintUnitNote();
    }
    paintUnitNote() {
      if (!this.unitNoteEl) return;
      const cat = this.categoryId ? this.plugin.store.goodsCategory(this.categoryId) : void 0;
      const lock = this.lockedUnit();
      if (lock && cat) {
        this.unitNoteEl.setText(`\u5355\u4F4D\u8DDF\u7740\u5206\u7C7B\u8D70\uFF1A\u300C${cat.name}\u300D\u6309\u300C${lock}\u300D\uFF0C\u8981\u6362\u53BB\u300C\u7BA1\u7406\u5206\u7C7B\u300D\u6539`);
        this.unitNoteEl.removeClass("is-warn");
      } else if (cat) {
        this.unitNoteEl.setText(`\u300C${cat.name}\u300D\u8FD8\u6CA1\u5B9A\u5355\u4F4D \u2014\u2014 \u8FD9\u6B21\u586B\u7684\u5355\u4F4D\u5C31\u5B9A\u6210\u5B83\u7684\u5355\u4F4D`);
        this.unitNoteEl.addClass("is-warn");
      } else {
        this.unitNoteEl.setText("\u5355\u4F4D\u8981\u4E00\u81F4\u624D\u6BD4\u5F97\u4E86\uFF1B\u5F52\u4E86\u7C7B\u4E4B\u540E\uFF0C\u5355\u4F4D\u5C31\u8DDF\u7740\u5206\u7C7B\u8D70");
        this.unitNoteEl.removeClass("is-warn");
      }
    }
    buildPriceBox() {
      const box = el("div", { cls: "lg-goods-box" });
      box.appendChild(el("label", { cls: "lg-field-label", text: "\u4E00\u5171\u82B1\u4E86" }));
      this.priceInput = el("input", {
        cls: "lg-input",
        attr: { type: "text", inputmode: "decimal", placeholder: "200", autocomplete: "off" }
      });
      this.priceInput.value = this.price;
      this.priceInput.addEventListener("input", () => {
        this.price = this.priceInput.value;
        this.priceInput.removeClass("is-error");
        this.paintCalc();
      });
      box.appendChild(this.priceInput);
      return box;
    }
    /* ---------------- 来源（从支出收编） ---------------- */
    paintSource() {
      clear(this.sourceEl);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : void 0;
      if (entry) {
        const total = entry.items?.length || 0;
        const chip = el("div", { cls: "lg-goods-src" });
        chip.appendChild(el("span", { cls: "lg-goods-src-tag", text: "\u6765\u81EA\u652F\u51FA" }));
        chip.appendChild(el("span", { cls: "lg-goods-src-name", text: entry.note || this.plugin.store.category(entry.categoryId)?.name || "\u8FD9\u7B14" }));
        if (total) chip.appendChild(el("span", { cls: "lg-goods-src-items", text: `${total} \u9879` }));
        chip.appendChild(el("span", { cls: "lg-goods-src-amt", text: fmtMoney(entry.amount, cur, dec) }));
        chip.appendChild(el("span", { cls: "lg-goods-src-date", text: entry.date }));
        const off = el("button", { cls: "lg-goods-src-x", attr: { type: "button", title: "\u4E0D\u6302\u8FD9\u6761\u652F\u51FA\uFF0C\u53EA\u8BB0\u7269\u54C1" }, text: "\u2715" });
        off.addEventListener("click", () => {
          this.entryId = void 0;
          this.itemIndex = void 0;
          this.paintSource();
          this.applyLinkedLock();
        });
        chip.appendChild(off);
        this.sourceEl.appendChild(chip);
        return;
      }
      const pick = el("button", { cls: "lg-btn lg-btn-ghost lg-goods-pick", attr: { type: "button" }, text: "\u4ECE\u652F\u51FA\u91CC\u9009\u4E00\u7B14" });
      pick.setAttribute("title", "\u5DF2\u7ECF\u8BB0\u8FC7\u8D26\u7684\uFF0C\u76F4\u63A5\u6311\u8FC7\u6765\uFF0C\u540D\u79F0\u548C\u91D1\u989D\u5C31\u4E0D\u7528\u518D\u6253\u4E00\u904D");
      pick.addEventListener("click", () => {
        new ExpensePickModal(this.app, this.plugin, (e) => {
          this.entryId = e.id;
          this.itemIndex = void 0;
          if (e.items?.length) {
            this.setupBatch(e);
            this.render();
            return;
          }
          this.applyLinkedLock();
          const last = this.lastOfName();
          if (!this.unit.trim() && last) {
            this.unit = last.unit;
            this.unitInput.value = last.unit;
          }
          if (!this.categoryId && last?.categoryId) {
            this.categoryId = last.categoryId;
            this.paintCategoryChips();
          }
          this.applyCategoryUnit();
          this.paintSource();
          this.paintCalc();
          this.qtyInput.focus();
        }).open();
      });
      this.sourceEl.appendChild(pick);
      this.sourceEl.appendChild(el("span", { cls: "lg-field-note", text: "\u4E5F\u53EF\u4EE5\u76F4\u63A5\u624B\u586B" }));
    }
    /* ---------------- 折算 / 比价 ---------------- */
    lastOfName() {
      return this.lastOfNameFor(this.name, this.editing?.id);
    }
    /** 按名称找最近一次（可能是别的单位），专门用来垫单位、分类和规格 */
    lastOfNameFor(name, excludeId) {
      const n = name.trim();
      if (!n) return void 0;
      const list = this.plugin.store.data.goods.filter((g) => g.name === n && g.id !== excludeId).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      return list[list.length - 1];
    }
    /** 上一次同类同单位的购买。归了类就在类里比 —— 换个牌子也还是一条线 */
    previous() {
      const unit = this.unit.trim();
      if (!unit) return void 0;
      if (this.categoryId && this.catUnit()) {
        return this.plugin.store.lastGoodsOfCategory(this.categoryId, unit, this.date, this.editing?.id);
      }
      return this.plugin.store.lastGoods(this.name, unit, this.date, this.editing?.id);
    }
    /** 这次 vs 上一次（同单位、更早）。单位不同就不算，返回 null 让界面说实话 */
    compare() {
      const qty = evalAmount(this.qty);
      const price = evalAmount(this.price);
      const unit = this.unit.trim();
      if (qty === null || price === null || !(qty > 0) || !unit) return null;
      const unitPrice = Math.round(price / qty * 1e4) / 1e4;
      const prev = this.previous();
      if (!prev) return { unitPrice };
      const prevPrice = Math.round(prev.price / prev.amount * 1e4) / 1e4;
      const diff = Math.round((unitPrice - prevPrice) * 1e4) / 1e4;
      return { unitPrice, prev: { price: prevPrice, date: prev.date }, diff, pct: prevPrice > 0 ? diff / prevPrice : void 0 };
    }
    paintCalc() {
      if (!this.calcEl) return;
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      clear(this.calcEl);
      const unit = this.unit.trim() || "\u5355\u4F4D";
      const cmp = this.compare();
      const main2 = el("div", { cls: "lg-goods-calc-main" });
      main2.appendChild(el("span", { cls: "lg-goods-calc-label", text: "\u6298\u5408\u5355\u4EF7" }));
      const num = el("span", { cls: "lg-goods-calc-num", text: cmp ? fmtUnitPrice(cmp.unitPrice, cur, dec) : "\u2014" });
      if (cmp && cmp.diff !== void 0 && cmp.diff !== 0) num.addClass(cmp.diff > 0 ? "is-up" : "is-down");
      main2.appendChild(num);
      main2.appendChild(el("span", { cls: "lg-goods-calc-per", text: `/ ${unit}` }));
      this.calcEl.appendChild(main2);
      const sub = el("div", { cls: "lg-goods-calc-sub" });
      if (!cmp) {
        sub.setText("\u586B\u4E0A\u5BB9\u91CF\u3001\u5355\u4F4D\u548C\u82B1\u7684\u94B1\uFF0C\u8FD9\u91CC\u5C31\u6298\u51FA\u5355\u4EF7");
      } else if (!cmp.prev) {
        const other = this.lastOfName();
        sub.setText(
          other && other.unit !== unit ? `\u4E0A\u6B21\u662F\u6309\u300C${other.unit}\u300D\u8BB0\u7684\uFF08${other.date}\uFF09\uFF0C\u5355\u4F4D\u4E0D\u540C\u5C31\u4E0D\u6BD4\u4E86 \u2014\u2014 \u60F3\u6BD4\u7684\u8BDD\u628A\u5355\u4F4D\u6539\u6210\u300C${other.unit}\u300D` : "\u7B2C\u4E00\u6B21\u8BB0\u8FD9\u4E2A \xB7 \u4E0B\u6B21\u518D\u8BB0\u5C31\u80FD\u6BD4\u4E86"
        );
      } else if (cmp.diff === void 0 || cmp.diff === 0) {
        sub.setText(`\u548C\u4E0A\u6B21\u4E00\u6837 \xB7 \u4E0A\u6B21 ${fmtUnitPrice(cmp.prev.price, cur, dec)}/${unit}\uFF08${cmp.prev.date}\uFF09`);
      } else {
        const up = cmp.diff > 0;
        const pct2 = cmp.pct !== void 0 ? `\uFF08${up ? "+" : "\u2212"}${Math.abs(Math.round(cmp.pct * 100))}%\uFF09` : "";
        const badge = el("span", { cls: "lg-goods-calc-trend " + (up ? "is-up" : "is-down") });
        badge.setText(`${up ? "\u8D35\u4E86" : "\u4FBF\u5B9C\u4E86"} ${fmtUnitPrice(Math.abs(cmp.diff), cur, dec)}${pct2}`);
        sub.appendChild(badge);
        sub.appendChild(
          el("span", { text: `\xB7 \u4E0A\u6B21 ${fmtUnitPrice(cmp.prev.price, cur, dec)}/${unit}\uFF08${cmp.prev.date}\uFF09` })
        );
      }
      this.calcEl.appendChild(sub);
    }
    /* ---------------- 拆了明细：一张表全填 ---------------- */
    renderBatch() {
      const c = this.contentEl;
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : void 0;
      const rows = this.batch || [];
      this.batchEls = [];
      c.appendChild(
        el("div", {
          cls: "lg-field-note lg-goods-lead",
          text: "\u8FD9\u7B14\u5206\u4E86\u660E\u7EC6\uFF1A\u6BCF\u884C\u586B\u4E00\u4E2A\u5BB9\u91CF\u5C31\u884C\uFF0C\u586B\u4E86\u54EA\u884C\u8BB0\u54EA\u884C \u2014\u2014 \u91D1\u989D\u548C\u65E5\u671F\u5DF2\u7ECF\u5728\u4E0A\u9762\u4E86\u3002"
        })
      );
      const src = el("div", { cls: "lg-goods-src lg-batch-src" });
      src.appendChild(el("span", { cls: "lg-goods-src-tag", text: "\u6765\u81EA\u652F\u51FA" }));
      src.appendChild(
        el("span", {
          cls: "lg-goods-src-name",
          text: entry ? entry.note || this.plugin.store.category(entry.categoryId)?.name || "\u8FD9\u7B14" : "\u8FD9\u7B14"
        })
      );
      if (rows.length) src.appendChild(el("span", { cls: "lg-goods-src-items", text: `${rows.length} \u9879` }));
      if (entry) src.appendChild(el("span", { cls: "lg-goods-src-amt", text: fmtMoney(entry.amount, cur, dec) }));
      if (entry) src.appendChild(el("span", { cls: "lg-goods-src-date", text: entry.date }));
      c.appendChild(src);
      const list = el("div", { cls: "lg-batch" });
      for (const row of rows) list.appendChild(this.buildBatchRow(row, cur, dec));
      c.appendChild(list);
      this.batchTotalEl = el("div", { cls: "lg-batch-total" });
      c.appendChild(this.batchTotalEl);
      const units = el("datalist", { attr: { id: "lg-batch-units" } });
      for (const u of ["\u65A4", "kg", "g", "ml", "L", "\u4E2A", "\u5305", "\u74F6", "\u7247", "\u5F20"]) {
        units.appendChild(el("option", { attr: { value: u } }));
      }
      c.appendChild(units);
      this.batchSummaryEl = el("div", { cls: "lg-field-note lg-batch-summary" });
      c.appendChild(this.batchSummaryEl);
      const footer = el("div", { cls: "lg-modal-footer" });
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      this.batchSaveBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u4FDD\u5B58" });
      this.batchSaveBtn.addEventListener("click", () => this.saveBatch());
      footer.appendChild(this.batchSaveBtn);
      c.appendChild(footer);
      c.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
          ev.preventDefault();
          this.saveBatch();
        }
      });
      this.refreshBatchSummary();
      window.setTimeout(() => {
        const next = this.batchEls.find((b) => !b.row.qty.trim()) || this.batchEls.find((b) => !b.row.negative);
        (next?.qty || this.batchEls[0]?.qty)?.focus();
      }, 30);
    }
    buildBatchRow(row, cur, dec) {
      const wrap = el("div", {
        cls: "lg-batch-row" + (row.recorded ? " is-recorded" : "") + (row.negative ? " is-disabled" : "")
      });
      const head = el("div", { cls: "lg-batch-head" });
      head.appendChild(el("span", { cls: "lg-batch-date", text: row.date.slice(5) }));
      head.appendChild(el("span", { cls: "lg-batch-name", text: row.name }));
      head.appendChild(el("span", { cls: "lg-batch-amt", text: fmtMoney(Math.abs(row.amount), cur, dec) }));
      if (row.recorded) head.appendChild(el("span", { cls: "lg-batch-tag is-recorded", text: "\u5DF2\u8BB0" }));
      wrap.appendChild(head);
      if (row.negative) {
        head.appendChild(el("span", { cls: "lg-batch-skip", text: "\u94B1\u56DE\u6765\u7684\u4E00\u9879 \xB7 \u4E0D\u8BB0\u5355\u4EF7" }));
        wrap.setAttribute("title", "\u8FD9\u4E00\u9879\u662F\u8D1F\u6570\uFF08\u94B1\u56DE\u6765\uFF09\uFF0C\u4E0D\u662F\u4E00\u6B21\u8D2D\u4E70\uFF0C\u8BB0\u4E0D\u4E86\u5355\u4EF7");
        return wrap;
      }
      const fill = el("div", { cls: "lg-batch-fill" });
      const catEl = el("select", { cls: "lg-input lg-batch-cat" });
      catEl.appendChild(new Option("\u672A\u5206\u7C7B", ""));
      const cats = this.plugin.store.goodsCategoriesOf(true).filter((cat) => !cat.archived || cat.id === row.categoryId);
      for (const cat of cats) catEl.appendChild(new Option(cat.unit ? `${cat.name} \xB7 ${cat.unit}` : cat.name, cat.id));
      catEl.value = row.categoryId || "";
      catEl.setAttribute("title", "\u5F52\u4E86\u7C7B\u624D\u548C\u540C\u7C7B\u6BD4\u5355\u4EF7\uFF08\u4E0D\u540C\u724C\u5B50\u4E5F\u80FD\u6BD4\uFF09");
      fill.appendChild(catEl);
      const qtyEl = el("input", {
        cls: "lg-input lg-batch-qty",
        attr: { type: "text", inputmode: "decimal", placeholder: "\u5BB9\u91CF", autocomplete: "off" }
      });
      qtyEl.value = row.qty;
      fill.appendChild(qtyEl);
      const unitEl = el("input", {
        cls: "lg-input lg-batch-unit",
        attr: { type: "text", placeholder: "\u5355\u4F4D", autocomplete: "off", list: "lg-batch-units" }
      });
      unitEl.value = row.unit;
      fill.appendChild(unitEl);
      const priceEl = el("span", { cls: "lg-batch-price" });
      fill.appendChild(priceEl);
      catEl.addEventListener("change", () => {
        row.categoryId = catEl.value || void 0;
        this.paintBatchUnit(row, unitEl);
        this.paintBatchPrice(row, priceEl);
        this.refreshBatchSummary();
      });
      qtyEl.addEventListener("input", () => {
        row.qty = qtyEl.value;
        qtyEl.removeClass("is-error");
        this.paintBatchPrice(row, priceEl);
        this.refreshBatchSummary();
      });
      unitEl.addEventListener("input", () => {
        if (unitEl.readOnly) return;
        row.unit = unitEl.value;
        unitEl.removeClass("is-error");
        this.paintBatchPrice(row, priceEl);
        this.refreshBatchSummary();
      });
      this.paintBatchUnit(row, unitEl);
      this.paintBatchPrice(row, priceEl);
      wrap.appendChild(fill);
      this.batchEls.push({ row, qty: qtyEl, unit: unitEl, price: priceEl });
      return wrap;
    }
    /** 分类定了单位就锁上；老记录留在自己当年的单位上 */
    paintBatchUnit(row, unitEl) {
      const lock = this.lockedBatchUnit(row);
      if (lock) {
        row.unit = lock;
        unitEl.value = lock;
      }
      unitEl.readOnly = !!lock;
      if (lock) unitEl.addClass("is-locked");
      else unitEl.removeClass("is-locked");
      unitEl.setAttribute("title", lock ? "\u5355\u4F4D\u8DDF\u7740\u5206\u7C7B\u8D70\uFF0C\u8981\u6362\u53BB\u8BBE\u7F6E\u91CC\u6539\u5206\u7C7B" : "");
    }
    batchPrevious(row, unit) {
      if (!unit) return void 0;
      const excludeId = row.recorded?.id;
      if (row.categoryId && this.catUnitOf(row.categoryId)) {
        return this.plugin.store.lastGoodsOfCategory(row.categoryId, unit, row.date, excludeId);
      }
      return this.plugin.store.lastGoods(row.name, unit, row.date, excludeId);
    }
    /** 行内实时折单价，顺带和上次同单位比一下 */
    paintBatchPrice(row, priceEl) {
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      clear(priceEl);
      const qty = evalAmount(row.qty);
      const unit = (this.lockedBatchUnit(row) || row.unit).trim();
      if (qty === null || !(qty > 0) || !unit) {
        priceEl.setText("\u2014");
        priceEl.setAttribute("title", "\u586B\u4E0A\u5BB9\u91CF\u5C31\u6298\u51FA\u5355\u4EF7");
        return;
      }
      const unitPrice = Math.round(row.amount / qty * 1e4) / 1e4;
      priceEl.appendChild(el("span", { cls: "lg-batch-num", text: fmtUnitPrice(unitPrice, cur, dec) }));
      priceEl.appendChild(el("span", { cls: "lg-batch-per", text: `/${unit}` }));
      const prev = this.batchPrevious(row, unit);
      if (!prev) {
        priceEl.setAttribute("title", "\u7B2C\u4E00\u6B21\u6309\u8FD9\u4E2A\u5355\u4F4D\u8BB0 \u2014\u2014 \u4E0B\u6B21\u5C31\u80FD\u6BD4\u4E86");
        return;
      }
      const before = Math.round(prev.price / prev.amount * 1e4) / 1e4;
      const diff = unitPrice - before;
      priceEl.setAttribute("title", `\u4E0A\u6B21 ${fmtUnitPrice(before, cur, dec)}/${unit}\uFF08${prev.date}\uFF09`);
      if (Math.abs(diff) < 1e-9) return;
      const pct2 = before > 0 ? Math.abs(Math.round(diff / before * 100)) : 0;
      const sign = diff > 0 ? "+" : "\u2212";
      priceEl.appendChild(
        el("span", {
          cls: "lg-batch-trend " + (diff > 0 ? "is-up" : "is-down"),
          text: pct2 ? `${sign}${pct2}%` : diff > 0 ? "\u8D35\u4E86" : "\u4FBF\u5B9C\u4E86"
        })
      );
    }
    refreshBatchSummary() {
      if (!this.batchSummaryEl) return;
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const ready = (this.batch || []).filter((r) => !r.negative && (evalAmount(r.qty) ?? 0) > 0);
      const recorded = ready.filter((r) => r.recorded).length;
      const total = ready.reduce((sum, r) => sum + r.amount, 0);
      const perUnit = /* @__PURE__ */ new Map();
      for (const r of ready) {
        const unit = (this.lockedBatchUnit(r) || r.unit).trim();
        const qty = evalAmount(r.qty) ?? 0;
        if (!unit || !(qty > 0)) continue;
        const acc = perUnit.get(unit) || { qty: 0, price: 0 };
        acc.qty += qty;
        acc.price += r.amount;
        perUnit.set(unit, acc);
      }
      if (this.batchTotalEl) {
        clear(this.batchTotalEl);
        if (ready.length) {
          this.batchTotalEl.addClass("is-on");
          this.batchTotalEl.appendChild(el("span", { cls: "lg-batch-total-label", text: "\u5408\u8BA1" }));
          this.batchTotalEl.appendChild(el("span", { cls: "lg-batch-total-n", text: `${ready.length} \u9879` }));
          for (const [unit, v] of perUnit) {
            const seg = el("span", { cls: "lg-batch-total-seg" });
            seg.appendChild(el("span", { cls: "lg-batch-total-qty", text: `${fmtQty(v.qty, dec)} ${unit}` }));
            seg.appendChild(el("span", { cls: "lg-batch-total-amt", text: fmtMoney(v.price, cur, dec) }));
            if (v.qty > 0) {
              seg.appendChild(
                el("span", { cls: "lg-batch-total-per", text: `\u5747\u4EF7 ${fmtUnitPrice(v.price / v.qty, cur, dec)}/${unit}` })
              );
            }
            this.batchTotalEl.appendChild(seg);
          }
        } else {
          this.batchTotalEl.removeClass("is-on");
        }
      }
      if (!ready.length) {
        this.batchSummaryEl.setText("\u586B\u4E86\u5BB9\u91CF\u624D\u4F1A\u8BB0 \xB7 \u6BCF\u9879\u5404\u8BB0\u4E00\u6761\uFF0C\u8868\u5C3E\u81EA\u52A8\u6C47\u51FA\u603B\u5BB9\u91CF\u548C\u5747\u4EF7");
      } else if (recorded === ready.length) {
        this.batchSummaryEl.setText(`\u5DF2\u586B ${ready.length} \u9879 \xB7 \u90FD\u662F\u5DF2\u8BB0\u8FC7\u7684\uFF0C\u6539\u4E86\u4F1A\u66F4\u65B0`);
      } else {
        this.batchSummaryEl.setText(
          `\u5DF2\u586B ${ready.length} \u9879${recorded ? `\uFF08\u542B\u5DF2\u8BB0 ${recorded} \u9879\uFF09` : ""} \xB7 \u5171 ${fmtMoney(total, cur, dec)}`
        );
      }
      if (this.batchSaveBtn) this.batchSaveBtn.setText(ready.length ? `\u4FDD\u5B58 ${ready.length} \u9879` : "\u4FDD\u5B58");
    }
    saveBatch() {
      const store2 = this.plugin.store;
      const { currency: cur, decimal: dec } = store2.data.settings;
      const ui = new Map(this.batchEls.map((b) => [b.row, b]));
      const ready = [];
      for (const row of this.batch || []) {
        if (row.negative) continue;
        const qty = evalAmount(row.qty);
        if (qty === null) {
          if (!row.recorded) continue;
          new Notice(`\u300C${row.name}\u300D\u7684\u5BB9\u91CF\u586B\u4E00\u4E0B \u2014\u2014 \u8FD9\u6B21\u6539\u7684\u662F\u5DF2\u7ECF\u8BB0\u8FC7\u7684\u90A3\u6761`);
          ui.get(row)?.qty.addClass("is-error");
          ui.get(row)?.qty.focus();
          return;
        }
        if (!(qty > 0)) {
          new Notice(`\u300C${row.name}\u300D\u7684\u5BB9\u91CF\u8981\u5927\u4E8E 0`);
          ui.get(row)?.qty.addClass("is-error");
          ui.get(row)?.qty.focus();
          return;
        }
        const unit = (this.lockedBatchUnit(row) || row.unit).trim();
        if (!unit) {
          new Notice(`\u300C${row.name}\u300D\u8FD8\u7F3A\u5355\u4F4D\uFF08\u65A4 / ml / \u4E2A\uFF09`);
          ui.get(row)?.unit.addClass("is-error");
          ui.get(row)?.unit.focus();
          return;
        }
        ready.push({ row, qty, unit });
      }
      if (!ready.length) {
        new Notice("\u6BCF\u884C\u586B\u4E0A\u5BB9\u91CF\u518D\u4FDD\u5B58 \u2014\u2014 \u6216\u8005\u76F4\u63A5\u53D6\u6D88\uFF0C\u4EC0\u4E48\u90FD\u6CA1\u8BB0");
        return;
      }
      const seen = /* @__PURE__ */ new Map();
      for (const x of ready) {
        if (!x.row.categoryId) continue;
        const cat = store2.goodsCategory(x.row.categoryId);
        const u = (cat?.unit || x.unit).trim();
        const before = seen.get(x.row.categoryId);
        if (before && before !== u) {
          new Notice(`\u300C${cat?.name || "\u8FD9\u4E2A\u5206\u7C7B"}\u300D\u91CC\u5355\u4F4D\u8981\u4E00\u6837\uFF1A\u8FD9\u91CC\u4E00\u4E2A\u662F ${before}\u3001\u4E00\u4E2A\u662F ${u}`);
          return;
        }
        seen.set(x.row.categoryId, u);
      }
      let total = 0;
      for (const x of ready) {
        const rec = x.row.recorded;
        const saved = store2.upsertGoods({
          id: rec?.id,
          name: x.row.name,
          amount: x.qty,
          unit: x.unit,
          price: x.row.amount,
          date: x.row.date,
          entryId: this.entryId ?? null,
          itemIndex: x.row.index,
          categoryId: x.row.categoryId ?? null,
          // 之前那条上的图标、备注别丢
          icon: rec?.icon,
          note: rec?.note
        });
        if (saved) total += x.row.amount;
      }
      new Notice(`\u5DF2\u8BB0 ${ready.length} \u9879 \xB7 \u5171 ${fmtMoney(total, cur, dec)}`, 5e3);
      this.close();
    }
    /* ---------------- 保存 ---------------- */
    save() {
      const store2 = this.plugin.store;
      const src = this.linkedSource();
      if (src) {
        this.name = src.name;
        this.price = src.price;
        this.date = src.date;
      }
      const name = this.name.trim();
      const unit = this.lockedUnit() || this.unit.trim();
      const qty = evalAmount(this.qty);
      const price = evalAmount(this.price);
      if (!name) {
        new Notice("\u5148\u5199\u4E2A\u7269\u54C1\u540D");
        this.nameInput.focus();
        return;
      }
      if (qty === null || !(qty > 0)) {
        new Notice("\u5BB9\u91CF\u8981\u586B\u4E00\u4E2A\u5927\u4E8E 0 \u7684\u6570\uFF08\u4E70\u4E86\u51E0\u65A4\u3001\u591A\u5C11 ml\uFF09");
        this.qtyInput.addClass("is-error");
        this.qtyInput.focus();
        return;
      }
      if (!unit) {
        new Notice("\u5355\u4F4D\u586B\u4E00\u4E0B\uFF08\u65A4 / ml / \u4E2A\uFF09\u2014\u2014 \u6BD4\u4EF7\u9760\u5B83\u8BA4\u662F\u4E0D\u662F\u540C\u4E00\u4E32\u6570");
        this.unitInput.addClass("is-error");
        this.unitInput.focus();
        return;
      }
      if (price === null || price < 0) {
        new Notice("\u4EF7\u683C\u770B\u4E0D\u61C2");
        this.priceInput.addClass("is-error");
        this.priceInput.focus();
        return;
      }
      const prev = this.previous();
      const saved = store2.upsertGoods({
        id: this.editing?.id,
        name,
        amount: qty,
        unit,
        price,
        date: this.date,
        // undefined = 保持原来的线；这里明确给值，没挂就是没挂
        entryId: this.entryId ?? null,
        // 对的是哪一项明细：null = 对整笔
        itemIndex: this.entryId ? this.itemIndex ?? null : null,
        // null = 明确选的是「未分类」，保存时把它清掉
        categoryId: this.categoryId ?? null,
        note: this.note
      });
      if (!saved) {
        new Notice("\u5B58\u4E0D\u4E0B\u6765\uFF1A\u5BB9\u91CF\u5F97\u5927\u4E8E 0");
        return;
      }
      const { currency: cur, decimal: dec } = store2.data.settings;
      const now = Math.round(saved.price / saved.amount * 1e4) / 1e4;
      const unitPrice = fmtUnitPrice(now, cur, dec);
      let tail = "";
      if (prev) {
        const before = Math.round(prev.price / prev.amount * 1e4) / 1e4;
        const pct2 = before > 0 ? Math.round((now - before) / before * 100) : 0;
        tail = now > before + 1e-9 ? ` \xB7 \u6BD4\u4E0A\u6B21\u8D35 ${pct2 ? Math.abs(pct2) + "%" : fmtUnitPrice(now - before, cur, dec)}` : now < before - 1e-9 ? ` \xB7 \u6BD4\u4E0A\u6B21\u4FBF\u5B9C ${pct2 ? Math.abs(pct2) + "%" : fmtUnitPrice(before - now, cur, dec)}` : " \xB7 \u548C\u4E0A\u6B21\u4E00\u4E2A\u4EF7";
      } else {
        tail = " \xB7 \u7B2C\u4E00\u6B21\u8BB0\uFF0C\u4E0B\u6B21\u5C31\u80FD\u6BD4\u4E86";
      }
      new Notice(`\u5DF2\u8BB0 ${saved.name} ${unitPrice}/${saved.unit}${tail}`, 6e3);
      this.close();
    }
  };
  var ExpensePickModal = class extends Modal {
    constructor(app, plugin2, onPick) {
      super(app);
      this.plugin = plugin2;
      this.onPick = onPick;
      this.query = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-picker");
      this.titleEl.setText("\u4ECE\u652F\u51FA\u91CC\u9009\u4E00\u7B14");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    rows() {
      const q = this.query.trim().toLowerCase();
      return this.plugin.store.data.entries.filter((e) => e.kind === "expense" && e.precision === "day").filter((e) => {
        if (!q) return true;
        const cat = this.plugin.store.category(e.categoryId)?.name || "";
        return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
      }).sort((a, b) => a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1).slice(0, 200);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(el("div", { cls: "lg-field-note", text: "\u6311\u8FD9\u7B14\u652F\u51FA\u5BF9\u5E94\u7684\u4E1C\u897F\uFF0C\u540D\u79F0\u548C\u91D1\u989D\u4F1A\u81EA\u52A8\u5E26\u8FC7\u53BB\uFF0C\u4F60\u53EA\u8981\u8865\u4E0A\u5BB9\u91CF\uFF08\u5355\u4F4D\u8DDF\u7740\u5206\u7C7B\u8D70\uFF09\u3002" }));
      const search = el("input", {
        cls: "lg-input",
        attr: { type: "search", placeholder: "\u641C\u540D\u79F0\u3001\u5206\u7C7B\u3001\u91D1\u989D\u3001\u65E5\u671F", autocomplete: "off" }
      });
      search.value = this.query;
      search.addEventListener("input", () => {
        this.query = search.value;
        this.paint();
      });
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.paint();
      window.setTimeout(() => search.focus(), 30);
      search.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        const first = this.listEl.querySelector(".lg-pick-row");
        first?.click();
      });
      const footer = el("div", { cls: "lg-modal-footer" });
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      c.appendChild(footer);
    }
    paint() {
      clear(this.listEl);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      const rows = this.rows();
      if (!rows.length) {
        this.listEl.appendChild(el("div", { cls: "lg-goods-pempty", text: "\u6CA1\u627E\u5230\u652F\u51FA\u3002\u5148\u53BB\u6708\u5386\u4E0A\u8BB0\u4E00\u7B14\uFF0C\u6216\u8005\u76F4\u63A5\u624B\u586B\u3002" }));
        return;
      }
      for (const e of rows) {
        const cat = this.plugin.store.category(e.categoryId);
        const total = e.items?.length || 0;
        const recorded = total ? [...this.plugin.store.goodsOfEntryItems(e.id).keys()].filter((i) => i < total).length : 0;
        const linked = total ? void 0 : this.plugin.store.goodsOfEntry(e.id);
        const row = el("div", { cls: "lg-goods-prow" });
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(5) }));
        const ico = el("span", { cls: "lg-pick-ico", text: cat?.icon || "\u2728" });
        row.appendChild(ico);
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "\u672A\u547D\u540D" }));
        if (total && recorded) row.appendChild(el("span", { cls: "lg-goods-ptag", text: `${recorded}/${total} \u9879\u5DF2\u8BB0` }));
        if (linked) row.appendChild(el("span", { cls: "lg-goods-ptag", text: "\u5DF2\u5728\u7269\u54C1\u91CC" }));
        row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
        row.addEventListener("click", () => {
          this.onPick(e);
          this.close();
        });
        this.listEl.appendChild(row);
      }
    }
  };
  function qtyLabel(amount, unit, dec = 2) {
    return `${fmtQty(amount, dec)} ${unit}`;
  }

  // src/ui/goods-view.ts
  var GoodsView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
      /** 分类筛选：all / none（未分类）/ GoodsCategory.id */
      this.filter = "all";
    }
    getViewType() {
      return VIEW_TYPE_GOODS;
    }
    getDisplayText() {
      return "\u8D22\u52A1\u8D26\u672C \xB7 \u7269\u54C1";
    }
    getIcon() {
      return "package";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    openGoods(goods, prefill) {
      new GoodsModal(this.app, this.plugin, goods ? { goods } : { prefill, categoryId: this.activeCategoryId() }).open();
    }
    /** 正筛着某个分类时新记的：默认就归这一类，省得每次重选 */
    activeCategoryId() {
      return this.filter !== "all" && this.filter !== "none" ? this.filter : void 0;
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const groups = goodsGroups(data2);
      if (this.filter !== "all" && this.filter !== "none" && !data2.goodsCategories.some((c2) => c2.id === this.filter)) {
        this.filter = "all";
      }
      const pickBtn = el("button", {
        cls: "lg-btn lg-btn-ghost",
        attr: { type: "button", title: "\u4ECE\u5DF2\u7ECF\u8BB0\u8FC7\u7684\u652F\u51FA\u91CC\u6311\u4E00\u7B14\uFF0C\u540D\u79F0\u548C\u91D1\u989D\u81EA\u52A8\u5E26\u8FC7\u53BB" },
        text: "\u9009\u652F\u51FA"
      });
      pickBtn.addEventListener(
        "click",
        () => new ExpensePickModal(
          this.app,
          this.plugin,
          (e) => this.plugin.openGoods({ entry: e, categoryId: this.activeCategoryId() })
        ).open()
      );
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "goods", {
          title: groups.length ? `\u7269\u54C1 ${groups.length} \u7C7B` : "\u7269\u54C1",
          extra: [pickBtn],
          onAdd: () => this.openGoods(),
          addLabel: "\u8BB0\u4E00\u4EF6",
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      if (!groups.length) {
        page.appendChild(this.buildEmpty());
        c.appendChild(page);
        restoreScroll();
        return;
      }
      page.appendChild(this.buildKpis(cur, dec));
      page.appendChild(this.buildCategoryBar(groups));
      page.appendChild(this.buildList(groups, cur, dec));
      c.appendChild(page);
      restoreScroll();
    }
    buildEmpty() {
      const box = el("div", { cls: "lg-empty-state" });
      box.appendChild(el("div", { cls: "lg-empty-emoji", text: "\u{1F9F4}" }));
      box.appendChild(el("h3", { text: "\u8FD8\u6CA1\u6709\u7269\u54C1\u8BB0\u5F55" }));
      box.appendChild(
        el("p", {
          text: "\u732B\u7CAE\u3001\u6C34\u4E73\u3001\u732B\u7802\u3001\u7EB8\u5DFE \u2014\u2014 \u957F\u671F\u90FD\u8981\u4E70\u7684\u4E1C\u897F\uFF0C\u8BB0\u4E00\u6B21\u300C\u591A\u5C11 + \u591A\u5C11\u94B1\u300D\uFF0C\u63D2\u4EF6\u6298\u6210\u5355\u4EF7\u3002\n\u4E0B\u6B21\u4E70\u4E4B\u524D\u7784\u4E00\u773C\uFF0C\u8D35\u4E86\u8FD8\u662F\u4FBF\u5B9C\u4E86\u4E00\u76EE\u4E86\u7136\u3002"
        })
      );
      const row = el("div", { cls: "lg-empty-actions" });
      const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u8BB0\u7B2C\u4E00\u4EF6" });
      add.addEventListener("click", () => this.openGoods());
      row.appendChild(add);
      const pick = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u4ECE\u652F\u51FA\u91CC\u9009" });
      pick.addEventListener(
        "click",
        () => new ExpensePickModal(
          this.app,
          this.plugin,
          (e) => this.plugin.openGoods({ entry: e, categoryId: this.activeCategoryId() })
        ).open()
      );
      row.appendChild(pick);
      box.appendChild(row);
      return box;
    }
    buildKpis(cur, dec) {
      const s = goodsSummary(this.plugin.store.data);
      const row = el("div", { cls: "lg-kpi-row" });
      row.appendChild(kpi4("\u8DDF\u8E2A\u4E2D", `${s.count} \u7C7B`, "", `\u4E00\u5171\u8BB0\u8FC7 ${s.records} \u6B21`));
      const latest = s.latest;
      row.appendChild(
        kpi4(
          "\u6700\u8FD1\u4E00\u6B21",
          latest ? fmtUnitPrice(latest.unitPrice, cur, dec) : "\u2014",
          "",
          latest ? `${latest.goods.name} \xB7 ${fmtUnitPrice(latest.unitPrice, cur, dec)}/${latest.goods.unit} \xB7 ${latest.goods.date.slice(5)}` : ""
        )
      );
      if (s.pricier) {
        const worst = s.worst;
        row.appendChild(kpi4("\u6BD4\u4E0A\u6B21\u8D35", `${s.pricier} \u7C7B`, "is-up", worst ? `\u6700\u72E0 ${worst.name} +${pctText(worst.pct || 0)}` : ""));
      } else {
        row.appendChild(kpi4("\u6BD4\u4E0A\u6B21\u8D35", "\u6CA1\u6709", "", s.cheaper ? `${s.cheaper} \u7C7B\u6BD4\u4E0A\u6B21\u4FBF\u5B9C\u4E86` : "\u8FD8\u6CA1\u5230\u7B2C\u4E8C\u6B21\uFF0C\u6BD4\u4E0D\u51FA\u6765"));
      }
      row.appendChild(kpi4("\u672C\u6708\u4E70\u5165", fmtMoney(s.monthSpend, cur, dec), "", s.monthCount ? `${s.monthCount} \u6B21` : "\u8FD9\u4E2A\u6708\u8FD8\u6CA1\u4E70"));
      return row;
    }
    /**
     * 分类筛选条。数字是「几种物品」不是「几次购买」——
     * 一类一组之后，组数永远是 1，只有数着里面的品名才知道这类记了几样东西。
     */
    buildCategoryBar(groups) {
      const store2 = this.plugin.store;
      const bar = el("div", { cls: "lg-goods-cats" });
      const counts = /* @__PURE__ */ new Map();
      let none = 0;
      let total = 0;
      for (const g of groups) {
        const n = new Set(g.rows.map((r) => r.goods.name)).size;
        total += n;
        if (g.categoryId) counts.set(g.categoryId, (counts.get(g.categoryId) || 0) + n);
        else none += n;
      }
      const chip = (key, label, icon, color, count) => {
        const btn = el("button", {
          cls: "lg-cat-chip lg-goods-cat" + (this.filter === key ? " is-active" : ""),
          attr: { type: "button", title: `${label} \xB7 ${count} \u79CD\u7269\u54C1` },
          style: { "--chip": color }
        });
        btn.appendChild(el("span", { cls: "lg-cat-emoji", text: icon }));
        btn.appendChild(el("span", { cls: "lg-cat-name", text: label }));
        btn.appendChild(el("span", { cls: "lg-goods-cat-n", text: String(count) }));
        btn.addEventListener("click", () => {
          this.filter = key;
          this.render();
        });
        bar.appendChild(btn);
      };
      chip("all", "\u5168\u90E8", "\u{1F5C2}", "#9AA0A6", total);
      for (const cat of store2.goodsCategoriesOf(true)) {
        const n = counts.get(cat.id) || 0;
        if (cat.archived && this.filter !== cat.id) continue;
        if (n === 0 && this.filter !== cat.id) continue;
        chip(cat.id, cat.name, cat.icon || "\u2022", cat.color, n);
      }
      if (none > 0 || this.filter === "none") chip("none", "\u672A\u5206\u7C7B", "\u2022", "#9AA0A6", none);
      const add = el("button", { cls: "lg-cat-chip lg-cat-add lg-goods-cat-add", attr: { type: "button" } });
      add.appendChild(el("span", { cls: "lg-cat-emoji", text: "\uFF0B" }));
      add.appendChild(el("span", { cls: "lg-cat-name", text: "\u5206\u7C7B" }));
      add.addEventListener("click", () => add.replaceWith(this.buildCategoryCreator()));
      bar.appendChild(add);
      const manage = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "\u7BA1\u7406\u5206\u7C7B" });
      manage.addEventListener(
        "click",
        () => new CategoryManagerModal(this.app, this.plugin, {
          goods: true,
          onChange: () => this.render()
        }).open()
      );
      bar.appendChild(manage);
      return bar;
    }
    /** 在物品页直接建一个分类：建完就切过去，下一件记的就是它 */
    buildCategoryCreator() {
      const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator lg-goods-cat-add" });
      const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: "\u5206\u7C7B\u540D" } });
      let done = false;
      const commit = () => {
        if (done) return;
        done = true;
        const name = input.value.trim();
        if (!name) {
          this.render();
          return;
        }
        const cat = this.plugin.store.addGoodsCategory(name);
        this.filter = cat.id;
        this.render();
      };
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          commit();
        }
        if (ev.key === "Escape") {
          ev.stopPropagation();
          done = true;
          this.render();
        }
      });
      input.addEventListener("blur", () => {
        if (!done) commit();
      });
      wrap.appendChild(input);
      window.setTimeout(() => input.focus(), 20);
      return wrap;
    }
    matchesFilter(g) {
      if (this.filter === "all") return true;
      if (this.filter === "none") return !g.categoryId;
      return g.categoryId === this.filter;
    }
    buildList(groups, cur, dec) {
      const card = el("div", { cls: "lg-card" });
      const head = el("div", { cls: "lg-card-head" });
      head.appendChild(el("h3", { text: "\u6309\u5206\u7C7B\u770B\u5355\u4EF7" }));
      const shown = groups.filter((g) => this.matchesFilter(g));
      const sub = this.filter === "all" ? "" : `\u7B5B\u51FA ${shown.length} \u7C7B \xB7 `;
      head.appendChild(el("span", { cls: "lg-card-sub", text: `${sub}\u540C\u5206\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86 \xB7 \u8D35\u4E86\u7EA2\u3001\u4FBF\u5B9C\u4E86\u7EFF \xB7 \u70B9\u4E00\u884C\u6539\u8FD9\u6B21` }));
      card.appendChild(head);
      const list = el("div", { cls: "lg-goods-list" });
      if (!shown.length) {
        list.appendChild(el("div", { cls: "lg-goods-filter-empty", text: this.emptyFilterText() }));
      } else {
        for (const g of shown) list.appendChild(this.buildGroup(g, cur, dec));
      }
      card.appendChild(list);
      return card;
    }
    emptyFilterText() {
      if (this.filter === "none") return "\u6CA1\u6709\u672A\u5206\u7C7B\u7684\u7269\u54C1\uFF1A\u6BCF\u4E00\u4EF6\u90FD\u5F52\u597D\u7C7B\u4E86\u3002";
      const cat = this.plugin.store.goodsCategory(this.filter);
      return cat ? `\u300C${cat.name}\u300D\u4E0B\u9762\u8FD8\u6CA1\u6709\u7269\u54C1\u3002\u70B9\u53F3\u4E0A\u300C\u8BB0\u4E00\u4EF6\u300D\uFF0C\u4FDD\u5B58\u65F6\u9009\u8FD9\u4E00\u7C7B\u3002` : "\u8FD9\u4E00\u7C7B\u4E0B\u9762\u8FD8\u6CA1\u6709\u7269\u54C1\u3002";
    }
    buildGroup(g, cur, dec) {
      const box = el("div", { cls: "lg-goods-group" });
      const head = el("div", { cls: "lg-goods-ghead" });
      const cat = g.categoryId ? this.plugin.store.goodsCategory(g.categoryId) : void 0;
      head.appendChild(el("span", { cls: "lg-goods-ico", text: cat?.icon || g.latest.goods.icon || "\u{1F4E6}" }));
      const title = el("div", { cls: "lg-goods-title" });
      title.appendChild(el("span", { cls: "lg-goods-name", text: g.name }));
      title.appendChild(el("span", { cls: "lg-goods-unit-tag", text: `\u6309${g.unit}` }));
      if (cat) title.setAttribute("title", `\u5206\u7C7B\uFF1A${cat.name} \xB7 \u6700\u8FD1\u4E00\u6B21\uFF1A${g.productName}`);
      head.appendChild(title);
      const price = el("div", { cls: "lg-goods-latest", attr: { title: `\u6700\u8FD1\u4E00\u6B21\uFF1A${g.productName}` } });
      const num = el("span", { cls: "lg-goods-latest-num", text: fmtUnitPrice(g.latest.unitPrice, cur, dec) });
      if (g.diff !== void 0 && g.diff > 0) num.addClass("is-up");
      else if (g.diff !== void 0 && g.diff < 0) num.addClass("is-down");
      price.appendChild(num);
      price.appendChild(el("span", { cls: "lg-goods-latest-per", text: `/${g.latest.goods.unit}` }));
      head.appendChild(price);
      head.appendChild(this.trendBadge(g, cur, dec));
      head.appendChild(
        el("span", {
          cls: "lg-goods-meta",
          // 最低价只在同一个单位里找 —— 把「每 ml」和「每瓶」放一起取最小，是假消息
          text: `${g.count} \u6B21 \xB7 \u6700\u4F4E ${fmtUnitPrice(g.low ? g.low.unitPrice : g.latest.unitPrice, cur, dec)}`
        })
      );
      const again = el("button", { cls: "lg-btn lg-btn-sm lg-goods-again", attr: { type: "button", title: `\u518D\u8BB0\u4E00\u6B21\u300C${g.productName}\u300D\uFF0C\u5BB9\u91CF\u548C\u4EF7\u683C\u91CD\u65B0\u586B` }, text: "\u518D\u8BB0\u4E00\u6B21" });
      again.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.openGoods(void 0, { name: g.productName, unit: g.unit, categoryId: g.categoryId });
      });
      head.appendChild(again);
      box.appendChild(head);
      if (g.units.length > 1) {
        box.appendChild(
          el("div", {
            cls: "lg-goods-mixnote",
            text: `\u8FD9\u7EC4\u91CC\u8FD8\u6709\u6309\u300C${g.units.filter((u) => u !== g.unit).join("\u300D\u300C")}\u300D\u8BB0\u7684 \u2014\u2014 \u5355\u4F4D\u4E0D\u4E00\u6837\uFF0C\u5404\u6BD4\u5404\u7684`
          })
        );
      }
      const table = el("div", { cls: "lg-goods-table" });
      const header = el("div", { cls: "lg-goods-row is-head" });
      ["\u65E5\u671F", "\u540D\u79F0", "\u5BB9\u91CF", "\u4EF7\u683C", "\u5355\u4EF7", "\u8F83\u4E0A\u6B21"].forEach(
        (t2, i) => header.appendChild(el("span", { cls: i === 1 ? "lg-goods-note-head" : i ? "is-num" : "", text: t2 }))
      );
      table.appendChild(header);
      const sets = this.setsOf(g);
      const emitted = /* @__PURE__ */ new Set();
      for (const r of g.rows) {
        const eid = r.goods.entryId;
        const set = eid ? sets.get(eid) : void 0;
        if (!set) {
          table.appendChild(this.buildRow(r, g, cur, dec));
          continue;
        }
        if (!emitted.has(eid)) {
          emitted.add(eid);
          table.appendChild(this.buildSetRow(set, g, cur, dec));
        }
        table.appendChild(this.buildRow(r, g, cur, dec, true));
      }
      box.appendChild(table);
      return box;
    }
    /** 这一组里「一笔支出挂了 ≥2 项」的那些：entryId → 那几行 */
    setsOf(g) {
      const map = /* @__PURE__ */ new Map();
      for (const r of g.rows) {
        if (!r.goods.entryId || r.goods.itemIndex === void 0) continue;
        const list = map.get(r.goods.entryId);
        if (list) list.push(r);
        else map.set(r.goods.entryId, [r]);
      }
      for (const [id, list] of map) if (list.length < 2) map.delete(id);
      return map;
    }
    /** 一次「套装购买」的汇总行：容量、钱、均价按单位加起来，明细在下面 */
    buildSetRow(set, g, cur, dec) {
      const row = el("div", { cls: "lg-goods-row is-set" });
      const entry = set[0].goods.entryId ? this.plugin.store.getEntry(set[0].goods.entryId) : void 0;
      const entryName = entry ? entry.note || this.plugin.store.category(entry.categoryId)?.name || "\u8FD9\u4E00\u7B14" : "\u8FD9\u4E00\u7B14";
      row.appendChild(el("span", { cls: "lg-goods-date", text: set[0].goods.date }));
      const note = el("span", { cls: "lg-goods-note is-linked" });
      note.appendChild(el("span", { text: entryName }));
      note.appendChild(el("span", { cls: "lg-goods-set-tag", text: `\u5408\u8BA1 ${set.length} \u9879` }));
      row.appendChild(note);
      const byUnit = /* @__PURE__ */ new Map();
      for (const r of set) {
        const acc = byUnit.get(r.goods.unit) || { qty: 0, price: 0 };
        acc.qty += r.goods.amount;
        acc.price += r.goods.price;
        byUnit.set(r.goods.unit, acc);
      }
      const units = [...byUnit.entries()];
      const totalPrice = set.reduce((s, r) => s + r.goods.price, 0);
      const totalQty = set.reduce((s, r) => s + r.goods.amount, 0);
      row.appendChild(
        el("span", { cls: "is-num", text: units.map(([u, v]) => qtyLabel(v.qty, u, dec)).join(" + ") })
      );
      row.appendChild(el("span", { cls: "is-num", text: fmtMoney(totalPrice, cur, dec) }));
      const priceCell = el("span", { cls: "is-num lg-goods-unitprice" });
      priceCell.setText(units.length === 1 ? fmtUnitPrice(totalPrice / totalQty, cur, dec) : "\u6309\u5355\u4F4D\u770B");
      row.appendChild(priceCell);
      row.appendChild(el("span", { cls: "is-num is-first", text: "\u2014" }));
      row.setAttribute(
        "title",
        [
          `${entryName} \xB7 ${set.length} \u9879\u5408\u8BA1`,
          units.map(([u, v]) => `${qtyLabel(v.qty, u, dec)} \xB7 ${fmtMoney(v.price, cur, dec)} \xB7 \u5747\u4EF7 ${fmtUnitPrice(v.price / v.qty, cur, dec)}/${u}`).join("\n"),
          "\u70B9\u4E00\u4E0B\u6253\u5F00\u8FD9\u5F20\u660E\u7EC6\u8868\uFF0C\u9010\u9879\u586B\u5BB9\u91CF"
        ].filter(Boolean).join("\n")
      );
      row.addEventListener("click", () => {
        if (entry) this.plugin.openGoods({ entry, categoryId: g.categoryId });
        else this.openGoods(set[0].goods);
      });
      return row;
    }
    trendBadge(g, cur, dec) {
      const badge = el("span", { cls: "lg-goods-trend" });
      if (g.diff === void 0) {
        badge.setText("\u7B2C\u4E00\u6B21");
        badge.addClass("is-first");
        return badge;
      }
      if (g.diff === 0) {
        badge.setText("\xB7 \u6301\u5E73");
        badge.addClass("is-flat");
        return badge;
      }
      const up = g.diff > 0;
      badge.setText(g.pct !== void 0 ? `${up ? "\u2191" : "\u2193"} ${pctText(g.pct)}` : `${up ? "\u8D35\u4E86" : "\u4FBF\u5B9C\u4E86"} ${fmtUnitPrice(Math.abs(g.diff), cur, dec)}`);
      badge.addClass(up ? "is-up" : "is-down");
      badge.setAttribute(
        "title",
        g.latest.prevUnitPrice !== void 0 ? `\u4E0A\u6B21 ${fmtUnitPrice(g.latest.prevUnitPrice)}/${g.latest.goods.unit}\uFF08${g.latest.prevDate}\uFF09\u2192 \u8FD9\u6B21 ${fmtUnitPrice(g.latest.unitPrice)}` : ""
      );
      return badge;
    }
    buildRow(r, g, cur, dec, sub = false) {
      const row = el("div", { cls: "lg-goods-row" + (sub ? " is-sub" : "") });
      row.appendChild(el("span", { cls: "lg-goods-date", text: r.goods.date }));
      const linked = r.goods.entryId ? this.plugin.store.getEntry(r.goods.entryId) : void 0;
      const linkedName = linked ? linked.note || this.plugin.store.category(linked.categoryId)?.name || "" : "";
      const item = linked && r.goods.itemIndex !== void 0 ? linked.items?.[r.goods.itemIndex] : void 0;
      const itemName = item ? item.note.trim() : "";
      const sourceTitle = linkedName ? itemName ? `\u6765\u81EA\u652F\u51FA\uFF1A${linkedName} \xB7 ${itemName}` : `\u6765\u81EA\u652F\u51FA\uFF1A${linkedName}` : "";
      const note = el("span", {
        cls: "lg-goods-note",
        // 汇总行下面那几行是这一套里的单项：缩一格、加个箭头，别和整笔购买混在一起
        text: (sub ? "\u21B3 " : "") + (itemName || linkedName || r.goods.note || r.goods.name),
        attr: sourceTitle ? { title: sourceTitle } : {}
      });
      if (linkedName) note.addClass("is-linked");
      row.appendChild(note);
      const qty = el("span", { cls: "is-num" });
      qty.setText(qtyLabel(r.goods.amount, r.goods.unit, dec));
      if (r.goods.unit !== g.unit) qty.addClass("is-other-unit");
      row.appendChild(qty);
      row.appendChild(el("span", { cls: "is-num", text: fmtMoney(r.goods.price, cur, dec) }));
      const unitPrice = el("span", { cls: "is-num lg-goods-unitprice", text: fmtUnitPrice(r.unitPrice, cur, dec) });
      row.appendChild(unitPrice);
      const delta = el("span", { cls: "is-num" });
      if (r.diff === void 0) {
        delta.setText("\u7B2C\u4E00\u6B21");
        delta.addClass("is-first");
      } else if (r.diff === 0) {
        delta.setText("\u6301\u5E73");
        delta.addClass("is-first");
      } else {
        delta.setText(`${r.diff > 0 ? "+" : "\u2212"}${r.pct !== void 0 ? pctText(r.pct) : fmtUnitPrice(Math.abs(r.diff), cur, dec)}`);
        delta.addClass(r.diff > 0 ? "is-up" : "is-down");
      }
      row.appendChild(delta);
      row.setAttribute(
        "title",
        [
          `${r.goods.name} \xB7 ${qtyLabel(r.goods.amount, r.goods.unit, dec)} \xB7 ${fmtMoney(r.goods.price, cur, dec)}`,
          `\u5355\u4EF7 ${fmtUnitPrice(r.unitPrice, cur, dec)}/${r.goods.unit}`,
          r.prevUnitPrice !== void 0 ? `\u4E0A\u6B21 ${r.prevDate} \u662F ${fmtUnitPrice(r.prevUnitPrice, cur, dec)}/${r.goods.unit}` : "\u7B2C\u4E00\u6B21\u8BB0\u8FD9\u4E2A\u5355\u4F4D",
          linkedName ? sourceTitle : "",
          r.goods.note || "",
          "\u70B9\u4E00\u4E0B\u6539\u8FD9\u6B21"
        ].filter(Boolean).join("\n")
      );
      row.addEventListener("click", () => this.openGoods(r.goods));
      return row;
    }
  };
  function pctText(p) {
    const v = Math.round(Math.abs(p) * 1e3) / 10;
    return `${v % 1 === 0 ? v.toFixed(0) : String(v)}%`;
  }
  function kpi4(label, value, cls, sub) {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    return card;
  }

  // src/ui/trip-picker.ts
  var TripEntryPickerModal = class extends Modal {
    constructor(app, plugin2, exclude, range = {}, onPick) {
      super(app);
      this.plugin = plugin2;
      this.exclude = exclude;
      this.range = range;
      this.onPick = onPick;
      this.query = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-extra");
      this.titleEl.setText("\u6311\u57AB\u4ED8\u7684\u652F\u51FA");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u9009\u4EA4\u901A\u3001\u4F4F\u5BBF\u8FD9\u79CD\u300C\u5148\u57AB\u51FA\u53BB\u3001\u56DE\u5934\u516C\u53F8\u62A5\u300D\u7684\u652F\u51FA\u3002\u57AB\u4ED8\u4E0D\u7B97\u4F60\u7684\u652F\u51FA\uFF0C\u62A5\u9500\u5230\u8D26\u540E\u624D\u6838\u9500\u3002"
        })
      );
      const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u641C\u540D\u79F0 / \u5907\u6CE8\u2026" } });
      search.value = this.query;
      let composing = false;
      search.addEventListener("compositionstart", () => {
        composing = true;
      });
      search.addEventListener("compositionend", () => {
        composing = false;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("input", () => {
        if (composing) return;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("keydown", (ev) => ev.stopPropagation());
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.renderList();
      window.setTimeout(() => search.focus(), 20);
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const data2 = this.plugin.store.data;
      const { currency: cur, decimal: dec } = data2.settings;
      const q = this.query.trim().toLowerCase();
      const { from, to } = this.range;
      const catName = new Map(data2.categories.map((c) => [c.id, c.name]));
      const near = (e) => {
        if (!from || !to) return false;
        const lo = shiftDay(from, -3);
        const hi = shiftDay(to, 3);
        if (e.date < lo || e.date > hi) return false;
        const name = catName.get(e.categoryId || "") || "";
        return isTravelCostCategoryName(name) && !isHomeOverheadNote(e.note);
      };
      const rows = data2.entries.filter((e) => e.kind === "expense" && !this.exclude.includes(e.id)).filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q)).sort((a, b) => {
        const an = near(a) ? 0 : 1;
        const bn = near(b) ? 0 : 1;
        if (an !== bn) return an - bn;
        return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      }).slice(0, 100);
      if (!rows.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "\u6CA1\u6709\u5339\u914D\u7684\u652F\u51FA" : "\u6CA1\u6709\u53EF\u6311\u7684\u652F\u51FA\u4E86" }));
        return;
      }
      const nearCount = rows.filter(near).length;
      if (nearCount && !q) {
        list.appendChild(el("div", { cls: "lg-pick-group", text: `\u884C\u7A0B\u91CC\u7684\u4EA4\u901A / \u4F4F\u5BBF ${nearCount} \u7B14` }));
      }
      rows.forEach((e, i) => {
        if (!q && nearCount && i === nearCount) {
          list.appendChild(el("div", { cls: "lg-pick-group", text: "\u5176\u5B83\u652F\u51FA" }));
        }
        const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(netOf(e), cur, dec) }));
        row.addEventListener("click", () => {
          this.onPick(e);
          this.close();
        });
        list.appendChild(row);
      });
    }
  };
  var TripIncomePickerModal = class extends Modal {
    constructor(app, plugin2, exclude, onPick) {
      super(app);
      this.plugin = plugin2;
      this.exclude = exclude;
      this.onPick = onPick;
      this.query = "";
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-extra");
      this.titleEl.setText("\u5173\u8054\u5230\u8D26\u7684\u6536\u5165");
      this.render();
    }
    onClose() {
      clear(this.contentEl);
    }
    render() {
      const c = this.contentEl;
      clear(c);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u8FD9\u7B14\u94B1\u5230\u8D26\u65F6\u8BB0\u7684\u90A3\u6761\u6536\u5165\u3002\u5173\u8054\u4E4B\u540E\uFF0C\u53EA\u6709\u300C\u5230\u8D26 \u2212 \u57AB\u4ED8\u300D\u90A3\u90E8\u5206\u7B97\u51C0\u6536\u5165\uFF0C\u57AB\u4ED8\u90A3\u622A\u62FF\u53BB\u6838\u9500\u3002"
        })
      );
      const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u641C\u540D\u79F0 / \u5907\u6CE8\u2026" } });
      search.value = this.query;
      let composing = false;
      search.addEventListener("compositionstart", () => {
        composing = true;
      });
      search.addEventListener("compositionend", () => {
        composing = false;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("input", () => {
        if (composing) return;
        this.query = search.value;
        this.renderList();
      });
      search.addEventListener("keydown", (ev) => ev.stopPropagation());
      c.appendChild(search);
      this.listEl = el("div", { cls: "lg-pick-list" });
      c.appendChild(this.listEl);
      this.renderList();
      window.setTimeout(() => search.focus(), 20);
    }
    renderList() {
      const list = this.listEl;
      clear(list);
      const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
      const q = this.query.trim().toLowerCase();
      const rows = this.plugin.store.data.entries.filter((e) => e.kind === "income" && !this.exclude.includes(e.id)).filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).slice(0, 100);
      if (!rows.length) {
        list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "\u6CA1\u6709\u5339\u914D\u7684\u6536\u5165" : "\u8FD8\u6CA1\u8BB0\u8FC7\u6536\u5165" }));
        return;
      }
      rows.forEach((e) => {
        const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
        row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "\u6536\u5165" }));
        row.appendChild(el("span", { cls: "lg-pick-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
        row.addEventListener("click", () => {
          this.onPick(e);
          this.close();
        });
        list.appendChild(row);
      });
    }
  };
  function shiftDay(date, delta) {
    return addDays(date, delta);
  }

  // src/ui/trip-modal.ts
  var TripModal = class extends Modal {
    constructor(app, plugin2, trip, seed2, onDone, draft) {
      super(app);
      this.plugin = plugin2;
      this.trip = trip;
      this.seed = seed2;
      this.onDone = onDone;
      this.draft = draft;
      /** 到账日期被人动过没有：没动过才敢保留原来「只记到月份」的写法 */
      this.dateTouched = false;
      const fallbackPerDay = plugin2.store.data.settings.travelPerDay || 180;
      this.name = trip?.name || (seed2 ? `${seed2.date.slice(0, 7)} \u51FA\u5DEE` : draft ? draft.note?.trim() || `${draft.date.slice(0, 7)} \u51FA\u5DEE` : "");
      this.note = trip?.note || "";
      this.entryIds = trip ? [...trip.entryIds] : seed2?.kind === "expense" ? [seed2.id] : [];
      this.incomeEntryIds = trip ? [...trip.incomeEntryIds] : seed2?.kind === "income" ? [seed2.id] : [];
      if (trip?.legs.length) {
        this.legs = trip.legs.map((l) => ({
          from: l.from,
          to: l.to,
          place: l.place || "",
          perDay: l.perDay === void 0 ? "" : String(l.perDay),
          days: String(l.days || daysInclusive(l.from, l.to)),
          daysCustom: typeof l.days === "number" && l.days > 0
        }));
      } else {
        const anchor = seed2?.kind === "expense" ? seed2.date : draft && draft.date.length >= 10 ? draft.date : todayISO();
        const day = anchor.slice(0, 10);
        const perDay = String(fallbackPerDay);
        this.legs = [{ from: day, to: day, place: "", perDay, days: "1", daysCustom: false }];
      }
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-trip");
      this.titleEl.setText(this.trip ? `\u51FA\u5DEE \xB7 ${this.trip.name}` : this.draft ? "\u51FA\u5DEE\u62A5\u9500\u5355" : "\u65B0\u5EFA\u51FA\u5DEE\u62A5\u9500\u5355");
      this.render();
      this.unsub = this.plugin.store.subscribe(() => {
        if (!this.summaryEl) return;
        const { currency, decimal } = this.plugin.store.data.settings;
        this.paintIncomes(currency, decimal);
        this.paintSummary(currency, decimal);
      });
    }
    onClose() {
      this.unsub?.();
      clear(this.contentEl);
    }
    perDayOf(d) {
      const n = Number(d.perDay);
      if (Number.isFinite(n) && n >= 0) return n;
      return this.plugin.store.data.settings.travelPerDay || 180;
    }
    autoDays(d) {
      return daysInclusive(d.from, d.to);
    }
    daysOf(d) {
      const n = Number(d.days);
      if (d.daysCustom && Number.isFinite(n) && n > 0) return Math.round(n);
      return this.autoDays(d);
    }
    totals() {
      const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
      const cost = this.entryIds.reduce((s, id) => {
        const e = byId.get(id);
        return s + (e ? netOf(e) : 0);
      }, 0);
      const pending = this.draft && !this.incomeEntryIds.length ? Number(this.createAmount?.value) || 0 : 0;
      const received = this.incomeEntryIds.reduce((s, id) => s + (byId.get(id)?.amount || 0), 0) + pending;
      const allowance = this.legs.reduce((s, d) => s + this.daysOf(d) * this.perDayOf(d), 0);
      const days = this.legs.reduce((s, d) => s + this.daysOf(d), 0);
      return { cost, received, allowance, days };
    }
    render() {
      const c = this.contentEl;
      clear(c);
      const cur = this.plugin.store.data.settings.currency;
      const dec = this.plugin.store.data.settings.decimal;
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u51FA\u5DEE\u7684\u94B1 = \u4EA4\u901A\u4F4F\u5BBF\uFF08\u5148\u57AB\uFF09\uFF0B \u6BCF\u5929\u8865\u8D34\uFF08180/\u5929\uFF0C\u6309\u81EA\u7136\u65E5\uFF09\u3002\u62A5\u9500\u5230\u8D26\u540E\uFF0C\u57AB\u4ED8\u90A3\u622A\u6838\u9500\uFF0C\u5269\u4E0B\u7684\u624D\u662F\u51C0\u6536\u5165\u3002"
        })
      );
      const nameField = el("div", { cls: "lg-field is-stack" });
      nameField.appendChild(el("label", { cls: "lg-field-label", text: "\u8FD9\u5F20\u5355\u5B50\u53EB\u4EC0\u4E48" }));
      const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "8 \u6708\u5317\u4EAC\u51FA\u5DEE\u30019 \u6708\u62A5\u9500\u2026", autocomplete: "off" } });
      nameInput.value = this.name;
      nameInput.addEventListener("input", () => this.name = nameInput.value);
      nameInput.addEventListener("keydown", (ev) => ev.stopPropagation());
      nameField.appendChild(nameInput);
      c.appendChild(nameField);
      const legsHead = el("div", { cls: "lg-trip-sec-head" });
      legsHead.appendChild(el("div", { cls: "lg-cfg-label", text: "\u884C\u7A0B\uFF08\u51E0\u53F7\u8D70\u3001\u51E0\u53F7\u56DE\uFF09" }));
      this.allowanceEl = el("span", { cls: "lg-trip-allowance" });
      legsHead.appendChild(this.allowanceEl);
      c.appendChild(legsHead);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: "\u5929\u6570\u6309\u81EA\u7136\u65E5\u7B97\uFF1A29 \u53F7\u8D70\u300131 \u53F7\u56DE = 3 \u5929\u3002\u4E00\u5929\u8865\u8D34\u591A\u5C11\u9ED8\u8BA4 180\uFF0C\u53EF\u4EE5\u6309\u6BB5\u6539\uFF1B\u771F\u8981\u5C11\u7B97\u51E0\u5929\uFF0C\u5C31\u628A\u300C\u5929\u300D\u6539\u5C0F\u3002"
        })
      );
      this.legsHost = el("div", { cls: "lg-trip-legs" });
      c.appendChild(this.legsHost);
      this.paintLegs(cur, dec);
      const addLeg = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u518D\u52A0\u4E00\u6BB5\u884C\u7A0B" });
      addLeg.addEventListener("click", () => {
        const last = this.legs[this.legs.length - 1];
        const from = last?.to || todayISO();
        this.legs.push({
          from,
          to: from,
          place: "",
          perDay: last ? last.perDay : String(this.plugin.store.data.settings.travelPerDay || 180),
          days: "1",
          daysCustom: false
        });
        this.paintLegs(cur, dec);
        this.paintSummary(cur, dec);
      });
      c.appendChild(addLeg);
      c.appendChild(el("div", { cls: "lg-cfg-label", text: "\u57AB\u4ED8\u7684\u4EA4\u901A / \u4F4F\u5BBF" }));
      this.entriesHost = el("div", { cls: "lg-trip-entries" });
      c.appendChild(this.entriesHost);
      const pickEntry = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ \u4ECE\u8D26\u672C\u91CC\u6311" });
      pickEntry.addEventListener("click", () => {
        new TripEntryPickerModal(this.app, this.plugin, this.entryIds, this.range(), (e) => {
          if (!this.entryIds.includes(e.id)) this.entryIds.push(e.id);
          this.paintEntries(cur, dec);
          this.paintSummary(cur, dec);
        }).open();
      });
      c.appendChild(pickEntry);
      c.appendChild(el("div", { cls: "lg-cfg-label", text: "\u62A5\u9500\u5230\u8D26" }));
      this.incomesHost = el("div", { cls: "lg-trip-incomes" });
      c.appendChild(this.incomesHost);
      const incomeRow = el("div", { cls: "lg-trip-income-add" });
      this.createAmount = el("input", { cls: "lg-input", attr: { type: "number", min: "0", step: "0.01", placeholder: "\u5230\u8D26\u91D1\u989D" } });
      this.createDate = el("input", { cls: "lg-input lg-input-date", attr: { type: "date" } });
      this.createDate.value = todayISO();
      if (this.draft && !this.incomeEntryIds.length) {
        if (this.draft.amount > 0) this.createAmount.value = String(this.draft.amount);
        if (this.draft.date.length >= 10) this.createDate.value = this.draft.date.slice(0, 10);
        this.createAmount.addEventListener("input", () => this.paintSummary(cur, dec));
        this.createDate.addEventListener("change", () => {
          this.dateTouched = true;
          this.paintSummary(cur, dec);
        });
      }
      const createBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "\u8BB0\u4E00\u7B14\u5230\u8D26\u5E76\u5173\u8054" });
      createBtn.addEventListener("click", () => this.createIncome());
      incomeRow.appendChild(this.createAmount);
      incomeRow.appendChild(this.createDate);
      incomeRow.appendChild(createBtn);
      const pickIncome = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "\u5173\u8054\u5DF2\u8BB0\u7684\u6536\u5165" });
      pickIncome.addEventListener("click", () => {
        new TripIncomePickerModal(this.app, this.plugin, this.incomeEntryIds, (e) => {
          if (!this.incomeEntryIds.includes(e.id)) this.incomeEntryIds.push(e.id);
          this.paintIncomes(cur, dec);
          this.paintSummary(cur, dec);
        }).open();
      });
      c.appendChild(incomeRow);
      c.appendChild(pickIncome);
      c.appendChild(
        el("div", {
          cls: "lg-field-note is-block",
          text: this.draft && !this.incomeEntryIds.length ? "\u8FD9\u7B14\u5230\u8D26\u5728\u4F60\u300C\u5EFA\u597D / \u4FDD\u5B58\u300D\u65F6\u4E00\u8D77\u8BB0\u8FDB\u6536\u5165\uFF08\u5206\u7C7B\u7167\u4F60\u9009\u7684\u300C\u51FA\u5DEE\u300D\uFF09\uFF0C\u4E0D\u7528\u518D\u5355\u5F00\u4E00\u6B21\u8BB0\u8D26\u3002" : "\u5230\u8D26\u8FD8\u6CA1\u8FDB\u8D26\u672C\u7684\u8BDD\uFF0C\u76F4\u63A5\u5728\u4E0A\u9762\u586B\u91D1\u989D\u548C\u65E5\u671F\u8BB0\u4E00\u7B14 \u2014\u2014 \u8FD9\u7B14\u4F1A\u8BB0\u6210\u6536\u5165\uFF0C\u7C7B\u522B\u4F18\u5148\u627E\u300C\u51FA\u5DEE\u300D\u3002"
        })
      );
      const noteField = el("div", { cls: "lg-field" });
      noteField.appendChild(el("label", { cls: "lg-field-label", text: "\u5907\u6CE8" }));
      const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "\u6BD4\u5982\u300C\u516C\u53F8\u53EA\u62A5 80%\u300D", autocomplete: "off" } });
      noteInput.value = this.note;
      noteInput.addEventListener("input", () => this.note = noteInput.value);
      noteInput.addEventListener("keydown", (ev) => ev.stopPropagation());
      noteField.appendChild(noteInput);
      c.appendChild(noteField);
      this.summaryEl = el("div", { cls: "lg-trip-summary" });
      c.appendChild(this.summaryEl);
      this.paintSummary(cur, dec);
      const footer = el("div", { cls: "lg-modal-footer" });
      if (this.trip) {
        const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "\u5220\u9664\u8FD9\u5F20\u5355\u5B50" });
        del.addEventListener("click", () => {
          new ConfirmModal(this.app, {
            title: "\u5220\u9664\u8FD9\u5F20\u62A5\u9500\u5355\uFF1F",
            message: `\u300C${this.trip?.name || "\u8FD9\u5F20\u5355\u5B50"}\u300D\u4F1A\u88AB\u5220\u6389\uFF0C\u5173\u8054\u7684\u652F\u51FA\u548C\u6536\u5165\u8BB0\u5F55**\u4E0D\u4F1A**\u8DDF\u7740\u5220\uFF0C\u53EA\u662F\u4E0D\u518D\u6302\u7740 \u2014\u2014 \u7EDF\u8BA1\u4F1A\u9000\u56DE\u300C\u6CA1\u62A5\u9500\u300D\u7684\u53E3\u5F84\u3002`,
            confirmText: "\u5220\u9664",
            danger: true,
            onConfirm: () => {
              if (this.trip) this.plugin.store.deleteTrip(this.trip.id);
              new Notice("\u5DF2\u5220\u9664\u62A5\u9500\u5355");
              this.onDone?.();
              this.close();
            }
          }).open();
        });
        footer.appendChild(del);
      }
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u53D6\u6D88" });
      cancel.addEventListener("click", () => this.close());
      footer.appendChild(cancel);
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: this.trip ? "\u4FDD\u5B58" : "\u5EFA\u597D" });
      ok.addEventListener("click", () => this.save());
      footer.appendChild(ok);
      c.appendChild(footer);
      this.paintEntries(cur, dec);
      this.paintIncomes(cur, dec);
      window.setTimeout(() => nameInput.focus(), 20);
    }
    range() {
      const legs = this.legs.filter((d) => d.from && d.to);
      if (!legs.length) return {};
      const from = legs.map((d) => d.from).sort()[0];
      const to = legs.map((d) => d.to).sort().pop();
      return { from, to };
    }
    paintLegs(cur, dec) {
      const host = this.legsHost;
      clear(host);
      this.legs.forEach((d, i) => {
        const row = el("div", { cls: "lg-trip-leg" });
        const from = el("input", { cls: "lg-input lg-input-date", attr: { type: "date", min: "1900-01-01", max: "2100-12-31" } });
        from.value = d.from;
        const to = el("input", { cls: "lg-input lg-input-date", attr: { type: "date", min: "1900-01-01", max: "2100-12-31" } });
        to.value = d.to;
        const syncDays = () => {
          if (!d.daysCustom) {
            const n = this.autoDays(d);
            d.days = String(n || "");
            days.value = d.days;
          }
          this.paintAllowance(cur, dec);
          this.paintSummary(cur, dec);
        };
        from.addEventListener("change", () => {
          d.from = from.value;
          if (d.to && d.to < d.from) {
            d.to = d.from;
            to.value = d.to;
          }
          syncDays();
        });
        to.addEventListener("change", () => {
          d.to = to.value;
          if (d.from && d.to < d.from) {
            d.from = d.to;
            from.value = d.from;
          }
          syncDays();
        });
        const place = el("input", { cls: "lg-input lg-trip-place", attr: { type: "text", placeholder: "\u53BB\u54EA\uFF08\u9009\u586B\uFF09" } });
        place.value = d.place;
        place.addEventListener("input", () => d.place = place.value);
        place.addEventListener("keydown", (ev) => ev.stopPropagation());
        const perDay = el("input", { cls: "lg-input lg-trip-perday", attr: { type: "number", min: "0", step: "1", title: "\u6BCF\u5929\u8865\u8D34" } });
        perDay.value = d.perDay;
        perDay.addEventListener("input", () => {
          d.perDay = perDay.value;
          this.paintAllowance(cur, dec);
          this.paintSummary(cur, dec);
        });
        const days = el("input", { cls: "lg-input lg-trip-days", attr: { type: "number", min: "1", step: "1", title: "\u7B97\u51E0\u5929" } });
        days.value = d.days;
        days.addEventListener("input", () => {
          const auto = this.autoDays(d);
          const n = Number(days.value);
          d.daysCustom = Number.isFinite(n) && n > 0 && Math.round(n) !== auto;
          d.days = days.value;
          this.paintAllowance(cur, dec);
          this.paintSummary(cur, dec);
        });
        const label = (text) => el("span", { cls: "lg-trip-unit", text });
        const dates = el("div", { cls: "lg-trip-leg-dates" });
        dates.appendChild(from);
        dates.appendChild(el("span", { cls: "lg-trip-arrow", text: "\u2192" }));
        dates.appendChild(to);
        const meta = el("div", { cls: "lg-trip-leg-meta" });
        meta.appendChild(place);
        meta.appendChild(perDay);
        meta.appendChild(label("/\u5929"));
        meta.appendChild(days);
        meta.appendChild(label("\u5929"));
        if (this.legs.length > 1) {
          const rm = el("button", { cls: "lg-trip-del", attr: { type: "button", title: "\u5220\u6389\u8FD9\u4E00\u6BB5" }, text: "\xD7" });
          rm.addEventListener("click", () => {
            this.legs.splice(i, 1);
            this.paintLegs(cur, dec);
            this.paintAllowance(cur, dec);
            this.paintSummary(cur, dec);
          });
          meta.appendChild(rm);
        }
        row.appendChild(dates);
        row.appendChild(meta);
        host.appendChild(row);
      });
      this.paintAllowance(cur, dec);
    }
    paintAllowance(cur, dec) {
      if (!this.allowanceEl) return;
      const t2 = this.totals();
      this.allowanceEl.setText(`\u5171 ${t2.days} \u5929 \xB7 \u8865\u8D34 ${fmtMoney(t2.allowance, cur, dec)}`);
    }
    paintEntries(cur, dec) {
      const host = this.entriesHost;
      clear(host);
      const data2 = this.plugin.store.data;
      const byId = new Map(data2.entries.map((e) => [e.id, e]));
      const linked = this.entryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense");
      if (linked.length) {
        const list2 = el("div", { cls: "lg-trip-entry-list" });
        linked.forEach((e) => {
          const row = el("div", { cls: "lg-trip-entry-row" });
          row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
          row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "\u672A\u547D\u540D" }));
          row.appendChild(el("span", { cls: "lg-trip-entry-amt", text: fmtMoney(netOf(e), cur, dec) }));
          const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u4E0D\u7B97\u57AB\u4ED8\u4E86\uFF08\u8BB0\u5F55\u672C\u8EAB\u4E0D\u5220\uFF09" }, text: "\u79FB\u51FA" });
          rm.addEventListener("click", () => {
            this.entryIds = this.entryIds.filter((id) => id !== e.id);
            this.paintEntries(cur, dec);
            this.paintSummary(cur, dec);
          });
          row.appendChild(rm);
          list2.appendChild(row);
        });
        host.appendChild(list2);
      }
      const { from, to } = this.range();
      if (!from || !to) {
        if (!linked.length) {
          host.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u6709\u6311\u57AB\u4ED8\u7684\u652F\u51FA\u3002\u884C\u7A0B\u65E5\u671F\u586B\u597D\u4E4B\u540E\uFF0C\u4E0B\u9762\u4F1A\u628A\u90A3\u51E0\u5929\u7684\u4EA4\u901A / \u4F4F\u5BBF\u5217\u51FA\u6765\u3002" }));
        }
        return;
      }
      const catName = new Map(data2.categories.map((c) => [c.id, c.name]));
      const isCost = (e) => isTravelCostCategoryName(catName.get(e.categoryId || "") || "") && !isHomeOverheadNote(e.note) && netOf(e) > 0;
      const pick = (lo, hi) => data2.entries.filter((e) => e.kind === "expense" && !this.entryIds.includes(e.id) && e.date >= lo && e.date <= hi && isCost(e)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).slice(0, 12);
      let cands = pick(from, to);
      let wide = false;
      if (!cands.length) {
        cands = pick(addDays(from, -3), addDays(to, 3));
        wide = !!cands.length;
      }
      if (!cands.length) {
        if (linked.length) return;
        const anyExpense = data2.entries.some(
          (e) => e.kind === "expense" && !this.entryIds.includes(e.id) && e.date >= from && e.date <= to
        );
        if (anyExpense) {
          host.appendChild(
            el("div", {
              cls: "lg-trip-cand-head",
              text: "\u8FD9\u51E0\u5929\u6CA1\u6709\u5F52\u5230\u300C\u4F4F\u623F / \u4EA4\u901A\u300D\u7684\u652F\u51FA\u3002\u8981\u6311\u522B\u7684\u5206\u7C7B\uFF0C\u7528\u4E0B\u9762\u300C\u4ECE\u8D26\u672C\u91CC\u6311\u300D\u3002"
            })
          );
        } else {
          host.appendChild(
            el("div", {
              cls: "lg-trip-cand-head",
              text: "\u8FD9\u51E0\u5929\u8D26\u672C\u91CC\u8FD8\u6CA1\u6709\u652F\u51FA\u3002\u5148\u8BB0\u4E00\u7B14\uFF0C\u6216\u8005\u7528\u4E0B\u9762\u300C\u4ECE\u8D26\u672C\u91CC\u6311\u300D\u3002"
            })
          );
        }
        return;
      }
      host.appendChild(
        el("div", {
          cls: "lg-trip-cand-head",
          text: wide ? "\u884C\u7A0B\u524D\u540E\u8FD9\u51E0\u7B14\u4EA4\u901A / \u4F4F\u5BBF\uFF0C\u52FE\u4E0A\u5C31\u662F\u57AB\u4ED8\uFF1A" : "\u884C\u7A0B\u91CC\u7684\u4EA4\u901A / \u4F4F\u5BBF\uFF0C\u52FE\u4E0A\u5C31\u662F\u57AB\u4ED8\uFF1A"
        })
      );
      const list = el("div", { cls: "lg-trip-cands" });
      cands.forEach((e) => {
        const row = el("label", { cls: "lg-trip-cand" });
        const cb = el("input", { attr: { type: "checkbox" } });
        cb.addEventListener("change", () => {
          if (cb.checked) {
            if (!this.entryIds.includes(e.id)) this.entryIds.push(e.id);
          } else {
            this.entryIds = this.entryIds.filter((id) => id !== e.id);
          }
          this.paintEntries(cur, dec);
          this.paintSummary(cur, dec);
        });
        row.appendChild(cb);
        row.appendChild(el("span", { cls: "lg-trip-cand-date", text: e.date.slice(5) }));
        row.appendChild(el("span", { cls: "lg-trip-cand-name", text: e.note || "\u672A\u547D\u540D" }));
        row.appendChild(el("span", { cls: "lg-trip-cand-amt", text: fmtMoney(netOf(e), cur, dec) }));
        list.appendChild(row);
      });
      host.appendChild(list);
    }
    paintIncomes(cur, dec) {
      const host = this.incomesHost;
      clear(host);
      const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
      const linked = this.incomeEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "income");
      if (!linked.length) {
        host.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u5230\u8D26\u3002\u94B1\u5230\u4E86\u518D\u56DE\u6765\u5173\u8054\uFF1B\u5728\u6B64\u4E4B\u524D\uFF0C\u57AB\u4ED8\u4ECD\u7136\u7B97\u4F60\u7684\u652F\u51FA\u3002" }));
        return;
      }
      const list = el("div", { cls: "lg-trip-entry-list" });
      linked.forEach((e) => {
        const row = el("div", { cls: "lg-trip-entry-row is-income" });
        row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
        row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "\u51FA\u5DEE\u62A5\u9500" }));
        row.appendChild(el("span", { cls: "lg-trip-entry-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
        const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u6539\u8FD9\u7B14\u5230\u8D26\u7684\u91D1\u989D / \u65E5\u671F / \u5907\u6CE8" }, text: "\u6539" });
        edit.addEventListener("click", () => {
          new EntryModal(this.app, this.plugin, { entry: e }).open();
        });
        row.appendChild(edit);
        const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u4E0D\u518D\u5173\u8054\u8FD9\u7B14\u5230\u8D26" }, text: "\u79FB\u51FA" });
        rm.addEventListener("click", () => {
          this.incomeEntryIds = this.incomeEntryIds.filter((id) => id !== e.id);
          this.paintIncomes(cur, dec);
          this.paintSummary(cur, dec);
        });
        row.appendChild(rm);
        list.appendChild(row);
      });
      host.appendChild(list);
    }
    paintSummary(cur, dec) {
      if (!this.summaryEl) return;
      const host = this.summaryEl;
      clear(host);
      const t2 = this.totals();
      const expected = t2.cost + t2.allowance;
      const settled = t2.received > 0 && t2.received >= t2.cost;
      tripSettleItems(
        {
          cost: t2.cost,
          allowance: t2.allowance,
          expected,
          received: t2.received,
          net: t2.received - t2.cost,
          diff: t2.received - expected,
          settled
        },
        cur,
        dec
      ).forEach((n) => host.appendChild(n));
    }
    /** 报销到账记到哪个收入分类：优先名字带「出差 / 差旅」的，没有就随便一个收入分类 */
    travelCategory() {
      const cats = this.plugin.store.data.categories;
      const hit = cats.find((c) => c.kind === "income" && isTravelCategoryName(c.name)) || cats.find((c) => c.kind === "income");
      return hit?.id || "";
    }
    createIncome() {
      const amount = Number(this.createAmount.value);
      const date = this.createDate.value;
      if (!Number.isFinite(amount) || amount <= 0) {
        new Notice("\u5230\u8D26\u91D1\u989D\u8981\u5927\u4E8E 0");
        this.createAmount.focus();
        return;
      }
      if (!date) {
        new Notice("\u9009\u4E00\u4E0B\u5230\u8D26\u65E5\u671F");
        this.createDate.focus();
        return;
      }
      const store2 = this.plugin.store;
      const cat = this.travelCategory();
      if (!cat) {
        new Notice("\u8D26\u672C\u91CC\u6CA1\u6709\u6536\u5165\u5206\u7C7B\uFF0C\u5148\u53BB\u8BBE\u7F6E\u91CC\u52A0\u4E00\u4E2A");
        return;
      }
      const made = store2.upsertEntry({
        kind: "income",
        amount,
        date,
        categoryId: cat,
        note: this.draft?.note?.trim() || this.name.trim() || "\u51FA\u5DEE\u62A5\u9500",
        memo: this.draft?.memo
      });
      if (!this.incomeEntryIds.includes(made.id)) this.incomeEntryIds.push(made.id);
      this.createAmount.value = "";
      const cur = store2.data.settings.currency;
      const dec = store2.data.settings.decimal;
      this.paintIncomes(cur, dec);
      this.paintSummary(cur, dec);
      new Notice(`\u5DF2\u8BB0\u4E00\u7B14\u5230\u8D26 ${fmtMoney(made.amount, cur, dec)}`);
    }
    /**
     * 从「记一笔收入」切过来时，那笔收入还没落地 —— 到账金额就在上面那个框里，
     * 保存单子的时候一起写。这样「收入分类选出差」等于一张报销单，不是一个空壳。
     */
    saveDraftIncome() {
      if (!this.draft || this.incomeEntryIds.length) return;
      const amount = Number(this.createAmount.value);
      if (!Number.isFinite(amount) || amount <= 0) return;
      const cat = this.draft.categoryId || this.travelCategory();
      if (!cat) return;
      const keepMonth = !!this.draft.editingId && this.draft.date.length === 7 && !this.dateTouched;
      const date = keepMonth ? this.draft.date : (this.createDate.value || "").slice(0, 10) || todayISO();
      const made = this.plugin.store.upsertEntry({
        id: this.draft.editingId,
        kind: "income",
        amount,
        date,
        categoryId: cat,
        note: this.draft.note?.trim() || this.name.trim() || "\u51FA\u5DEE\u62A5\u9500",
        memo: this.draft.memo
      });
      if (!this.incomeEntryIds.includes(made.id)) this.incomeEntryIds.push(made.id);
    }
    save() {
      const legs = this.legs.filter((d) => d.from && d.to).map((d) => {
        const perDay = Number(d.perDay);
        const days = Number(d.days);
        return {
          from: d.from,
          to: d.to < d.from ? d.from : d.to,
          perDay: Number.isFinite(perDay) && perDay >= 0 ? perDay : void 0,
          days: d.daysCustom && Number.isFinite(days) && days > 0 ? Math.round(days) : void 0,
          place: d.place.trim() || void 0
        };
      });
      if (!legs.length) {
        new Notice("\u81F3\u5C11\u586B\u4E00\u6BB5\u884C\u7A0B\u7684\u8D77\u6B62\u65E5\u671F");
        return;
      }
      const trip = this.trip ? this.plugin.store.updateTrip(this.trip.id, { name: this.name, legs, note: this.note }) : this.plugin.store.addTrip({ name: this.name, legs, note: this.note });
      if (!trip) return;
      this.saveDraftIncome();
      this.plugin.store.setTripEntries(trip.id, this.entryIds);
      this.plugin.store.setTripIncomes(trip.id, this.incomeEntryIds);
      new Notice(this.trip ? "\u5DF2\u4FDD\u5B58\u62A5\u9500\u5355" : this.draft ? `\u5DF2\u8BB0\u597D\u300C${trip.name}\u300D` : `\u5DF2\u5EFA\u597D\u300C${trip.name}\u300D`);
      this.onDone?.();
      this.close();
    }
  };

  // src/ui/trip-view.ts
  var TripView = class extends ItemView {
    constructor(leaf, plugin2) {
      super(leaf);
      this.plugin = plugin2;
      this.filter = "all";
      this.expanded = /* @__PURE__ */ new Set();
    }
    getViewType() {
      return VIEW_TYPE_TRIP;
    }
    getDisplayText() {
      return "\u51FA\u5DEE";
    }
    getIcon() {
      return "plane";
    }
    async onOpen() {
      this.containerEl.addClass("lg-container");
      this.contentEl.addClass("lg-view");
      this.unsub = this.plugin.store.subscribe(() => this.render());
      this.render();
    }
    async onClose() {
      this.unsub?.();
    }
    render() {
      const c = this.contentEl;
      const restoreScroll = capturePageScroll(c);
      clear(c);
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      const rows = tripRows(data2);
      const sum = tripSummary(rows);
      const pendingCount = rows.filter((r) => !r.settled).length;
      const seg = el("div", { cls: "lg-seg lg-seg-sm" });
      [
        ["all", `\u5168\u90E8 ${rows.length}`],
        ["pending", `\u5F85\u62A5\u9500 ${pendingCount}`],
        ["settled", `\u5DF2\u6838\u9500 ${rows.length - pendingCount}`]
      ].forEach(([k, label]) => {
        const b = el("button", { cls: "lg-seg-btn" + (this.filter === k ? " is-active" : ""), attr: { type: "button" }, text: label });
        b.addEventListener("click", () => {
          this.filter = k;
          this.render();
        });
        seg.appendChild(b);
      });
      c.appendChild(
        buildToolbar(this.plugin, this.leaf, "trip", {
          title: rows.length ? `${rows.length} \u5F20\u62A5\u9500\u5355` : "\u51FA\u5DEE\u62A5\u9500",
          extra: [seg],
          onAdd: () => this.openTrip(),
          addLabel: "\u65B0\u5EFA\u62A5\u9500\u5355",
          onSearch: () => this.plugin.openSearch()
        })
      );
      const page = el("div", { cls: "lg-page" });
      if (!rows.length) {
        page.appendChild(this.buildEmpty());
        c.appendChild(page);
        restoreScroll();
        return;
      }
      page.appendChild(this.buildKpis(sum, cur, dec));
      const shown = rows.filter((r) => this.filter === "all" ? true : this.filter === "settled" ? r.settled : !r.settled);
      if (!shown.length) {
        page.appendChild(el("div", { cls: "lg-empty", children: [el("div", { cls: "lg-empty-desc", text: "\u8FD9\u4E00\u7C7B\u91CC\u8FD8\u6CA1\u6709\u5355\u5B50\u3002" })] }));
        c.appendChild(page);
        restoreScroll();
        return;
      }
      const list = el("div", { cls: "lg-trip-list" });
      shown.forEach((r) => list.appendChild(this.buildCard(r, cur, dec)));
      page.appendChild(list);
      c.appendChild(page);
      restoreScroll();
    }
    openTrip(trip) {
      new TripModal(this.app, this.plugin, trip).open();
    }
    buildEmpty() {
      const box = el("div", { cls: "lg-empty-state" });
      box.appendChild(el("div", { cls: "lg-empty-emoji", text: "\u{1F9F3}" }));
      box.appendChild(el("h3", { text: "\u8FD8\u6CA1\u6709\u51FA\u5DEE\u62A5\u9500\u5355" }));
      box.appendChild(
        el("p", {
          text: "\u4E00\u5F20\u5355\u5B50\u7BA1\u4E00\u6B21\uFF08\u6216\u4E00\u4E2A\u6708\u51E0\u6B21\uFF09\u51FA\u5DEE\uFF1A\u586B\u4E0A\u51E0\u53F7\u8D70\u3001\u51E0\u53F7\u56DE\uFF0C\u8865\u8D34\u6309 180/\u5929 \u81EA\u52A8\u7B97\uFF1B\n\u518D\u6311\u4E0A\u57AB\u4ED8\u7684\u4EA4\u901A\u4F4F\u5BBF\uFF0C\u62A5\u9500\u5230\u8D26\u540E\u5173\u8054\u8FDB\u6765 \u2014\u2014 \u57AB\u4ED8\u6838\u9500\u6389\uFF0C\u5269\u4E0B\u7684\u624D\u662F\u51C0\u6536\u5165\u3002"
        })
      );
      const row = el("div", { cls: "lg-empty-actions" });
      const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u65B0\u5EFA\u62A5\u9500\u5355" });
      add.addEventListener("click", () => this.openTrip());
      row.appendChild(add);
      box.appendChild(row);
      return box;
    }
    buildKpis(sum, cur, dec) {
      const row = el("div", { cls: "lg-kpi-row" });
      row.appendChild(kpi5("\u7D2F\u8BA1\u57AB\u4ED8", fmtMoney(sum.cost, cur, dec), "", `${sum.count} \u5F20\u5355\u5B50 \xB7 \u4EA4\u901A\u4F4F\u5BBF`));
      row.appendChild(
        kpi5(
          "\u7D2F\u8BA1\u5230\u8D26",
          fmtMoney(sum.received, cur, dec),
          sum.received ? "is-income" : "",
          sum.pendingCount ? `\u8FD8\u6709 ${sum.pendingCount} \u5F20\u6CA1\u62A5\u56DE\u6765` : "\u90FD\u62A5\u56DE\u6765\u4E86"
        )
      );
      row.appendChild(
        kpi5(
          "\u51C0\u6536\u5165\uFF08\u8865\u8D34\uFF09",
          fmtMoney(sum.netIncome, cur, dec),
          sum.netIncome > 0 ? "is-income" : "",
          sum.allowance ? `\u6309\u6807\u51C6\u4E00\u5171 ${fmtMoney(sum.allowance, cur, dec)}` : "\u8FD8\u6CA1\u586B\u884C\u7A0B"
        )
      );
      row.appendChild(
        kpi5("\u5F85\u62A5\u9500", fmtMoney(sum.pending, cur, dec), sum.pending > 0 ? "is-up" : "", sum.pendingCount ? `${sum.pendingCount} \u5F20\u7B49\u94B1\u5230\u8D26` : "\u6CA1\u6709\u5F85\u62A5\u7684")
      );
      return row;
    }
    buildCard(r, cur, dec) {
      const open = this.expanded.has(r.trip.id);
      const card = el("div", { cls: "lg-trip-card" + (open ? " is-open" : "") + (r.settled ? " is-settled" : "") });
      const head = el("div", { cls: "lg-trip-card-head" });
      head.appendChild(el("span", { cls: "lg-trip-caret", text: open ? "\u25BE" : "\u25B8" }));
      const main2 = el("div", { cls: "lg-trip-main" });
      const line = el("div", { cls: "lg-trip-title-line" });
      line.appendChild(el("span", { cls: "lg-trip-name", text: r.trip.name, attr: r.trip.note ? { title: r.trip.note } : void 0 }));
      line.appendChild(
        el("span", {
          cls: "lg-trip-range",
          text: r.legs.length ? `${r.from || ""}${r.to && r.to !== r.from ? ` \u2192 ${r.to}` : ""} \xB7 ${r.legs.length} \u6BB5 \xB7 ${r.days} \u5929` : "\u8FD8\u6CA1\u586B\u884C\u7A0B"
        })
      );
      const badge = r.settled ? el("span", { cls: "lg-trip-badge is-done", text: "\u5DF2\u6838\u9500" }) : r.received > 0 ? el("span", { cls: "lg-trip-badge is-part", text: "\u90E8\u5206\u5230\u8D26" }) : el("span", { cls: "lg-trip-badge", text: "\u5F85\u62A5\u9500" });
      line.appendChild(badge);
      main2.appendChild(line);
      const money = el("div", { cls: "lg-trip-money" });
      money.appendChild(el("span", { cls: "is-expense", text: `\u57AB\u4ED8 ${fmtMoney(r.cost, cur, dec)}` }));
      money.appendChild(el("span", { cls: "lg-trip-muted", text: `\u8865\u8D34 ${fmtMoney(r.allowance, cur, dec)}` }));
      if (r.received) money.appendChild(el("span", { cls: "is-income", text: `\u5230\u8D26 ${fmtMoney(r.received, cur, dec)}` }));
      main2.appendChild(money);
      head.appendChild(main2);
      const right = el("div", { cls: "lg-trip-right" });
      if (r.settled) {
        right.appendChild(el("span", { cls: "lg-trip-net-label", text: "\u51C0\u6536\u5165" }));
        right.appendChild(el("span", { cls: "lg-trip-net" + (r.netIncome < 0 ? " is-under" : ""), text: fmtMoney(r.netIncome, cur, dec) }));
        if (Math.abs(r.diff) >= 5e-3) {
          right.appendChild(
            el("span", { cls: "lg-trip-diff " + (r.diff > 0 ? "is-over" : "is-under"), text: (r.diff > 0 ? "\u591A\u62A5 " : "\u5C11\u62A5 ") + fmtMoney(Math.abs(r.diff), cur, dec) })
          );
        }
      } else {
        right.appendChild(el("span", { cls: "lg-trip-net-label", text: "\u5F85\u62A5" }));
        right.appendChild(el("span", { cls: "lg-trip-net is-pending", text: fmtMoney(Math.max(0, r.expected - r.received), cur, dec) }));
      }
      const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "\u6539\u884C\u7A0B / \u6311\u57AB\u4ED8 / \u5173\u8054\u5230\u8D26" }, text: "\u7F16\u8F91" });
      edit.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.openTrip(r.trip);
      });
      right.appendChild(edit);
      head.appendChild(right);
      head.addEventListener("click", () => {
        if (open) this.expanded.delete(r.trip.id);
        else this.expanded.add(r.trip.id);
        this.render();
      });
      card.appendChild(head);
      if (!open) return card;
      const body = el("div", { cls: "lg-trip-body" });
      if (r.legs.length) {
        const legs = el("div", { cls: "lg-trip-legs-view" });
        r.legs.forEach((l) => {
          const row = el("div", { cls: "lg-trip-leg-view" });
          row.appendChild(el("span", { cls: "lg-trip-leg-date", text: `${l.from}${l.to !== l.from ? ` \u2192 ${l.to}` : ""}` }));
          row.appendChild(el("span", { cls: "lg-trip-leg-place", text: l.place || "\u2014" }));
          row.appendChild(el("span", { cls: "lg-trip-leg-days", text: `${l.days} \u5929 \xD7 ${fmtMoney(l.perDay, cur, dec)}` }));
          row.appendChild(el("span", { cls: "lg-trip-leg-allow", text: fmtMoney(l.allowance, cur, dec) }));
          legs.appendChild(row);
        });
        body.appendChild(legs);
      }
      body.appendChild(el("div", { cls: "lg-trip-sec", text: `\u57AB\u4ED8\u7684\u4EA4\u901A\u4F4F\u5BBF\uFF08${r.entries.length} \u7B14\uFF09` }));
      if (!r.entries.length) {
        body.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u8FD8\u6CA1\u6311\u57AB\u4ED8\u7684\u652F\u51FA\u3002\u70B9\u53F3\u4E0A\u89D2\u300C\u7F16\u8F91\u300D\u628A\u9152\u5E97\u3001\u8F66\u7968\u6311\u8FDB\u6765\u3002" }));
      } else {
        const list = el("div", { cls: "lg-trip-entry-list" });
        r.entries.forEach((e) => {
          const row = el("div", { cls: "lg-trip-entry-row", attr: { title: "\u70B9\u5F00\u8FD9\u4E00\u7B14" } });
          row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
          row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "\u672A\u547D\u540D" }));
          row.appendChild(el("span", { cls: "lg-trip-entry-amt", text: fmtMoney(e.amount, cur, dec) }));
          row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
          list.appendChild(row);
        });
        body.appendChild(list);
      }
      body.appendChild(el("div", { cls: "lg-trip-sec", text: "\u5230\u8D26" }));
      if (!r.incomes.length) {
        body.appendChild(el("div", { cls: "lg-field-note is-block", text: "\u94B1\u8FD8\u6CA1\u5230\u3002\u5230\u8D26\u4E4B\u540E\u5728\u300C\u7F16\u8F91\u300D\u91CC\u5173\u8054\u8FDB\u6765\uFF0C\u57AB\u4ED8\u5C31\u4F1A\u6838\u9500\u3002" }));
      } else {
        const list = el("div", { cls: "lg-trip-entry-list" });
        r.incomes.forEach((e) => {
          const row = el("div", { cls: "lg-trip-entry-row is-income", attr: { title: "\u70B9\u5F00\u8FD9\u4E00\u7B14" } });
          row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
          row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "\u51FA\u5DEE\u62A5\u9500" }));
          row.appendChild(el("span", { cls: "lg-trip-entry-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
          row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
          list.appendChild(row);
        });
        body.appendChild(list);
      }
      const foot = el("div", { cls: "lg-trip-foot" });
      foot.appendChild(el("span", { text: `\u57AB\u4ED8 ${fmtMoney(r.cost, cur, dec)} \uFF0B \u8865\u8D34 ${fmtMoney(r.allowance, cur, dec)} \uFF1D \u5E94\u62A5 ${fmtMoney(r.expected, cur, dec)}` }));
      if (r.settled) {
        foot.appendChild(
          el("b", {
            cls: r.netIncome < 0 ? "is-under" : "is-income",
            text: `\u5230\u8D26 ${fmtMoney(r.received, cur, dec)} \u2212 \u57AB\u4ED8 ${fmtMoney(r.cost, cur, dec)} \uFF1D \u51C0\u6536\u5165 ${fmtMoney(r.netIncome, cur, dec)}`
          })
        );
        if (Math.abs(r.diff) >= 5e-3) {
          foot.appendChild(
            el("span", {
              cls: r.diff > 0 ? "is-over" : "is-under",
              text: r.diff > 0 ? `\u6BD4\u5E94\u62A5\u591A ${fmtMoney(r.diff, cur, dec)}` : `\u6BD4\u5E94\u62A5\u5C11 ${fmtMoney(-r.diff, cur, dec)}`
            })
          );
        }
      } else if (r.received > 0) {
        foot.appendChild(el("span", { cls: "is-under", text: `\u8FD8\u5DEE ${fmtMoney(Math.max(0, r.expected - r.received), cur, dec)} \u5230\u8D26\u624D\u6838\u9500` }));
      } else {
        foot.appendChild(el("span", { cls: "lg-trip-muted", text: "\u8FD8\u6CA1\u5230\u8D26\uFF1A\u57AB\u4ED8\u73B0\u5728\u4ECD\u7B97\u4F60\u7684\u652F\u51FA" }));
      }
      body.appendChild(foot);
      card.appendChild(body);
      return card;
    }
  };
  function kpi5(label, value, cls, sub) {
    const card = el("div", { cls: "lg-kpi" });
    card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
    card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
    if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
    return card;
  }

  // src/ui/skipped-modal.ts
  var SkippedRowsModal = class extends Modal {
    constructor(app, rows, total) {
      super(app);
      this.rows = rows;
      this.total = total;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-modal-wide");
      this.titleEl.setText(`\u8DF3\u8FC7\u7684 ${this.total} \u884C`);
      const c = this.contentEl;
      c.appendChild(
        el("div", {
          cls: "lg-field-note",
          text: "\u8FD9\u4E9B\u884C\u6CA1\u80FD\u8BFB\u51FA\u65E5\u671F\u6216\u91D1\u989D\uFF0C\u6240\u4EE5\u6CA1\u6709\u5BFC\u5165\u3002\u5BF9\u7740\u884C\u53F7\u56DE\u539F\u6587\u4EF6\u6539\u4E00\u4E0B\uFF0C\u518D\u5355\u72EC\u5BFC\u4E00\u6B21\u5C31\u884C\u3002"
        })
      );
      const table = el("div", { cls: "lg-skip-table" });
      const head = el("div", { cls: "lg-skip-head" });
      ["\u884C", "\u539F\u56E0", "\u65E5\u671F", "\u91D1\u989D", "\u5907\u6CE8"].forEach((t2) => head.appendChild(el("span", { text: t2 })));
      table.appendChild(head);
      const list = el("div", { cls: "lg-skip-list" });
      this.rows.forEach((r) => {
        const row = el("div", { cls: "lg-skip-row", attr: { title: r.raw } });
        row.appendChild(el("span", { cls: "lg-skip-line", text: String(r.line) }));
        row.appendChild(el("span", { cls: "lg-skip-why", text: r.reason }));
        row.appendChild(el("span", { cls: "lg-skip-cell", text: r.date || "\u2014" }));
        row.appendChild(el("span", { cls: "lg-skip-cell", text: r.amount || "\u2014" }));
        row.appendChild(el("span", { cls: "lg-skip-cell lg-skip-note", text: r.note || "\u2014" }));
        list.appendChild(row);
      });
      table.appendChild(list);
      c.appendChild(table);
      if (this.total > this.rows.length) {
        c.appendChild(el("div", { cls: "lg-field-note", text: `\u53EA\u5217\u4E86\u524D ${this.rows.length} \u884C\uFF0C\u5269\u4E0B\u7684\u540C\u7406\u3002` }));
      }
      const footer = el("div", { cls: "lg-modal-footer" });
      const copy = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "\u590D\u5236\u6E05\u5355" });
      copy.addEventListener("click", () => this.copyAll());
      footer.appendChild(copy);
      footer.appendChild(el("div", { cls: "lg-spacer" }));
      const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "\u77E5\u9053\u4E86" });
      ok.addEventListener("click", () => this.close());
      footer.appendChild(ok);
      c.appendChild(footer);
      window.setTimeout(() => ok.focus(), 30);
    }
    async copyAll() {
      const text = ["\u884C\u53F7	\u539F\u56E0	\u65E5\u671F	\u91D1\u989D	\u5907\u6CE8"].concat(this.rows.map((r) => [r.line, r.reason, r.date, r.amount, r.note].join("	"))).join("\n");
      try {
        await navigator.clipboard.writeText(text);
        new Notice(`\u5DF2\u590D\u5236 ${this.rows.length} \u884C\uFF0C\u53EF\u76F4\u63A5\u7C98\u5230 Excel`);
      } catch {
        new Notice("\u590D\u5236\u5931\u8D25\uFF0C\u53EF\u4EE5\u624B\u52A8\u9009\u4E2D\u8868\u683C\u5185\u5BB9");
      }
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/search.ts
  function scoreText(hay, q) {
    if (!hay) return 0;
    const h = hay.toLowerCase();
    if (h === q) return 100;
    const i = h.indexOf(q);
    if (i === 0) return 84;
    if (i > 0) return 66 - Math.min(12, i);
    let pos = -1;
    let gaps = 0;
    for (const ch of q) {
      const next = h.indexOf(ch, pos + 1);
      if (next < 0) return 0;
      gaps += next - pos - 1;
      pos = next;
    }
    return Math.max(10, 42 - gaps * 3);
  }
  var byDateDesc = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt;
  function searchEntries(data2, query, limit = 40) {
    const q = query.trim().toLowerCase();
    if (!q) {
      return data2.entries.slice().sort(byDateDesc).slice(0, limit).map((entry) => ({ entry, score: 0, field: "note" }));
    }
    const catName = new Map(data2.categories.map((c) => [c.id, c.name]));
    const isAmountQuery = /^[¥￥]?\d+(\.\d+)?$/.test(q);
    const amountQuery = q.replace(/^[¥￥]/, "");
    const isDateQuery = /^\d{4}(-\d{1,2})?(-\d{1,2})?$/.test(q) || /^\d{1,2}\/\d{1,2}$/.test(q);
    const hits = [];
    for (const entry of data2.entries) {
      let best = 0;
      let field = "note";
      const consider = (v, f) => {
        if (v > best) {
          best = v;
          field = f;
        }
      };
      consider(scoreText(entry.note || "", q), "note");
      for (const it of entry.items || []) consider(scoreText(it.note || "", q) - 4, "note");
      consider(scoreText(entry.memo || "", q) - 6, "memo");
      consider(scoreText(entry.badReason || "", q) - 6, "memo");
      consider(scoreText(catName.get(entry.categoryId) || "", q), "category");
      if (isAmountQuery) {
        const plain = String(entry.amount);
        const pretty = fmtMoney(entry.amount, "", data2.settings.decimal);
        if (plain === amountQuery || pretty === amountQuery) consider(112, "amount");
        else if (plain.startsWith(amountQuery)) consider(92, "amount");
      }
      if (isDateQuery) consider(scoreText(entry.date, q), "date");
      if (best > 0) hits.push({ entry, score: best, field });
    }
    hits.sort((a, b) => b.score - a.score || byDateDesc(a.entry, b.entry));
    return hits.slice(0, limit);
  }

  // src/ui/search-modal.ts
  var SearchModal = class extends Modal {
    constructor(app, plugin2) {
      super(app);
      this.plugin = plugin2;
      this.hits = [];
      this.active = 0;
    }
    onOpen() {
      this.modalEl.addClass("lg-modal");
      this.modalEl.addClass("lg-search-modal");
      this.titleEl.setText("\u641C\u7D22\u8D26\u76EE");
      const c = this.contentEl;
      const box = el("div", { cls: "lg-search-box" });
      this.input = el("input", {
        cls: "lg-search-input",
        attr: {
          type: "text",
          spellcheck: "false",
          placeholder: "\u641C\u540D\u79F0\u3001\u5907\u6CE8\u3001\u5206\u7C7B\u3001\u91D1\u989D\uFF0C\u6BD4\u5982\u300C\u5348\u996D\u300D\u300C\u5976\u8336\u300D\u300C28\u300D"
        }
      });
      box.appendChild(this.input);
      c.appendChild(box);
      c.appendChild(
        el("div", { cls: "lg-field-note", text: "\u2191\u2193 \u9009\u62E9 \xB7 \u56DE\u8F66\u8DF3\u5230\u65E5\u5386\u5E76\u9AD8\u4EAE \xB7 Ctrl+\u56DE\u8F66\u76F4\u63A5\u6539 \xB7 Esc \u5173\u95ED" })
      );
      this.listEl = el("div", { cls: "lg-search-list" });
      c.appendChild(this.listEl);
      this.footEl = el("div", { cls: "lg-search-foot" });
      c.appendChild(this.footEl);
      this.input.addEventListener("input", () => this.refresh());
      this.input.addEventListener("keydown", (ev) => this.onKey(ev));
      this.refresh();
      window.setTimeout(() => this.input.focus(), 30);
    }
    refresh() {
      this.hits = searchEntries(this.plugin.store.data, this.input.value, 60);
      this.active = 0;
      this.renderList(this.input.value);
    }
    renderList(query) {
      const data2 = this.plugin.store.data;
      const cur = data2.settings.currency;
      const dec = data2.settings.decimal;
      clear(this.listEl);
      if (!this.hits.length) {
        this.listEl.appendChild(
          el("div", {
            cls: "lg-search-empty",
            text: query.trim() ? "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5F55\uFF0C\u6362\u4E2A\u8BCD\u8BD5\u8BD5" : "\u8D26\u672C\u8FD8\u662F\u7A7A\u7684"
          })
        );
        this.footEl.textContent = "";
        return;
      }
      this.hits.forEach((hit, i) => {
        const e = hit.entry;
        const cat = this.plugin.store.category(e.categoryId);
        const row = el("div", {
          cls: "lg-search-row" + (i === this.active ? " is-active" : ""),
          attr: { "data-idx": i }
        });
        const dateText = e.precision === "month" ? e.date.slice(0, 7) : e.date.slice(5).replace("-", "/");
        row.appendChild(el("span", { cls: "lg-search-date" + (hit.field === "date" ? " is-hit" : ""), text: dateText }));
        if (e.icon) row.appendChild(el("span", { cls: "lg-search-ico", text: e.icon }));
        else row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat?.color || "#9AA0A6" } }));
        const noteEl = el("span", { cls: "lg-search-note" });
        this.appendHighlighted(noteEl, e.note || cat?.name || "\u8BB0\u5F55", query);
        if (e.memo) {
          noteEl.appendChild(el("span", { cls: "lg-search-memo" + (hit.field === "memo" ? " is-hit" : ""), text: " \xB7 " + e.memo }));
        }
        row.appendChild(noteEl);
        row.appendChild(el("span", { cls: "lg-search-cat" + (hit.field === "category" ? " is-hit" : ""), text: cat?.name || "" }));
        row.appendChild(
          el("span", {
            cls: "lg-search-amt" + (hit.field === "amount" ? " is-hit" : "") + (e.kind === "income" ? " is-income" : ""),
            text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, cur, dec)
          })
        );
        const edit = iconBtn(
          "pencil",
          "\u76F4\u63A5\u6539\u8FD9\u6761",
          (ev) => {
            ev.stopPropagation();
            this.pick(i, true);
          },
          "lg-icon-btn lg-search-edit"
        );
        row.appendChild(edit);
        row.addEventListener("click", () => this.pick(i, false));
        this.listEl.appendChild(row);
      });
      this.footEl.textContent = `${this.hits.length} \u6761\u7ED3\u679C`;
    }
    /** 把命中的那几个字标出来，让人一眼看到「为什么这条被搜出来」 */
    appendHighlighted(host, text, query) {
      const needle = query.trim().toLowerCase();
      const idx = needle ? text.toLowerCase().indexOf(needle) : -1;
      if (idx < 0) {
        host.textContent = text;
        return;
      }
      host.appendChild(document.createTextNode(text.slice(0, idx)));
      host.appendChild(el("mark", { text: text.slice(idx, idx + needle.length) }));
      host.appendChild(document.createTextNode(text.slice(idx + needle.length)));
    }
    onKey(ev) {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        this.move(1);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        this.move(-1);
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        this.pick(this.active, ev.ctrlKey || ev.metaKey);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    }
    move(delta) {
      if (!this.hits.length) return;
      const next = Math.min(this.hits.length - 1, Math.max(0, this.active + delta));
      if (next === this.active) return;
      this.active = next;
      const rows = this.listEl.querySelectorAll(".lg-search-row");
      rows.forEach((row, i) => row.classList.toggle("is-active", i === this.active));
      rows[this.active]?.scrollIntoView({ block: "nearest" });
    }
    pick(index, edit) {
      const hit = this.hits[index];
      if (!hit) return;
      const entry = hit.entry;
      this.close();
      if (edit) {
        this.plugin.openEntry({ entry });
        return;
      }
      void this.plugin.revealEntry(entry);
    }
    onClose() {
      clear(this.contentEl);
    }
  };

  // src/csv.ts
  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/).find((l) => l.trim()) || "";
    let inQuotes = false;
    let tabs = 0;
    let commas = 0;
    for (const ch of firstLine) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (!inQuotes) {
        if (ch === "	") tabs++;
        else if (ch === ",") commas++;
      }
    }
    return tabs > commas ? "	" : ",";
  }
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    const s = text.replace(/^\uFEFF/, "");
    const delimiter = detectDelimiter(s);
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQuotes) {
        if (ch === '"') {
          if (s[i + 1] === '"') {
            field += '"';
            i++;
          } else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = "";
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (ch !== "\r") {
        field += ch;
      }
    }
    if (field.length || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim() !== ""));
  }
  function toCSV(rows) {
    const esc = (v) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  }
  var ALIASES = {
    date: ["\u65E5\u671F", "date", "\u65F6\u95F4", "\u4EA4\u6613\u65F6\u95F4", "\u8BB0\u8D26\u65E5\u671F", "\u6D88\u8D39\u65E5\u671F", "day"],
    amount: ["\u91D1\u989D", "amount", "money", "\u4EF7\u683C", "price", "value", "\u82B1\u8D39", "\u6D88\u8D39", "\u652F\u51FA\u91D1\u989D", "\u6536\u5165\u91D1\u989D", "\u6570\u503C", "cost", "sum"],
    kind: ["\u7C7B\u578B", "kind", "type", "\u6536\u652F", "\u6536\u652F\u7C7B\u578B", "\u65B9\u5411", "\u6536/\u652F"],
    category: ["\u5206\u7C7B", "\u7C7B\u522B", "category", "outcome type", "income type", "\u652F\u51FA\u7C7B\u578B", "\u6536\u5165\u7C7B\u578B", "\u6807\u7B7E", "tag", "\u7C7B\u76EE", "\u9879\u76EE\u5206\u7C7B"],
    note: ["\u540D\u79F0", "note", "name", "\u6807\u9898", "\u63CF\u8FF0", "title", "\u8BF4\u660E", "\u9879\u76EE", "item", "\u8BE6\u60C5"],
    // 备注是单独一列。没有名称列时会退回去当名称用（见 previewImport）
    memo: ["\u5907\u6CE8", "memo", "remark", "reminder", "\u8865\u5145\u8BF4\u660E", "\u9644\u6CE8"]
  };
  function findColumn(header, keys) {
    const norm = header.map((h) => h.trim().toLowerCase().replace(/\s+/g, " "));
    for (const key of keys) {
      const idx = norm.indexOf(key.toLowerCase());
      if (idx >= 0) return idx;
    }
    for (const key of keys) {
      const idx = norm.findIndex((h) => h.includes(key.toLowerCase()));
      if (idx >= 0) return idx;
    }
    return -1;
  }
  function normalizeDate(raw) {
    const s = (raw || "").trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (m) return { date: `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`, monthOnly: false };
    m = s.match(/^(\d{4})[-/.年](\d{1,2})月?$/);
    if (m) return { date: `${m[1]}-${pad2(+m[2])}`, monthOnly: true };
    m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (m) return { date: `${m[3]}-${pad2(+m[1])}-${pad2(+m[2])}`, monthOnly: false };
    return null;
  }
  function parseAmountValue(raw) {
    const s0 = String(raw ?? "").trim();
    if (!s0) return null;
    const negative = /^\(.*\)$/.test(s0) || /^[-−]\s*[¥￥$]?/.test(s0) || /[-−]\s*[¥￥$]\s*\d/.test(s0);
    let s = s0.replace(/[^\d.,\-−]/g, "").replace(/−/g, "-");
    if (!s) return null;
    if (/,\d{1,2}$/.test(s) && /\.\d{3}/.test(s)) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
    s = s.replace(/(?!^)-/g, "");
    const n = Number.parseFloat(s);
    if (!Number.isFinite(n)) return null;
    return negative && n > 0 ? -n : n;
  }
  function cleanLabel(raw) {
    const s0 = String(raw ?? "");
    const cut = s0.search(/[(（]/);
    let s = cut > 0 ? s0.slice(0, cut) : s0;
    s = s.replace(/%[0-9A-Fa-f]{2}/g, (m) => {
      try {
        return decodeURIComponent(m);
      } catch {
        return m;
      }
    });
    s = s.replace(/\s+/g, " ").trim();
    return s || s0.trim();
  }
  function relationKind(raw) {
    if (!raw) return null;
    let s = raw;
    if (/%[0-9A-Fa-f]{2}/.test(s)) {
      try {
        s = decodeURIComponent(s);
      } catch {
      }
    }
    const low = s.toLowerCase();
    if (/income[\s_]?type/.test(low)) return "income";
    if (/outcome[\s_]?type/.test(low)) return "expense";
    return null;
  }
  function findRelation(row) {
    for (let i = 0; i < row.length; i++) {
      const k = relationKind(row[i] || "");
      if (k) return k;
    }
    return null;
  }
  function looksLikeKind(values) {
    const sample = values.map((v) => cleanLabel(v)).filter(Boolean).slice(0, 60);
    if (!sample.length) return false;
    const hits = sample.filter(
      (v) => /^(支出|收入|expense|income|out|in|收|支|支出\/收入|transfer)$/i.test(v) || /收入|income|支出|expense/i.test(v)
    ).length;
    return hits / sample.length >= 0.6;
  }
  var CATEGORY_CN = {
    rent: "\u4F4F\u623F",
    housing: "\u4F4F\u623F",
    house: "\u4F4F\u623F",
    travel: "\u65C5\u884C",
    trip: "\u65C5\u884C",
    food: "\u9910\u996E",
    meal: "\u9910\u996E",
    dining: "\u9910\u996E",
    "eat&drink": "\u9910\u996E",
    "food&drink": "\u9910\u996E",
    "eatout": "\u9910\u996E",
    grocery: "\u65E5\u7528",
    groceries: "\u65E5\u7528",
    daily: "\u65E5\u7528",
    electronics: "\u6570\u7801",
    device: "\u6570\u7801",
    digital: "\u6570\u7801",
    shopping: "\u8D2D\u7269",
    clothes: "\u8D2D\u7269",
    clothing: "\u8D2D\u7269",
    "clothes&cosmetics": "\u8D2D\u7269",
    cosmetics: "\u8D2D\u7269",
    beauty: "\u8D2D\u7269",
    transport: "\u4EA4\u901A",
    transportation: "\u4EA4\u901A",
    traffic: "\u4EA4\u901A",
    taxi: "\u4EA4\u901A",
    health: "\u533B\u7597",
    medical: "\u533B\u7597",
    entertainment: "\u5A31\u4E50",
    game: "\u5A31\u4E50",
    movie: "\u5A31\u4E50",
    party: "\u5A31\u4E50",
    gift: "\u4EBA\u60C5",
    present: "\u4EBA\u60C5",
    subscription: "\u8BA2\u9605",
    subscribe: "\u8BA2\u9605",
    study: "\u5B66\u4E60",
    book: "\u5B66\u4E60",
    education: "\u5B66\u4E60",
    phone: "\u901A\u8BAF",
    salary: "\u5DE5\u8D44",
    bonus: "\u5956\u91D1",
    investment: "\u7406\u8D22",
    invest: "\u7406\u8D22",
    other: "\u5176\u4ED6",
    misc: "\u5176\u4ED6"
  };
  function lookupKey(name) {
    return name.trim().toLowerCase().replace(/\s*&\s*/g, "&").replace(/\s+/g, "");
  }
  function localizeCategory(name) {
    const clean = cleanLabel(name);
    if (!clean) return "";
    return CATEGORY_CN[lookupKey(clean)] || clean;
  }
  var EMPTY = {
    rows: [],
    skipped: 0,
    skippedRows: [],
    unknownCategories: [],
    headers: [],
    mapping: {},
    range: null,
    total: 0,
    incomeTotal: 0,
    missing: []
  };
  function repairAmountCell(row, amountCol, headerLen) {
    if (amountCol < 0 || row.length <= headerLen) return row;
    const head = row[amountCol] || "";
    const tail = row[amountCol + 1] || "";
    if (!/^[^\d]*\d{1,3}$/.test(head.trim())) return row;
    if (!/^\d{3}([.,]\d+)?\s*\.?-?$/.test(tail.trim())) return row;
    const merged = row.slice();
    merged[amountCol] = `${head},${tail}`;
    merged.splice(amountCol + 1, 1);
    return merged;
  }
  function previewImport(text, store2) {
    const rows = parseCSV(text);
    if (rows.length < 2) return EMPTY;
    let headerIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 6); i++) {
      if (findColumn(rows[i], ALIASES.date) >= 0 && findColumn(rows[i], ALIASES.amount) >= 0) {
        headerIdx = i;
        break;
      }
    }
    const header = rows[headerIdx];
    const body = rows.slice(headerIdx + 1);
    let dateCol = findColumn(header, ALIASES.date);
    let amountCol = findColumn(header, ALIASES.amount);
    let kindCol = findColumn(header, ALIASES.kind);
    let categoryCol = findColumn(header, ALIASES.category);
    let noteCol = findColumn(header, ALIASES.note);
    let memoCol = findColumn(header, ALIASES.memo);
    if (noteCol < 0 && memoCol >= 0) {
      noteCol = memoCol;
      memoCol = -1;
    }
    if (noteCol >= 0 && memoCol === noteCol) memoCol = -1;
    if (kindCol >= 0 && categoryCol === kindCol) {
      if (looksLikeKind(body.map((r) => r[kindCol] || ""))) categoryCol = -1;
      else kindCol = -1;
    }
    if (categoryCol < 0 && kindCol >= 0 && !looksLikeKind(body.map((r) => r[kindCol] || ""))) {
      categoryCol = kindCol;
      kindCol = -1;
    }
    const mapping = {
      date: dateCol >= 0 ? header[dateCol] : void 0,
      amount: amountCol >= 0 ? header[amountCol] : void 0,
      kind: kindCol >= 0 ? header[kindCol] : void 0,
      category: categoryCol >= 0 ? header[categoryCol] : void 0,
      note: noteCol >= 0 ? header[noteCol] : void 0,
      memo: memoCol >= 0 ? header[memoCol] : void 0
    };
    const missing = [];
    if (dateCol < 0) missing.push("\u65E5\u671F");
    if (amountCol < 0) missing.push("\u91D1\u989D");
    if (missing.length) return { ...EMPTY, headers: header, mapping, missing };
    const data2 = store2.data;
    const catByName = new Map(data2.categories.map((c) => [c.name.trim().toLowerCase(), c]));
    const unknown = /* @__PURE__ */ new Map();
    const parsedRows = [];
    const skippedRows = [];
    let skipped = 0;
    let total = 0;
    let incomeTotal = 0;
    let minDate = "";
    let maxDate = "";
    let incomeVotes = 0;
    let expenseVotes = 0;
    for (const r of body) {
      const rel = findRelation(r);
      if (rel === "income") incomeVotes++;
      else if (rel === "expense") expenseVotes++;
    }
    const fileKind = incomeVotes > expenseVotes ? "income" : expenseVotes > 0 ? "expense" : null;
    const cell = (r, idx) => idx >= 0 ? (r[idx] || "").trim() : "";
    const remember = (r, line, reason) => {
      skipped++;
      if (skippedRows.length >= 300) return;
      skippedRows.push({
        line,
        date: cell(r, dateCol),
        amount: cell(r, amountCol),
        note: cell(r, noteCol),
        reason,
        raw: r.filter((c) => c.trim()).join(" \u2502 ").slice(0, 200)
      });
    };
    for (let i = 0; i < body.length; i++) {
      const r = repairAmountCell(body[i], amountCol, header.length);
      const line = headerIdx + i + 2;
      const parsedDate = normalizeDate(r[dateCol] || "");
      const amount = parseAmountValue(r[amountCol] || "");
      if (!parsedDate || amount === null) {
        const why = !parsedDate && amount === null ? "\u65E5\u671F\u548C\u91D1\u989D\u90FD\u8BFB\u4E0D\u51FA" : !parsedDate ? "\u65E5\u671F\u8BFB\u4E0D\u51FA" : "\u91D1\u989D\u8BFB\u4E0D\u51FA";
        remember(r, line, why);
        continue;
      }
      let kind = fileKind ?? "expense";
      if (kindCol >= 0) {
        const v = cleanLabel(r[kindCol] || "").toLowerCase();
        if (/收入|income|入账|进账/.test(v)) kind = "income";
      }
      const rk = findRelation(r);
      if (rk) kind = rk;
      if (amount < 0) kind = "expense";
      let rawCat = categoryCol >= 0 ? (r[categoryCol] || "").trim() : "";
      if (!cleanLabel(rawCat) && rk) {
        rawCat = r.find((cell2) => relationKind(cell2 || "")) || "";
      }
      const catName = localizeCategory(rawCat);
      const known = catName ? catByName.get(catName.toLowerCase()) : void 0;
      if (catName && (!known || known.kind !== kind)) unknown.set(`${kind}|${catName}`, { name: catName, kind });
      const date = kind === "income" ? monthKeyOf(parsedDate.date) : parsedDate.date;
      parsedRows.push({
        kind,
        amount: Math.abs(amount),
        date,
        categoryName: catName,
        note: noteCol >= 0 ? (r[noteCol] || "").trim() : "",
        memo: memoCol >= 0 ? (r[memoCol] || "").trim() || void 0 : void 0
      });
      if (kind === "expense") total += Math.abs(amount);
      else incomeTotal += Math.abs(amount);
      if (!minDate || date < minDate) minDate = date;
      if (!maxDate || date > maxDate) maxDate = date;
    }
    return {
      rows: parsedRows,
      skipped,
      skippedRows,
      unknownCategories: [...unknown.values()],
      headers: header,
      mapping,
      range: minDate ? [minDate, maxDate] : null,
      total: Math.round(total * 100) / 100,
      incomeTotal: Math.round(incomeTotal * 100) / 100,
      missing
    };
  }
  function exportRows(store2) {
    const fields = store2.data.customFields || [];
    const rows = [["\u65E5\u671F", "\u7C7B\u578B", "\u5206\u7C7B", "\u91D1\u989D", "\u540D\u79F0", "\u5907\u6CE8", ...fields.map((f) => f.name)]];
    const sorted = store2.data.entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt);
    for (const e of sorted) {
      const itemsText = e.items?.length ? `\u660E\u7EC6\uFF1A${e.items.map((it) => `${it.date ? it.date + " " : ""}${it.note || "\u2014"} ${it.amount}`).join("\uFF1B")}` : "";
      rows.push([
        e.date,
        e.kind === "income" ? "\u6536\u5165" : "\u652F\u51FA",
        store2.category(e.categoryId)?.name || "\u672A\u5206\u7C7B",
        e.amount,
        e.note,
        [e.memo, itemsText].filter(Boolean).join(" \xB7 "),
        // 自定义属性按定义顺序各占一列：值没填就留空格，
        // 勾选写成是/否 —— 导出到 Excel 之后还能直接筛
        ...fields.map((f) => {
          const v = e.custom?.[f.id];
          if (v === void 0 || v === "") return "";
          if (typeof v === "boolean") return v ? "\u662F" : "\u5426";
          return v;
        })
      ]);
    }
    return rows;
  }

  // src/ui/settings-tab.ts
  var MAP_LABEL = {
    date: "\u65E5\u671F",
    amount: "\u91D1\u989D",
    kind: "\u7C7B\u578B",
    category: "\u5206\u7C7B",
    note: "\u5907\u6CE8"
  };
  var LedgerSettingTab = class extends PluginSettingTab {
    constructor(app, plugin2) {
      super(app, plugin2);
      this.plugin = plugin2;
      this.timer = null;
    }
    /** 输入框里的改动稍微等一拍再落盘，避免每敲一个字都重绘 */
    debounced(fn) {
      if (this.timer) window.clearTimeout(this.timer);
      this.timer = window.setTimeout(fn, 400);
    }
    hide() {
      if (this.timer) {
        window.clearTimeout(this.timer);
        this.timer = null;
      }
    }
    display() {
      const { containerEl } = this;
      clear(containerEl);
      containerEl.addClass("lg-settings");
      containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "\u6309\u65E5\u8BB0\u5F55\u652F\u51FA\u3001\u6309\u6708\u8BB0\u5F55\u6536\u5165\uFF0C\u81EA\u52A8\u6C47\u603B\u6708/\u5E74\u5F00\u9500\u3002\u6240\u6709\u6570\u636E\u4FDD\u5B58\u5728\u4E0B\u9762\u8FD9\u4E2A Markdown \u6587\u4EF6\u91CC\uFF0C\u53EF\u4EE5\u76F4\u63A5\u5907\u4EFD\u3001\u540C\u6B65\u3001diff\u3002\u5206\u7C7B\u3001\u5355\u4F4D\u8FD9\u7C7B\u4E1C\u897F\u4E5F\u80FD\u5728\u8BB0\u8D26\u5F39\u7A97\u91CC\u5C31\u5730\u6539\uFF0C\u8FD9\u91CC\u53EA\u662F\u6279\u91CF\u7BA1\u7406\u53F0\u3002"
      });
      this.renderDataSection(containerEl);
      this.renderPrefsSection(containerEl);
      this.renderTaxonomySection(containerEl);
      this.renderDataActions(containerEl);
      new Setting(containerEl).setName(t("\u4F7F\u7528\u63D0\u793A")).setHeading();
      const tips = containerEl.createDiv({ cls: "lg-set-tips" });
      [
        "\u6708\u89C6\u56FE\u70B9\u4EFB\u610F\u4E00\u5929\u5373\u53EF\u8BB0\u8D26\uFF0C\u70B9\u5DF2\u6709\u8BB0\u5F55\u53EF\u4EE5\u4FEE\u6539\u6216\u5220\u9664\u3002",
        "\u300C\u4FDD\u5B58\u5E76\u7EE7\u7EED\u300D\u9002\u5408\u4E00\u5468\u96C6\u4E2D\u8865\u8BB0\uFF1A\u65E5\u671F\u6761\u53EF\u4EE5\u76F4\u63A5\u70B9\u672C\u5468\u7684\u67D0\u4E00\u5929\u3002",
        "\u91D1\u989D\u6846\u652F\u6301 12+8 \u8FD9\u79CD\u7B97\u5F0F\uFF0C\u4E0D\u7528\u81EA\u5DF1\u7B97\u3002",
        "\u6536\u5165\u53EA\u9700\u8981\u9009\u6708\u4EFD\uFF0C\u4E0D\u7528\u7CBE\u786E\u5230\u67D0\u4E00\u5929\u3002",
        "\u5206\u7C7B\u662F\u72EC\u7ACB\u5BF9\u8C61\uFF0C\u6539\u540D\u540E\u6240\u6709\u5386\u53F2\u8BB0\u5F55\u81EA\u52A8\u8DDF\u7740\u53D8\uFF08\u76F8\u5F53\u4E8E Notion \u7684 relation\uFF09\u3002",
        "\u300C\u5927\u4EF6\u300D\u644A\u5927\u4EF6\u6709\u4E09\u79CD\u57FA\u51C6\uFF1A\u4E70\u4E86\u5C31\u4E00\u76F4\u7528\u7684\u6309\u5929\uFF0C\u6709\u6253\u5361\u8BB0\u5F55\u7684\u6309\u6D3B\u8DC3\u5929\uFF0C\u4E00\u6B21\u4E70\u591A\u6B21\u7684\u6309\u6B21\u3002",
        "\u4E1C\u897F\u6401\u7F6E\u4E86\u5C31\u53BB\u300C\u5927\u4EF6\u300D\u8BBE\u7F6E\u91CC\u6682\u505C\uFF0C\u5E76\u8865\u4E0A\u90A3\u6BB5\u95F2\u7F6E\u533A\u95F4 \u2014\u2014 \u90A3\u6BB5\u65F6\u95F4\u4E0D\u8FDB\u5206\u6BCD\uFF0C\u5747\u4EF7\u4E0D\u4F1A\u88AB\u7A00\u91CA\u5F97\u865A\u4F4E\u3002",
        "\u5927\u4EF6\u6309\u300C\u6D3B\u8DC3\u5929\u300D\u7B97\u5747\u4EF7\u65F6\uFF0C\u5206\u6BCD\u6765\u81EA\u300C\u8BAD\u7EC3\u65E5\u5FD7\u300D\u63D2\u4EF6\u7684\u6253\u5361\u5929\u6570 \u2014\u2014 \u7EC3\u5F97\u8D8A\u591A\u8D8A\u4FBF\u5B9C\u3002",
        "\u60F3\u770B\u300C\u8FD9\u4E2A\u6708\u82B1\u4E86\u591A\u5C11\u3001\u7EC3\u4E86\u51E0\u5929\u300D\u7684\u90A3\u79CD\u4E00\u5C4F\u603B\u89C8\uFF0C\u88C5\u53E6\u4E00\u4E2A\u63D2\u4EF6\u300C\u751F\u6D3B\u5927\u76D8\u300D\u2014\u2014\u8D26\u672C\u53EA\u8BB0\u8D26\u3002",
        "\u6709\u8BB0\u5F55\u7684\u5206\u7C7B\u4E0D\u80FD\u5220\u9664\uFF0C\u4F46\u53EF\u4EE5\u505C\u7528\uFF0C\u505C\u7528\u540E\u4E0D\u518D\u51FA\u73B0\u5728\u8BB0\u8D26\u5F39\u7A97\u91CC\u3002"
      ].forEach((t2) => tips.createDiv({ cls: "lg-set-tip", text: "\xB7 " + t2 }));
    }
    renderDataSection(containerEl) {
      new Setting(containerEl).setName(t("\u754C\u9762")).setHeading();
      new Setting(containerEl).setName(t("\u754C\u9762\u8BED\u8A00")).setDesc(t("\u754C\u9762\u8BED\u8A00\u3002\u8DDF\u968F Obsidian \u8D70\uFF1B\u82F1\u6587\u76EE\u524D\u53EA\u7FFB\u4E86\u5916\u58F3\u3001\u9996\u9875\u5361\u7247\u548C\u8BB0\u8D26\u8868\u5355\u3002")).addDropdown(
        (dd) => dd.addOption("auto", t("\u8DDF\u968F Obsidian")).addOption("zh", "\u4E2D\u6587").addOption("en", "English").setValue(this.plugin.settings.uiLang || "auto").onChange(async (v) => {
          this.plugin.settings.uiLang = v;
          await this.plugin.savePluginSettings();
          setUiLang(this.plugin.settings.uiLang);
          this.display();
        })
      );
      new Setting(containerEl).setName(t("\u6570\u636E")).setHeading();
      new Setting(containerEl).setName("\u6570\u636E\u6587\u4EF6").setDesc("\u8D26\u672C\u5B58\u653E\u5728 vault \u91CC\u7684\u76F8\u5BF9\u8DEF\u5F84\uFF0C\u5207\u6362\u540E\u4F1A\u8BFB\u53D6\u65B0\u6587\u4EF6\uFF08\u4E0D\u4F1A\u5220\u9664\u65E7\u6587\u4EF6\uFF09\u3002\u6539\u5B8C\u6309\u56DE\u8F66\u6216\u70B9\u522B\u5904\u751F\u6548\u3002").addText((text) => {
        text.setPlaceholder("_data/finance-ledger/\u8D26\u672C.md").setValue(this.plugin.settings.dataPath);
        const commit = async () => {
          const next = text.getValue().trim();
          if (!next || next === this.plugin.settings.dataPath) return;
          await this.plugin.changeDataPath(next);
          new Notice("\u5DF2\u5207\u6362\u6570\u636E\u6587\u4EF6");
        };
        text.inputEl.addEventListener("blur", () => void commit());
        text.inputEl.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            void commit();
          }
        });
      }).addExtraButton(
        (btn) => btn.setIcon("file-text").setTooltip("\u6253\u5F00\u6570\u636E\u6587\u4EF6").onClick(() => {
          this.app.workspace.openLinkText(this.plugin.settings.dataPath, "", false);
        })
      );
      new Setting(containerEl).setName("\u6BCF\u5929\u81EA\u52A8\u5907\u4EFD").setDesc("\u6BCF\u5929\u7B2C\u4E00\u6B21\u5199\u5165\u524D\u7559\u4E00\u4EFD \u8D26\u672C\u5907\u4EFD-*.md\uFF0C\u6700\u591A\u4FDD\u7559 12 \u4EFD\u3002").addToggle(
        (toggle) => toggle.setValue(this.plugin.settings.autoBackup).onChange(async (value) => {
          this.plugin.settings.autoBackup = value;
          await this.plugin.savePluginSettings();
        })
      );
      new Setting(containerEl).setName("\u5907\u4EFD\u653E\u5728\u54EA").setDesc("\u7559\u7A7A\u5C31\u8DDF\u8D26\u672C\u653E\u4E00\u8D77\u3002\u5EFA\u8BAE\u5355\u72EC\u4E00\u4E2A\u6587\u4EF6\u5939\uFF0C\u6570\u636E\u5F52\u6570\u636E\u3001\u5386\u53F2\u5F52\u5386\u53F2\uFF0C\u7FFB\u8D77\u6765\u4E0D\u6253\u67B6\u3002").addText((text) => {
        text.setPlaceholder("_data/_backups/finance-ledger").setValue(this.plugin.settings.backupFolder || "");
        const commit = async () => {
          const next = text.getValue().trim();
          if (next === (this.plugin.settings.backupFolder || "")) return;
          this.plugin.settings.backupFolder = next;
          await this.plugin.savePluginSettings();
        };
        text.inputEl.addEventListener("blur", () => void commit());
        text.inputEl.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            void commit();
          }
        });
      });
      new Setting(containerEl).setName("\u7ACB\u5373\u5907\u4EFD").setDesc("\u624B\u52A8\u751F\u6210\u4E00\u4EFD\u5F53\u524D\u8D26\u672C\u7684\u5FEB\u7167\u3002").addButton(
        (btn) => btn.setButtonText("\u5907\u4EFD").onClick(async () => {
          const path = await this.plugin.store.backup("\u624B\u52A8");
          new Notice(path ? `\u5DF2\u5907\u4EFD\u5230 ${path}` : "\u5907\u4EFD\u5931\u8D25");
        })
      );
    }
    renderPrefsSection(containerEl) {
      const s = this.plugin.store.data.settings;
      new Setting(containerEl).setName(t("\u8BB0\u8D26")).setHeading();
      new Setting(containerEl).setName("\u8D27\u5E01\u7B26\u53F7").setDesc("\u663E\u793A\u5728\u91D1\u989D\u524D\u9762\uFF0C\u6BD4\u5982 \xA5 \u6216 $\u3002").addText(
        (text) => text.setValue(s.currency).onChange((v) => {
          s.currency = v.trim() || "\xA5";
          this.debounced(() => {
            this.plugin.store.notify();
            this.plugin.store.save();
          });
        })
      );
      new Setting(containerEl).setName("\u6BCF\u5468\u4ECE\u54EA\u5929\u5F00\u59CB").setDesc("\u5F71\u54CD\u65E5\u5386\u8868\u5934\u548C\u8BB0\u8D26\u5F39\u7A97\u91CC\u7684\u672C\u5468\u65E5\u671F\u6761\u3002").addDropdown(
        (dd) => dd.addOption("1", "\u5468\u4E00").addOption("0", "\u5468\u65E5").setValue(String(s.weekStart)).onChange((v) => {
          s.weekStart = v === "0" ? 0 : 1;
          this.plugin.store.notify();
          this.plugin.store.save();
        })
      );
      new Setting(containerEl).setName("\u9ED8\u8BA4\u6708\u9884\u7B97").setDesc("0 \u8868\u793A\u4E0D\u8BBE\u9884\u7B97\u3002\u67D0\u4E2A\u6708\u60F3\u5355\u72EC\u8BBE\uFF0C\u53EF\u4EE5\u5728\u6708\u89C6\u56FE\u70B9\u300C\u9884\u7B97\u300D\u6309\u94AE\u3002").addText(
        (text) => text.setValue(s.defaultBudget ? String(s.defaultBudget) : "").onChange((v) => {
          const n = Number.parseFloat(v);
          s.defaultBudget = Number.isFinite(n) && n > 0 ? n : 0;
          this.debounced(() => {
            this.plugin.store.notify();
            this.plugin.store.save();
          });
        })
      );
      new Setting(containerEl).setName("\u51FA\u5DEE\u8865\u8D34 / \u5929").setDesc("\u65B0\u5EFA\u62A5\u9500\u5355\u65F6\u5E26\u51FA\u6765\u7684\u9ED8\u8BA4\u6807\u51C6\uFF0C\u6309\u81EA\u7136\u65E5\u7B97\u3002\u67D0\u4E00\u6BB5\u60F3\u5355\u72EC\u6539\uFF0C\u5728\u5355\u5B50\u91CC\u6539\u5C31\u884C\u3002").addText(
        (text) => text.setValue(String(s.travelPerDay || 180)).onChange((v) => {
          const n = Number.parseFloat(v);
          s.travelPerDay = Number.isFinite(n) && n >= 0 ? n : 180;
          this.debounced(() => {
            this.plugin.store.notify();
            this.plugin.store.save();
          });
        })
      );
      new Setting(containerEl).setName("\u5C0F\u6570\u4F4D").setDesc("\u91D1\u989D\u5C55\u793A\u4FDD\u7559\u51E0\u4F4D\u5C0F\u6570\u3002").addDropdown(
        (dd) => dd.addOption("0", "0 \u4F4D").addOption("1", "1 \u4F4D").addOption("2", "2 \u4F4D").setValue(String(s.decimal)).onChange((v) => {
          s.decimal = Number(v);
          this.plugin.store.notify();
          this.plugin.store.save();
        })
      );
      new Setting(containerEl).setName("\u65E5\u5386\u91CC\u663E\u793A\u6536\u5165").setDesc("\u5173\u95ED\u540E\u6708\u5386\u53EA\u663E\u793A\u652F\u51FA\uFF0C\u6536\u5165\u4ECD\u7136\u8BA1\u5165\u6C47\u603B\u3002").addToggle(
        (t2) => t2.setValue(s.showIncomeInCalendar).onChange((v) => {
          s.showIncomeInCalendar = v;
          this.plugin.store.notify();
          this.plugin.store.save();
        })
      );
      new Setting(containerEl).setName("\u9AD8\u4EAE\u8D85\u65E5\u5747\u7684\u65E5\u671F").setDesc("\u67D0\u5929\u652F\u51FA\u8D85\u8FC7\u300C\u6708\u9884\u7B97 \xF7 \u5F53\u6708\u5929\u6570\u300D\u65F6\uFF0C\u628A\u5F53\u5929\u5408\u8BA1\u6807\u7EA2\u3002").addToggle(
        (t2) => t2.setValue(s.dailyBudgetHint).onChange((v) => {
          s.dailyBudgetHint = v;
          this.plugin.store.notify();
          this.plugin.store.save();
        })
      );
    }
    /**
     * 分类只剩入口，不再是设置项。
     *
     * 名字、颜色、图标、单位、排序、停用、并入、删除全在浮层里 ——
     * 和记账弹窗里那把铅笔是同一个界面，学一次就够。
     */
    renderTaxonomySection(containerEl) {
      new Setting(containerEl).setName(t("\u5206\u7C7B\u4E0E\u5355\u4F4D")).setHeading();
      const link = (name, desc, open) => {
        new Setting(containerEl).setName(name).setDesc(desc).addButton((btn) => btn.setButtonText(t("\u7BA1\u7406")).onClick(open));
      };
      link(
        t("\u652F\u51FA\u5206\u7C7B"),
        t("\u8BB0\u8D26\u65F6\u70B9\u300C\u652F\u51FA\u5206\u7C7B\u300D\u53F3\u8FB9\u7684\u300C\u7BA1\u7406\u300D\uFF0C\u5C31\u80FD\u6539\u540D\u3001\u6362\u8272\u3001\u505C\u7528\uFF1B\u8FD9\u4E00\u9875\u9002\u5408\u6279\u91CF\u6536\u62FE\u548C\u8C03\u6574\u987A\u5E8F\u3002"),
        () => new CategoryManagerModal(this.app, this.plugin, { kind: "expense" }).open()
      );
      link(
        t("\u6536\u5165\u5206\u7C7B"),
        t("\u300C\u8BA1\u5165\u603B\u989D\u300D\u5728\u8FD9\u91CC\u6539 \u2014\u2014 \u52FE\u4E0A\u4E4B\u540E\uFF0C\u8FD9\u7C7B\u6536\u5165\u4F1A\u62FF\u53BB\u62B5\u5F53\u6708\u8D85\u652F\u3002"),
        () => new CategoryManagerModal(this.app, this.plugin, { kind: "income" }).open()
      );
      link(
        t("\u7269\u54C1\u5206\u7C7B"),
        t("\u5355\u4F4D\u51B3\u5B9A\u7269\u54C1\u9875\u600E\u4E48\u6BD4\u4EF7\uFF1A\u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\u3002"),
        () => new CategoryManagerModal(this.app, this.plugin, { goods: true }).open()
      );
    }
    renderCategories(containerEl) {
      const store2 = this.plugin.store;
      new Setting(containerEl).setName("\u6536\u652F\u5206\u7C7B").setHeading();
      containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "\u5206\u7C7B\u51B3\u5B9A\u989C\u8272\u548C\u56FE\u6807\uFF0C\u6539\u540D\u4F1A\u81EA\u52A8\u540C\u6B65\u5230\u6240\u6709\u5386\u53F2\u8BB0\u5F55\u3002\u6536\u5165\u5206\u7C7B\u53EF\u4EE5\u6807\u6210\u300C\u8BA1\u5165\u603B\u989D\u300D\uFF1A\u91CC\u9762\u7684\u94B1\u4F1A\u62FF\u53BB\u62B5\u8D85\u652F\uFF08\u9ED8\u8BA4\u53EA\u6253\u5F00\u4E86\u300C\u517C\u804C\u300D\uFF09\u3002"
      });
      ["expense", "income"].forEach((kind) => {
        const block = el("div", { cls: "lg-set-block" });
        block.appendChild(el("div", { cls: "lg-set-sub", text: kind === "expense" ? "\u652F\u51FA\u5206\u7C7B" : "\u6536\u5165\u5206\u7C7B" }));
        const list = el("div", { cls: "lg-set-list" });
        store2.categoriesOf(kind, true).forEach((cat) => {
          const row = el("div", { cls: "lg-set-row" });
          const ico = el("button", {
            cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
            attr: { type: "button", title: cat.icon ? "\u6362\u56FE\u6807" : "\u7ED9\u8FD9\u4E2A\u5206\u7C7B\u6311\u4E2A\u56FE\u6807" },
            text: cat.icon || "\uFF0B"
          });
          ico.addEventListener("click", (ev) => {
            ev.preventDefault();
            openIconPicker(ico, cat.icon || "", (icon) => {
              store2.updateCategory(cat.id, { icon: icon || void 0 });
              this.display();
            });
          });
          const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "\u989C\u8272" } });
          color.value = cat.color;
          color.addEventListener("change", () => store2.updateCategory(cat.id, { color: color.value }));
          const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text" } });
          name.value = cat.name;
          name.addEventListener("change", () => {
            const v = name.value.trim();
            if (!v) {
              name.value = cat.name;
              return;
            }
            store2.updateCategory(cat.id, { name: v });
          });
          const count = store2.countEntriesOfCategory(cat.id);
          const meta = el("span", { cls: "lg-set-count" + (cat.archived ? " is-archived" : ""), text: cat.archived ? `\u5DF2\u505C\u7528 \xB7 ${count} \u7B14` : `${count} \u7B14` });
          const arch = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: cat.archived ? "\u6062\u590D\u542F\u7528" : "\u505C\u7528" });
          arch.addEventListener("click", () => {
            store2.updateCategory(cat.id, { archived: !cat.archived });
            this.display();
          });
          const del = iconBtn(
            "trash-2",
            "\u5220\u9664\u5206\u7C7B",
            () => {
              if (count > 0) {
                new Notice(`\u300C${cat.name}\u300D\u4E0B\u6709 ${count} \u7B14\u8BB0\u5F55\uFF0C\u4E0D\u80FD\u76F4\u63A5\u5220\u9664\u3002\u5148\u7528\u300C\u8FC1\u79FB\u300D\u628A\u8BB0\u5F55\u632A\u8D70\uFF0C\u6216\u8005\u6539\u4E3A\u505C\u7528\u3002`);
                return;
              }
              new ConfirmModal(this.app, {
                title: "\u5220\u9664\u5206\u7C7B",
                message: `\u786E\u5B9A\u5220\u9664\u300C${cat.name}\u300D\u5417\uFF1F`,
                onConfirm: () => {
                  store2.deleteCategory(cat.id);
                  this.display();
                }
              }).open();
            },
            "lg-icon-btn lg-icon-btn-sm"
          );
          row.appendChild(ico);
          row.appendChild(color);
          row.appendChild(name);
          row.appendChild(meta);
          if (cat.kind === "income") {
            const pool = el("button", {
              cls: "lg-link-btn lg-pool-toggle" + (cat.extra ? " is-on" : ""),
              attr: {
                type: "button",
                title: "\u8FD9\u4E2A\u5206\u7C7B\u7684\u6536\u5165\u7B97\u8FDB\u5E74\u5EA6\u9884\u7B97\u6C60 \u2014\u2014 \u82B1\u8D85\u4E86\u7684\u6708\u4EFD\u80FD\u9760\u5B83\u62B5\u56DE\u6765\u3002\u5DE5\u8D44\u522B\u6253\u5F00"
              },
              text: cat.extra ? "\u8BA1\u5165\u603B\u989D \u2713" : "\u8BA1\u5165\u603B\u989D"
            });
            pool.addEventListener("click", () => {
              store2.updateCategory(cat.id, { extra: !cat.extra });
              this.display();
            });
            row.appendChild(pool);
          }
          if (count > 0) {
            const move = el("button", {
              cls: "lg-link-btn",
              attr: { type: "button", title: "\u628A\u8FD9\u4E2A\u5206\u7C7B\u4E0B\u7684\u8BB0\u5F55\u6574\u6279\u632A\u5230\u53E6\u4E00\u4E2A\u5206\u7C7B" },
              text: "\u8FC1\u79FB"
            });
            move.addEventListener("click", () => {
              new MigrateCategoryModal(this.app, this.plugin, cat, () => this.display()).open();
            });
            row.appendChild(move);
          }
          row.appendChild(arch);
          row.appendChild(del);
          list.appendChild(row);
        });
        block.appendChild(list);
        const addRow = el("div", { cls: "lg-set-row lg-set-add" });
        const newName = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "\u65B0\u5206\u7C7B\u540D\u79F0" } });
        const newColor = el("input", { cls: "lg-set-color", attr: { type: "color" } });
        newColor.value = "#8FA6C0";
        const addBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u6DFB\u52A0\u5206\u7C7B" });
        const commit = () => {
          const v = newName.value.trim();
          if (!v) return;
          store2.addCategory(v, kind, newColor.value);
          this.display();
        };
        addBtn.addEventListener("click", commit);
        newName.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") commit();
        });
        addRow.appendChild(newColor);
        addRow.appendChild(newName);
        addRow.appendChild(addBtn);
        block.appendChild(addRow);
        containerEl.appendChild(block);
      });
    }
    /** 物品分类和收支分类是两套：只给「物品」页归类，不进账本统计 */
    renderGoodsCategories(containerEl) {
      const store2 = this.plugin.store;
      new Setting(containerEl).setName("\u7269\u54C1\u5206\u7C7B").setHeading();
      containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "\u7ED9\u300C\u7269\u54C1\u300D\u9875\u5F52\u7C7B\uFF1A\u5BA0\u7269\u3001\u62A4\u80A4\u3001\u65E5\u7528\u3001\u98DF\u54C1\u2026\u2026 \u548C\u4E0A\u9762\u7684\u6536\u652F\u5206\u7C7B\u4E92\u4E0D\u5F71\u54CD\u3002\u6BCF\u7C7B\u5E26\u4E00\u4E2A\u8BA1\u4EF7\u5355\u4F4D\uFF08\u732B\u7CAE\u6309 g\u3001\u6C34\u4E73\u6309 ml\u3001\u7EB8\u5DFE\u6309\u5305\uFF09\u2014\u2014 \u540C\u7C7B\u540C\u5355\u4F4D\u624D\u6BD4\u5F97\u4E86\uFF0C\u8BB0\u7269\u54C1\u65F6\u5355\u4F4D\u5C31\u9501\u6210\u8FD9\u91CC\u7684\u3002\u6539\u540D\u4F1A\u540C\u6B65\u5230\u5DF2\u6709\u8BB0\u5F55\uFF1B\u5220\u6389\u5206\u7C7B\u65F6\uFF0C\u5B83\u4E0B\u9762\u7684\u7269\u54C1\u4F1A\u53D8\u56DE\u300C\u672A\u5206\u7C7B\u300D\uFF0C\u8BB0\u5F55\u672C\u8EAB\u4E0D\u5220\u3002"
      });
      const block = el("div", { cls: "lg-set-block" });
      block.appendChild(el("div", { cls: "lg-set-sub", text: "\u7269\u54C1\u5206\u7C7B" }));
      const list = el("div", { cls: "lg-set-list" });
      if (!store2.goodsCategoriesOf(true).length) {
        list.appendChild(el("div", { cls: "lg-field-note", text: "\u8FD8\u6CA1\u6709\u5206\u7C7B\u3002\u5728\u4E0B\u9762\u8D77\u4E2A\u540D\u5B57\u5C31\u80FD\u52A0\uFF0C\u6BD4\u5982\u300C\u5BA0\u7269\u300D\u300C\u62A4\u80A4\u300D\u300C\u65E5\u7528\u300D\u3002" }));
      }
      store2.goodsCategoriesOf(true).forEach((cat) => {
        const row = el("div", { cls: "lg-set-row" });
        const ico = el("button", {
          cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
          attr: { type: "button", title: cat.icon ? "\u6362\u56FE\u6807" : "\u7ED9\u8FD9\u4E2A\u5206\u7C7B\u6311\u4E2A\u56FE\u6807" },
          text: cat.icon || "\uFF0B"
        });
        ico.addEventListener("click", (ev) => {
          ev.preventDefault();
          openIconPicker(ico, cat.icon || "", (icon) => {
            store2.updateGoodsCategory(cat.id, { icon: icon || void 0 });
            this.display();
          });
        });
        const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "\u989C\u8272" } });
        color.value = cat.color;
        color.addEventListener("change", () => store2.updateGoodsCategory(cat.id, { color: color.value }));
        const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text" } });
        name.value = cat.name;
        name.addEventListener("change", () => {
          const v = name.value.trim();
          if (!v) {
            name.value = cat.name;
            return;
          }
          store2.updateGoodsCategory(cat.id, { name: v });
        });
        const unit = el("input", {
          cls: "lg-input lg-set-unit",
          attr: { type: "text", placeholder: "\u5355\u4F4D\uFF08g / ml / \u5305\uFF09", autocomplete: "off" }
        });
        unit.value = cat.unit || "";
        unit.addEventListener("change", () => {
          store2.updateGoodsCategory(cat.id, { unit: unit.value.trim() || void 0 });
        });
        const count = store2.countGoodsOfCategory(cat.id);
        const meta = el("span", {
          cls: "lg-set-count" + (cat.archived ? " is-archived" : ""),
          text: cat.archived ? `\u5DF2\u505C\u7528 \xB7 ${count} \u6B21` : `${count} \u6B21`
        });
        const arch = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: cat.archived ? "\u6062\u590D\u542F\u7528" : "\u505C\u7528" });
        arch.addEventListener("click", () => {
          store2.updateGoodsCategory(cat.id, { archived: !cat.archived });
          this.display();
        });
        const del = iconBtn(
          "trash-2",
          "\u5220\u9664\u5206\u7C7B",
          () => {
            new ConfirmModal(this.app, {
              title: "\u5220\u9664\u7269\u54C1\u5206\u7C7B",
              message: count ? `\u786E\u5B9A\u5220\u9664\u300C${cat.name}\u300D\u5417\uFF1F\u5B83\u4E0B\u9762\u7684 ${count} \u6B21\u8BB0\u5F55\u4F1A\u53D8\u56DE\u300C\u672A\u5206\u7C7B\u300D\uFF0C\u8BB0\u5F55\u672C\u8EAB\u4E0D\u4F1A\u5220\u3002` : `\u786E\u5B9A\u5220\u9664\u300C${cat.name}\u300D\u5417\uFF1F`,
              confirmText: "\u5220\u9664",
              onConfirm: () => {
                const n = store2.deleteGoodsCategory(cat.id);
                new Notice(n ? `\u5DF2\u5220\u9664\uFF0C${n} \u6B21\u8BB0\u5F55\u53D8\u56DE\u672A\u5206\u7C7B` : "\u5DF2\u5220\u9664");
                this.display();
              }
            }).open();
          },
          "lg-icon-btn lg-icon-btn-sm"
        );
        row.appendChild(ico);
        row.appendChild(color);
        row.appendChild(name);
        row.appendChild(unit);
        row.appendChild(meta);
        row.appendChild(arch);
        row.appendChild(del);
        list.appendChild(row);
      });
      block.appendChild(list);
      const addRow = el("div", { cls: "lg-set-row lg-set-add" });
      const newName = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "\u65B0\u5206\u7C7B\u540D\u79F0\uFF08\u5BA0\u7269 / \u62A4\u80A4 / \u65E5\u7528\uFF09" } });
      const newUnit = el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "\u5355\u4F4D\uFF08g / ml\uFF09", autocomplete: "off" } });
      const newColor = el("input", { cls: "lg-set-color", attr: { type: "color" } });
      newColor.value = "#8FA6C0";
      const addBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "\u6DFB\u52A0\u5206\u7C7B" });
      const commit = () => {
        const v = newName.value.trim();
        if (!v) return;
        store2.addGoodsCategory(v, newColor.value, void 0, newUnit.value);
        this.display();
      };
      addBtn.addEventListener("click", commit);
      newName.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") commit();
      });
      addRow.appendChild(newColor);
      addRow.appendChild(newName);
      addRow.appendChild(newUnit);
      addRow.appendChild(addBtn);
      block.appendChild(addRow);
      containerEl.appendChild(block);
    }
    renderDataActions(containerEl) {
      const store2 = this.plugin.store;
      new Setting(containerEl).setName(t("\u5BFC\u5165\u4E0E\u5BFC\u51FA")).setHeading();
      new Setting(containerEl).setName("\u4ECE CSV \u5BFC\u5165").setDesc("\u652F\u6301 Notion / Excel \u5BFC\u51FA\u7684 CSV\u3002\u9700\u8981\u300C\u65E5\u671F\u300D\u548C\u300C\u91D1\u989D\u300D\u4E24\u5217\uFF0C\u5176\u4F59\u5217\u4F1A\u81EA\u52A8\u8BC6\u522B\u3002").addButton(
        (btn) => btn.setButtonText("\u9009\u62E9\u6587\u4EF6").onClick(() => {
          const input = document.createElement("input");
          input.type = "file";
          input.accept = ".csv,text/csv,.txt";
          input.className = "lg-file-input";
          document.body.appendChild(input);
          const cleanup2 = () => window.setTimeout(() => input.remove(), 1e3);
          input.addEventListener("change", async () => {
            const file = input.files?.[0];
            if (!file) {
              cleanup2();
              return;
            }
            const text = await file.text();
            cleanup2();
            this.handleImport(text);
          });
          input.addEventListener("cancel", cleanup2);
          input.click();
        })
      ).addButton(
        (btn) => btn.setButtonText("\u7C98\u8D34\u6587\u672C").onClick(() => {
          new CsvPasteModal(this.app, (text) => this.handleImport(text)).open();
        })
      );
      new Setting(containerEl).setName("\u5BFC\u51FA CSV").setDesc("\u5BFC\u51FA\u6210\u8868\u683C\uFF0C\u65B9\u4FBF\u5728 Excel / Numbers \u91CC\u770B\u3002").addButton(
        (btn) => btn.setButtonText("\u5BFC\u51FA").onClick(async () => {
          const path = await this.writeExport(`\u8D26\u672C\u5BFC\u51FA-${fileStamp()}.csv`, toCSV(exportRows(store2)));
          if (path) new Notice(`\u5DF2\u5BFC\u51FA\u5230 ${path}`);
        })
      );
      new Setting(containerEl).setName("\u5BFC\u51FA JSON").setDesc("\u5B8C\u6574\u6570\u636E\u7ED3\u6784\uFF0C\u53EF\u7528\u4E8E\u8FC1\u79FB\u6216\u81EA\u5DF1\u5199\u811A\u672C\u5206\u6790\u3002").addButton(
        (btn) => btn.setButtonText("\u5BFC\u51FA").onClick(async () => {
          const path = await this.writeExport(`\u8D26\u672C\u5BFC\u51FA-${fileStamp()}.json`, JSON.stringify(store2.data, null, 2));
          if (path) new Notice(`\u5DF2\u5BFC\u51FA\u5230 ${path}`);
        })
      );
      const stats = el("div", { cls: "lg-set-stats" });
      const total = store2.data.entries.reduce((s, e) => s + (e.kind === "expense" ? e.amount : 0), 0);
      stats.setText(`\u5F53\u524D\u8D26\u672C\uFF1A${store2.data.entries.length} \u7B14\u8BB0\u5F55 \xB7 \u7D2F\u8BA1\u652F\u51FA ${fmtMoney(total, store2.data.settings.currency)} \xB7 ${store2.data.categories.length} \u4E2A\u5206\u7C7B`);
      containerEl.appendChild(stats);
      new Setting(containerEl).setName("\u6E05\u7A7A\u8D26\u672C").setDesc("\u5220\u9664\u6240\u6709\u8BB0\u5F55\u3001\u5206\u7C7B\u548C\u8D26\u6237\u8BBE\u7F6E\uFF0C\u6062\u590D\u6210\u521D\u59CB\u6A21\u677F\u3002\u64CD\u4F5C\u4E0D\u53EF\u64A4\u9500\uFF0C\u5EFA\u8BAE\u5148\u5907\u4EFD\u3002").addButton(
        (btn) => btn.setButtonText("\u6E05\u7A7A").setWarning().onClick(() => {
          new ConfirmModal(this.app, {
            title: "\u6E05\u7A7A\u8D26\u672C",
            message: "\u6240\u6709\u8BB0\u5F55\u90FD\u4F1A\u88AB\u5220\u9664\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D\u3002\u786E\u5B9A\u8981\u7EE7\u7EED\u5417\uFF1F",
            confirmText: "\u786E\u8BA4\u6E05\u7A7A",
            onConfirm: async () => {
              await store2.backup("\u6E05\u7A7A\u524D");
              store2.replaceAll(createDefaultData());
              new Notice("\u8D26\u672C\u5DF2\u6E05\u7A7A");
              this.display();
            }
          }).open();
        })
      );
    }
    handleImport(text) {
      const store2 = this.plugin.store;
      const preview = previewImport(text, store2);
      if (!preview.rows.length) {
        const hint = preview.headers.length ? `\u8BC6\u522B\u5230\u7684\u8868\u5934\uFF1A${preview.headers.join(" / ")}` : "\u6587\u4EF6\u91CC\u6CA1\u6709\u53EF\u7528\u6570\u636E";
        const miss = preview.missing.length ? `\u7F3A\u5C11\u300C${preview.missing.join("\u3001")}\u300D\u5217\u3002` : "";
        new Notice(`\u6CA1\u6709\u89E3\u6790\u5230\u8BB0\u5F55\u3002${miss}${hint}`, 1e4);
        if (preview.skipped > 0) new SkippedRowsModal(this.app, preview.skippedRows, preview.skipped).open();
        return;
      }
      const cur = store2.data.settings.currency;
      const dec = store2.data.settings.decimal;
      const mapText = Object.entries(preview.mapping).filter(([, v]) => v).map(([k, v]) => `${MAP_LABEL[k] || k}\u2190${v}`).join(" \xB7 ");
      const rangeText = preview.range ? `${preview.range[0].slice(0, 7)} ~ ${preview.range[1].slice(0, 7)}` : "";
      const catNames = [...new Set(preview.rows.map((r) => r.categoryName).filter(Boolean))];
      const sums = [
        preview.total > 0 ? `\u652F\u51FA\u5408\u8BA1 ${fmtMoney(preview.total, cur, dec)}` : "",
        preview.incomeTotal > 0 ? `\u6536\u5165\u5408\u8BA1 ${fmtMoney(preview.incomeTotal, cur, dec)}` : ""
      ].filter(Boolean);
      const pureIncome = preview.incomeTotal > 0 && preview.total === 0;
      const lines = [
        `\u89E3\u6790\u5230 ${preview.rows.length} \u6761\u8BB0\u5F55${rangeText ? `\uFF0C\u65F6\u95F4\u8DE8\u5EA6 ${rangeText}` : ""}${sums.length ? `\uFF0C\u5176\u4E2D${sums.join("\uFF0C")}` : ""}\u3002`,
        pureIncome ? "\u8FD9\u4EFD\u6587\u4EF6\u6574\u4EFD\u6309\u300C\u6536\u5165\u300D\u5BFC\u5165\uFF0C\u65E5\u671F\u53EA\u4FDD\u7559\u5230\u6708\u4EFD\uFF08\u6536\u5165\u4E0D\u8BB0\u5230\u5929\uFF09\u3002" : "",
        `\u5217\u5BF9\u5E94\uFF1A${mapText}`,
        catNames.length ? `\u5206\u7C7B\uFF1A${catNames.slice(0, 10).join("\u3001")}${catNames.length > 10 ? ` \u7B49 ${catNames.length} \u4E2A` : ""}` : "",
        preview.skipped ? `\u6709 ${preview.skipped} \u884C\u8BFB\u4E0D\u51FA\u65E5\u671F\u6216\u91D1\u989D\uFF0C\u4F1A\u88AB\u8DF3\u8FC7\uFF08\u70B9\u5DE6\u4E0B\u300C\u67E5\u770B\u8FD9 ${preview.skipped} \u884C\u300D\u53EF\u4EE5\u9010\u6761\u6838\u5BF9\uFF09\u3002` : "",
        preview.unknownCategories.length ? `\u4F1A\u65B0\u5EFA ${preview.unknownCategories.length} \u4E2A\u5206\u7C7B\uFF1A${preview.unknownCategories.slice(0, 6).map((u) => u.name).join("\u3001")}${preview.unknownCategories.length > 6 ? "\u2026" : ""}` : "",
        "\u8BB0\u5F55\u4F1A\u8FFD\u52A0\u5230\u73B0\u6709\u8D26\u672C\uFF0C\u91CD\u590D\u7684\uFF08\u65E5\u671F+\u91D1\u989D+\u5907\u6CE8\u76F8\u540C\uFF09\u4F1A\u81EA\u52A8\u8DF3\u8FC7\u3002"
      ].filter(Boolean);
      new ConfirmModal(this.app, {
        title: "\u5BFC\u5165\u786E\u8BA4",
        message: lines.join("\n"),
        confirmText: "\u5F00\u59CB\u5BFC\u5165",
        danger: false,
        extraAction: preview.skipped > 0 ? {
          text: `\u67E5\u770B\u8FD9 ${preview.skipped} \u884C`,
          onClick: () => new SkippedRowsModal(this.app, preview.skippedRows, preview.skipped).open()
        } : void 0,
        onConfirm: async () => {
          await store2.backup("\u5BFC\u5165\u524D");
          const created = /* @__PURE__ */ new Map();
          preview.unknownCategories.forEach((u) => {
            const existing = store2.data.categories.find((c) => c.kind === u.kind && c.name === u.name);
            const cat = existing || store2.addCategory(u.name, u.kind);
            created.set(`${u.kind}|${u.name}`, cat.id);
          });
          const seen = new Set(store2.data.entries.map((e) => `${e.date}|${e.amount}|${e.kind}|${e.note}`));
          let dup = 0;
          const entries = [];
          for (const r of preview.rows) {
            const key = `${r.date}|${r.amount}|${r.kind}|${r.note}`;
            if (seen.has(key)) {
              dup++;
              continue;
            }
            seen.add(key);
            const cat = created.get(`${r.kind}|${r.categoryName}`) || store2.data.categories.find((c) => c.kind === r.kind && c.name === r.categoryName)?.id || store2.categoriesOf(r.kind)[0]?.id;
            if (!cat) continue;
            entries.push({ kind: r.kind, amount: r.amount, date: r.date, categoryId: cat, note: r.note, memo: r.memo });
          }
          const n = store2.addMany(entries);
          new Notice(`\u5DF2\u5BFC\u5165 ${n} \u6761\u8BB0\u5F55${dup ? `\uFF0C\u8DF3\u8FC7 ${dup} \u6761\u91CD\u590D` : ""}`);
          this.display();
        }
      }).open();
    }
    async writeExport(name, content) {
      const folder = this.plugin.settings.dataPath.split("/").slice(0, -1).join("/");
      const path = normalizePath(folder ? `${folder}/${name}` : name);
      try {
        const existing = this.app.vault.getAbstractFileByPath(path);
        if (existing instanceof TFile) await this.app.vault.modify(existing, content);
        else await this.app.vault.create(path, content);
        return path;
      } catch (err) {
        console.error(err);
        new Notice("\u5BFC\u51FA\u5931\u8D25");
        return null;
      }
    }
  };

  // test/entry.ts
  function demoSkipped() {
    const raw = [
      [42, "\u65E5\u671F\u8BFB\u4E0D\u51FA", "2025/13/45", "CN\xA51,650.-", "Switch", "Switch \u2502 2025/13/45 \u2502 CN\xA51,650.- \u2502 Entertainment (...)"],
      [87, "\u91D1\u989D\u8BFB\u4E0D\u51FA", "2025/5/29", "\u5F85\u5B9A", "\u8033\u673A", "\u8033\u673A \u2502 2025/5/29 \u2502 \u5F85\u5B9A \u2502 Electronics (...)"],
      [103, "\u65E5\u671F\u548C\u91D1\u989D\u90FD\u8BFB\u4E0D\u51FA", "\u2014", "", "\u642C\u5BB6", "\u642C\u5BB6 \u2502 \u2014 \u2502  \u2502 Rent (...)"],
      [156, "\u91D1\u989D\u8BFB\u4E0D\u51FA", "2026/1/8", "\xA5-", "\u4F53\u68C0", "\u4F53\u68C0 \u2502 2026/1/8 \u2502 \xA5- \u2502 Health (...)"],
      [189, "\u65E5\u671F\u8BFB\u4E0D\u51FA", "2026.2.30", "CN\xA5399.-", "\u952E\u76D8", "\u952E\u76D8 \u2502 2026.2.30 \u2502 CN\xA5399.- \u2502 Electronic (...)"],
      [204, "\u91D1\u989D\u8BFB\u4E0D\u51FA", "2026/3/2", "\u672A\u77E5", "\u5BA0\u7269\u7CAE", "\u5BA0\u7269\u7CAE \u2502 2026/3/2 \u2502 \u672A\u77E5 \u2502 Pet (...)"],
      [233, "\u65E5\u671F\u8BFB\u4E0D\u51FA", "2026/04", "CN\xA588.00", "\u6708\u5361", "\u6708\u5361 \u2502 2026/04 \u2502 CN\xA588.00 \u2502 Subscription (...)"],
      [241, "\u91D1\u989D\u8BFB\u4E0D\u51FA", "2026/4/9", "", "\u7403\u62CD", "\u7403\u62CD \u2502 2026/4/9 \u2502  \u2502 Sports (...)"],
      [268, "\u65E5\u671F\u548C\u91D1\u989D\u90FD\u8BFB\u4E0D\u51FA", "", "", "\u65E7\u8BB0\u5F55", "\u65E7\u8BB0\u5F55 \u2502  \u2502  \u2502 Failure (...)"],
      [295, "\u91D1\u989D\u8BFB\u4E0D\u51FA", "2026/5/30", "CN\xA50.0.0", "\u8BA2\u9605\u7EED\u8D39", "\u8BA2\u9605\u7EED\u8D39 \u2502 2026/5/30 \u2502 CN\xA50.0.0 \u2502 Subscription (...)"]
    ];
    return raw.map(([line, reason, date, amount, note, r]) => ({ line, reason, date, amount, note, raw: r }));
  }
  var data = {
    version: 1,
    settings: {
      currency: "\xA5",
      weekStart: 1,
      defaultBudget: 3e3,
      decimal: 2,
      showIncomeInCalendar: true,
      dailyBudgetHint: true,
      travelPerDay: 180,
      goals: { "2026": "\u5B58\u4E0B 3 \u4E07\n\u628A\u76F8\u673A\u4E70\u4E86\uFF0C\u522B\u518D\u72B9\u8C6B" }
    },
    budgets: {},
    services: [],
    projects: [],
    accounts: [
      { id: "a-boc", name: "\u4E2D\u884C", icon: "\u{1F3E6}", createdAt: 1 },
      { id: "a-alipay", name: "\u652F\u4ED8\u5B9D", icon: "\u{1F499}", createdAt: 2 },
      { id: "a-tmall", name: "\u5929\u732B", icon: "\u{1F6CD}\uFE0F", createdAt: 3 },
      { id: "a-other", name: "\u5176\u4ED6", icon: "\u2728", createdAt: 4 },
      { id: "a-gold-fund", name: "\u9EC4\u91D1\u57FA\u91D1", icon: "\u{1F947}", invest: true, createdAt: 5 },
      { id: "a-alipay-gold", name: "\u652F\u4ED8\u5B9D\u79EF\u5B58", icon: "\u{1FA99}", invest: true, createdAt: 6 },
      { id: "a-jd-gold", name: "\u4EAC\u4E1C\u79EF\u5B58\u91D1", icon: "\u{1F4E6}", invest: true, createdAt: 7 },
      { id: "a-fund", name: "\u57FA\u91D1", icon: "\u{1F4C8}", invest: true, createdAt: 8 }
    ],
    // 储蓄快照：总储蓄一路上涨，但投资那部分一路在亏 —— 就是「这几个月亏惨了」的样子
    savings: [
      {
        id: "sv-06",
        date: "2026-06-18",
        month: "2026-06",
        lines: [
          { accountId: "a-boc", amount: 12e3 },
          { accountId: "a-alipay", amount: 8e3 },
          { accountId: "a-tmall", amount: 500 },
          { accountId: "a-other", amount: 1200 },
          { accountId: "a-gold-fund", amount: 3e3 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1500 },
          { accountId: "a-fund", amount: 4e3 }
        ],
        note: "\u7B2C\u4E00\u6B21\u6284\uFF0C\u624B\u5FD9\u811A\u4E71",
        createdAt: 1,
        updatedAt: 1
      },
      {
        id: "sv-07",
        date: "2026-07-18",
        month: "2026-07",
        lines: [
          { accountId: "a-boc", amount: 13500 },
          { accountId: "a-alipay", amount: 7300 },
          { accountId: "a-tmall", amount: 600 },
          { accountId: "a-other", amount: 1200 },
          { accountId: "a-gold-fund", amount: 3100 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1600 },
          { accountId: "a-fund", amount: 3900 }
        ],
        createdAt: 2,
        updatedAt: 2
      },
      {
        id: "sv-08",
        date: "2026-08-18",
        month: "2026-08",
        lines: [
          { accountId: "a-boc", amount: 14200 },
          { accountId: "a-alipay", amount: 6900 },
          { accountId: "a-tmall", amount: 700 },
          { accountId: "a-other", amount: 1300 },
          { accountId: "a-gold-fund", amount: 2900 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1500 },
          { accountId: "a-fund", amount: 3500 }
        ],
        createdAt: 3,
        updatedAt: 3
      },
      {
        id: "sv-09",
        date: "2026-09-18",
        month: "2026-09",
        lines: [
          { accountId: "a-boc", amount: 15e3 },
          { accountId: "a-alipay", amount: 6100 },
          { accountId: "a-tmall", amount: 800 },
          { accountId: "a-other", amount: 1400 },
          { accountId: "a-gold-fund", amount: 2700 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1400 },
          { accountId: "a-fund", amount: 3e3 }
        ],
        investIn: 500,
        note: "\u53C8\u8865\u4E86 500 \u8FDB\u53BB\uFF0C\u8FD8\u662F\u7EFF\u7684",
        createdAt: 4,
        updatedAt: 4
      },
      {
        id: "sv-10",
        date: "2026-10-18",
        month: "2026-10",
        lines: [
          { accountId: "a-boc", amount: 16200 },
          { accountId: "a-alipay", amount: 6500 },
          { accountId: "a-tmall", amount: 900 },
          { accountId: "a-other", amount: 1500 },
          { accountId: "a-gold-fund", amount: 2600 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1300 },
          { accountId: "a-fund", amount: 2800 }
        ],
        createdAt: 5,
        updatedAt: 5
      },
      {
        id: "sv-11",
        date: "2026-11-01",
        month: "2026-11",
        lines: [
          { accountId: "a-boc", amount: 17800 },
          { accountId: "a-alipay", amount: 7200 },
          { accountId: "a-tmall", amount: 950 },
          { accountId: "a-other", amount: 1600 },
          { accountId: "a-gold-fund", amount: 2500 },
          { accountId: "a-alipay-gold", amount: 2e3 },
          { accountId: "a-jd-gold", amount: 1200 },
          { accountId: "a-fund", amount: 2600 }
        ],
        investIn: 300,
        note: "\u5B9A\u6295 300\uFF0C\u8DCC\u6CA1\u4E86",
        createdAt: 6,
        updatedAt: 6
      }
    ],
    categories: [
      { id: "c-food", name: "\u9910\u996E", kind: "expense", color: "#E8836B", icon: "\u{1F35C}" },
      { id: "c-transport", name: "\u4EA4\u901A", kind: "expense", color: "#5B9BD5", icon: "\u{1F68C}" },
      { id: "c-shopping", name: "\u8D2D\u7269", kind: "expense", color: "#C77DBB", icon: "\u{1F6CD}\uFE0F" },
      { id: "c-daily", name: "\u65E5\u7528", kind: "expense", color: "#E0B44A", icon: "\u{1F9FB}" },
      { id: "c-house", name: "\u4F4F\u623F", kind: "expense", color: "#8E7CC3", icon: "\u{1F3E0}" },
      { id: "c-fun", name: "\u5A31\u4E50", kind: "expense", color: "#4FB3A8", icon: "\u{1F3AE}" },
      { id: "c-health", name: "\u533B\u7597", kind: "expense", color: "#E06C75", icon: "\u{1F48A}" },
      { id: "c-other", name: "\u5176\u4ED6", kind: "expense", color: "#9AA0A6", icon: "\u2728" },
      { id: "c-digital", name: "\u6570\u7801", kind: "expense", color: "#5B9BD5", icon: "\u{1F3A7}" },
      { id: "c-sport", name: "\u8FD0\u52A8", kind: "expense", color: "#52A675", icon: "\u{1F3F8}" },
      { id: "c-grocery", name: "\u98DF\u7269", kind: "expense", color: "#C9A227", icon: "\u{1F96C}" },
      { id: "i-salary", name: "\u5DE5\u8D44", kind: "income", color: "#3FA37A", icon: "\u{1F4B0}" },
      { id: "i-bonus", name: "\u5956\u91D1", kind: "income", color: "#56B98C", icon: "\u{1F3AF}" },
      // 默认「算进池子」的分类：这个分类的收入会补进年度结余池
      { id: "i-parttime", name: "\u517C\u804C", kind: "income", color: "#7AA6C2", icon: "\u{1F9E9}", extra: true },
      { id: "i-gift", name: "\u7EA2\u5305", kind: "income", color: "#D98BA0", icon: "\u{1F9E7}" }
    ],
    entries: [],
    goods: [],
    goodsCategories: [],
    trips: []
  };
  var seed = [
    ["2026-08-01", "c-house", 1800, "\u623F\u79DF", "a-bank"],
    ["2026-08-03", "c-transport", 6, "\u5730\u94C1", "a-alipay"],
    ["2026-08-05", "c-food", 18, "\u5496\u5561", "a-wechat"],
    ["2026-08-08", "c-shopping", 156.4, "\u8D85\u5E02\u91C7\u8D2D", "a-alipay"],
    ["2026-08-11", "c-fun", 45, "\u7535\u5F71\u7968", "a-wechat"],
    ["2026-08-13", "c-food", 14.75, "\u8BDD\u6885", "a-wechat"],
    ["2026-08-14", "c-food", 73.9, "\u51B0\u6DC7\u6DCB", "a-wechat"],
    ["2026-08-17", "c-food", 26, "\u5348\u996D", "a-alipay"],
    ["2026-08-18", "c-daily", 14.81, "\u732B\u7802", "a-alipay"],
    ["2026-08-19", "c-daily", 28.97, "\u536B\u751F\u5DFE", "a-wechat"],
    ["2026-08-20", "c-house", 210, "\u6C34\u7535\u8D39", "a-bank"],
    ["2026-08-22", "c-shopping", 68, "\u4E66\u5E97", "a-wechat"],
    ["2026-08-25", "c-shopping", 18.6, "\u5934\u76D4", "a-alipay"],
    ["2026-08-26", "c-health", 122, "\u4F53\u68C0", "a-bank"],
    ["2026-08-26", "c-food", 14.09, "\u996D", "a-wechat"],
    ["2026-08-28", "c-transport", 23.5, "\u6253\u8F66", "a-wechat"],
    ["2026-07-12", "c-food", 88, "\u805A\u9910", "a-wechat"],
    ["2026-07-20", "c-shopping", 320, "\u978B\u5B50", "a-alipay"],
    ["2026-09-02", "c-food", 32, "\u9EC4\u7116\u9E21", "a-wechat"],
    ["2026-06-18", "c-house", 1800, "\u623F\u79DF", "a-bank"],
    ["2026-11-02", "c-food", 68, "\u4E70\u83DC", "a-wechat"],
    ["2026-11-03", "c-food", 22, "\u5496\u5561", "a-alipay"],
    ["2026-11-05", "c-food", 28, "\u5348\u996D", "a-wechat"],
    ["2026-11-05", "c-transport", 9, "\u5730\u94C1", "a-alipay"],
    ["2026-11-04", "c-fun", 0, "\u65F7\u91CE\u4E4B\u606F", "a-wechat"],
    ["2026-11-06", "c-house", 0, "\u95E8\u5361\u62BC\u91D1", "a-bank"],
    ["2025-12-24", "c-gift", 200, "\u5723\u8BDE\u793C\u7269", "a-wechat"],
    // 早年数据：让「统计」的跨年视图有东西看
    ["2023-03-12", "c-food", 420, "\u706B\u9505", "a-wechat"],
    ["2023-05-20", "c-shopping", 880, "\u7403\u978B", "a-alipay"],
    ["2023-07-08", "c-travel", 3200, "\u53BB\u9752\u5C9B", "a-bank"],
    ["2023-09-15", "c-fun", 268, "\u6F14\u5531\u4F1A", "a-alipay"],
    ["2023-11-11", "c-shopping", 1560, "\u53CC\u5341\u4E00", "a-alipay"],
    ["2024-02-10", "c-gift", 600, "\u8FC7\u5E74\u7EA2\u5305", "a-wechat"],
    ["2024-04-18", "c-study", 799, "\u7F51\u8BFE", "a-alipay"],
    ["2024-06-30", "c-food", 310, "\u70E7\u70E4", "a-wechat"],
    ["2024-08-22", "c-travel", 2600, "\u53BB\u6210\u90FD", "a-bank"],
    ["2024-10-05", "c-fun", 899, "Switch \u6E38\u620F", "a-alipay"],
    ["2024-12-20", "c-house", 1800, "\u623F\u79DF", "a-bank"],
    ["2025-01-15", "c-food", 260, "\u805A\u9910", "a-wechat"],
    ["2025-03-08", "c-shopping", 640, "\u6625\u88C5", "a-alipay"],
    ["2025-06-18", "c-travel", 4100, "\u53BB\u65E5\u672C", "a-bank"],
    ["2025-08-09", "c-health", 380, "\u4F53\u68C0", "a-bank"],
    ["2025-10-01", "c-fun", 520, "\u97F3\u4E50\u8282", "a-alipay"]
  ];
  data.goods = [
    { id: "g-catfood-1", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 180, date: "2026-05-12", icon: "\u{1F96B}", createdAt: 1, updatedAt: 1 },
    { id: "g-catfood-2", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 200, date: "2026-07-20", icon: "\u{1F96B}", createdAt: 2, updatedAt: 2 },
    { id: "g-catfood-3", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 220, date: "2026-09-15", icon: "\u{1F96B}", note: "\u6362\u4E86\u4E2A\u724C\u5B50\uFF0C\u8D35\u4E86", createdAt: 3, updatedAt: 3 },
    { id: "g-lotion-1", name: "\u6C34\u4E73", amount: 120, unit: "ml", price: 260, date: "2026-06-02", icon: "\u{1F9F4}", createdAt: 4, updatedAt: 4 },
    { id: "g-lotion-2", name: "\u6C34\u4E73", amount: 150, unit: "ml", price: 268, date: "2026-09-30", icon: "\u{1F9F4}", note: "\u6362\u5927\u74F6\uFF0C\u6298\u4E0B\u6765\u66F4\u4FBF\u5B9C", createdAt: 5, updatedAt: 5 },
    { id: "g-litter-1", name: "\u732B\u7802", amount: 4, unit: "\u5305", price: 120, date: "2026-08-08", icon: "\u{1FAA3}", createdAt: 6, updatedAt: 6 },
    { id: "g-litter-2", name: "\u732B\u7802", amount: 20, unit: "\u65A4", price: 99, date: "2026-10-05", icon: "\u{1FAA3}", createdAt: 7, updatedAt: 7 },
    { id: "g-tissue-1", name: "\u62BD\u7EB8", amount: 24, unit: "\u5305", price: 59.9, date: "2026-07-01", icon: "\u{1F9FB}", createdAt: 8, updatedAt: 8 },
    { id: "g-tissue-2", name: "\u62BD\u7EB8", amount: 24, unit: "\u5305", price: 49.9, date: "2026-10-02", icon: "\u{1F9FB}", note: "\u8D81\u6D3B\u52A8\u56E4\u4E86\u4E00\u7BB1", createdAt: 9, updatedAt: 9 }
  ];
  data.entries.push({
    id: "e-catfood",
    kind: "expense",
    amount: 220,
    date: "2026-09-15",
    month: "2026-09",
    precision: "day",
    categoryId: "c-daily",
    note: "\u5F17\u5217\u52A0\u7279\u732B\u7CAE",
    createdAt: 2001,
    updatedAt: 2001
  });
  data.entries.push({
    id: "e-lotion",
    kind: "expense",
    amount: 268,
    date: "2026-09-30",
    month: "2026-09",
    precision: "day",
    categoryId: "c-daily",
    note: "\u8299\u4E3D\u82B3\u4E1D\u6C34\u4E73",
    createdAt: 2002,
    updatedAt: 2002
  });
  data.goods.find((g) => g.id === "g-catfood-3").entryId = "e-catfood";
  data.goods.find((g) => g.id === "g-lotion-2").entryId = "e-lotion";
  data.entries.push({
    id: "e-lotion-set",
    kind: "expense",
    amount: 1115.72,
    date: "2024-05-20",
    month: "2024-05",
    precision: "day",
    categoryId: "c-daily",
    note: "\u6B27\u83B1\u96C5\u6C34\u4E73",
    items: [
      { note: "\u590D\u989C\u5988\u5988", amount: 250.91 },
      { note: "\u73BB\u8272\u56E02", amount: 267.69 },
      { note: "\u73BB\u8272\u56E0", amount: 253.34, date: "2024-05-18" },
      { note: "\u80F6\u539F\u6C34", amount: 156.07 },
      { note: "\u9632\u6652", amount: 187.71, date: "2024-05-13" }
    ],
    createdAt: 2003,
    updatedAt: 2003
  });
  data.goods.push(
    { id: "g-set-2", name: "\u73BB\u8272\u56E02", amount: 30, unit: "ml", price: 267.69, date: "2024-05-20", icon: "\u{1F9F4}", categoryId: "gc-skin", entryId: "e-lotion-set", itemIndex: 1, createdAt: 2010, updatedAt: 2010 },
    { id: "g-set-4", name: "\u80F6\u539F\u6C34", amount: 200, unit: "ml", price: 156.07, date: "2024-05-20", icon: "\u{1F9F4}", categoryId: "gc-skin", entryId: "e-lotion-set", itemIndex: 3, createdAt: 2011, updatedAt: 2011 }
  );
  data.goodsCategories = [
    { id: "gc-pet", name: "\u732B\u7CAE", color: "#C08A2E", icon: "\u{1F43E}", unit: "\u65A4" },
    { id: "gc-skin", name: "\u6C34\u4E73", color: "#D98BA0", icon: "\u{1F9F4}", unit: "ml" }
  ];
  for (const g of data.goods) {
    if (g.name === "\u732B\u7CAE") g.categoryId = "gc-pet";
    else if (g.name === "\u6C34\u4E73") g.categoryId = "gc-skin";
  }
  seed.forEach(([date, categoryId, amount, note, accountId], i) => {
    data.entries.push({
      id: `e-${i}`,
      kind: "expense",
      amount,
      date,
      month: date.slice(0, 7),
      precision: "day",
      categoryId: data.categories.some((c) => c.id === categoryId) ? categoryId : "c-other",
      accountId,
      note,
      createdAt: 1e3 + i,
      updatedAt: 1e3 + i
    });
  });
  data.entries.push({
    id: "e-multi",
    kind: "expense",
    amount: 58,
    date: "2026-11-08",
    month: "2026-11",
    precision: "day",
    categoryId: "c-food",
    note: "\u65E9\u996D\u7B49 4 \u9879",
    items: [
      { note: "\u65E9\u996D", amount: 8 },
      { note: "\u5976\u8336", amount: 12, date: "2026-11-06" },
      { note: "\u6C34\u679C", amount: 15 },
      { note: "\u6253\u8F66", amount: 23 }
    ],
    createdAt: 9e3,
    updatedAt: 9e3
  });
  [
    ["2026-08", "i-salary", 12e3, "8\u6708\u5DE5\u8D44"],
    ["2026-08", "i-bonus", 2e3, "\u5B63\u5EA6\u5956\u91D1"],
    ["2026-07", "i-salary", 12e3, "7\u6708\u5DE5\u8D44"],
    ["2026-06", "i-salary", 12e3, "6\u6708\u5DE5\u8D44"],
    ["2026-09", "i-salary", 12e3, "9\u6708\u5DE5\u8D44"],
    ["2026-11", "i-salary", 12e3, "11\u6708\u5DE5\u8D44"],
    ["2025-11", "i-salary", 10500, "11\u6708\u5DE5\u8D44"],
    ["2025-06", "i-salary", 10500, "6\u6708\u5DE5\u8D44"],
    ["2024-11", "i-salary", 9800, "11\u6708\u5DE5\u8D44"],
    ["2024-06", "i-salary", 9800, "6\u6708\u5DE5\u8D44"],
    ["2023-11", "i-salary", 8600, "11\u6708\u5DE5\u8D44"],
    ["2023-06", "i-salary", 8600, "6\u6708\u5DE5\u8D44"]
  ].forEach(([month, categoryId, amount, note], i) => {
    data.entries.push({
      id: `inc-${i}`,
      kind: "income",
      amount: Number(amount),
      date: String(month),
      month: String(month),
      precision: "month",
      categoryId: String(categoryId),
      accountId: "a-bank",
      note: String(note),
      createdAt: 5e3 + i,
      updatedAt: 5e3 + i
    });
  });
  ["e-6", "e-12", "e-4"].forEach((id) => {
    const e = data.entries.find((x) => x.id === id);
    if (e) e.mark = "bad";
  });
  var badReasons = {
    "e-tennis": "\u62A5\u4E86 16 \u6B21\uFF0C\u53EA\u53BB\u4E86 5 \u6B21",
    "e-6": "\u6311\u665A\u4E86\uFF0C\u4E34\u65F6\u4E70\u6EA2\u4EF7\u793C\u76D2",
    "e-12": "\u7ED9\u4E0D\u719F\u7684\u4EB2\u621A\uFF0C\u7EAF\u4EBA\u60C5\u652F\u51FA",
    "e-4": "\u5361\u5E26\u4E70\u56DE\u6765\u73A9\u4E09\u5929\u5C31\u5403\u7070"
  };
  Object.entries(badReasons).forEach(([id, reason]) => {
    const e = data.entries.find((x) => x.id === id);
    if (e) e.badReason = reason;
  });
  ["inc-1"].forEach((id) => {
    const e = data.entries.find((x) => x.id === id);
    if (e) e.mark = "lucky";
  });
  [
    ["2026-07", 1800, "\u5E2E\u4EBA\u505A\u7684\u5C0F\u7A0B\u5E8F"],
    ["2026-09", 900, "\u5468\u672B\u4EE3\u4E24\u8282\u8BFE"]
  ].forEach(([month, amount, note], i) => {
    data.entries.push({
      id: `inc-extra-${i}`,
      kind: "income",
      amount: Number(amount),
      date: String(month),
      month: String(month),
      precision: "month",
      categoryId: "i-parttime",
      note: String(note),
      createdAt: 6e3 + i,
      updatedAt: 6e3 + i
    });
  });
  var subSeed = [
    ["2026-01-20", 888, "year", "88VIP", "c-fun"],
    ["2026-10-08", 25, "month", "\u89C6\u9891\u4F1A\u5458", "c-fun"],
    ["2026-09-01", 18, "month", "\u97F3\u4E50\u4F1A\u5458", "c-fun"],
    ["2026-10-15", 168, "year", "\u57DF\u540D\u7EED\u8D39", "c-digital"],
    // 话费：同名年付记了 4 期，面板上要能看出「已续 4 年」
    ["2022-09-03", 99, "year", "\u8BDD\u8D39", "c-daily"],
    ["2023-09-13", 99, "year", "\u8BDD\u8D39", "c-daily"],
    ["2025-09-06", 89, "year", "\u8BDD\u8D39", "c-daily"],
    ["2026-09-01", 99, "year", "\u8BDD\u8D39", "c-daily"]
  ];
  subSeed.forEach(([date, amount, sub, note, categoryId], i) => {
    data.entries.push({
      id: `sub-${i}`,
      kind: "expense",
      amount,
      date,
      month: date.slice(0, 7),
      precision: "day",
      categoryId,
      accountId: "a-alipay",
      note,
      sub,
      createdAt: 6e3 + i,
      updatedAt: 6e3 + i
    });
  });
  var tempSeed = [
    ["2026-09-12", 320, 260, "\u585E\u5C14\u8FBE\u5361\u5E26", "c-fun", "\u{1F3AE}"],
    ["2026-10-20", 1800, 2e3, "\u76F8\u673A\u955C\u5934", "c-digital", "\u{1F4F7}"],
    ["2026-11-05", 680, null, "\u6F14\u5531\u4F1A\u7968", "c-fun", "\u{1F3AB}"]
  ];
  tempSeed.forEach(([date, amount, resale, note, categoryId, icon], i) => {
    data.entries.push({
      id: `temp-${i}`,
      kind: "expense",
      amount,
      date,
      month: date.slice(0, 7),
      precision: "day",
      categoryId,
      accountId: "a-alipay",
      note,
      icon,
      temp: true,
      ...resale == null ? {} : { resale },
      createdAt: 6500 + i,
      updatedAt: 6500 + i
    });
  });
  data.cards = [
    {
      id: "card-1",
      name: "\u5929\u732B\u8D85\u5E02\u5361",
      icon: "\u{1F6D2}",
      purchasedAt: "2026-10-02",
      amount: 1500,
      bonus: 100,
      expiresAt: "2027-03-31",
      note: "\u5145 1500 \u9001 100",
      createdAt: 1,
      updatedAt: 1
    },
    {
      id: "card-2",
      name: "\u661F\u5DF4\u514B\u5361",
      icon: "\u2615",
      purchasedAt: "2026-06-10",
      amount: 500,
      expiresAt: "2026-12-05",
      createdAt: 2,
      updatedAt: 2
    },
    {
      id: "card-3",
      name: "\u4E2D\u77F3\u5316\u52A0\u6CB9\u5361",
      icon: "\u26FD",
      purchasedAt: "2025-11-20",
      amount: 1e3,
      expiresAt: "2026-10-30",
      createdAt: 3,
      updatedAt: 3
    }
  ];
  [
    ["2026-10-12", 268.5, "card-1", "\u536B\u751F\u7EB8 + \u6D17\u8863\u6DB2", "c-daily", 0],
    ["2026-10-20", 189.9, "card-1", "\u4E24\u7BB1\u725B\u5976", "c-food", 21.6],
    ["2026-11-08", 42, "card-2", "\u62FF\u94C1\u4E24\u676F", "c-fun", 0],
    ["2026-10-26", 300, "card-3", "\u52A0\u6EE1\u4E00\u7BB1", "c-transport", 0]
  ].forEach(([date, amount, cardId, note, categoryId, cardBonus], i) => {
    data.entries.push({
      id: `card-e-${i}`,
      kind: "expense",
      amount,
      date,
      month: date.slice(0, 7),
      precision: "day",
      categoryId,
      accountId: "a-alipay",
      note,
      cardId,
      ...cardBonus ? { cardBonus } : {},
      createdAt: 7e3 + i,
      updatedAt: 7e3 + i
    });
  });
  data.budgets = {
    "2026-01": 5e3,
    "2026-02": 6e3,
    "2026-03": 5e3,
    "2026-05": 7e3,
    "2026-08": 2e3,
    "2026-09": 4e3
  };
  data.budgetSkip = { "2026-09": true, "2026-12": true };
  data.budgetNotes = {
    "2026-08": "\u7F51\u7403\u73ED\u52A0\u4E86\u4E24\u8282\u8BFE\uFF0C\u8FD8\u6362\u4E86\u526F\u7403\u62CD"
  };
  data.entries.push({
    id: "e-old-bad",
    kind: "expense",
    amount: 1280,
    date: "2025-12-19",
    month: "2025-12",
    precision: "day",
    categoryId: "c-shopping",
    accountId: "a-bank",
    note: "\u53BB\u5E74\u7684\u51B2\u52A8\u6D88\u8D39",
    mark: "bad",
    badReason: "\u4E00\u5E74\u53EA\u7A7F\u4E86\u4E00\u6B21",
    createdAt: 1,
    updatedAt: 1
  });
  data.entries.push({
    id: "e-tennis",
    kind: "expense",
    amount: 2560,
    date: "2026-08-05",
    month: "2026-08",
    precision: "day",
    categoryId: "c-fun",
    accountId: "a-bank",
    note: "\u7F51\u7403\u73ED",
    icon: "\u{1F3BE}",
    mark: "bad",
    badReason: "\u62A5\u4E86 16 \u6B21\uFF0C\u53EA\u53BB\u4E86 5 \u6B21",
    createdAt: 2,
    updatedAt: 2,
    spread: { count: 16, freq: "week", from: "2026-08-05", until: "2026-11-18" }
  });
  var withIcon = {
    \u7535\u5F71\u7968: "\u{1F3AC}",
    \u4F53\u68C0: "\u{1F48A}",
    \u623F\u79DF: "\u{1F3E0}",
    "Switch \u6E38\u620F": "\u{1F3AE}",
    \u53BB\u65E5\u672C: "\u2708\uFE0F",
    \u5496\u5561: "\u2615",
    "\u624B\u673A iPhone 14": "\u{1F4F1}",
    \u7FBD\u6BDB\u7403\u62CD: "\u{1F3F8}"
  };
  data.entries.forEach((e) => {
    const ic = withIcon[e.note];
    if (ic) e.icon = ic;
  });
  var withMemo = {
    \u5496\u5561: "\u65E9\u4E0A\u4E00\u676F 12 + \u4E0B\u5348\u4E00\u676F 15",
    \u7535\u5F71\u7968: "\u4E24\u5F20 45\uFF0C\u7206\u7C73\u82B1 28",
    \u5348\u996D: "\u98DF\u5802 18 + \u9178\u5976 6"
  };
  data.entries.forEach((e) => {
    const m = withMemo[e.note];
    if (m) e.memo = m;
  });
  var gear = [
    { date: "2023-06-01", cat: "c-digital", amount: 6499, note: "\u624B\u673A iPhone 14", acc: "a-bank", target: 6 },
    { date: "2024-03-15", cat: "c-digital", amount: 247.43, note: "\u8033\u673A", acc: "a-wechat", target: 1 },
    { date: "2024-11-11", cat: "c-fun", amount: 2099, note: "Switch", acc: "a-alipay", target: 3 },
    { date: "2025-01-20", cat: "c-digital", amount: 1199, note: "\u6295\u5F71\u4EEA", acc: "a-alipay", target: 4 },
    { date: "2023-09-09", cat: "c-house", amount: 1299, note: "\u7A7A\u6C14\u51C0\u5316\u5668", acc: "a-bank", target: 2 },
    { date: "2026-05-01", cat: "c-sport", amount: 899, note: "\u7FBD\u6BDB\u7403\u62CD", acc: "a-wechat", basis: "active", target: 30 },
    { date: "2023-02-02", cat: "c-digital", amount: 3999, note: "\u65E7\u624B\u673A", acc: "a-bank", retiredAt: "2025-03-01" }
  ];
  data.services = gear.map((g, i) => {
    const id = `g-${i}`;
    data.entries.push({
      id,
      kind: "expense",
      amount: g.amount,
      date: g.date,
      month: g.date.slice(0, 7),
      precision: "day",
      categoryId: g.cat,
      accountId: g.acc,
      note: g.note,
      createdAt: 9e3 + i,
      updatedAt: 9e3 + i
    });
    const item = { entryId: id, basis: g.basis || "calendar", periods: [{ from: g.date }], target: g.target, createdAt: 9e3 + i };
    if (g.retiredAt) {
      item.retiredAt = g.retiredAt;
      item.periods[0].to = g.retiredAt;
      item.soldPrice = 800;
    }
    return item;
  });
  var proj = data.services.find((s) => data.entries.find((e) => e.id === s.entryId)?.note === "\u6295\u5F71\u4EEA");
  if (proj) proj.periods = [{ from: "2025-01-20", to: "2026-09-15" }];
  var sw = data.services.find((s) => s.entryId === "g-2");
  if (sw) sw.periods = [{ from: "2024-11-11", to: "2025-08-31" }, { from: "2026-02-01" }];
  data.entries.push({
    id: "e-gym",
    kind: "expense",
    amount: 2400,
    date: "2026-03-01",
    month: "2026-03",
    precision: "day",
    categoryId: "c-sport",
    accountId: "a-bank",
    note: "\u5065\u8EAB\u623F\u5E74\u5361",
    icon: "\u{1F3CB}\uFE0F",
    createdAt: 9200,
    updatedAt: 9200
  });
  data.services.push({ entryId: "e-gym", basis: "active", periods: [{ from: "2026-03-01" }], target: 8, createdAt: 9200 });
  data.services.push({ entryId: "e-tennis", basis: "count", periods: [{ from: "2026-08-05" }], target: 120, createdAt: 9201 });
  data.activities = [
    { id: "a-strength", name: "\u529B\u91CF\u8BAD\u7EC3", kind: "strength", icon: "\u{1F3CB}\uFE0F" },
    { id: "a-dumbbell", name: "\u54D1\u94C3\u8BFE", kind: "strength", icon: "\u{1F4AA}" },
    { id: "a-tread", name: "\u722C\u5761", kind: "cardio", icon: "\u{1F3C3}" },
    { id: "a-swim", name: "\u6E38\u6CF3", kind: "cardio", icon: "\u{1F3CA}" },
    { id: "a-tennis", name: "\u7F51\u7403", kind: "ball", icon: "\u{1F3BE}" },
    { id: "a-badminton", name: "\u7FBD\u6BDB\u7403", kind: "ball", icon: "\u{1F3F8}" }
  ];
  var gymDays = ["2026-08-03", "2026-08-07", "2026-08-11", "2026-08-15", "2026-08-19", "2026-08-24", "2026-08-28", "2026-11-02", "2026-11-05", "2026-11-09"];
  var racketDays = ["2026-08-22", "2026-11-06"];
  var acts = ["a-strength", "a-tread", "a-dumbbell"];
  var mins = [60, 45, 75, 50];
  data.workouts = [];
  gymDays.forEach((d, i) => {
    data.workouts.push({
      id: `wk-${i}`,
      date: d,
      month: d.slice(0, 7),
      activityId: acts[i % 3],
      minutes: mins[i % 4],
      serviceEntryId: "e-gym",
      createdAt: 9300 + i
    });
  });
  racketDays.forEach((d, i) => {
    data.workouts.push({ id: `wr-${i}`, date: d, month: d.slice(0, 7), activityId: "a-badminton", minutes: 90, serviceEntryId: "g-5", createdAt: 9400 + i });
  });
  data.workouts.push({ id: "wf-1", date: "2026-11-03", month: "2026-11", activityId: "a-swim", minutes: 40, createdAt: 9500 });
  data.attributableEntryIds = ["e-gym", "e-tennis", "g-5"];
  var nowD = /* @__PURE__ */ new Date();
  var pad = (n) => String(n).padStart(2, "0");
  var isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  var todayIso = isoOf(nowD);
  var monday = new Date(nowD);
  monday.setDate(nowD.getDate() - (nowD.getDay() + 6) % 7);
  data.habits = [
    { id: "h-water", name: "\u559D\u591F\u6C34", icon: "\u{1F4A7}" },
    { id: "h-sleep", name: "\u65E9\u70B9\u7761", icon: "\u{1F319}" },
    { id: "h-read", name: "\u770B\u4E66", icon: "\u{1F4D6}" }
  ];
  data.habitLogs = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const ids = ["h-water"];
    if (i < 2) ids.push("h-sleep");
    if (i === 1 || i === 3) ids.push("h-read");
    data.habitLogs.push({ date: isoOf(d), habitIds: ids });
  }
  data.daily = [{ date: todayIso, focus: ["\u628A\u5DE5\u4F5C\u53F0\u7684\u9AA8\u67B6\u642D\u51FA\u6765", "\u53BB\u7EC3\u4E00\u6B21"], line: "\u5F00\u59CB\u7ED9\u751F\u6D3B\u505A\u4E00\u5F20\u81EA\u5DF1\u7684\u8868" }];
  var subs = /* @__PURE__ */ new Set();
  var store = {
    data,
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    notify: () => subs.forEach((fn) => fn()),
    duplicateEntry: (id, shift = "same") => {
      const src = data.entries.find((e) => e.id === id);
      if (!src) return void 0;
      const date = shift === "today" ? todayIso : src.date;
      const copy = {
        ...src,
        id: `dup-${data.entries.length}`,
        date,
        month: date.slice(0, 7),
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      data.entries.push(copy);
      store.notify();
      return copy;
    },
    category: (id) => data.categories.find((c) => c.id === id),
    /* 出差单：预览里只需要够用的那几招 */
    tripOfEntry: (entryId) => (data.trips || []).find((t2) => t2.entryIds.includes(entryId) || t2.incomeEntryIds.includes(entryId)),
    addTrip: (input) => {
      const trip = { id: `tp-${(data.trips || []).length + 1}`, entryIds: [], incomeEntryIds: [], createdAt: Date.now(), ...input };
      (data.trips = data.trips || []).push(trip);
      store.notify();
      return trip;
    },
    updateTrip: (id, patch) => {
      const t2 = (data.trips || []).find((x) => x.id === id);
      if (t2) {
        Object.assign(t2, patch);
        store.notify();
      }
      return t2;
    },
    setTripEntries: (id, ids) => {
      const t2 = (data.trips || []).find((x) => x.id === id);
      if (t2) {
        t2.entryIds = ids;
        store.notify();
      }
      return ids.length;
    },
    setTripIncomes: (id, ids) => {
      const t2 = (data.trips || []).find((x) => x.id === id);
      if (t2) {
        t2.incomeEntryIds = ids;
        store.notify();
      }
      return ids.length;
    },
    deleteTrip: (id) => {
      data.trips = (data.trips || []).filter((t2) => t2.id !== id);
      store.notify();
    },
    removeFromTrip: (entryId) => {
      for (const t2 of data.trips || []) {
        t2.entryIds = t2.entryIds.filter((x) => x !== entryId);
        t2.incomeEntryIds = t2.incomeEntryIds.filter((x) => x !== entryId);
      }
      store.notify();
    },
    activeDaysOf: (entryId) => [...new Set((data.workouts || []).filter((w) => w.serviceEntryId === entryId).map((w) => w.date))].sort(),
    account: (id) => data.accounts.find((a) => a.id === id),
    categoriesOf: (kind) => data.categories.filter((c) => c.kind === kind),
    accounts: () => data.accounts,
    budgetOf: (k) => data.budgets[k] ?? data.settings.defaultBudget,
    budgetNoteOf: (k) => data.budgetNotes?.[k] || "",
    setBudgetNote: (k, text) => {
      data.budgetNotes = data.budgetNotes || {};
      if (text.trim()) data.budgetNotes[k] = text.trim();
      else delete data.budgetNotes[k];
    },
    setBudgetsBulk: (rows) => {
      data.budgetNotes = data.budgetNotes || {};
      data.budgetSkip = data.budgetSkip || {};
      for (const r of rows) {
        if (r.amount > 0) data.budgets[r.key] = r.amount;
        else delete data.budgets[r.key];
        if (r.note) data.budgetNotes[r.key] = r.note;
        else delete data.budgetNotes[r.key];
        if (r.skip) data.budgetSkip[r.key] = true;
        else delete data.budgetSkip[r.key];
      }
      store.notify();
    },
    // 记下最后一次提交的内容，probe 用来检查弹窗到底传了什么出去
    upsertEntry: (input) => {
      window.lastEntryInput = JSON.parse(JSON.stringify(input));
      return { id: "e-probe" };
    },
    // 多项录入：整批提交，一条也不许漏
    addEntries: (inputs) => {
      window.lastBatch = JSON.parse(JSON.stringify(inputs));
      return inputs.map((inp, i) => ({ id: `batch-${i}`, ...inp }));
    },
    // 并成一条：记下调用参数，顺手把结果塞回内存数据，好让截图里的列表真的变了
    mergeIntoItems: (ids, patch) => {
      window.lastMerge = { ids, patch: JSON.parse(JSON.stringify(patch)) };
      const picked = data.entries.filter((e) => ids.includes(e.id));
      if (picked.length < 2) return null;
      const items = [];
      for (const e of picked) {
        if (e.items?.length) for (const it of e.items) items.push({ ...it });
        else items.push({ note: e.note, amount: e.amount });
      }
      const total = Math.round(items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
      const keep = picked[0];
      keep.amount = total;
      keep.items = items;
      keep.note = (patch.note || "").trim() || `${items[0].note} \u7B49 ${items.length} \u9879`;
      if (patch.date) {
        keep.date = patch.date;
        keep.month = patch.date.slice(0, 7);
      }
      if (patch.categoryId) keep.categoryId = patch.categoryId;
      const gone = new Set(picked.slice(1).map((e) => e.id));
      data.entries = data.entries.filter((e) => !gone.has(e.id));
      store.notify();
      return keep;
    },
    deleteEntry: () => {
    },
    addCategory: () => ({ id: "c-new", name: "\u65B0\u5206\u7C7B", kind: "expense", color: "#999" }),
    updateCategory: (id, patch) => {
      const c = data.categories.find((x) => x.id === id);
      if (c) Object.assign(c, patch);
    },
    moveEntryToDate: (id, date) => {
      const e = data.entries.find((x) => x.id === id);
      if (!e) return false;
      e.date = date;
      e.month = date.slice(0, 7);
      return true;
    },
    setBudget: () => {
    },
    goal: (y) => data.settings.goals[String(y)] || "",
    setGoal: (y, text) => {
      const k = String(y);
      if (text.trim()) data.settings.goals[k] = text.trim();
      else delete data.settings.goals[k];
    },
    countEntriesOfCategory: (id) => data.entries.filter((e) => e.categoryId === id).length,
    markChanged: () => {
    },
    migrateCategory: () => 0,
    deleteCategory: () => true,
    isService: (id) => data.services.some((s) => s.entryId === id),
    service: (id) => data.services.find((s) => s.entryId === id),
    updateService: (id, patch) => {
      const it = data.services.find((s) => s.entryId === id);
      if (it) Object.assign(it, patch);
    },
    setPeriods: (id, periods) => {
      const it = data.services.find((s) => s.entryId === id);
      if (it) it.periods = periods;
    },
    pauseService: (id, date) => {
      const it = data.services.find((s) => s.entryId === id);
      if (!it) return;
      if (!it.periods.length) {
        const e = data.entries.find((x) => x.id === id);
        it.periods = [{ from: e ? e.date : "2026-01-01" }];
      }
      const last = it.periods[it.periods.length - 1];
      if (last && !last.to) last.to = date || "2026-11-10";
    },
    resumeService: (id, date) => {
      const it = data.services.find((s) => s.entryId === id);
      if (!it) return;
      const last = it.periods[it.periods.length - 1];
      if (last && !last.to) return;
      it.periods.push({ from: date || "2026-11-10" });
    },
    isAttributable: (id) => data.attributableEntryIds.includes(id),
    attributableEntries: () => data.attributableEntryIds.map((id) => data.entries.find((e) => e.id === id)).filter(Boolean).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
    setAttributable: (ids) => {
      data.attributableEntryIds = ids;
      return { added: [], madeService: [], switched: [] };
    },
    dailyOf: (d) => data.daily.find((x) => x.date === d),
    habitLog: (d) => data.habitLogs.find((x) => x.date === d),
    toggleHabit: () => true,
    setFocus: () => {
    },
    setLine: () => {
    },
    activity: (id) => data.activities.find((a) => a.id === id),
    activitiesOf: () => data.activities.filter((a) => !a.archived),
    workoutsOf: (d) => data.workouts.filter((w) => w.date === d),
    countWorkoutsOfActivity: (id) => data.workouts.filter((w) => w.activityId === id).length,
    getEntry: (id) => data.entries.find((e) => e.id === id),
    card: (id) => data.cards.find((c) => c.id === id),
    upsertCard: (input) => {
      if (input.id) {
        const c = data.cards.find((x) => x.id === input.id);
        if (c) Object.assign(c, input);
        store.notify();
        return c;
      }
      const card = { ...input, id: `card-new-${data.cards.length}`, createdAt: Date.now(), updatedAt: Date.now() };
      data.cards.push(card);
      store.notify();
      return card;
    },
    deleteCard: (id) => {
      data.cards = data.cards.filter((c) => c.id !== id);
      for (const e of data.entries) if (e.cardId === id) e.cardId = void 0;
      store.notify();
    },
    /* 储蓄：账户 + 快照 */
    addAccount: (input) => {
      const acc = {
        id: `acc-new-${data.accounts.length}`,
        name: (input.name || "").trim() || "\u65B0\u8D26\u6237",
        icon: input.icon || void 0,
        invest: input.invest ? true : void 0,
        createdAt: Date.now()
      };
      data.accounts.push(acc);
      store.notify();
      return acc;
    },
    updateAccount: (id, patch) => {
      const a = data.accounts.find((x) => x.id === id);
      if (!a) return;
      if (patch.name !== void 0) a.name = String(patch.name).trim() || a.name;
      if (patch.icon !== void 0) a.icon = String(patch.icon).trim() || void 0;
      if (patch.invest !== void 0) a.invest = patch.invest ? true : void 0;
      if (patch.archived !== void 0) a.archived = patch.archived ? true : void 0;
      store.notify();
    },
    deleteAccount: (id) => {
      data.accounts = data.accounts.filter((a) => a.id !== id);
      for (const s of data.savings) s.lines = s.lines.filter((l) => l.accountId !== id);
      store.notify();
    },
    snapshot: (id) => data.savings.find((s) => s.id === id),
    lastSnapshot: (before) => {
      const list = data.savings.slice().sort((a, b) => a.date < b.date ? -1 : 1);
      const pool = before ? list.filter((s) => s.date < before) : list;
      return pool[pool.length - 1];
    },
    upsertSnapshot: (input) => {
      window.lastSnapshotInput = JSON.parse(JSON.stringify(input));
      const patch = {
        date: input.date,
        month: input.date.slice(0, 7),
        lines: input.lines,
        investIn: input.investIn,
        note: input.note || void 0,
        updatedAt: Date.now()
      };
      if (input.id) {
        const s = data.savings.find((x) => x.id === input.id);
        if (s) Object.assign(s, patch);
        store.notify();
        return s;
      }
      const snap = { id: `sv-new-${data.savings.length}`, ...patch, createdAt: Date.now() };
      data.savings.push(snap);
      store.notify();
      return snap;
    },
    deleteSnapshot: (id) => {
      data.savings = data.savings.filter((s) => s.id !== id);
      store.notify();
    },
    goodsById: (id) => data.goods.find((g) => g.id === id),
    goodsOfEntry: (entryId) => data.goods.find((g) => g.entryId === entryId && g.itemIndex === void 0),
    goodsOfEntryItem: (entryId, itemIndex) => data.goods.find((g) => g.entryId === entryId && g.itemIndex === itemIndex),
    goodsOfEntryItems: (entryId) => {
      const map = /* @__PURE__ */ new Map();
      for (const g of data.goods) {
        if (g.entryId === entryId && g.itemIndex !== void 0) map.set(g.itemIndex, g);
      }
      return map;
    },
    lastGoods: (name, unit, before, excludeId) => {
      const pool = data.goods.filter((g) => g.name === name.trim() && g.unit === unit.trim() && g.id !== excludeId).filter((g) => !before || g.date < before).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      return pool[pool.length - 1];
    },
    lastGoodsOfCategory: (categoryId, unit, before, excludeId) => {
      const pool = data.goods.filter((g) => g.categoryId === categoryId && g.unit === unit.trim() && g.id !== excludeId).filter((g) => !before || g.date < before).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
      return pool[pool.length - 1];
    },
    goodsNames: () => {
      const map = /* @__PURE__ */ new Map();
      for (const g of data.goods) {
        const one = map.get(g.name);
        if (!one) map.set(g.name, { name: g.name, unit: g.unit, count: 1, last: g.date });
        else {
          one.count++;
          if (g.date >= one.last) {
            one.unit = g.unit;
            one.last = g.date;
          }
        }
      }
      return [...map.values()].sort((a, b) => a.last < b.last ? 1 : -1);
    },
    upsertGoods: (input) => {
      window.lastGoodsInput = JSON.parse(JSON.stringify(input));
      window.goodsCalls = (window.goodsCalls || []).concat([JSON.parse(JSON.stringify(input))]);
      const existing = input.id ? data.goods.find((x) => x.id === input.id) : void 0;
      const categoryId = input.categoryId === null ? void 0 : input.categoryId !== void 0 ? input.categoryId : existing?.categoryId;
      const category = categoryId ? data.goodsCategories.find((c) => c.id === categoryId) : void 0;
      let unit = String(input.unit || "").trim() || "\u4EFD";
      if (category) {
        if (!category.unit) category.unit = unit;
        else if (!existing || existing.unit === category.unit || existing.categoryId !== category.id) unit = category.unit;
      }
      const entryId = input.entryId === null ? void 0 : input.entryId !== void 0 ? input.entryId : existing?.entryId;
      const linkedEntry = entryId ? data.entries.find((e) => e.id === entryId) : void 0;
      const rawItem = input.itemIndex === null ? void 0 : input.itemIndex !== void 0 ? input.itemIndex : existing?.itemIndex;
      const itemIndex = rawItem !== void 0 && linkedEntry?.items && rawItem >= 0 && rawItem < linkedEntry.items.length ? rawItem : void 0;
      const patch = {
        name: String(input.name || "").trim(),
        amount: Math.round(Number(input.amount) * 1e3) / 1e3,
        unit,
        price: Math.round(Number(input.price) * 100) / 100,
        date: input.date,
        entryId: linkedEntry ? linkedEntry.id : void 0,
        itemIndex,
        categoryId: category?.id,
        note: input.note || void 0,
        updatedAt: Date.now()
      };
      if (patch.entryId) {
        for (const g of data.goods) {
          if (g.id !== existing?.id && g.entryId === patch.entryId && g.itemIndex === patch.itemIndex) {
            g.entryId = void 0;
            g.itemIndex = void 0;
          }
        }
      }
      if (input.id) {
        const g = data.goods.find((x) => x.id === input.id);
        if (g) Object.assign(g, patch);
        store.notify();
        return g;
      }
      const one = { id: `g-new-${data.goods.length}`, ...patch, createdAt: Date.now() };
      data.goods.push(one);
      store.notify();
      return one;
    },
    deleteGoods: (id) => {
      data.goods = data.goods.filter((g) => g.id !== id);
      store.notify();
    },
    goodsCategory: (id) => data.goodsCategories.find((c) => c.id === id),
    goodsCategoriesOf: (includeArchived = false) => data.goodsCategories.filter((c) => includeArchived || !c.archived),
    addGoodsCategory: (name, color = "#8FA6C0", icon = "\u2728", unit = "") => {
      const cat = { id: `gc-new-${data.goodsCategories.length}`, name: name.trim() || "\u65B0\u5206\u7C7B", color, icon };
      if (unit.trim()) cat.unit = unit.trim();
      data.goodsCategories.push(cat);
      store.notify();
      return cat;
    },
    updateGoodsCategory: (id, patch) => {
      const cat = data.goodsCategories.find((c) => c.id === id);
      if (cat) Object.assign(cat, patch);
      store.notify();
    },
    countGoodsOfCategory: (id) => data.goods.filter((g) => g.categoryId === id).length,
    deleteGoodsCategory: (id) => {
      let n = 0;
      for (const g of data.goods) {
        if (g.categoryId === id) {
          g.categoryId = void 0;
          n++;
        }
      }
      data.goodsCategories = data.goodsCategories.filter((c) => c.id !== id);
      store.notify();
      return n;
    },
    updateActivity: () => {
    },
    removeActivity: () => true,
    addActivity: (n) => ({ id: "w-new", name: n, kind: "other" }),
    updateHabit: () => {
    },
    addHabit: () => ({}),
    addServices: () => 0,
    removeService: () => {
    },
    retireService: () => {
    },
    restoreService: () => {
    },
    setMonthMany: (ids, month) => {
      let n = 0;
      for (const e of data.entries) if (ids.includes(e.id)) {
        e.month = month;
        if (e.kind === "income") e.date = month;
        else e.date = month + "-" + e.date.slice(8, 10);
        n++;
      }
      return n;
    },
    updateMany: (ids, patch) => {
      let n = 0;
      for (const e of data.entries) if (ids.includes(e.id)) {
        Object.assign(e, patch);
        n++;
      }
      return n;
    },
    shiftMany: (ids, days) => {
      let n = 0;
      for (const e of data.entries) {
        if (!ids.includes(e.id)) continue;
        const d = new Date(e.date.length === 7 ? e.date + "-01" : e.date);
        d.setDate(d.getDate() + days);
        const next = d.toISOString().slice(0, 10);
        e.date = e.kind === "income" ? next.slice(0, 7) : next;
        e.month = e.date.slice(0, 7);
        n++;
      }
      return n;
    },
    deleteMany: (ids) => {
      const before = data.entries.length;
      data.entries = data.entries.filter((e) => !ids.includes(e.id));
      return before - data.entries.length;
    },
    projectOfEntry: (entryId) => (data.projects || []).find((p) => p.entryIds.includes(entryId)),
    setProjectEntries: (projectId, ids) => {
      const p = (data.projects || []).find((x) => x.id === projectId);
      if (!p) return 0;
      const alive = new Set(data.entries.map((e) => e.id));
      p.entryIds = [...new Set(ids)].filter((id) => alive.has(id));
      for (const other of data.projects || []) {
        if (other.id !== projectId) other.entryIds = other.entryIds.filter((id) => !p.entryIds.includes(id));
      }
      store.notify();
      return p.entryIds.length;
    },
    addProject: (o) => {
      const p = {
        id: `pj-${(data.projects || []).length + 1}`,
        name: o.name || "\u672A\u547D\u540D\u4E8B\u9879",
        entryIds: [],
        refund: o.refund,
        refundDate: o.refundDate,
        note: o.note,
        createdAt: Date.now()
      };
      data.projects = data.projects || [];
      data.projects.push(p);
      store.setProjectEntries(p.id, o.entryIds || []);
      return p;
    },
    updateProject: (id, patch) => {
      const p = (data.projects || []).find((x) => x.id === id);
      if (!p) return void 0;
      p.name = patch.name || p.name;
      p.refund = patch.refund;
      p.refundDate = patch.refundDate;
      p.note = patch.note;
      store.notify();
      return p;
    },
    deleteProject: (id) => {
      data.projects = (data.projects || []).filter((p) => p.id !== id);
      store.notify();
    },
    removeFromProject: (entryId) => {
      for (const p of data.projects || []) p.entryIds = p.entryIds.filter((id) => id !== entryId);
      store.notify();
    }
  };
  var currentView = null;
  var plugin = {
    store,
    // 设置页要用：数据文件路径
    settings: { dataPath: "Life/\u8BB0\u8D26/\u8D26\u672C.md" },
    ui: { month: "2026-08", year: 2026, list: void 0 },
    switchView: async () => {
    },
    activateView: async () => {
    },
    openEntry: (o) => {
      const entry = o?.entry;
      if (entry && entry.kind === "income" && !o.kind) {
        const trip = store.tripOfEntry(entry.id);
        if (trip) return openTrip(trip, entry);
      }
      if (o?.entry || o?.date) new EntryModal({}, plugin, o).open();
    },
    openSearch: () => {
    },
    openProject: (p) => new ProjectModal({}, plugin, p).open(),
    openProjectPicker: (e) => {
      if (!store.projectOfEntry(e.id) && !(data.projects || []).length) {
        new ProjectModal({}, plugin, void 0, e).open();
        return;
      }
      new ProjectPickerModal({}, plugin, e).open();
    },
    openGoods: (o = {}) => {
      if (o.entry && !o.goods && !o.entry.items?.length) {
        const existing = data.goods.find((g) => g.entryId === o.entry.id && g.itemIndex === void 0);
        if (existing) {
          new GoodsModal({}, plugin, { goods: existing }).open();
          return;
        }
      }
      new GoodsModal({}, plugin, o).open();
    },
    revealEntry: async (e) => {
      plugin.ui.month = e.month;
      currentView?.render?.();
      currentView?.focusEntry?.(e.id);
    },
    openSettings: () => {
    }
  };
  var openTrip = (trip, seed2) => new TripModal({}, plugin, trip, seed2).open();
  var openTripDraft = (draft) => new TripModal({}, plugin, void 0, void 0, void 0, draft).open();
  plugin.openTrip = openTrip;
  plugin.openTripDraft = openTripDraft;
  plugin.openTripForEntry = (entry) => {
    const trip = store.tripOfEntry(entry.id);
    if (trip) return openTrip(trip);
    openTrip(void 0, entry);
  };
  var params = new URLSearchParams(location.search);
  function clickCatChip(name) {
    const chips = [...document.querySelectorAll(".lg-cat-chip")];
    const hit = chips.find((c) => (c.querySelector(".lg-cat-name")?.textContent || "").trim() === name);
    hit?.click();
  }
  function fillMultiRows(rows) {
    const addBtn = () => document.querySelector(".lg-multi-foot .lg-link-btn");
    while (document.querySelectorAll(".lg-multi-row").length < rows.length && addBtn()) addBtn().click();
    rows.forEach(([name, amount, date], i) => {
      const n = document.querySelectorAll(".lg-multi-name")[i];
      const a = document.querySelectorAll(".lg-multi-amt")[i];
      const d = document.querySelectorAll(".lg-multi-date")[i];
      if (n) {
        n.value = name;
        n.dispatchEvent(new Event("input"));
      }
      if (a) {
        a.value = amount;
        a.dispatchEvent(new Event("input"));
      }
      if (d && date !== void 0) {
        d.value = date;
        d.dispatchEvent(new Event("input"));
      }
    });
  }
  if (params.get("empty") === "1") data.services = [];
  if (params.get("nosub") === "1") data.entries = data.entries.filter((e) => !e.sub);
  if (params.get("nomark") === "1") data.entries.forEach((e) => delete e.mark);
  if (params.get("nosnap") === "1") data.savings = [];
  if (params.get("nogoods") === "1") data.goods = [];
  if (params.get("projectdata") === "1") {
    data.entries.push(
      { id: "e-tooth-1", kind: "expense", amount: 280, date: "2026-09-08", month: "2026-09", precision: "day", categoryId: "c-health", note: "\u7259\u79D1\u62CD\u7247", createdAt: Date.now(), updatedAt: Date.now() },
      { id: "e-tooth-2", kind: "expense", amount: 860, date: "2026-09-29", month: "2026-09", precision: "day", categoryId: "c-health", note: "\u62D4\u5DE6\u667A\u9F7F", createdAt: Date.now(), updatedAt: Date.now() },
      { id: "e-tooth-3", kind: "expense", amount: 920, date: "2026-10-14", month: "2026-10", precision: "day", categoryId: "c-health", note: "\u62D4\u53F3\u667A\u9F7F", createdAt: Date.now(), updatedAt: Date.now() }
    );
    data.projects = [
      {
        id: "pj-tooth",
        name: "\u62D4\u667A\u9F7F",
        entryIds: ["e-tooth-1", "e-tooth-2", "e-tooth-3"],
        refund: 400,
        refundDate: "2026-11-08",
        note: "\u5355\u4F4D\u8865\u5145\u533B\u7597\u62A5\u4E86\u4E00\u90E8\u5206",
        createdAt: Date.now()
      }
    ];
  }
  if (params.get("negdata") === "1") {
    const last = data.savings[data.savings.length - 1];
    if (last) {
      const inv = last.lines.find((l) => data.accounts.find((a) => a.id === l.accountId)?.invest);
      if (inv) inv.amount = -1200;
    }
  }
  if (params.get("netdata") === "1") {
    data.entries.push(
      {
        id: "e-net-loss",
        kind: "expense",
        amount: 44,
        date: "2026-09-29",
        month: "2026-09",
        precision: "day",
        categoryId: "c-fun",
        note: "\u9EBB\u5C06",
        items: [
          { note: "9.29", amount: 58, date: "2026-09-29" },
          { note: "9.26", amount: -86, date: "2026-09-26" },
          { note: "9.25", amount: 32, date: "2026-09-25" },
          { note: "9.18", amount: 40, date: "2026-09-18" }
        ],
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      {
        id: "e-net-win",
        kind: "income",
        amount: 128,
        date: "2026-09-28",
        month: "2026-09",
        precision: "day",
        categoryId: "i-gift",
        note: "\u9EBB\u5C06\uFF08\u8D62\u4E86\uFF09",
        items: [
          { note: "9.28", amount: 58, date: "2026-09-28" },
          { note: "9.27", amount: -186, date: "2026-09-27" }
        ],
        createdAt: Date.now() - 1e3,
        updatedAt: Date.now() - 1e3
      }
    );
  }
  if (params.get("ended") === "1") {
    const tennis = data.entries.find((e) => e.id === "e-tennis");
    if (tennis?.spread) tennis.spread.until = "2026-11-04";
  }
  var viewName = params.get("view") || "month";
  plugin.ui.month = params.get("month") || "2026-08";
  if (params.get("pool") === "over") {
    data.settings.defaultBudget = 800;
    Object.keys(data.budgets).forEach((k) => data.budgets[k] = Math.round(data.budgets[k] * 0.2));
    data.budgetNotes = { "2026-02": "\u8FC7\u5E74\u6DA8\u4E86\u4E00\u622A", "2026-08": "\u7F51\u7403\u73ED\u52A0\u8BFE + \u6362\u4E86\u7403\u62CD" };
  }
  if (params.get("nobudget") === "1") {
    data.settings.defaultBudget = 0;
    data.budgets = {};
  }
  if (params.get("tripdata") === "1") {
    if (!data.categories.some((c) => c.id === "i-trip")) {
      data.categories.push({ id: "i-trip", name: "\u51FA\u5DEE", kind: "income", color: "#4E9A9A", icon: "\u2708\uFE0F" });
    }
    data.entries.push(
      { id: "e-trip-hotel", kind: "expense", amount: 174.52, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u5317\u4EAC\u9152\u5E97", createdAt: 3001, updatedAt: 3001 },
      { id: "e-trip-train", kind: "expense", amount: 497.74, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u9A6C\u978D\u5C71-\u5317\u4EAC", createdAt: 3002, updatedAt: 3002 },
      { id: "e-trip-taxi", kind: "expense", amount: 33.2, date: "2026-08-30", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u6253\u8F66", createdAt: 3003, updatedAt: 3003 },
      { id: "e-trip-income", kind: "income", amount: 5874, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-trip", note: "\u51FA\u5DEE\u62A5\u9500", createdAt: 3004, updatedAt: 3004 },
      // 11 月这趟还没报回来（要等下个月月底），先标「出差待报销」—— 支出里不先算
      { id: "e-trip2-hotel", kind: "expense", amount: 268, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "\u4E0A\u6D77\u9152\u5E97", pendingReimb: true, createdAt: 3005, updatedAt: 3005 },
      { id: "e-trip2-train", kind: "expense", amount: 420, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "\u4E0A\u6D77-\u9A6C\u978D\u5C71", pendingReimb: true, createdAt: 3006, updatedAt: 3006 }
    );
    data.trips = [
      {
        id: "tp-beijing",
        name: "8 \u6708\u5317\u4EAC\u51FA\u5DEE",
        legs: [{ from: "2026-08-01", to: "2026-08-31", perDay: 180, place: "\u5317\u4EAC" }],
        entryIds: ["e-trip-hotel", "e-trip-train", "e-trip-taxi"],
        incomeEntryIds: ["e-trip-income"],
        note: "\u4F4F\u4E86\u4E00\u4E2A\u6708\uFF0C\u516C\u53F8\u6309\u6708\u62A5",
        createdAt: 1
      },
      {
        id: "tp-shanghai",
        name: "11 \u6708\u4E0A\u6D77\u51FA\u5DEE",
        legs: [
          { from: "2026-11-10", to: "2026-11-13", perDay: 180, place: "\u4E0A\u6D77" },
          { from: "2026-11-18", to: "2026-11-19", perDay: 180, place: "\u676D\u5DDE" }
        ],
        entryIds: ["e-trip2-hotel", "e-trip2-train"],
        incomeEntryIds: [],
        createdAt: 2
      }
    ];
  }
  if (params.get("preset") || params.get("kind")) {
    plugin.ui.list = {
      kind: params.get("kind") || "all",
      cats: [],
      preset: params.get("preset") || "all",
      from: params.get("from") || "",
      to: params.get("to") || "",
      q: params.get("q") || ""
    };
  }
  async function main() {
    const root = document.getElementById("root");
    if (params.get("page") === "settings") {
      const tab = new LedgerSettingTab({}, plugin);
      tab.plugin = plugin;
      try {
        tab.display();
      } catch (err) {
        const pre = document.createElement("pre");
        pre.style.cssText = "color:#c00;white-space:pre-wrap";
        pre.textContent = "SETTINGS THREW: " + err.message + "\n" + err.stack;
        document.body.appendChild(pre);
        throw err;
      }
      root.appendChild(tab.containerEl);
      root.style.height = "auto";
      document.body.style.height = "auto";
      if (params.get("iconset") === "1") {
        window.setTimeout(() => {
          tab.containerEl.querySelector(".lg-set-ico")?.click();
        }, 120);
      }
      return;
    }
    let view;
    if (viewName === "train") view = new TrainView({}, plugin);
    else if (viewName === "year") view = new YearView({}, plugin);
    else if (viewName === "stats") view = new StatsView({}, plugin);
    else if (viewName === "service") view = new ServiceView({}, plugin);
    else if (viewName === "list") view = new ListView({}, plugin);
    else if (viewName === "saving") view = new SavingView({}, plugin);
    else if (viewName === "goods") view = new GoodsView({}, plugin);
    else if (viewName === "trip") view = new TripView({}, plugin);
    else view = new MonthView({}, plugin);
    if (params.get("hover") === "1") {
      const st = document.createElement("style");
      st.textContent = ".lg-svc-actions{opacity:1 !important}";
      document.head.appendChild(st);
    }
    if (params.get("recur") === "card" || params.get("recur") === "sub") view.recurTab = params.get("recur");
    if (viewName === "service" && params.get("filter")) view.filter = params.get("filter");
    if (viewName === "service" && params.get("sort")) view.sort = params.get("sort");
    if (viewName === "trip" && params.get("tripopen") === "1") {
      for (const t2 of data.trips || []) view.expanded?.add(t2.id);
    }
    if (viewName === "trip" && params.get("tripfilter")) view.filter = params.get("tripfilter");
    try {
      await view.onOpen();
    } catch (err) {
      const pre = document.createElement("pre");
      pre.style.cssText = "color:#c00;white-space:pre-wrap;padding:16px;font-size:12px";
      pre.textContent = "VIEW THREW: " + err.message + "\n" + err.stack;
      document.body.appendChild(pre);
      throw err;
    }
    root.appendChild(view.containerEl);
    currentView = view;
    if (params.get("modal") === "new") {
      new EntryModal({}, plugin, {}).open();
      if (params.get("scroll") === "1") {
        window.setTimeout(() => {
          const box = document.querySelector(".modal-content");
          if (box) box.scrollTop = box.scrollHeight;
        }, 200);
      }
    } else if (params.get("modal") === "demo") {
      const demo = (data.entries || []).find((e) => e.kind === "expense");
      if (demo) new EntryModal({}, plugin, { entry: demo }).open();
    }
    window.lgPlugin = plugin;
    window.lgView = view;
    if (viewName === "list" && params.get("selmerge") === "1") {
      setTimeout(() => {
        const v = currentView;
        ["e-20", "e-21", "e-22"].forEach((id) => v.selected.add(id));
        v.paint();
      }, 150);
    }
    if (viewName === "list" && params.get("itemopen") === "1") {
      setTimeout(() => {
        document.querySelector(".lg-lnote-spread.is-items")?.click();
      }, 150);
    }
    if (viewName === "list" && params.get("listprobe") === "1") {
      setTimeout(() => {
        const boxes = () => Array.from(document.querySelectorAll(".lg-filter-range input"));
        const from = boxes()[0];
        const out = { found: !!from };
        if (from) {
          from.focus();
          out.focused0 = document.activeElement === from;
          from.value = "0022-01-01";
          from.dispatchEvent(new Event("change"));
          out.half = {
            sameNode: boxes()[0] === from,
            focused: document.activeElement === from,
            err: from.classList.contains("is-error"),
            rows: document.querySelectorAll(".lg-lrow").length,
            count: document.querySelector(".lg-filter-count")?.textContent
          };
          from.value = "2026-11-01";
          from.dispatchEvent(new Event("change"));
          out.full = {
            sameNode: boxes()[0] === from,
            focused: document.activeElement === from,
            err: from.classList.contains("is-error"),
            rows: document.querySelectorAll(".lg-lrow").length,
            count: document.querySelector(".lg-filter-count")?.textContent,
            dates: [...document.querySelectorAll(".lg-lrow .lg-ldate")].map((n) => n.textContent).slice(0, 3)
          };
          from.value = "0002-11-01";
          from.dispatchEvent(new Event("change"));
          from.blur();
          out.blurred = { value: from.value, err: from.classList.contains("is-error") };
        }
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify(out);
        document.body.appendChild(pre);
      }, 350);
    }
    if (viewName === "month" && params.get("chipclick") === "1") {
      setTimeout(() => {
        const chip = document.querySelector(".lg-chip");
        if (!chip) return;
        const r = chip.getBoundingClientRect();
        const ev = (type) => new PointerEvent(type, { bubbles: true, clientX: r.left + 20, clientY: r.top + 8, button: 0, pointerId: 1, isPrimary: true });
        chip.dispatchEvent(ev("pointerdown"));
        chip.dispatchEvent(ev("pointerup"));
        chip.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + 20, clientY: r.top + 8 }));
        const pre = document.createElement("pre");
        pre.id = "chipclick";
        pre.textContent = "modal=" + !!document.querySelector(".lg-modal-entry");
        document.body.appendChild(pre);
      }, 200);
    }
    if (viewName === "month" && params.get("ctxmenu")) {
      setTimeout(() => {
        const chips = [...document.querySelectorAll(".lg-chip")];
        const chip = chips.find((c) => c.querySelector(".lg-chip-loop")) || chips[0];
        if (!chip) return;
        const r = chip.getBoundingClientRect();
        chip.dispatchEvent(
          new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + 10 })
        );
      }, 300);
    }
    if (viewName === "month" && params.get("dragchip")) {
      setTimeout(() => {
        const chip = document.querySelector(".lg-chip");
        const cells = Array.from(document.querySelectorAll(".lg-cell"));
        const target = cells[Number(params.get("dragchip"))];
        if (!chip || !target) return;
        const rc = chip.getBoundingClientRect();
        const rt = target.getBoundingClientRect();
        const ev = (type, x, y) => new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true });
        const id = chip.getAttribute("data-entry-id");
        const before = data.entries.find((e) => e.id === id)?.date;
        chip.dispatchEvent(ev("pointerdown", rc.left + 20, rc.top + 8));
        document.dispatchEvent(ev("pointermove", rc.left + 26, rc.top + 14));
        document.dispatchEvent(ev("pointermove", rt.left + 40, rt.top + 40));
        if (params.get("dragdrop") === "1") {
          document.dispatchEvent(ev("pointerup", rt.left + 40, rt.top + 40));
          const after = data.entries.find((e) => e.id === id)?.date;
          const pre = document.createElement("pre");
          pre.id = "dragres";
          pre.textContent = `id=${id} ${before} -> ${after} target=${target.dataset.date} ghost=${!!document.querySelector(".lg-chip-ghost")}`;
          document.body.appendChild(pre);
        }
      }, 200);
    }
    if (params.get("modal") === "income-travelplain") {
      new EntryModal({}, plugin, {
        entry: { id: "e-plain-trip", kind: "income", amount: 500, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-trip", note: "\u51FA\u5DEE\u8865\u8D34", createdAt: 1, updatedAt: 1 }
      }).open();
      window.setTimeout(() => {
        const link = document.querySelector(".lg-trip-jump");
        const out = { hasLink: !!link, text: link?.textContent || null };
        link?.click();
        window.setTimeout(() => {
          out.tripTitle = document.querySelector(".lg-modal-trip .modal-title")?.textContent || null;
          out.amount = document.querySelector(".lg-trip-income-add input[type=number]")?.value || null;
          if (params.get("save") === "1") {
            const ok = [...document.querySelectorAll(".lg-modal-trip .lg-btn")].find((b) => (b.textContent || "").trim() === "\u5EFA\u597D");
            ok?.click();
            out.input = window.lastEntryInput;
          }
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 250);
      }, 250);
    }
    if (params.get("modal") === "trip-edit" && params.get("probe") === "editincome") {
      window.setTimeout(() => {
        const row = document.querySelector(".lg-trip-entry-row.is-income");
        const btn = [...row?.querySelectorAll(".lg-link-btn") || []].find((b) => (b.textContent || "").trim() === "\u6539");
        btn?.click();
        window.setTimeout(() => {
          const out = {
            entryModal: !!document.querySelector(".lg-modal-entry"),
            title: document.querySelector(".lg-modal-entry .modal-title")?.textContent || null,
            amount: document.querySelector(".lg-amount-input")?.value || null,
            tripStillOpen: !!document.querySelector(".lg-modal-trip")
          };
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 250);
      }, 300);
    }
    if (params.get("modal") === "income-linked") {
      const inc = data.entries.find((e) => e.id === "e-trip-income");
      plugin.openEntry({ entry: inc });
      window.setTimeout(() => {
        const out = {
          tripTitle: document.querySelector(".lg-modal-trip .modal-title")?.textContent || null,
          entryOpen: !!document.querySelector(".lg-modal-entry"),
          tabTrip: [...document.querySelectorAll(".lg-tab, .lg-seg-btn")].some((b) => (b.textContent || "").trim() === "\u51FA\u5DEE")
        };
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify(out);
        document.body.appendChild(pre);
      }, 250);
    }
    if (params.get("modal") === "trip-cand") {
      const oct = [
        ["2026-10-01", 35.17, "c-daily", "\u7535\u74F6\u8F66\u6321\u98CE+\u96E8\u62AB"],
        ["2026-10-01", 14.93, "c-digital", "\u8033\u673A"],
        ["2026-10-01", 320, "c-transport", "\u9A6C\u978D\u5C71-\u5317\u4EAC\u5357"],
        ["2026-10-02", 23, "c-sport", "\u745C\u4F3D\u57AB+\u6CE1\u6CAB\u8F74"],
        ["2026-10-02", 22.4, "c-daily", "\u732B\u7802+\u732B\u6293\u677F"],
        ["2026-10-02", 15.9, "c-shopping", "\u8033\u73AF"],
        ["2026-10-02", 268, "c-house", "\u5982\u5BB6\u9152\u5E97"],
        ["2026-10-03", 8.56, "c-daily", "\u62D6\u978B"],
        ["2026-10-03", 29, "c-daily", "\u536B\u751F\u5DFE"]
      ];
      oct.forEach(([date, amount, categoryId, note], i) => {
        store.data.entries.push({
          id: `e-oct-${i}`,
          kind: "expense",
          amount,
          date,
          month: date.slice(0, 7),
          precision: "day",
          categoryId,
          note,
          createdAt: 5e3 + i,
          updatedAt: 5e3 + i
        });
      });
      openTrip({
        id: "tp-oct",
        name: "10 \u6708\u5317\u4EAC\u51FA\u5DEE",
        legs: [{ from: "2026-10-01", to: "2026-10-03", perDay: 180, place: "\u5317\u4EAC" }],
        entryIds: [],
        incomeEntryIds: [],
        createdAt: 9
      });
      window.setTimeout(() => {
        const rows = [...document.querySelectorAll(".lg-trip-cand")];
        const out = {
          head: document.querySelector(".lg-trip-cand-head")?.textContent || null,
          count: rows.length,
          cands: rows.map((r) => (r.textContent || "").trim())
        };
        if (params.get("pick") === "1") {
          const btn = [...document.querySelectorAll(".lg-modal-trip .lg-btn")].find(
            (b) => (b.textContent || "").includes("\u4ECE\u8D26\u672C\u91CC\u6311")
          );
          btn?.click();
          window.setTimeout(() => {
            out.groups = [...document.querySelectorAll(".lg-pick-group")].map((n) => (n.textContent || "").trim());
            out.firstRows = [...document.querySelectorAll(".lg-pick-row")].slice(0, 3).map((n) => (n.textContent || "").trim());
            const pre2 = document.createElement("pre");
            pre2.id = "probe";
            pre2.textContent = JSON.stringify(out);
            document.body.appendChild(pre2);
          }, 300);
          return;
        }
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify(out);
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("modal") === "trip") {
      openTrip();
    }
    if (params.get("modal") === "trip-edit" || params.get("modal") === "trip-seed") {
      const t2 = (data.trips || [])[0];
      const seed2 = params.get("modal") === "trip-seed" ? data.entries.find((e) => e.id === params.get("seed")) : void 0;
      openTrip(params.get("modal") === "trip-edit" ? t2 : void 0, seed2);
    }
    if (params.get("modal") === "trip-draft") {
      openTripDraft({
        amount: Number(params.get("amount") || 5874),
        date: params.get("date") || "2026-11-22",
        note: params.get("note") || "",
        categoryId: "i-trip"
      });
    }
    if (params.get("modal") === "income-travel") {
      new EntryModal({}, plugin, { kind: "income", date: "2026-11-22" }).open();
      window.setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "5874";
          amt.dispatchEvent(new Event("input"));
        }
        clickCatChip("\u51FA\u5DEE");
        window.setTimeout(() => {
          const out = {
            tripTitle: document.querySelector(".lg-modal-trip .modal-title")?.textContent || null,
            entryOpen: !!document.querySelector(".lg-modal-entry"),
            amount: document.querySelector(".lg-trip-income-add input[type=number]")?.value || null,
            legs: document.querySelectorAll(".lg-trip-leg").length
          };
          out.summary = document.querySelector(".lg-trip-summary")?.textContent || null;
          if (params.get("save") === "1") {
            const btns = [...document.querySelectorAll(".lg-modal-trip .lg-btn")];
            out.btns = btns.map((b) => (b.textContent || "").trim());
            const ok = btns.find((b) => (b.textContent || "").trim() === "\u5EFA\u597D");
            ok?.click();
            out.closed = !document.querySelector(".lg-modal-trip");
            out.input = window.lastEntryInput;
            const made = store.data.trips.slice(-1)[0];
            out.trip = made ? { name: made.name, legs: made.legs.length, incomes: made.incomeEntryIds } : null;
          }
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 250);
      }, 250);
    }
    if (params.get("modal") === "1") {
      new EntryModal({}, plugin, { date: "2026-08-26" }).open();
    }
    if (params.get("modal") === "entry-datebad") {
      new EntryModal({}, plugin, { date: "2026-11-14" }).open();
      window.setTimeout(() => {
        const d = document.querySelector(".lg-modal-entry input[type=date]");
        d.value = "0002-12-01";
        d.dispatchEvent(new Event("change"));
        const amt = document.querySelector(".lg-amount-input");
        amt.value = "36";
        amt.dispatchEvent(new Event("input"));
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
      }, 280);
    }
    if (params.get("modal") === "entry-pending") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      window.setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        amt.value = "688";
        amt.dispatchEvent(new Event("input"));
        const note = document.querySelector(".lg-modal-entry input[placeholder^='\u540D\u79F0']");
        if (note) {
          note.value = "\u4E0A\u6D77\u9152\u5E97";
          note.dispatchEvent(new Event("input"));
        }
        const chip = [...document.querySelectorAll(".lg-check-chip")].find(
          (c) => (c.textContent || "").includes("\u51FA\u5DEE\u5F85\u62A5\u9500")
        );
        chip?.querySelector("input[type=checkbox]")?.click();
        window.setTimeout(() => {
          document.querySelector(".lg-modal-footer .lg-btn-primary")?.click();
          window.setTimeout(() => {
            const out = {
              chipOn: !!chip?.classList.contains("is-on"),
              input: window.lastEntryInput
            };
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify(out);
            document.body.appendChild(pre);
          }, 200);
        }, 120);
      }, 260);
    }
    if (params.get("modal") === "entry-income") {
      new EntryModal({}, plugin, { kind: "income" }).open();
    }
    if (params.get("modal") === "entry-income-multi") {
      new EntryModal({}, plugin, { kind: "income" }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          document.querySelector(".lg-multi-foot .lg-link-btn")?.click();
          const names = document.querySelectorAll(".lg-multi-name");
          const amts = document.querySelectorAll(".lg-multi-amt");
          const fill = (i, n, v) => {
            if (!names[i] || !amts[i]) return;
            names[i].value = n;
            names[i].dispatchEvent(new Event("input"));
            amts[i].value = v;
            amts[i].dispatchEvent(new Event("input"));
          };
          fill(0, "\u6296\u8D5A", "16.5");
          fill(1, "\u7EA2\u679C", "20");
          const totalText = document.querySelector(".lg-multi-total")?.textContent || "";
          document.querySelector(".lg-modal-footer .lg-btn-primary")?.click();
          window.setTimeout(() => {
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify({
              total: totalText,
              input: window.lastEntryInput
            });
            document.body.appendChild(pre);
          }, 200);
        }, 250);
      }, 250);
    }
    if (params.get("modal") === "income-multi-fix") {
      if (!data.categories.some((c) => c.id === "c-part")) {
        data.categories.push({ id: "c-part", name: "\u517C\u804C", kind: "expense", color: "#B08968", icon: "\u{1F4BC}" });
        data.categories.push({ id: "i-part", name: "\u517C\u804C", kind: "income", color: "#B08968", icon: "\u{1F4BC}" });
      }
      const adItems = [
        { note: "\u6296\u8D5A", amount: 16.5 },
        { note: "\u7EA2\u679C", amount: 20 },
        { note: "\u5FEB\u624B", amount: 15 },
        { note: "\u5FEB\u6781", amount: 15 },
        { note: "\u5FEB\u6781", amount: 10.8 },
        { note: "\u6000\u65E7\u7684\u5C0F\u9662", amount: 25.09 },
        { note: "\u6211\u7684\u517B\u8001\u65F6\u5149", amount: 10.9 }
      ];
      data.entries.push({
        id: "e-ad",
        kind: "expense",
        amount: 185.65,
        date: "2026-11-01",
        month: "2026-11",
        precision: "day",
        categoryId: "c-part",
        note: "\u770B\u5E7F\u544A",
        createdAt: 9001,
        updatedAt: 9001,
        items: adItems
      });
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "e-ad") }).open();
      window.setTimeout(() => {
        const income = [...document.querySelectorAll(".lg-seg-btn")].find((b) => (b.textContent || "").trim() === "\u6536\u5165");
        income?.click();
        if (params.get("keep") === "1") return;
        window.setTimeout(() => {
          const catOn = [...document.querySelectorAll(".lg-cat-chip.is-active")].map((c) => (c.textContent || "").trim());
          document.querySelector(".lg-modal-footer .lg-btn-primary")?.click();
          window.setTimeout(() => {
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify({
              tab: [...document.querySelectorAll(".lg-seg-btn.is-active")].map((b) => (b.textContent || "").trim()),
              catOn,
              input: window.lastEntryInput
            });
            document.body.appendChild(pre);
          }, 200);
        }, 200);
      }, 300);
    }
    if (params.get("modal") === "entry-marked") {
      const target = data.entries.find((e) => e.mark === "bad");
      new EntryModal({}, plugin, { entry: target }).open();
    }
    if (params.get("modal") === "entry-bad-new") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      setTimeout(() => {
        const chip = Array.from(document.querySelectorAll(".lg-check-chip")).find(
          (c) => (c.textContent || "").includes("\u7CDF\u7CD5")
        );
        const cb = chip?.querySelector("input");
        if (cb) {
          cb.checked = true;
          cb.dispatchEvent(new Event("change"));
          document.querySelector(".lg-bad-reason input")?.focus();
        }
      }, 120);
    }
    if (params.get("modal") === "entry-spread") {
      new EntryModal({}, plugin, { date: "2026-08-05" }).open();
      setTimeout(() => {
        const chip = document.querySelector(".lg-spread-toggle input");
        if (chip) {
          chip.checked = true;
          chip.dispatchEvent(new Event("change"));
        }
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "2560";
          amt.dispatchEvent(new Event("input"));
        }
      }, 120);
    }
    if (params.get("modal") === "entry-spread-edit") {
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "e-tennis") }).open();
    }
    if (params.get("modal") === "entry-sub") {
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "sub-1") }).open();
    }
    if (params.get("modal") === "entry-sub-new") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "888";
          amt.dispatchEvent(new Event("input"));
        }
        const btns = document.querySelectorAll(".lg-sub-pick .lg-seg-btn");
        if (btns[2]) btns[2].click();
      }, 120);
    }
    if (params.get("modal") === "entry-card") {
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "card-e-1") }).open();
    }
    if (params.get("modal") === "entry-card-new") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "300";
          amt.dispatchEvent(new Event("input"));
        }
        const sel = document.querySelector(".lg-card-select");
        const want = params.get("card") || "";
        if (sel && (want || sel.options[1])) {
          sel.value = want || sel.options[1].value;
          sel.dispatchEvent(new Event("change"));
        }
        const bv = params.get("bonus");
        if (bv) {
          const b = document.querySelector(".lg-card-bonus");
          if (b) {
            b.value = bv;
            b.dispatchEvent(new Event("input"));
          }
        }
      }, 120);
    }
    if (params.get("modal") === "entry-temp") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "320";
          amt.dispatchEvent(new Event("input"));
        }
        const btns = document.querySelectorAll(".lg-sub-pick .lg-seg-btn");
        btns[3]?.click();
        window.setTimeout(() => {
          const r = document.querySelector(".lg-resale-input");
          if (r && params.get("resale")) {
            r.value = params.get("resale");
            r.dispatchEvent(new Event("input"));
          }
        }, 80);
      }, 120);
    }
    if (params.get("modal") === "entry-temp-edit") {
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "temp-1") }).open();
    }
    if (params.get("tempprobe") === "1") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      window.setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        amt.value = "320";
        amt.dispatchEvent(new Event("input"));
        document.querySelectorAll(".lg-sub-pick .lg-seg-btn")[3]?.click();
        window.setTimeout(() => {
          const r = document.querySelector(".lg-resale-input");
          r.value = "260";
          r.dispatchEvent(new Event("input"));
          window.setTimeout(() => {
            document.querySelector(".lg-modal-footer .lg-btn-primary").click();
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify({
              input: window.lastEntryInput,
              temps: data.entries.filter((e) => e.temp).map((e) => ({ note: e.note, amount: e.amount, resale: e.resale, net: netOf(e) }))
            });
            document.body.appendChild(pre);
          }, 120);
        }, 120);
      }, 200);
    }
    if (params.get("modal") === "entry-extra") {
      new EntryModal({}, plugin, { kind: "income", date: "2026-11" }).open();
      setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        if (amt) {
          amt.value = "1800";
          amt.dispatchEvent(new Event("input"));
        }
        clickCatChip("\u517C\u804C");
      }, 200);
    }
    if (params.get("extraprobe") === "1") {
      new EntryModal({}, plugin, { kind: "income", date: "2026-11" }).open();
      window.setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        amt.value = "1800";
        amt.dispatchEvent(new Event("input"));
        clickCatChip("\u517C\u804C");
        window.setTimeout(() => {
          document.querySelector(".lg-modal-footer .lg-btn-primary").click();
          const input = window.lastEntryInput;
          data.entries.push({ id: "e-extra-probe", month: "2026-11", precision: "month", createdAt: 1, updatedAt: 1, ...input });
          const pool = budgetPool(data, 2026);
          const nov = pool.rows.find((r) => r.key === "2026-11");
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({
            input,
            nov: nov && { budget: nov.budget, expense: nov.expense, extra: nov.extra, diff: nov.diff, over: nov.over },
            pool: { budget: pool.budget, expense: pool.expense, extra: pool.extra, balance: pool.balance }
          });
          document.body.appendChild(pre);
        }, 120);
      }, 200);
    }
    if (params.get("modal") === "entry-multi") {
      const incomeMode = params.get("kind") === "income";
      new EntryModal({}, plugin, incomeMode ? { date: "2026-11", kind: "income" } : { date: "2026-11-12" }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          const rows = (params.get("rows") || "\u65E9\u996D:8,\u5976\u8336:12,\u6C34\u679C:15,\u6253\u8F66:23").split(",").map((s) => s.split(":"));
          fillMultiRows(rows);
        }, 120);
      }, 150);
    }
    if (params.get("multiprobe") === "1") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          fillMultiRows([
            ["\u65E9\u996D", "8"],
            ["\u5976\u8336", "12"],
            ["\u6C34\u679C", "15"],
            ["", ""]
          ]);
          const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
          const foot = document.querySelector(".lg-multi-foot .lg-multi-total")?.textContent || "";
          document.querySelector(".lg-modal-footer .lg-btn-primary").click();
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({ sum, foot, input: window.lastEntryInput });
          document.body.appendChild(pre);
        }, 200);
      }, 200);
    }
    if (params.get("modal") === "entry-net-edit") {
      const want = params.get("id") || "e-net-win";
      const e = data.entries.find((x) => x.id === want);
      new EntryModal({}, plugin, { entry: e }).open();
    } else if (params.get("modal") === "entry-net") {
      new EntryModal({}, plugin, { date: "2026-09-29" }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          fillMultiRows([
            ["9.29", "58", "09-29"],
            ["9.26", "-86", "09-26"],
            ["9.25", "-32", "09-25"],
            ["9.24", "10", "09-24"],
            ["", "", ""]
          ]);
        }, 120);
      }, 150);
    }
    if (params.get("multiprobe") === "net") {
      new EntryModal({}, plugin, { date: "2026-09-29" }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          fillMultiRows([
            ["9.29", "58", "09-29"],
            ["9.26", "-86", "09-26"],
            ["9.25", "-32", "09-25"],
            ["", "", ""]
          ]);
          const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
          const sumCls = document.querySelector(".lg-hero-sum-num")?.className || "";
          const foot = document.querySelector(".lg-multi-foot .lg-multi-total")?.textContent || "";
          const credit = document.querySelectorAll(".lg-multi-amt.is-credit").length;
          const heroSum = document.querySelector(".lg-hero-sum-num")?.getBoundingClientRect();
          const amtCol = document.querySelector(".lg-multi-row .lg-multi-amt")?.getBoundingClientRect();
          document.querySelector(".lg-modal-footer .lg-btn-primary").click();
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({
            sum,
            sumCredit: /is-credit/.test(sumCls),
            foot,
            credit,
            // 合计数字的右边缘应该和下面每行金额的右边缘对齐
            gap: heroSum && amtCol ? Math.round(amtCol.right - heroSum.right) : null,
            input: window.lastEntryInput
          });
          document.body.appendChild(pre);
        }, 200);
      }, 200);
    }
    if (params.get("multiprobe") === "dates") {
      const day = "2026-11-12";
      new EntryModal({}, plugin, { date: day }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-multi-toggle")?.click();
        window.setTimeout(() => {
          fillMultiRows([
            ["\u65E9\u996D", "8", "11-11"],
            ["\u5976\u8336", "12", ""],
            ["\u6C34\u679C", "15", "2026-11-10"],
            ["\u6253\u8F66", "23", "13"],
            ["", "", ""]
          ]);
          document.querySelector(".lg-modal-footer .lg-btn-primary").click();
          const input = window.lastEntryInput;
          const probe = {
            id: "e-dates",
            month: day.slice(0, 7),
            precision: "day",
            createdAt: 1,
            updatedAt: 1,
            ...input
          };
          data.entries.push(probe);
          const agg = monthAgg(data, "2026-11");
          const byDay = dayItemsMap(data);
          const perDay = ["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"].map((d) => {
            const hit = (byDay.get(d) || []).find((it) => it.entry.id === "e-dates");
            return hit ? { d, amount: hit.amount, items: (hit.items || []).map((x) => x.note) } : null;
          });
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({
            items: (input.items || []).map((it) => [it.note, it.amount, it.date || "(\u540C\u6574\u6761)"]),
            amount: input.amount,
            novExpense: agg.expense,
            novDay12: agg.days["2026-11-12"]?.expense,
            perDay
          });
          document.body.appendChild(pre);
        }, 200);
      }, 200);
    }
    if (params.get("modal") === "entry-items-edit") {
      new EntryModal({}, plugin, { entry: data.entries.find((e) => e.id === "e-multi") }).open();
      window.setTimeout(() => {
        const names = Array.from(document.querySelectorAll(".lg-multi-name")).map((n) => n.value);
        const amts = Array.from(document.querySelectorAll(".lg-multi-amt")).map((n) => n.value);
        const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
        const title = document.querySelector(".lg-hero-name");
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({ title: title?.value, names, amts, sum, input: window.lastEntryInput });
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("modal") === "card-detail") {
      const id = params.get("card") || "card-1";
      const card = data.cards.find((x) => x.id === id);
      if (params.get("cardempty") === "1") data.entries = data.entries.filter((e) => e.cardId !== card.id);
      new CardDetailModal({}, plugin, card).open();
    }
    if (params.get("bonusprobe") === "1") {
      new EntryModal({}, plugin, { date: "2026-11-12" }).open();
      window.setTimeout(() => {
        const amt = document.querySelector(".lg-amount-input");
        amt.value = "300";
        amt.dispatchEvent(new Event("input"));
        const sel = document.querySelector(".lg-card-select");
        sel.value = "card-1";
        sel.dispatchEvent(new Event("change"));
        const b = document.querySelector(".lg-card-bonus");
        b.value = "30";
        b.dispatchEvent(new Event("input"));
        window.setTimeout(() => {
          Array.from(document.querySelectorAll(".lg-modal-footer .lg-btn")).find((x) => x.textContent === "\u4FDD\u5B58").click();
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(window.lastEntryInput);
          document.body.appendChild(pre);
        }, 120);
      }, 200);
    }
    if (params.get("bgyearprobe") === "1") {
      window.setTimeout(() => {
        const btns = Array.from(document.querySelectorAll(".lg-bgt-year .lg-icon-btn"));
        btns[1]?.click();
        window.setTimeout(() => {
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({
            title: document.querySelector(".lg-bgt-modal .modal-title")?.textContent,
            bar: document.querySelector(".lg-bgt-year b")?.textContent,
            firstRow: document.querySelector(".lg-bgt-row:not(.is-head) .lg-bgt-m")?.textContent
          });
          document.body.appendChild(pre);
        }, 200);
      }, 300);
    }
    if (params.get("bgskip") === "1") {
      window.setTimeout(() => {
        const modal = document.querySelector(".lg-bgt-modal");
        const boxes = Array.from(modal.querySelectorAll(".lg-bgt-skip"));
        boxes[2].click();
        modal.querySelector(".lg-btn-primary").click();
        window.setTimeout(() => {
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({ skip: store.data.budgetSkip });
          document.body.appendChild(pre);
        }, 150);
      }, 350);
    }
    if (params.get("cdw") === "1") {
      window.setTimeout(() => {
        const m = document.querySelector(".lg-modal-cd");
        const r = m.getBoundingClientRect();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({ left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), vw: window.innerWidth });
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("cdlive") === "1") {
      const card = data.cards.find((x) => x.id === "card-1");
      new CardDetailModal({}, plugin, card).open();
      window.setTimeout(() => {
        const before = document.querySelector(".lg-cd-amt b").textContent;
        const e = data.entries.find((x) => x.id === "card-e-0");
        store.data.entries.find((x) => x.id === "card-e-0").amount = 1e3;
        store.notify();
        window.setTimeout(() => {
          const after = document.querySelector(".lg-cd-amt b").textContent;
          const used = document.querySelector(".lg-cd-tile-v.is-used")?.textContent;
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify({ before, after, used, rows: document.querySelectorAll(".lg-cd-row").length });
          document.body.appendChild(pre);
        }, 200);
      }, 300);
    }
    if (params.get("cdprobe") === "1") {
      view.recurTab = "card";
      view.render();
      window.setTimeout(() => {
        const item = document.querySelector(".lg-card-item");
        item?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        window.setTimeout(() => {
          const pre = document.createElement("pre");
          pre.id = "probe";
          const cd = document.querySelector(".lg-modal-cd");
          const edit = document.querySelector(".lg-modal-card");
          pre.textContent = JSON.stringify({
            opened: !!cd,
            title: cd ? cd.querySelector(".modal-title")?.textContent : null,
            rows: cd ? cd.querySelectorAll(".lg-cd-row").length : 0,
            openedEditInstead: !!edit
          });
          document.body.appendChild(pre);
        }, 300);
      }, 300);
    }
    if (params.get("modal") === "budget") {
      new BudgetTableModal({}, plugin, Number(params.get("bgyear") || 2026), params.get("bgmonth") || void 0).open();
    }
    if (params.get("bgprobe") === "1") {
      window.setTimeout(() => {
        const modal = document.querySelector(".lg-bgt-modal");
        const inputs = Array.from(modal.querySelectorAll(".lg-bgt-input"));
        inputs[0].value = "4444";
        inputs[0].dispatchEvent(new Event("input"));
        const note = modal.querySelector(".lg-bgt-note");
        note.value = "\u516B\u6708\u592A\u653E\u98DE";
        note.dispatchEvent(new Event("input"));
        modal.querySelector(".lg-btn-primary").click();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({ jan: data.budgets["2026-01"], aug: data.budgets["2026-08"], notes: data.budgetNotes, stored: store.data.budgets["2026-01"] });
        document.body.appendChild(pre);
      }, 350);
    }
    if (params.get("modal") === "card-new") {
      new CardModal({}, plugin).open();
      setTimeout(() => {
        const inputs = Array.from(document.querySelectorAll(".lg-modal-card .lg-input"));
        if (inputs[1]) {
          inputs[1].value = "\u5929\u732B\u8D85\u5E02\u5361";
          inputs[1].dispatchEvent(new Event("input"));
        }
        if (inputs[3]) {
          inputs[3].value = "1500";
          inputs[3].dispatchEvent(new Event("input"));
        }
        if (inputs[4]) {
          inputs[4].value = "100";
          inputs[4].dispatchEvent(new Event("input"));
        }
      }, 150);
    }
    if (params.get("dateprobe") === "1") {
      new EntryModal({}, plugin).open();
      window.setTimeout(() => {
        const d = document.querySelector(".lg-modal-entry input[type=date]");
        if (!d) {
          const pre2 = document.createElement("pre");
          pre2.id = "probe";
          pre2.textContent = JSON.stringify({ error: "\u6CA1\u627E\u5230\u65E5\u671F\u6846" });
          document.body.appendChild(pre2);
          return;
        }
        d.focus();
        const nameEl = document.querySelector(".lg-hero-name");
        nameEl.value = "\u65E5\u671F\u63A2\u9488";
        nameEl.dispatchEvent(new Event("input"));
        const amtEl = document.querySelector(".lg-amount-input");
        amtEl.value = "12";
        amtEl.dispatchEvent(new Event("input"));
        d.focus();
        const activePills = () => [...document.querySelectorAll(".lg-week-pill.is-active")].map((p) => p.getAttribute("title"));
        d.value = "0002-11-14";
        d.dispatchEvent(new Event("change"));
        const half = {
          focused: document.activeElement === d,
          inDom: document.contains(d),
          value: d.value,
          activePill: activePills()
        };
        d.value = "2026-09-09";
        d.dispatchEvent(new Event("change"));
        const full = {
          focused: document.activeElement === d,
          inDom: document.contains(d),
          value: d.value,
          activePill: activePills()
        };
        document.querySelector(".lg-seg-btn:not(.is-active)")?.click();
        const monthInput = document.querySelector(".lg-modal-entry input[type=month]");
        const afterSwitch = {
          focusedDate: !!monthInput && document.activeElement === monthInput,
          kindShown: document.querySelector(".lg-seg-btn.is-active")?.textContent,
          value: monthInput?.value
        };
        document.querySelector(".lg-seg-btn:not(.is-active)")?.click();
        const d2 = document.querySelector(".lg-modal-entry input[type=date]");
        d2.value = "0002-12-01";
        d2.dispatchEvent(new Event("change"));
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const blocked = {
          saved: window.lastEntryInput?.date,
          err: d2.classList.contains("is-error"),
          stillOpen: !!document.querySelector(".lg-modal-entry")
        };
        window.lastEntryInput = void 0;
        d2.value = "2026-09-12";
        d2.dispatchEvent(new Event("change"));
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const saved = window.lastEntryInput;
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          half,
          full,
          afterSwitch,
          blocked,
          savedDate: saved?.date,
          savedKind: saved?.kind,
          amount: saved?.amount
        });
        document.body.appendChild(pre);
      }, 260);
    }
    if (params.get("goodsmenu") === "1") {
      const e1 = data.entries.find((x) => !x.entryLinked && !data.goods.some((g) => g.entryId === x.id) && x.kind === "expense");
      const e2 = data.entries.find((x) => x.id === "e-lotion");
      const e3 = data.entries.find((x) => x.id === "e-lotion-set");
      const readMenu = () => [...document.querySelectorAll(".lg-menu-item")].map((n) => ({
        label: (n.querySelector(".lg-menu-label")?.textContent || "").trim(),
        hint: (n.querySelector(".lg-menu-hint")?.textContent || "").trim()
      }));
      openEntryMenu(plugin, e2, 40, 60);
      const linked = readMenu();
      closeMenu();
      openEntryMenu(plugin, e1, 40, 60);
      const labels2 = readMenu();
      closeMenu();
      openEntryMenu(plugin, e3, 40, 60);
      const split = readMenu();
      closeMenu();
      const pre = document.createElement("pre");
      pre.id = "probe";
      pre.textContent = JSON.stringify({ linked, unlinked: labels2, split });
      document.body.appendChild(pre);
    }
    if (params.get("goodsbox") === "1") {
      window.setTimeout(() => {
        const q = (sel) => document.querySelector(sel);
        const w = (sel) => {
          const n = q(sel);
          return n ? Math.round(n.getBoundingClientRect().width) : -1;
        };
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          win: window.innerWidth,
          doc: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          view: w(".lg-view"),
          page: w(".lg-page"),
          card: w(".lg-goods-list"),
          table: w(".lg-goods-table"),
          row: w(".lg-goods-row"),
          noteHead: (() => {
            const n = q(".lg-goods-note-head");
            return n ? getComputedStyle(n).display : "none-in-dom";
          })(),
          noteCell: (() => {
            const n = q(".lg-goods-row:not(.is-head) .lg-goods-note");
            return n ? getComputedStyle(n).display : "none-in-dom";
          })(),
          kpi: w(".lg-kpi-row"),
          toolbar: w(".lg-toolbar"),
          toolbarScroll: q(".lg-toolbar")?.scrollWidth ?? -1
        });
        document.body.appendChild(pre);
      }, 400);
    }
    if (params.get("modal") === "goods") {
      new GoodsModal({}, plugin).open();
    }
    if (params.get("modal") === "goods-again") {
      new GoodsModal({}, plugin, { prefill: { name: "\u732B\u7CAE", unit: "\u65A4" } }).open();
    }
    if (params.get("modal") === "goods-entry") {
      const e = data.entries.find((x) => x.id === "e-catfood");
      new GoodsModal({}, plugin, { entry: e }).open();
    }
    if (params.get("modal") === "goods-set") {
      const e = data.entries.find((x) => x.id === "e-lotion-set");
      new GoodsModal({}, plugin, { entry: e }).open();
    }
    if (params.get("modal") === "goods-edit") {
      new GoodsModal({}, plugin, { goods: data.goods.find((g) => g.id === (params.get("id") || "g-catfood-3")) }).open();
    }
    if (params.get("goodsprobe") === "1") {
      new GoodsModal({}, plugin, { prefill: { name: "\u732B\u7CAE", unit: "\u65A4" } }).open();
      window.setTimeout(() => {
        const qty = document.querySelector(".lg-goods-qty-input");
        const price = document.querySelector(".lg-goods-line .lg-goods-box:last-child .lg-input");
        qty.value = "10";
        qty.dispatchEvent(new Event("input"));
        price.value = "240";
        price.dispatchEvent(new Event("input"));
        const calc = document.querySelector(".lg-goods-calc-num")?.textContent || "";
        const trend = document.querySelector(".lg-goods-calc-trend")?.textContent || "";
        const sub = document.querySelector(".lg-goods-calc-sub")?.textContent || "";
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const saved = window.lastGoodsInput;
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          calc,
          trend,
          sub,
          savedName: saved?.name,
          savedQty: saved?.amount,
          savedUnit: saved?.unit,
          savedPrice: saved?.price,
          savedDate: saved?.date,
          savedEntry: saved?.entryId ?? null
        });
        document.body.appendChild(pre);
      }, 200);
    }
    if (params.get("goodsprobe") === "pick") {
      new GoodsModal({}, plugin).open();
      window.setTimeout(() => {
        document.querySelector(".lg-goods-pick").click();
        window.setTimeout(() => {
          const row = [...document.querySelectorAll(".lg-goods-prow")].find(
            (r) => (r.textContent || "").includes("\u5496\u5561")
          );
          row?.click();
          window.setTimeout(() => {
            const nameEl = document.querySelector(".lg-goods-name-wrap .lg-input");
            const priceEl = document.querySelector(".lg-goods-line .lg-goods-box:last-child .lg-input");
            const dateEl = document.querySelector(".lg-goods-date");
            const src = document.querySelector(".lg-goods-src")?.textContent || "";
            const focused = document.activeElement?.className || "";
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify({
              name: nameEl.value,
              price: priceEl.value,
              src,
              focused,
              // 从支出里选的：名称、价格、日期都该锁住
              locks: [nameEl, priceEl, dateEl].map((i) => ({ readOnly: i.readOnly, cls: i.className }))
            });
            document.body.appendChild(pre);
          }, 120);
        }, 160);
      }, 160);
    }
    if (params.get("goodsprobe") === "linked-edit") {
      const g = data.goods.find((x) => x.id === "g-lotion-2");
      new GoodsModal({}, plugin, { goods: g }).open();
      window.setTimeout(() => {
        const nameEl = document.querySelector(".lg-goods-name-wrap .lg-input");
        const priceEl = document.querySelector(".lg-goods-line .lg-goods-box:last-child .lg-input");
        const dateEl = document.querySelector(".lg-goods-date");
        const read = () => ({
          name: nameEl.value,
          price: priceEl.value,
          date: dateEl.value,
          locks: [nameEl, priceEl, dateEl].map((i) => ({ readOnly: i.readOnly, locked: i.classList.contains("is-locked") }))
        });
        const locked = read();
        document.querySelector(".lg-goods-src-x").click();
        const unlocked = read();
        nameEl.value = "\u81EA\u5DF1\u8D77\u7684\u6C34\u4E73";
        nameEl.dispatchEvent(new Event("input"));
        dateEl.value = "2026-10-08";
        dateEl.dispatchEvent(new Event("change"));
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const saved = window.lastGoodsInput;
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          locked,
          unlocked,
          saved: { id: saved?.id, name: saved?.name, price: saved?.price, date: saved?.date, entryId: saved?.entryId ?? null }
        });
        document.body.appendChild(pre);
      }, 160);
    }
    if (params.get("goodsprobe") === "items") {
      const e = data.entries.find((x) => x.id === "e-lotion-set");
      new GoodsModal({}, plugin, { entry: e }).open();
      window.setTimeout(() => {
        const rows = [...document.querySelectorAll(".lg-modal .lg-batch-row")].map((r) => {
          const u = r.querySelector(".lg-batch-unit");
          return {
            name: (r.querySelector(".lg-batch-name")?.textContent || "").trim(),
            tags: [...r.querySelectorAll(".lg-batch-tag")].map((t2) => (t2.textContent || "").trim()),
            cat: r.querySelector(".lg-batch-cat")?.value ?? null,
            qty: r.querySelector(".lg-batch-qty")?.value ?? null,
            unit: u?.value ?? null,
            locked: u ? u.readOnly : null,
            price: (r.querySelector(".lg-batch-price")?.textContent || "").trim(),
            fill: !!r.querySelector(".lg-batch-fill"),
            recorded: r.classList.contains("is-recorded")
          };
        });
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          title: document.querySelector(".lg-modal-title")?.textContent || "",
          lead: (document.querySelector(".lg-modal .lg-goods-lead")?.textContent || "").trim(),
          summary: (document.querySelector(".lg-batch-summary")?.textContent || "").trim(),
          saveText: (document.querySelector(".lg-modal-footer .lg-btn-primary")?.textContent || "").trim(),
          rows
        });
        document.body.appendChild(pre);
      }, 200);
    }
    if (params.get("goodsprobe") === "batch-cat") {
      const e = data.entries.find((x) => x.id === "e-lotion-set");
      new GoodsModal({}, plugin, { entry: e, categoryId: "gc-skin" }).open();
      window.setTimeout(() => {
        const rows = [...document.querySelectorAll(".lg-modal .lg-batch-row")];
        const first = rows[0].querySelector(".lg-batch-qty");
        first.value = "25";
        first.dispatchEvent(new Event("input"));
        const cats = rows.map((r) => r.querySelector(".lg-batch-cat")?.value ?? null);
        const units = rows.map((r) => {
          const u = r.querySelector(".lg-batch-unit");
          return { unit: u.value, locked: u.readOnly };
        });
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          cats,
          units,
          total: (document.querySelector(".lg-batch-total")?.textContent || "").trim(),
          totalShown: document.querySelector(".lg-batch-total")?.classList.contains("is-on") ?? false
        });
        document.body.appendChild(pre);
      }, 200);
    }
    if (params.get("goodsprobe") === "batch-save") {
      const e = data.entries.find((x) => x.id === "e-lotion-set");
      new GoodsModal({}, plugin, { entry: e }).open();
      window.setTimeout(() => {
        const rows = [...document.querySelectorAll(".lg-modal .lg-batch-row")];
        const fill = (row, qty) => {
          const sel = row.querySelector(".lg-batch-cat");
          sel.value = "gc-skin";
          sel.dispatchEvent(new Event("change"));
          const q = row.querySelector(".lg-batch-qty");
          q.value = qty;
          q.dispatchEvent(new Event("input"));
        };
        fill(rows[0], "25");
        fill(rows[4], "50");
        const summary = (document.querySelector(".lg-batch-summary")?.textContent || "").trim();
        const total = (document.querySelector(".lg-batch-total")?.textContent || "").trim();
        const saveText = (document.querySelector(".lg-modal-footer .lg-btn-primary")?.textContent || "").trim();
        const filled = [rows[0], rows[4]].map((r) => {
          const u = r.querySelector(".lg-batch-unit");
          return {
            unit: u.value,
            locked: u.readOnly,
            price: (r.querySelector(".lg-batch-price")?.textContent || "").trim()
          };
        });
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const calls = (window.goodsCalls || []).map((c) => ({
          id: c.id ?? null,
          name: c.name,
          amount: c.amount,
          unit: c.unit,
          price: c.price,
          entryId: c.entryId,
          itemIndex: c.itemIndex ?? null
        }));
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({ summary, total, saveText, filled, calls });
        document.body.appendChild(pre);
      }, 220);
    }
    if (params.get("goodsprobe") === "switch") {
      new GoodsModal({}, plugin).open();
      window.setTimeout(() => {
        document.querySelector(".lg-goods-pick").click();
        window.setTimeout(() => {
          const row = [...document.querySelectorAll(".lg-goods-prow")].find(
            (r) => (r.textContent || "").includes("\u6B27\u83B1\u96C5\u6C34\u4E73")
          );
          row?.click();
          window.setTimeout(() => {
            const rows = [...document.querySelectorAll(".lg-modal .lg-batch-row")].map(
              (r) => (r.querySelector(".lg-batch-name")?.textContent || "").trim()
            );
            const pre = document.createElement("pre");
            pre.id = "probe";
            pre.textContent = JSON.stringify({
              batch: !!document.querySelector(".lg-modal .lg-batch"),
              single: !!document.querySelector(".lg-modal .lg-goods-name-wrap"),
              rows
            });
            document.body.appendChild(pre);
          }, 150);
        }, 160);
      }, 160);
    }
    if (params.get("goodsprobe") === "unit") {
      new GoodsModal({}, plugin, { prefill: { name: "\u732B\u7CAE", unit: "\u65A4", categoryId: "gc-pet" } }).open();
      window.setTimeout(() => {
        const unitEl = document.querySelector(".lg-goods-unit");
        const noteEl = document.querySelector(".lg-goods-unit-note");
        const read = () => ({
          value: unitEl.value,
          readOnly: unitEl.readOnly,
          locked: unitEl.classList.contains("is-locked"),
          note: (noteEl.textContent || "").trim()
        });
        const first = read();
        const chips = [...document.querySelectorAll(".lg-goods-cat-grid .lg-cat-chip")];
        chips.find((c) => (c.textContent || "").includes("\u6C34\u4E73"))?.click();
        const second = read();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({ first, second });
        document.body.appendChild(pre);
      }, 150);
    }
    if (params.get("modal") === "saving") {
      new SavingModal({}, plugin).open();
    }
    if (params.get("modal") === "saving-neg") {
      new SavingModal({}, plugin).open();
      window.setTimeout(() => {
        for (const box of [...document.querySelectorAll(".lg-sav-group.is-invest .lg-sav-amt")]) {
          box.value = "-1200";
          box.dispatchEvent(new Event("input"));
        }
      }, 120);
    }
    if (params.get("modal") === "saving-edit") {
      new SavingModal({}, plugin, store.snapshot(params.get("id") || "sv-11")).open();
    }
    if (params.get("modal") === "accounts") {
      new AccountsModal({}, plugin).open();
    }
    if (params.get("savbox") === "1") {
      new SavingModal({}, plugin).open();
      window.setTimeout(() => {
        const m = document.querySelector(".lg-modal");
        const r = m.getBoundingClientRect();
        const dateRow = m.querySelector(".lg-sav-date");
        const dr = dateRow.getBoundingClientRect();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          modal: [Math.round(r.left), Math.round(r.right), Math.round(r.width)],
          dateRow: [Math.round(dr.left), Math.round(dr.right), Math.round(dr.width)],
          vw: window.innerWidth,
          bodyScroll: document.body.scrollWidth
        });
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("savingprobe") === "1") {
      new SavingModal({}, plugin).open();
      window.setTimeout(() => {
        const hero1 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
        const sums1 = [...document.querySelectorAll(".lg-sav-sum")].map((n) => n.textContent);
        const filled = [...document.querySelectorAll(".lg-sav-amt")].filter((i) => i.value).length;
        const first = document.querySelector(".lg-sav-amt");
        first.value = "20000";
        first.dispatchEvent(new Event("input"));
        const hero2 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const s = savingSummary(data);
        const last = window.lastSnapshotInput;
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          heroBefore: hero1,
          sumsBefore: sums1,
          filledRows: filled,
          heroAfter: hero2,
          saved: last,
          snaps: data.savings.length,
          points: s.points.length,
          total: s.total,
          invest: s.invest,
          cash: s.cash,
          delta: s.delta,
          investDelta: s.investDelta,
          pl: s.pl
        });
        document.body.appendChild(pre);
      }, 250);
    }
    if (params.get("savingprobe") === "neg") {
      new SavingModal({}, plugin).open();
      window.setTimeout(() => {
        const hero1 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
        const subs1 = [...document.querySelectorAll(".lg-sav-hero-sub span")].map((n) => n.textContent);
        const box = document.querySelector(".lg-sav-group.is-invest .lg-sav-amt");
        if (!box) {
          const pre2 = document.createElement("pre");
          pre2.id = "probe";
          pre2.textContent = JSON.stringify({ error: "\u6295\u8D44\u90A3\u7EC4\u6CA1\u6709\u8F93\u5165\u6846" });
          document.body.appendChild(pre2);
          return;
        }
        box.value = "-1200";
        box.dispatchEvent(new Event("input"));
        const typed = { value: box.value, neg: box.classList.contains("is-neg") };
        const sums2 = [...document.querySelectorAll(".lg-sav-sum")].map((n) => n.textContent);
        const warn = document.querySelector(".lg-sav-hero-warn")?.textContent || "";
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const last = window.lastSnapshotInput;
        const savedInvest = (last?.lines || []).find((l) => l.amount < 0);
        const s = savingSummary(data);
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          typed,
          sumsAfter: sums2,
          heroSum: hero1,
          heroSub: subs1,
          warn,
          savedLines: last?.lines,
          savedNeg: savedInvest?.amount,
          invest: s.invest,
          cash: s.cash,
          total: s.total
        });
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("modal") === "merge") {
      const base = data.entries.find((e) => e.id === "e-tennis");
      const picks = Array.from({ length: 16 }, (_, i) => {
        const d = new Date(2026, 7, 5 + i * 7);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return { ...base, id: `m-${i}`, note: "\u7F51\u7403\u73ED", amount: 160, date: iso, month: iso.slice(0, 7), spread: void 0 };
      });
      new MergeSpreadModal({}, plugin, picks, () => {
      }).open();
    }
    if (params.get("modal") === "merge-items") {
      const ids = (params.get("ids") || "e-20,e-21,e-22").split(",");
      const picked = ids.map((id) => data.entries.find((e) => e.id === id)).filter(Boolean);
      new MergeItemsModal({}, plugin, picked, () => {
      }).open();
    }
    if (params.get("mergeprobe") === "1") {
      const ids = ["e-20", "e-21", "e-22"];
      const picked = ids.map((id) => data.entries.find((e) => e.id === id)).filter(Boolean);
      new MergeItemsModal({}, plugin, picked, () => {
      }).open();
      window.setTimeout(() => {
        document.querySelector(".lg-modal-footer .lg-btn-primary").click();
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify({
          call: window.lastMerge,
          left: data.entries.filter((e) => ids.includes(e.id)).map((e) => ({ id: e.id, amount: e.amount, note: e.note, items: e.items }))
        });
        document.body.appendChild(pre);
      }, 250);
    }
    if (params.get("icon") === "1") {
      const modal = new EntryModal({}, plugin, { date: "2026-08-26" });
      modal.open();
      window.setTimeout(() => {
        modal.contentEl.querySelector(".lg-icon-pick")?.click();
      }, 80);
    }
    if (params.get("icon") === "edit") {
      const target = data.entries.find((e) => e.note === "\u4F53\u68C0");
      const modal = new EntryModal({}, plugin, { entry: target });
      modal.open();
      window.setTimeout(() => {
        modal.contentEl.querySelector(".lg-icon-pick")?.click();
      }, 80);
    }
    if (params.get("modal") === "paste") {
      new CsvPasteModal({}, () => {
      }).open();
    }
    if (params.get("modal") === "picker") {
      new ServicePickerModal({}, plugin).open();
    }
    if (params.get("modal") === "confirm") {
      new ConfirmModal({}, {
        title: "\u5BFC\u5165\u786E\u8BA4",
        message: "\u89E3\u6790\u5230 1872 \u6761\u8BB0\u5F55\uFF0C\u65F6\u95F4\u8DE8\u5EA6 2017-12 ~ 2026-11\uFF0C\u5176\u4E2D\u652F\u51FA\u5408\u8BA1 \xA5200,523.01\u3002\n\u5217\u5BF9\u5E94\uFF1A\u65E5\u671F\u2190date \xB7 \u91D1\u989D\u2190money \xB7 \u5206\u7C7B\u2190type \xB7 \u5907\u6CE8\u2190name\n\u5206\u7C7B\uFF1A\u5A31\u4E50\u3001\u9910\u996E\u3001\u65E5\u7528\u3001\u8BA2\u9605\u3001\u4F4F\u623F\u3001\u8D2D\u7269\u3001\u4EA4\u901A\u3001Sports\u3001Electronic\u3001Failure \u7B49 16 \u4E2A\n\u6709 38 \u884C\u8BFB\u4E0D\u51FA\u65E5\u671F\u6216\u91D1\u989D\uFF0C\u4F1A\u88AB\u8DF3\u8FC7\uFF08\u70B9\u5DE6\u4E0B\u300C\u67E5\u770B\u8FD9 38 \u884C\u300D\u53EF\u4EE5\u9010\u6761\u6838\u5BF9\uFF09\u3002\n\u4F1A\u65B0\u5EFA 7 \u4E2A\u5206\u7C7B\uFF1A\u8BA2\u9605\u3001Sports\u3001Electronic\u3001Failure\u3001Family\u3001Pet\u2026\n\u8BB0\u5F55\u4F1A\u8FFD\u52A0\u5230\u73B0\u6709\u8D26\u672C\uFF0C\u91CD\u590D\u7684\uFF08\u65E5\u671F+\u91D1\u989D+\u5907\u6CE8\u76F8\u540C\uFF09\u4F1A\u81EA\u52A8\u8DF3\u8FC7\u3002",
        confirmText: "\u5F00\u59CB\u5BFC\u5165",
        danger: false,
        extraAction: {
          text: "\u67E5\u770B\u8FD9 38 \u884C",
          onClick: () => new SkippedRowsModal({}, demoSkipped(), 38).open()
        },
        onConfirm: () => {
        }
      }).open();
    }
    if (params.get("modal") === "skipped") {
      new SkippedRowsModal({}, demoSkipped(), 38).open();
    }
    if (params.get("modal") === "attributable") {
      new AttributablePickerModal({}, plugin).open();
    }
    if (params.get("modal") === "service") {
      const gymEntry = data.entries.find((e) => e.note === "\u5065\u8EAB\u623F\u5E74\u5361");
      const row = serviceRows(data).find((r) => r.entry.id === gymEntry.id);
      new ServiceConfigModal({}, plugin, row, () => {
      }).open();
    }
    if (params.get("modal") === "service-paused") {
      const row = serviceRows(data).find((r) => !r.active && !r.retiredAt);
      new ServiceConfigModal({}, plugin, row, () => {
      }).open();
    }
    if (params.get("modal") === "goal") {
      new GoalModal({}, plugin, 2026, () => {
      }).open();
    }
    if (params.get("modal") === "migrate") {
      const cat = data.categories.find((c) => c.name === "\u8D2D\u7269") || data.categories[2];
      new MigrateCategoryModal({}, plugin, cat, () => {
      }).open();
    }
    if (viewName === "list" && params.get("drag")) {
      setTimeout(() => {
        const rows = Array.from(document.querySelectorAll(".lg-lrow"));
        const a = rows[1];
        const b = rows[Number(params.get("drag")) || 5];
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const ev = (type, x, y) => new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true });
        a.dispatchEvent(ev("pointerdown", ra.left + 20, ra.top + 12));
        document.dispatchEvent(ev("pointermove", rb.left + 20, rb.top + 12));
        document.dispatchEvent(ev("pointerup", rb.left + 20, rb.top + 12));
        const pre = document.createElement("pre");
        pre.id = "drag";
        pre.textContent = "selected=" + view.selected.size + " bar=" + document.querySelector(".lg-selbar")?.className;
        document.body.appendChild(pre);
      }, 120);
    }
    if (viewName === "list" && params.get("toggle")) {
      setTimeout(() => {
        const want = params.get("toggle").split(",").map(Number);
        const rows = Array.from(document.querySelectorAll(".lg-lrow"));
        for (const i of want) {
          const box = rows[i]?.querySelector(".lg-lcheck");
          if (!box) continue;
          const r = box.getBoundingClientRect();
          box.dispatchEvent(
            new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + 7, clientY: r.top + 7, button: 0, pointerId: 1, isPrimary: true })
          );
          document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1, isPrimary: true }));
        }
        const pre = document.createElement("pre");
        pre.id = "toggle";
        pre.textContent = "selected=" + view.selected.size + " idx=" + view.rows.filter((e) => view.selected.has(e.id)).map((e) => view.rows.indexOf(e)).join(",");
        document.body.appendChild(pre);
      }, 120);
    }
    if (viewName === "list" && params.get("sel")) {
      const n = Number(params.get("sel"));
      view.selected.clear();
      view.rows.slice(0, n).forEach((e) => view.selected.add(e.id));
      view.paint();
    }
    if (params.get("modal") === "batch") {
      const ids = data.entries.filter((e) => e.kind === "expense").slice(0, 5).map((e) => e.id);
      const modal = new BatchEditModal({}, plugin, ids, () => {
      }, params.get("tab") || "category");
      modal.open();
      if (params.get("apply") === "1") {
        window.setTimeout(() => {
          const chip = modal.contentEl.querySelectorAll(".lg-cat-chip")[3];
          chip?.click();
          const ok = Array.from(modal.contentEl.querySelectorAll("button")).find((b) => b.textContent === "\u5E94\u7528");
          ok?.click();
          const before = data.entries.filter((e) => ids.includes(e.id));
          const pre = document.createElement("pre");
          pre.id = "apply";
          pre.textContent = JSON.stringify(
            before.map((e) => `${e.date}|${plugin.store.category(e.categoryId)?.name}`),
            null,
            0
          );
          document.body.appendChild(pre);
        }, 60);
      }
    }
    if (params.get("modal") === "search") {
      const modal = new SearchModal({}, plugin);
      modal.open();
      const q = params.get("q");
      if (q) {
        const input = modal.contentEl.querySelector(".lg-search-input");
        if (input) {
          input.value = q;
          input.dispatchEvent(new Event("input"));
        }
        if (params.get("pick") === "1") {
          window.setTimeout(() => {
            const row = modal.contentEl.querySelector(".lg-search-row");
            row?.click();
          }, 40);
        }
      }
    }
    if (params.get("debug") === "hit") {
      setTimeout(() => {
        const hit = document.querySelector(".lg-chip.is-hit");
        const pre = document.createElement("pre");
        pre.id = "debug";
        if (!hit) {
          pre.textContent = "no .is-hit chip";
        } else {
          const cs = getComputedStyle(hit);
          pre.textContent = JSON.stringify(
            {
              cls: hit.className,
              boxShadow: cs.boxShadow,
              outline: cs.outline,
              border: cs.borderTopColor,
              bg: cs.backgroundColor,
              animation: cs.animationName,
              rect: hit.getBoundingClientRect().toJSON()
            },
            null,
            2
          );
        }
        document.body.appendChild(pre);
      }, 500);
    }
    if (params.get("measure")) {
      const sel = params.get("measure");
      setTimeout(() => {
        const lines = Array.from(document.querySelectorAll(sel)).slice(0, 14).map((n) => {
          const r = n.getBoundingClientRect();
          const cls = n.className || n.tagName;
          return `${cls} | x=${Math.round(r.x)} w=${Math.round(r.width)} | align=${getComputedStyle(n).textAlign} | ${(n.textContent || "").trim().slice(0, 14)}`;
        });
        const pre = document.createElement("pre");
        pre.id = "measure";
        pre.textContent = lines.join("\n");
        document.body.innerHTML = "";
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("debug") === "1") {
      setTimeout(() => {
        const cell = document.querySelector(".lg-cell.is-out");
        const pre = document.createElement("pre");
        pre.id = "debug";
        if (cell) {
          const cs = getComputedStyle(cell);
          const all = Array.from(document.querySelectorAll(".lg-cell")).map((n) => {
            const el2 = n;
            return `${el2.querySelector(".lg-daynum")?.textContent}|${el2.className.replace("lg-cell", "").trim()}|${getComputedStyle(el2).backgroundColor}`;
          });
          pre.textContent = JSON.stringify(
            {
              cls: cell.className,
              borderColor: cs.borderTopColor,
              borderWidth: cs.borderTopWidth,
              opacity: cs.opacity,
              background: cs.backgroundColor,
              weekCount: document.querySelectorAll(".is-current-week").length,
              all
            },
            null,
            2
          );
        } else {
          pre.textContent = "no .is-out cell";
        }
        document.body.appendChild(pre);
      }, 200);
    }
    if (params.get("projectprobe") === "list") {
      setTimeout(() => {
        const out = {};
        out.cards = document.querySelectorAll(".lg-project-card").length;
        out.name = document.querySelector(".lg-project-name")?.textContent;
        out.range = document.querySelector(".lg-project-range")?.textContent;
        out.money = document.querySelector(".lg-project-money")?.textContent;
        out.tag = document.querySelector(".lg-lnote-project")?.textContent;
        out.closedBodies = document.querySelectorAll(".lg-project-body").length;
        document.querySelector(".lg-project-card-head")?.click();
        out.openRows = document.querySelectorAll(".lg-project-body .lg-project-entry").length;
        out.entries = [...document.querySelectorAll(".lg-project-entry-name")].map((n) => n.textContent);
        out.dates = [...document.querySelectorAll(".lg-project-entry-date")].map((n) => n.textContent);
        out.amts = [...document.querySelectorAll(".lg-project-entry-amt")].map((n) => n.textContent);
        const pre = document.createElement("pre");
        pre.id = "probe";
        pre.textContent = JSON.stringify(out);
        document.body.appendChild(pre);
      }, 300);
    }
    if (params.get("projectprobe") === "modal") {
      setTimeout(() => {
        plugin.openProject(data.projects[0]);
        setTimeout(() => {
          const out = {};
          out.title = document.querySelector(".modal-title")?.textContent;
          const inputs = [...document.querySelectorAll(".lg-modal-project input")];
          out.values = inputs.map((i) => i.value);
          out.rows = document.querySelectorAll(".lg-project-row").length;
          out.total = document.querySelector(".lg-project-total")?.textContent;
          const num = document.querySelector(".lg-project-refund input[type=number]");
          if (num) {
            num.value = "600";
            num.dispatchEvent(new Event("input"));
          }
          out.totalRefund = document.querySelector(".lg-project-total")?.textContent;
          document.querySelector(".lg-project-row .lg-link-btn")?.click();
          out.rowsAfterRemove = document.querySelectorAll(".lg-project-row").length;
          out.totalAfterRemove = document.querySelector(".lg-project-total")?.textContent;
          const save = [...document.querySelectorAll(".lg-modal-project .lg-btn")].find((b) => (b.textContent || "").trim() === "\u4FDD\u5B58");
          save?.click();
          out.saved = {
            refund: data.projects[0].refund,
            members: data.projects[0].entryIds.length,
            closed: !document.querySelector(".lg-modal-project")
          };
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 200);
      }, 250);
    }
    if (params.get("projectprobe") === "pick") {
      setTimeout(() => {
        const entry = data.entries.find((e) => !store.projectOfEntry(e.id));
        plugin.openProjectPicker(entry);
        setTimeout(() => {
          const out = {};
          out.title = document.querySelector(".modal-title")?.textContent;
          const rows = [...document.querySelectorAll(".lg-modal-project-pick .lg-pick-row")];
          out.rows = rows.length;
          out.rowText = rows[0]?.textContent;
          out.before = store.projectOfEntry(entry.id)?.name || null;
          rows[0]?.click();
          out.after = store.projectOfEntry(entry.id)?.name || null;
          out.members = data.projects[0].entryIds.length;
          out.closed = !document.querySelector(".lg-modal-project-pick");
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 150);
      }, 250);
    }
    if (params.get("projectprobe") === "new") {
      setTimeout(() => {
        const entry = data.entries.find((e) => e.id === "e-tooth-1");
        new ProjectModal({}, plugin, void 0, entry).open();
        setTimeout(() => {
          const out = {};
          const name = document.querySelector(".lg-modal-project input[type=text]");
          out.name = name?.value;
          out.rows = document.querySelectorAll(".lg-project-row").length;
          out.total = document.querySelector(".lg-project-total")?.textContent;
          const ok = [...document.querySelectorAll(".lg-modal-project .lg-btn")].find((b) => (b.textContent || "").trim() === "\u5EFA\u597D");
          ok?.click();
          const made = (data.projects || []).find((p) => p.name === "\u7259\u79D1\u62CD\u7247");
          out.made = made ? made.entryIds : null;
          out.movedFromOld = data.projects[0].entryIds.includes("e-tooth-1");
          const pre = document.createElement("pre");
          pre.id = "probe";
          pre.textContent = JSON.stringify(out);
          document.body.appendChild(pre);
        }, 200);
      }, 250);
    }
  }
  void main();
})();
