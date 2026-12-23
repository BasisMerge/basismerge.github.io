(function () {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function navigation() {
    const nav = $("nav");
    const menu = $(".menu");
    const links = all("#sections a");
    const sections = links.map(link => $(link.hash));
    const expand = open => menu.setAttribute("aria-expanded", String(open));
    menu.onclick = () => expand(menu.getAttribute("aria-expanded") === "false");
    document.addEventListener("click", e => {
      if (!menu.contains(e.target)) expand(false);
    });
    nav.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        expand(false);
        menu.focus();
      }
    });
    function track() {
      const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      let active = 0;
      sections.forEach((section, i) => {
        if (bottom || section.getBoundingClientRect().top <= nav.offsetHeight + 45) active = i;
      });
      links.forEach((link, i) => {
        if (i === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    window.addEventListener("load", track);
    track();
  }

  function bindClose(dialog) {
    $("button", dialog).onclick = () => dialog.close();
    dialog.onclick = e => {
      if (e.target === dialog) dialog.close();
    };
  }

  function figures() {
    const dialog = $("#figure-viewer");
    if (!dialog.showModal) return; // The links also work as standalone PNGs.
    const viewport = $(".figure-scroll", dialog);
    bindClose(dialog);
    all(".paper-figure a").forEach(link => {
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = $("img", link).cloneNode();
        image.loading = "eager";
        viewport.replaceChildren(image);
        $("#figure-title").textContent = $("figcaption strong", link.parentElement).textContent;
        $("a", dialog).href = link.href;
        dialog.showModal();
        viewport.scrollTo(0, 0);
      };
    });
  }

  function gallery() {
    const grid = $("#gallery");
    const speed = $("#speed");
    const dialog = $("#real-world dialog");
    const player = $("video", dialog);
    let activeVideo;
    const cards = paper.tasks.map(task => {
      const card = document.createElement("article");
      const score = task.successes === undefined ? "" :
        `<span>${task.successes * 5}% (${task.successes}/20)</span>`;
      // Native controls provide click-to-toggle, keyboard playback and seeking.
      card.innerHTML = `
        <video controls muted loop playsinline preload="none" poster="${task.poster}" aria-label="${task.name}, ${task.policy}">
          <source src="${task.video}" type="video/mp4">
        </video>
        <div class="task-info">
          <h3>${task.name}</h3>
          <button aria-label="Enlarge ${task.name}" title="Enlarge video">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7"/></svg>
          </button>
          <div class="task-meta"><span class="${score ? "expert" : ""}">${task.policy}</span>${score}</div>
        </div>`;
      const video = $("video", card);
      $("button", card).onclick = () => {
        activeVideo = video;
        video.pause();
        $("#task-title").textContent = `${task.name} · ${task.policy}`;
        player.poster = task.poster;
        player.src = task.video;
        player.currentTime = video.currentTime;
        player.playbackRate = Number(speed.value);
        dialog.showModal();
        player.play().catch(() => {}); // Manual playback remains available.
      };
      grid.append(card);
      return card;
    });
    bindClose(dialog);
    dialog.onclose = () => {
      player.pause();
      if (player.readyState) activeVideo.currentTime = player.currentTime;
      player.removeAttribute("src");
      player.load();
    };
    speed.onchange = () => {
      all("#real-world video").forEach(video => {
        video.defaultPlaybackRate = video.playbackRate = Number(speed.value);
      });
    };

    let family = -1;
    let policy = -1;
    function filter() {
      let visible = 0;
      cards.forEach((card, i) => {
        const task = paper.tasks[i];
        card.hidden = (family >= 0 && family !== task.family) ||
          (policy >= 0 && policy !== Number(task.successes !== undefined));
        if (card.hidden) $("video", card).pause();
        else visible++;
      });
      $("#task-count").textContent = `${visible} tasks shown`;
    }
    function choices(root, labels, change) {
      labels.forEach((label, i) => {
        const button = document.createElement("button");
        button.textContent = label;
        button.setAttribute("aria-pressed", String(i === 0));
        button.onclick = () => {
          all("button", root).forEach(item => item.setAttribute("aria-pressed", String(item === button)));
          change(i - 1);
          filter();
        };
        root.append(button);
      });
    }
    choices($("#family"), ["All (16)", ...paper.families.map(f => `${f} (4)`)], i => family = i);
    choices($("#policy"), ["All", "Base Policy (8)", "Merged Experts (8)"], i => policy = i);
  }

  function tabs() {
    const buttons = all('[role="tab"]');
    function select(tab) {
      buttons.forEach(button => {
        const selected = button === tab;
        button.setAttribute("aria-selected", String(selected));
        button.tabIndex = selected ? 0 : -1;
        document.getElementById(button.getAttribute("aria-controls")).hidden = !selected;
      });
    }
    buttons.forEach((button, i) => {
      button.onclick = () => select(button);
      button.onkeydown = e => {
        const n = buttons.length;
        const keys = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 };
        const next = buttons[keys[e.key]];
        if (next) {
          e.preventDefault();
          select(next);
          next.focus();
        }
      };
    });
  }

  const reference = name => /^(Unmerged|Hybrid)/.test(name);
  const label = name => name.replace(/_(\w+)/, "<sub>$1</sub>");
  function table(root) {
    const key = root.dataset.table;
    const { caption, groups, columns, rows } = paper.tables[key];
    const merged = rows.filter(row => !reference(row[0]));
    const maxima = columns.map((_, i) => Math.max(...merged.map(row => row[i + 1])));
    function format(value, column) {
      if (column === "S/Rc" || column === "Router") return value;
      if (column === "Success") return `${value.toFixed(2)}%`;
      if (column === "Total" && key === "short") return `${value}/400`;
      if (key === "libero" || (groups && column !== "Mean")) return value.toLocaleString("en-US");
      return value.toFixed(2);
    }
    const headers = groups ? columns.slice(0, -1) : columns;
    const head = headers.map(c => `<th scope="col">${c.replace("Rc", "R<sub>c</sub>")}</th>`);
    const groupHead = groups ? groups.map(g => `<th colspan="2">${g}</th>`).join("") +
      `<th scope="col" rowspan="2">${columns[columns.length - 1]}</th></tr><tr>` : "";
    const body = rows.map(([name, ...values]) => {
      const ref = reference(name);
      const style = ref ? "ref" : name.startsWith("BasisMerge") ? "ours" : "";
      const cells = values.map((value, i) => {
        const text = format(value, columns[i]);
        const best = !ref && value === maxima[i];
        return `<td>${best ? `<strong>${text}</strong>` : text}</td>`;
      });
      return `<tr class="${style}"><th scope="row">${label(name)}</th>${cells.join("")}</tr>`;
    });
    const titleId = `table-${key}-title`;
    root.innerHTML = `<h3 class="table-title" id="${titleId}">${caption}</h3>
      <div class="scroll" tabindex="0" role="region" aria-labelledby="${titleId}">
      <table aria-labelledby="${titleId}">
      <thead><tr><th scope="col" rowspan="${groups ? 2 : 1}">Policy</th>${groupHead}${head.join("")}</tr></thead>
      <tbody>${body.join("")}</tbody></table></div>`;
  }

  // A single readout per figure, anchored to the visible part of the plot.
  function tooltips(root, plotLeft = 0) {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.hidden = true;
    tip.setAttribute("aria-hidden", "true");
    root.append(tip);
    function clear() {
      tip.hidden = true;
      const previous = $(".active", root);
      if (previous) previous.classList.remove("active");
    }
    const marks = all("[data-tip]", root);
    marks.forEach((mark, i) => {
      const show = () => {
        clear();
        mark.classList.add("active");
        tip.textContent = mark.dataset.tip;
        tip.hidden = false;
        const frame = root.getBoundingClientRect();
        const bounds = mark.getBoundingClientRect();
        const y = bounds.top - frame.top;
        const guide = $(".guide", mark);
        if (guide) {
          // The hit areas are asymmetric. Anchor to the guide and reserve the tick gutter.
          const x = guide.getBoundingClientRect().left - frame.left;
          const min = plotLeft + 8;
          const max = frame.width - 8;
          const gap = 12;
          const roomRight = max - x - gap;
          const roomLeft = x - gap - min;
          tip.style.maxWidth = `${Math.floor(Math.max(roomRight, roomLeft))}px`;
          const width = tip.getBoundingClientRect().width;
          const start = width <= roomRight ? x + gap : x - gap - width;
          tip.style.left = `${Math.max(min, Math.min(start, max - width))}px`;
          tip.style.top = `${y + 80}px`;
        } else {
          const x = bounds.left + bounds.width / 2 - frame.left;
          tip.style.left = `${Math.max(0, Math.min(x - tip.offsetWidth / 2, frame.width - tip.offsetWidth))}px`;
          tip.style.top = `${y - tip.offsetHeight - 8}px`;
        }
      };
      mark.addEventListener("pointerenter", show);
      mark.addEventListener("click", show);
      mark.addEventListener("focus", show);
      mark.addEventListener("blur", clear);
      mark.addEventListener("pointerleave", clear);
      // One tab stop per bar chart so a reader can skip the entire plot.
      if (!mark.classList.contains("sample")) {
        mark.tabIndex = i === 0 ? 0 : -1;
        mark.addEventListener("focus", () => {
          marks.forEach(item => { item.tabIndex = item === mark ? 0 : -1; });
        });
      }
      mark.onkeydown = e => {
        const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: marks.length - 1 }[e.key];
        if (marks[next]) {
          e.preventDefault();
          marks[next].focus();
        }
      };
    });
    root.onkeydown = e => { if (e.key === "Escape") clear(); };
    $(".scroll", root)?.addEventListener("scroll", () => {
      if (!root.contains(document.activeElement)) clear();
    });
  }

  function grid(left, right, y, minimum = 0) {
    return [0, 25, 50, 75, 100].filter(n => n >= minimum).map(n => `
      <path d="M${left} ${y(n)}H${right}" stroke="${n === minimum ? "#9CA3AF" : "#E5E7EB"}"/>
      <text x="${left - 9}" y="${y(n) + 4}" text-anchor="end">${n}%</text>`).join("");
  }

  function bars(root) {
    const key = root.parentElement.id;
    const { rows, columns, caption } = paper.tables[key];
    const libero = key === "libero";
    // Table 7 uses counts. Normalize suite bars by 500 and keep the overall rate.
    const categories = libero ? [...columns.slice(1, 5), "Overall"] : columns;
    const series = rows.map(([name, ...values], i) => ({
      name: name.replace("_", " ").replace(" (ref)", ""),
      values: libero ? [...values.slice(1, 5).map(count => count / 5), values[6]] : values,
      color: ["#D1D5DB", "#98A6B4", "#66788B", "#374151", "#B57B24", "#1F4E79"][i]
    }));
    const width = 900;
    const step = (width - 60) / categories.length;
    const bar = Math.min(22, step / 8);
    const minimum = libero ? 25 : 0;
    const y = n => 224 - 200 * (n - minimum) / (100 - minimum);
    const legend = series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("");
    const clusters = categories.map((category, i) => {
      const cx = 50 + step * (i + 0.5);
      const items = series.map((s, j) => {
        const value = s.values[i];
        const height = y(minimum) - y(value);
        const x = cx + (j - series.length / 2) * bar;
        const tip = `${category} · ${s.name}\n${value.toFixed(2)}% success`;
        return `<g tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">
          <rect x="${x + 1}" y="${y(value)}" width="${bar - 2}" height="${height}" fill="${s.color}"/>
          <rect x="${x}" y="${y(value) - 6}" width="${bar}" height="${height + 6}" fill="transparent"/>
        </g>`;
      });
      return `${items.join("")}<text x="${cx}" y="247" text-anchor="middle">${category}</text>`;
    });
    root.innerHTML = `<div class="legend">${legend}</div>
      <span class="sr">Use the left and right arrow keys to compare success rates.</span>
      <div class="scroll"><svg viewBox="0 0 ${width} 258" role="group" aria-label="${caption}">
        ${grid(50, 890, y, minimum)}${clusters.join("")}</svg></div>
      ${libero ? '<figcaption>Y-axis starts at 25% to highlight differences in success rates.</figcaption>' : ""}`;
    tooltips(root);
  }

  function sweep() {
    const root = $("#sweep");
    const points = paper.sweep;
    const width = root.clientWidth;
    const left = 48;
    const right = width - 18;
    const split = left + (right - left) * 0.325;
    const x = t => t <= 0.025 ? left + (split - left) * t / 0.025 :
      split + (right - split) * (t - 0.025) / 1.275;
    const y = n => 299 - 2.3 * n;
    const line = i => points.map(p => `${x(p[0])},${y(p[i])}`).join(" ");
    const ticks = width < 580 ? [0, 0.01, 0.025, 0.4, 0.7, 1, 1.3] :
      [0, 0.005, 0.01, 0.025, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3];
    const samples = points.map(([t, success, active], i) => {
      // Midpoints delimit contiguous hit areas even in the expanded interval.
      const cx = x(t);
      const start = i ? (cx + x(points[i - 1][0])) / 2 : left - 7;
      const end = i + 1 < points.length ? (cx + x(points[i + 1][0])) / 2 : right + 7;
      const tip = `λ = ${t}\nTask success: ${success.toFixed(2)}%\nActive directions: ${active.toFixed(4)}%`;
      return `<g class="sample" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">
        <path class="guide" d="M${cx} 64V299"/>
        <rect x="${cx - 3.5}" y="${y(active) - 3.5}" width="7" height="7" fill="#B57B24"/>
        <g fill="#1F4E79" stroke="white" stroke-width="1.2" transform="translate(${cx} ${y(success)})">
          ${t === 0.7 ? '<path d="M0 -8 8 0 0 8 -8 0Z"/>' : '<circle r="4.4"/>'}
        </g>
        <rect x="${start}" width="${end - start}" y="60" height="248" fill="transparent"/>
      </g>`;
    });
    root.innerHTML = `<div class="legend">
      <span><i class="solid"></i>Task success (%)</span>
      <span><i class="dashed"></i>Active source input directions (%)</span>
      </div>
      <svg width="100%" viewBox="0 0 ${width} 363" role="group" aria-label="Success and active directions by response threshold">
        <rect x="${left}" y="62" width="${split - left}" height="237" fill="#F3F4F6"/>
        ${grid(left, right, y)}
        <path d="M${split} 62V299" stroke="#9CA3AF"/>
        <g text-anchor="middle">
          ${ticks.map(t => `<text x="${x(t)}" y="321">${t}</text>`).join("")}
          <text x="${(left + right) / 2}" y="352">Response threshold (λ)</text>
          <text x="${(left + split) / 2}" y="48">Expanded</text>
        </g>
        <g class="annotations" fill="#1F4E79">
          <text x="${x(0.6) - 10}" y="24" text-anchor="end">Default 0.6</text>
          <text x="${x(0.7) + 10}" y="43">Peak 0.7</text>
          <path d="M${x(0.6) - 8} 29l8 8V86 M${x(0.7) + 8} 47l-8 8V83" stroke="#1F4E79" fill="none"/>
        </g>
        <polyline points="${line(1)}" fill="none" stroke="#1F4E79" stroke-width="2.5"/>
        <polyline points="${line(2)}" fill="none" stroke="#B57B24" stroke-width="2.5" stroke-dasharray="6 4"/>
        ${samples.join("")}
      </svg>`;
    tooltips(root, left);
  }

  function citation() {
    const code = $("pre code");
    const button = $("#copy");
    if (!paper.bibtex.trim()) return;
    code.textContent = paper.bibtex;
    button.hidden = false;
    let timer;
    button.onclick = async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(paper.bibtex);
        copied = true;
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(code);
        copied = document.execCommand("copy");
        if (copied) selection.removeAllRanges();
      }
      button.textContent = copied ? "Copied!" : "Select & copy";
      clearTimeout(timer);
      timer = setTimeout(() => button.textContent = "Copy", 2200);
    };
  }

  figures();
  gallery();
  tabs();
  all("[data-table]").forEach(table);
  all('[role="tabpanel"] .chart').forEach(bars);
  sweep();
  let plotWidth = $("#sweep").clientWidth;
  window.addEventListener("resize", () => {
    if ($("#sweep").clientWidth !== plotWidth) {
      plotWidth = $("#sweep").clientWidth;
      sweep();
    }
  });
  citation();
  navigation();
})();
