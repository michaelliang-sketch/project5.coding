/*
 * MANIFEST. - a vision board that feels like a letter to your future self
 * ----------------------------------------------------------------------
 * Flow of the app (st.step):
 *   -1  title page  ->  0..3  four questions  ->  98  "writing your letter"  ->  99  vision board
 *
 * Everything lives inside one function so nothing leaks into the global scope.
 * Read the file top to bottom: data -> state -> helpers -> screens -> export -> tour -> render().
 *
 * Search for the numbered banners (1. DATA, 2. STATE ...) to jump around.
 */

/* Optional AI + download helper. Inside Claude these exist; on a normal website they do not,
   so we fall back to a "not available" stub and the app uses its written fallbacks instead. */
var claude = window.claude || {
  use: function () {
    return Promise.resolve(null);
  },
};

(function () {
  // ========================================================================
  // 1. DATA
  // Fixed content: life areas, the four questions, fallback goals, color palettes,
  // fonts, and the search sites used by Find Inspiration.
  // ========================================================================
  var AREAS = [
    "Career",
    "Health",
    "Relationships",
    "Travel",
    "Creativity",
    "Money",
    "Home",
    "Personal growth",
    "Adventure",
    "Community",
    "Other",
  ];
  var QS = [
    { id: "name", t: "Hello! What’s your name?" },
    { id: "years", t: "How far into the future are you manifesting to?" },
    { id: "areas", t: "What are you calling in, {n}?" },
    { id: "moments", t: "Which of these moments feel like yours?" },
  ];
  var FB = {
    Career: [
      "I do work that lights me up and pays me well.",
      "I stopped pretending to love Mondays and still do great work.",
    ],
    Health: [
      "My body feels strong and rested every morning.",
      "I rest without apologizing for it.",
    ],
    Relationships: [
      "I’m surrounded by people who truly see me.",
      "I stopped chasing people who never showed up for me.",
    ],
    Travel: [
      "I’m watching a sunrise in a place I’ve always dreamed of.",
      "I travel slow and skip the famous lines.",
    ],
    Creativity: [
      "I spend my days making things I’m proud of.",
      "I make things badly on purpose and love every second.",
    ],
    Money: [
      "I feel secure and free with my money.",
      "I stopped comparing my bank account to strangers online.",
    ],
    Home: [
      "I come home to a space that feels like mine.",
      "My home is a little messy and completely mine.",
    ],
    "Personal growth": [
      "I trust myself more than I ever have.",
      "I quit optimizing myself and somehow got better.",
    ],
    Adventure: [
      "I say yes to adventures that once scared me.",
      "I say no to the adventures I only wanted to post about.",
    ],
    Community: [
      "I belong to a community that lifts me up.",
      "I left the group chat and found my people.",
    ],
  };
  var PAL = ["#fbf7ef", "#f0e4d0", "#e4d0b4", "#d6b996", "#c4a07c"];
  var BGS = ["#f7f0e3", "#efe4d2", "#e6d6bd", "#fbf7ef", "#d8c3a5", "#5b4636"];
  var CAREER =
    /career|job|work|profession|business|company|promot|salary|boss|client|freelanc|design|engineer|develop|manager|leader|startup|industry|skill|hire|portfolio/i;
  var DEF = "sans";
  var FONTS = {
    sans: { name: "Clean", css: "'Jost',system-ui,sans-serif", fam: "Jost" },
    soft: { name: "Soft", css: "'DM Sans',system-ui,sans-serif", fam: "DM Sans" },
    serif: {
      name: "Classic",
      css: "'Cormorant Garamond',Georgia,serif",
      fam: "Cormorant Garamond",
    },
    elegant: { name: "Elegant", css: "'Italiana',Georgia,serif", fam: "Italiana" },
  };
  var SITES = {
    linkedin_posts: ["LinkedIn", "https://www.linkedin.com/search/results/content/?keywords="],
    linkedin_people: ["LinkedIn", "https://www.linkedin.com/search/results/people/?keywords="],
    medium: ["Medium", "https://medium.com/search?q="],
    substack: ["Substack", "https://www.google.com/search?q=site%3Asubstack.com+"],
    blogs: ["Blogs", "https://medium.com/search?q="],
    reddit: ["Reddit", "https://www.reddit.com/search/?q="],
    youtube: ["YouTube", "https://www.youtube.com/results?search_query="],
    courses: ["Courses", "https://www.coursera.org/search?query="],
    maps: ["Maps", "https://www.google.com/maps/search/?api=1&query="],
    flights: ["Flights", "https://www.google.com/travel/flights?q="],
    images: ["Images", "https://www.google.com/search?tbm=isch&q="],
    pinterest: ["Pinterest", "https://www.pinterest.com/search/pins/?q="],
    unsplash: ["Unsplash", "https://unsplash.com/s/photos/"],
    tiktok: ["TikTok", "https://www.tiktok.com/search?q="],
    pexels: ["Pexels", "https://www.pexels.com/search/"],
    web: ["Google", "https://www.google.com/search?q="],
  };
  var SZ = { s: [150, 120, 15], m: [210, 160, 18], l: [290, 215, 22] };
  // ========================================================================
  // 2. STATE + SMALL HELPERS
  // `st` is the single object that holds everything the app knows.
  // Screens read from it and call render() to redraw.
  // ========================================================================
  var st = {
    step: -1,
    a: { areas: [], picks: [], custom: [] },
    board: null,
    goals: [],
    sel: null,
    err: "",
    sugg: null,
    suggKey: "",
    tok: 0,
    open: {},
  };
  var app = document.getElementById("app");
  window.addEventListener("dragover", function (e) {
    e.preventDefault();
  });
  window.addEventListener("drop", function (e) {
    e.preventDefault();
  });
  // Create an element: tag, class name, optional text.
  function el(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  }
  // Returns the dandelion logo as an SVG element, size n.
  function star(n) {
    var d = el("div", "star"),
      S = "",
      f1 = function (v) {
        return v.toFixed(1);
      },
      sw = Math.max(2, +(110 / n).toFixed(1)),
      fw = (sw * 0.6).toFixed(2);
    function lf(bx, by, tx, ty, w) {
      var dx = tx - bx,
        dy = ty - by,
        L = Math.sqrt(dx * dx + dy * dy),
        px = -dy / L,
        py = dx / L,
        A = [],
        B = [];
      for (var i = 1; i <= 7; i++) {
        var t = i / 7,
          k = Math.sin(Math.PI * t) * w * (i % 2 ? 1 : 0.6),
          x = bx + dx * t,
          y = by + dy * t;
        A.push(f1(x + px * k) + " " + f1(y + py * k));
        B.unshift(f1(x - px * k) + " " + f1(y - py * k));
      }
      return (
        '<path d="M' +
        bx +
        " " +
        by +
        "L" +
        A.join("L") +
        "L" +
        B.join("L") +
        'Z" fill="#f7f0e3"/><path d="M' +
        bx +
        " " +
        by +
        "L" +
        tx +
        " " +
        ty +
        '" fill="none" stroke-width="' +
        fw +
        '"/>'
      );
    }
    [
      [28, 160, 12],
      [172, 158, 12],
      [34, 232, 11],
      [168, 228, 11],
      [84, 150, 9],
      [118, 236, 8],
    ].forEach(function (l) {
      S += lf(100, 214, l[0], l[1], l[2]);
    });
    S +=
      '<path d="M100 214C96 176 66 146 62 93M100 214C102 180 98 150 100 112M100 214C108 170 140 136 140 79" fill="none" stroke-width="' +
      (sw * 1.2).toFixed(2) +
      '"/>';
    S +=
      '<path d="M93 112C90 98 95 88 100 84C105 88 110 98 107 112Z" fill="#f7f0e3"/><path d="M100 84L100 112M95 112L89 122M105 112L111 122" fill="none" stroke-width="' +
      fw +
      '"/>';
    var cx = 62,
      cy = 66;
    for (var i = 0; i < 18; i++) {
      if (i === 5) continue;
      var a = (i * Math.PI * 2) / 18,
        ca = Math.cos(a),
        sa = Math.sin(a),
        x2 = cx + 27 * ca,
        y2 = cy + 27 * sa;
      S +=
        '<path stroke-width="' +
        fw +
        '" fill="none" d="M' +
        f1(cx + 7 * ca) +
        " " +
        f1(cy + 7 * sa) +
        "L" +
        f1(x2) +
        " " +
        f1(y2) +
        "M" +
        f1(x2) +
        " " +
        f1(y2) +
        "l" +
        f1(5 * Math.cos(a + 0.9)) +
        " " +
        f1(5 * Math.sin(a + 0.9)) +
        "M" +
        f1(x2) +
        " " +
        f1(y2) +
        "l" +
        f1(5 * Math.cos(a - 0.9)) +
        " " +
        f1(5 * Math.sin(a - 0.9)) +
        "M" +
        f1(x2) +
        " " +
        f1(y2) +
        "l" +
        f1(5 * ca) +
        " " +
        f1(5 * sa) +
        '"/>';
    }
    S +=
      '<circle cx="62" cy="66" r="7" fill="#f7f0e3"/><circle cx="62" cy="66" r="2.6" fill="#5b4636" stroke="none"/><path d="M96 30l6-4M101 26l-2 6" fill="none" stroke-width="' +
      fw +
      '"/>';
    var fx = 140,
      fy = 52,
      P = [];
    for (var j = 0; j < 44; j++) {
      var b2 = (j * Math.PI * 2) / 44,
        r = j % 2 ? 21 : 27;
      P.push(f1(fx + r * Math.cos(b2)) + " " + f1(fy + r * Math.sin(b2)));
    }
    S +=
      '<path d="M' +
      P.join("L") +
      'Z" fill="#f7f0e3"/><circle cx="140" cy="52" r="10" fill="none" stroke-width="' +
      fw +
      '"/>';
    for (var m = 0; m < 12; m++) {
      var g2 = (m * Math.PI) / 6;
      S +=
        '<path d="M' +
        f1(fx + 11 * Math.cos(g2)) +
        " " +
        f1(fy + 11 * Math.sin(g2)) +
        "L" +
        f1(fx + 19 * Math.cos(g2)) +
        " " +
        f1(fy + 19 * Math.sin(g2)) +
        '" fill="none" stroke-width="' +
        fw +
        '"/>';
    }
    d.innerHTML =
      '<svg width="' +
      n +
      '" height="' +
      Math.round(n * 1.2) +
      '" viewBox="0 0 200 240" style="overflow:visible"><g class="dand" style="filter:url(#wob2)" fill="none" stroke="#5b4636" stroke-width="' +
      sw +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      S +
      "</g></svg>";
    return d;
  }
  // The name the person typed, or "friend" if empty.
  function nm() {
    return (st.a.name || "").trim() || "friend";
  }
  // Replaces {n} in a question with the name.
  function sub(s) {
    return s.replace(/\{n\}/g, nm());
  }
  // Year of the future date (used in AI prompts).
  function fy() {
    return st.a.unknown
      ? null
      : st.a.target
        ? +st.a.target.slice(0, 4)
        : !st.a.years
          ? null
          : 2026 + Math.round(st.a.years);
  }
  function areaList() {
    return st.a.areas
      .filter(function (x) {
        return x !== "Other";
      })
      .concat(
        st.a.areas.indexOf("Other") > -1 && (st.a.other || "").trim() ? [st.a.other.trim()] : [],
      );
  }
  // Today as a long date, e.g. "December 7, 2026".
  function todayStr() {
    return new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
  // The future date the person chose, as a long date string.
  function dateStr() {
    if (st.a.unknown) return "Someday";
    if (st.a.target) {
      var p = st.a.target.split("-");
      return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
    if (!st.a.years) return "Someday";
    var d = new Date();
    d.setFullYear(d.getFullYear() + Math.round(st.a.years));
    return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }
  function when() {
    return fy()
      ? "The person is looking " + Math.round(st.a.years) + " years ahead, to " + fy() + "."
      : "The person is looking into an open-ended, unknown future with no date; write timelessly.";
  }
  // Saves board, goals and answers to localStorage.
  function save() {
    try {
      localStorage.setItem(
        "vb3",
        JSON.stringify({
          board: st.board,
          goals: st.goals,
          a: { name: st.a.name, years: st.a.years, target: st.a.target, unknown: st.a.unknown },
        }),
      );
    } catch (e) {}
  }
  // Reads the saved board back from localStorage (or null).
  function load() {
    try {
      var v = localStorage.getItem("vb3");
      return v ? JSON.parse(v) : null;
    } catch (e) {
      return null;
    }
  }
  // Picks black or white text for readability on a background color.
  function ink(hex) {
    var h = (hex || "#ffffff").replace("#", "");
    if (h.length === 3) h = h.replace(/(.)/g, "$1$1");
    if (h.length !== 6) return "#5a4330";
    var r = parseInt(h.substr(0, 2), 16),
      g = parseInt(h.substr(2, 2), 16),
      b = parseInt(h.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#5a4330" : "#ffffff";
  }
  function rgbHex(s) {
    var m = String(s).match(/\d+(\.\d+)?/g) || [255, 255, 255];
    return (
      "#" +
      [0, 1, 2]
        .map(function (i) {
          return ("0" + Math.round(+m[i]).toString(16)).slice(-2);
        })
        .join("")
    );
  }
  function lurl(l) {
    var q = l.q;
    return (SITES[l.site] || SITES.web)[1] + encodeURIComponent(q);
  }
  // Cleans up a pasted link; returns null if it is not a real web address.
  function safeUrl(v) {
    v = (v || "").trim();
    if (!v || /\s/.test(v) || !/^(https?:\/\/|www\.)/i.test(v)) return null;
    v = v.replace(/^http:\/\//i, "https://");
    if (!/^https:\/\//i.test(v)) v = "https://" + v;
    try {
      var u = new URL(v);
      return u.hostname.indexOf(".") > 0 ? u.href : null;
    } catch (e) {
      return null;
    }
  }
  // Short site name from a URL ("reddit.com" -> "reddit").
  function siteOf(u) {
    var h = hostOf(u).split("."),
      n = h.length;
    if (n < 2) return h[0] || "";
    return /^(co|com|org|net|gov|edu|ac)$/.test(h[n - 2]) && n > 2 ? h[n - 3] : h[n - 2];
  }
  // Hostname from a URL, without "www.".
  function hostOf(u) {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch (e) {
      return "";
    }
  }
  // Date -> "YYYY-MM-DD".
  function iso(d) {
    d = d || new Date();
    return (
      d.getFullYear() +
      "-" +
      ("0" + (d.getMonth() + 1)).slice(-2) +
      "-" +
      ("0" + d.getDate()).slice(-2)
    );
  }
  // "YYYY-MM-DD" -> short readable date shown on cards.
  function fmt(s) {
    var m = /^(\d+)-(\d+)-(\d+)$/.exec(s || "");
    return m
      ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "";
  }
  // The tilt of a card in degrees (random-looking but stable per card).
  function rot(t) {
    if (typeof t.r === "number") return t.r;
    var n = 0;
    for (var i = 0; i < t.id.length; i++) n += t.id.charCodeAt(i);
    return ((n % 7) - 3) * 0.6;
  }
  // Fades the page out, then runs f.
  function go(f) {
    if (app.classList.contains("out")) return;
    app.classList.add("out");
    setTimeout(f, 420);
  }
  // Finds the paper texture image path from the CSS variable --cork.
  function texUrl() {
    var m = /url\(["']?([^"')]+)["']?\)/.exec(
      getComputedStyle(document.documentElement).getPropertyValue("--cork"),
    );
    return m ? m[1] : "";
  }
  function uid() {
    return Math.random().toString(36).slice(2, 8);
  }
  var _mc = document.createElement("canvas").getContext("2d");
  // Works out a card's width, height and font size from its size settings.
  function dm(t) {
    var s = SZ[t.size] || SZ.m,
      w = t.w || s[0],
      f = t.fs || s[2],
      h = t.h || s[1],
      cap = 44,
      nh = 0,
      ph = hasPh(t);
    if (t.text) {
      var fo = FONTS[t.font] || FONTS[DEF];
      _mc.font = f + "px " + fo.css;
      nh = wrap(_mc, t.text, w - (ph ? 24 : 28)).length * f * 1.25;
    }
    if (ph) {
      cap = Math.max(44, Math.ceil(nh) + 28);
      h = Math.max(h, 10 + (t.h ? 80 : s[1] - 54) + cap);
    } else h = Math.max(h, Math.ceil(nh) + 38);
    return { w: w, h: Math.round(h), f: f, c: cap };
  }
  // True if the card has an uploaded photo.
  function hasPh(t) {
    return typeof t.photo === "string" && t.photo.indexOf("data:image/") === 0;
  }
  // The spinning logo + message shown while the letter is "written".
  function loading(h) {
    var c = el("div", "loading");
    c.appendChild(star(40));
    c.appendChild(el("div", "", h));
    return c;
  }
  // Resets the page chrome before a screen is drawn.
  function shell(top) {
    document.body.classList.remove("pn", "pnmin");
    app.innerHTML = "";
    if (top) {
      var tp = el("div", "top");
      tp.appendChild(star(34));
      tp.appendChild(el("b", "", "Manifest."));
      tp.onclick = function () {
        st.step = -1;
        render();
      };
      app.appendChild(tp);
    }
  }

  // ========================================================================
  // 3. SCREEN: TITLE PAGE
  // The kraft envelope with the dandelion logo (step -1).
  // ========================================================================
  function renderIntro() {
    shell(false);
    var ew = el("div", "envw"),
      ei = el("div", "envi"),
      ef = el("div", "envf"),
      eb = el("div", "envb"),
      bd = el("div", "ly bd"),
      lt = el("div", "let"),
      fl = el("div", "fl"),
      fa = el("div", "a"),
      fc = el("div", "c");
    fl.appendChild(fa);
    fl.appendChild(fc);
    var lw = el("div", "lw");
    lw.appendChild(lt);
    eb.appendChild(bd);
    eb.appendChild(fl);
    eb.appendChild(lw);
    ei.appendChild(ef);
    ei.appendChild(eb);
    ew.appendChild(ei);
    var h = el("div", "hero");
    ef.appendChild(star(130));
    ef.appendChild(el("div", "lbl", "A vision board studio"));
    ef.appendChild(el("h1", "", "Manifest."));
    ef.appendChild(el("p", "", "a letter to the life you’re calling in."));
    var r = el("div", "btns"),
      busy = 0,
      b = el("button", "pill pri", "Begin");
    b.onclick = function () {
      if (busy) return;
      busy = 1;
      var keep = app,
        box = document.createElement("div");
      app = box;
      st.step = 0;
      try {
        renderQ();
      } catch (e) {}
      app = keep;
      var gp = box.querySelector(".paper.letter");
      if (gp) {
        gp.classList.remove("sheetup", "unfurl");
        gp.style.boxShadow = "none";
        lt.appendChild(gp);
      }
      st.sd = 0;
      st.sdf = 0;
      var s1 = ef.querySelector(".star"),
        h1 = ef.querySelector("h1");
      [s1, h1].forEach(function (n) {
        n.style.transition = "opacity .35s";
        n.style.opacity = "0";
      });
      var vh = innerHeight,
        sw = Math.min(660, innerWidth),
        er = ew.getBoundingClientRect(),
        H = er.height,
        t0 = er.top,
        t1 = t0 + 0.24 * vh,
        l0 = t1 + 0.04 * H,
        E = vh - t1;
      lt.style.width = sw + "px";
      lt.style.height = vh + "px";
      lt.style.marginLeft = -sw / 2 + "px";
      ew.style.setProperty("--dd", 0.24 * vh + E + "px");
      ew.style.setProperty("--lt", -(l0 + E) + "px");
      ew.classList.add("flip");
      setTimeout(function () {
        ew.classList.add("open");
      }, 320);
      setTimeout(function () {
        ew.classList.add("rise");
        whoosh(innerWidth / 2, innerHeight + 40, innerWidth / 2, -60, {
          n: 13,
          spread: Math.min(660, innerWidth),
          dur: 850,
        });
      }, 800);
      setTimeout(function () {
        var q = lt.getBoundingClientRect();
        window.__fl = { l: q.left, t: q.top, w: q.width, h: q.height };
        st.step = 0;
        st.fi = 3;
        render();
      }, 1750);
    };
    r.appendChild(b);

    var sk = el("button", "pill", "Skip to my board");
    sk.onclick = function () {
      go(function () {
        st.board = {
          dear: nm(),
          dated: dateStr(),
          title: "My Vision Board",
          subtitle: "",
          tiles: [],
          dates: true,
        };
        st.goals = [{ id: uid(), text: "Add to your board", links: [], generic: true }];
        st.sel = null;
        save();
        st.step = 99;
        render();
      });
    };
    r.appendChild(sk);
    var sv = load();
    if (sv && sv.board) {
      var l = el("button", "pill soft", "Open saved board");
      l.onclick = function () {
        st.board = sv.board;
        st.goals = sv.goals || [];
        if (sv.a) {
          st.a.name = sv.a.name;
          st.a.years = sv.a.years;
          st.a.target = sv.a.target;
          st.a.unknown = sv.a.unknown;
        }
        st.step = 99;
        render();
      };
      r.appendChild(l);
    }
    ef.appendChild(r);
    h.appendChild(ew);
    app.appendChild(h);
    setTimeout(function () {
      var sl = ef.querySelector(".star");
      if (sl && document.body.contains(sl) && !busy) {
        var q = sl.getBoundingClientRect();
        whoosh(q.left - 220, q.top + q.height * 0.55, q.right + 220, q.top + q.height * 0.3, {
          n: 7,
          spread: q.height * 0.9,
          dur: 950,
          len: 0.8,
        });
      }
    }, 550);
  }

  // Smoothly grows the first question paper out of the title envelope.
  function flipIn(pp) {
    var f = window.__fl;
    window.__fl = null;
    if (!f) return;
    var r = pp.getBoundingClientRect(),
      sx = f.w / r.width,
      sy = f.h / r.height;
    pp.style.transformOrigin = "0 0";
    pp.style.transition = "none";
    pp.style.boxShadow = "0 0 70px rgba(91,70,54,0)";
    pp.style.transform =
      "translate(" + (f.l - r.left) + "px," + (f.t - r.top) + "px) scale(" + sx + "," + sy + ")";
    var ls = null,
      hd = [],
      tp = document.querySelector(".top");
    if (tp) {
      tp.style.animation = "topin 1.1s .9s ease both";
      setTimeout(function () {
        tp.style.animation = "";
      }, 2300);
    }
    void pp.offsetWidth;
    requestAnimationFrame(function () {
      pp.style.transition = "transform .9s cubic-bezier(.22,.8,.2,1),box-shadow 1.5s .5s";
      pp.style.transform = "none";
      pp.style.boxShadow = "";
      [ls].concat([].slice.call(hd)).forEach(function (n) {
        if (n) n.style.opacity = "";
      });
      setTimeout(function () {
        pp.style.transition = "";
        pp.style.transformOrigin = "";
      }, 2400);
    });
  }
  function curKey() {
    return [nm(), st.a.unknown ? "u" : st.a.target || st.a.years, areaList().join()].join("|");
  }
  // Builds the list of pre-written "moments" for question 4.
  function loadSugg() {
    var r = [];
    areaList().forEach(function (x) {
      var p = FB[x];
      if (p) {
        r.push(p[0], p[1]);
      } else {
        var o = String(x).trim().toLowerCase();
        r.push(
          "I’m living out my dream of " + o + ".",
          "I stopped asking permission to chase " + o + ".",
        );
      }
    });
    var seen = {};
    r = r.filter(function (x) {
      var k = x.toLowerCase();
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
    st.suggKey = curKey();
    st.a.picks = [];
    st.a.custom = [];
    st.sugg = r;
    if (st.step === 3 && st.fill) st.fill();
  }
  // ========================================================================
  // 4. ANIMATION HELPERS
  // Wind streaks, the name/date that flies into the letter greeting.
  // ========================================================================
  // Draws wind streaks travelling from (x0,y0) to (x1,y1).
  function whoosh(x0, y0, x1, y1, o) {
    o = o || {};
    if (!document.body.animate) return;
    var n = o.n || 9,
      dur = o.dur || 800,
      sp = o.spread || 120,
      ang = Math.atan2(y1 - y0, x1 - x0),
      L = document.getElementById("woosh");
    if (!L) {
      L = document.createElement("div");
      L.id = "woosh";
      document.body.appendChild(L);
    }
    for (var i = 0; i < n; i++) {
      var len = (60 + Math.random() * 160) * (o.len || 1),
        off = (Math.random() - 0.5) * sp,
        px = -Math.sin(ang) * off,
        py = Math.cos(ang) * off,
        q = document.createElement("i");
      q.className = "wsh";
      q.style.width = len + "px";
      q.style.height = 2 + Math.random() * 2.2 + "px";
      L.appendChild(q);
      var tr = function (x, y) {
          return "translate(" + x + "px," + y + "px) rotate(" + ang + "rad)";
        },
        d = dur * (0.75 + Math.random() * 0.5),
        an = q.animate(
          [
            { transform: tr(x0 + px, y0 + py), opacity: 0 },
            { opacity: 0.95, offset: 0.22 },
            { transform: tr(x1 + px, y1 + py), opacity: 0 },
          ],
          {
            duration: d,
            delay: Math.random() * dur * 0.35,
            easing: "cubic-bezier(.3,.1,.4,1)",
            fill: "both",
          },
        );
      an.onfinish = function (e) {
        var t = e.target && e.target.effect && e.target.effect.target;
        if (t) t.remove();
      };
    }
  }
  // Makes the name or date fly from the input up into the letter greeting.
  function mkfly(inp, pp, kind) {
    var ir = inp.getBoundingClientRect(),
      pr = pp.getBoundingClientRect(),
      f = el("div", "fly"),
      tt = pr.top + (window.innerWidth > 760 ? 28 : 66);
    f.textContent = kind === "head" ? nm() : dateStr();
    var dw = 0,
      dz = null;
    if (kind === "head") {
      dz = el("div", "fly2", "Dear ");
      dz.style.left = pr.left + 44 + "px";
      dz.style.top = tt + "px";
      document.body.appendChild(dz);
      dw = dz.offsetWidth;
      f._x = dz;
    }
    var dsp = null,
      lh0 = pp.querySelector(".lhead");
    if (kind !== "head" && lh0) {
      lh0.textContent = "Dear " + nm() + " ";
      var inn = el("span", "", "in");
      inn.style.opacity = "0";
      inn.style.transition = "opacity .5s";
      lh0.appendChild(inn);
      setTimeout(function () {
        inn.style.opacity = "1";
      }, 40);
      lh0.appendChild(document.createTextNode(" "));
      dsp = el("span", "", dateStr());
      dsp.style.visibility = "hidden";
      lh0.appendChild(dsp);
      var cm0 = el("span", "", ",");
      cm0.style.visibility = "hidden";
      lh0.appendChild(cm0);
      lh0.classList.remove("ph");
    }
    var phn = kind === "head" ? lh0 : null;
    if (phn) phn.style.visibility = "hidden";
    document.body.appendChild(f);
    f.style.fontSize = "24px";
    var w2 = f.offsetWidth;
    f.style.fontSize = "30px";
    var w = f.offsetWidth,
      h = f.offsetHeight;
    f.style.left = ir.left + ir.width / 2 - w / 2 + "px";
    f.style.top = ir.top + ir.height / 2 - h / 2 + "px";
    inp.style.color = "transparent";
    inp.style.caretColor = "transparent";
    if (inp.classList.contains("dsel")) {
      inp.style.transition = "opacity .25s";
      inp.style.opacity = "0";
    }
    var fl =
      kind === "head"
        ? pr.left + 44 + dw
        : dsp
          ? dsp.getBoundingClientRect().left
          : pr.right - 44 - w2;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        f.classList.add("go");
        if (dz) dz.classList.add("go");
        f.style.left = fl + "px";
        f.style.top = tt + "px";
        f.style.fontSize = "24px";
      });
    });
    return f;
  }
  // ========================================================================
  // 5. SCREENS: THE FOUR QUESTIONS
  // One function draws whichever question st.step points at (0-3).
  // ========================================================================
  function renderQ() {
    var q = QS[st.step],
      a = st.a,
      fi0 = st.sdf;
    shell(true);
    var pp = el(
        "div",
        "paper letter" + (st.sdf === 2 ? " unfurl" : st.sdf === 1 ? " sheetup" : ""),
      ),
      c = el("div", "lscroll" + (st.sd ? " in-" + (st.sd > 0 ? "up" : "down") : ""));
    st.sd = 0;
    st.sdf = 0;
    pp.appendChild(c);
    if (st.step >= 1) {
      var lhq = el("div", "lhead");
      lhq.appendChild(el("span", "hdr", "Dear "));
      lhq.appendChild(el("span", "hn", nm()));
      if (st.step >= 2) {
        lhq.appendChild(el("span", "hd", " in " + dateStr()));
        lhq.appendChild(el("span", st.step === 2 ? "cm" : "cm0", ","));
      }
      pp.appendChild(lhq);
    }
    c.appendChild(
      el(
        "div",
        "chap",
        "Question " +
          ["I", "II", "III", "IV"][st.step] +
          "  ·  0" +
          (st.step + 1) +
          " / 0" +
          QS.length,
      ),
    );
    c.appendChild(el("h2", "q", sub(q.t)));
    var body = el("div");
    c.appendChild(body);
    var row = el("div", "row"),
      back = el("button", "pill", "Back"),
      next = el("button", "pill pri", st.step === QS.length - 1 ? "Make my board" : "Next");
    function ok() {
      if (q.id === "name") return !!(a.name || "").trim();
      if (q.id === "years") return !!a.unknown || !!a.target;
      if (q.id === "areas")
        return a.areas.length > 0 && (a.areas.indexOf("Other") < 0 || !!(a.other || "").trim());
      return a.picks.length > 0;
    }
    function upd() {
      next.disabled = !ok();
    }
    function chip(label, on, fn, cls) {
      var b = el("button", "chip " + (cls || ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", on);
      b.onclick = fn;
      return b;
    }
    if (q.id === "name") {
      var i = el("input", "line");
      i.type = "text";
      i.placeholder = "your name";
      i.value = a.name || "";
      i.oninput = function () {
        a.name = i.value;
        upd();
      };
      i.onkeydown = function (e) {
        if (e.key === "Enter" && ok()) next.click();
      };
      body.appendChild(i);
      if (window.innerWidth > 700)
        setTimeout(function () {
          i.focus();
        }, 0);
    } else if (q.id === "years") {
      var MO = [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ],
        now = new Date(),
        td = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        sw = el("div", "dsel"),
        sm = document.createElement("select"),
        sd = document.createElement("select"),
        sy = document.createElement("select");
      function opt(se, v, t) {
        var o = document.createElement("option");
        o.value = v;
        o.textContent = t;
        se.appendChild(o);
      }
      sm.setAttribute("aria-label", "Month");
      sd.setAttribute("aria-label", "Day");
      sy.setAttribute("aria-label", "Year");
      opt(sm, "", "Month");
      MO.forEach(function (m, i) {
        opt(sm, i, m);
      });
      opt(sy, "", "Year");
      for (var yy = now.getFullYear(); yy <= now.getFullYear() + 100; yy++) opt(sy, yy, yy);
      function fillD() {
        var n =
            sm.value !== "" && sy.value !== ""
              ? new Date(+sy.value, +sm.value + 1, 0).getDate()
              : 31,
          cur = sd.value;
        sd.innerHTML = "";
        opt(sd, "", "Day");
        for (var d = 1; d <= n; d++) opt(sd, d, d);
        if (cur && +cur <= n) sd.value = cur;
      }
      fillD();
      if (a.target && !a.unknown) {
        var tp = a.target.split("-");
        sy.value = tp[0];
        sm.value = +tp[1] - 1;
        fillD();
        sd.value = +tp[2];
      }
      lim();
      var uw = el("div", "chips");
      uw.style.marginTop = "18px";
      function dr() {
        uw.innerHTML = "";
        uw.appendChild(
          chip("or, into the unknown", !!a.unknown, function () {
            a.unknown = !a.unknown;
            if (a.unknown) {
              sm.value = "";
              sd.value = "";
              sy.value = "";
              fillD();
              lim();
              a.target = null;
              a.years = null;
            }
            dr();
            upd();
          }),
        );
      }
      function lim() {
        var cy = now.getFullYear(),
          cmn = now.getMonth(),
          y = sy.value === "" ? null : +sy.value,
          m = sm.value === "" ? null : +sm.value;
        [].forEach.call(sm.options, function (o) {
          if (o.value === "") return;
          o.disabled = y === cy && +o.value < cmn;
          if (o.disabled && sm.value === o.value) sm.value = "";
        });
        m = sm.value === "" ? null : +sm.value;
        [].forEach.call(sd.options, function (o) {
          if (o.value === "") return;
          o.disabled = y === cy && m === cmn && +o.value <= now.getDate();
          if (o.disabled && sd.value === o.value) sd.value = "";
        });
      }
      function sync() {
        fillD();
        lim();
        if (sm.value !== "" && sd.value !== "" && sy.value !== "") {
          var t = new Date(+sy.value, +sm.value, +sd.value);
          if (t > td) {
            a.target = iso(t);
            a.years = (t - td) / 31557600000;
            a.unknown = false;
          } else {
            a.target = null;
            a.years = null;
          }
        } else {
          a.target = null;
          a.years = null;
        }
        dr();
        upd();
      }
      [sm, sd, sy].forEach(function (se) {
        se.onchange = sync;
        sw.appendChild(se);
      });
      dr();
      body.appendChild(sw);
      body.appendChild(uw);
    } else if (q.id === "areas") {
      var w2 = el("div", "chips"),
        ow = el("div", "own");
      ow.style.display = "none";
      var oi = el("input", "line sm");
      oi.type = "text";
      oi.placeholder = "what else?";
      oi.value = a.other || "";
      oi.oninput = function () {
        a.other = oi.value;
        upd();
      };
      ow.appendChild(oi);
      function d2() {
        w2.innerHTML = "";
        AREAS.forEach(function (o) {
          w2.appendChild(
            chip(o, a.areas.indexOf(o) > -1, function () {
              var ix = a.areas.indexOf(o);
              if (ix > -1) a.areas.splice(ix, 1);
              else a.areas.push(o);
              d2();
              upd();
            }),
          );
        });
        ow.style.display = a.areas.indexOf("Other") > -1 ? "flex" : "none";
      }
      d2();
      body.appendChild(w2);
      body.appendChild(ow);
    } else {
      var fill = function () {
        body.innerHTML = "";
        if (!st.sugg) {
          body.appendChild(loading("Imagining your future…"));
          upd();
          return;
        }
        var w3 = el("div", "chips col");
        var d3 = function () {
          w3.innerHTML = "";
          st.sugg.concat(a.custom).forEach(function (o) {
            w3.appendChild(
              chip(
                o,
                a.picks.indexOf(o) > -1,
                function () {
                  var ix = a.picks.indexOf(o);
                  if (ix > -1) a.picks.splice(ix, 1);
                  else a.picks.push(o);
                  d3();
                  upd();
                },
                "long",
              ),
            );
          });
        };
        d3();
        body.appendChild(w3);
        var own = el("div", "own"),
          oi2 = el("input", "line sm");
        oi2.type = "text";
        oi2.placeholder = "…or write your own";
        var ad = el("button", "pill sm", "Add");
        var addOwn = function () {
          var v = oi2.value.trim();
          if (v && a.custom.indexOf(v) < 0 && st.sugg.indexOf(v) < 0) {
            a.custom.push(v);
            a.picks.push(v);
            oi2.value = "";
            d3();
            upd();
          }
        };
        ad.onclick = addOwn;
        oi2.onkeydown = function (e) {
          if (e.key === "Enter") addOwn();
        };
        own.appendChild(oi2);
        own.appendChild(ad);
        body.appendChild(own);
        upd();
      };
      st.fill = fill;
      if (st.suggKey !== curKey()) loadSugg();
      fill();
    }
    function slide(d) {
      if (/exit/.test(c.className)) return;
      var fl = null,
        inp = body.querySelector("input.line,.dsel");
      if (d > 0 && inp && st.step < 2) fl = mkfly(inp, pp, st.step === 0 ? "head" : "date");
      if (d < 0) {
        var lq = pp.querySelector(".lhead");
        if (lq)
          [].forEach.call(
            lq.querySelectorAll(st.step >= 2 ? ".hd,.cm,.cm0" : ".hdr,.hn"),
            function (n) {
              n.classList.add("fo");
            },
          );
      }
      c.classList.add(d > 0 ? "exit-up" : "exit-down");
      var wr = pp.getBoundingClientRect(),
        wx = wr.left + wr.width / 2;
      whoosh(wx, d > 0 ? innerHeight + 30 : -30, wx, d > 0 ? -60 : innerHeight + 60, {
        n: 13,
        spread: Math.min(wr.width, 560),
        dur: 750,
      });
      setTimeout(function () {
        st.step += d;
        st.slide = d;
        render();
        if (fl) {
          if (fl._x) fl._x.remove();
          fl.remove();
        }
      }, 650);
    }
    back.onclick = function () {
      if (st.step === 0)
        go(function () {
          st.step = -1;
          render();
        });
      else slide(-1);
    };
    next.onclick = function () {
      if (st.step === QS.length - 1) {
        if (/exit/.test(c.className)) return;
        c.classList.add("exit-up");
        var wr2 = pp.getBoundingClientRect(),
          wx2 = wr2.left + wr2.width / 2;
        whoosh(wx2, innerHeight + 30, wx2, -60, {
          n: 13,
          spread: Math.min(wr2.width, 560),
          dur: 750,
        });
        setTimeout(generate, 650);
      } else slide(1);
    };
    row.appendChild(back);
    row.appendChild(next);
    c.appendChild(row);
    upd();
    app.appendChild(pp);
    if (fi0 === 3) flipIn(pp);
    setTimeout(function () {
      c.classList.remove("in-up", "in-down");
    }, 1000);
  }

  // ========================================================================
  // 6. GENERATING THE BOARD
  // Turns the answers into goals, link ideas, and the first set of cards.
  // Uses AI when it is available and falls back to written text when it is not.
  // ========================================================================
  // Boils a goal sentence down to 2-4 keywords for searching.
  function topicOf(g) {
    var stop =
      /^(i|i’m|im|my|me|we|our|am|is|are|the|a|an|and|to|of|in|at|on|for|with|every|each|that|this|it|feel|feels|feeling|get|gets|have|has|so|by|from|into|than|more|very|really|just|once|still|now|always|never)$/i;
    var w = String(g)
      .toLowerCase()
      .replace(/[^a-z\s’'-]/g, " ")
      .split(/\s+/)
      .filter(function (x) {
        return x.length > 2 && !stop.test(x);
      });
    return w.slice(0, 4).join(" ") || String(g);
  }
  // Fallback search links for a goal (used when AI is unavailable).
  function fbLinks(g) {
    var q = topicOf(g);
    return [
      { site: "images", q: q, label: "Images" },
      { site: "reddit", q: q, label: "Reddit" },
      { site: "blogs", q: q, label: "Blogs" },
      { site: "youtube", q: q, label: "YouTube" },
      { site: "web", q: q, label: "Google" },
    ];
  }
  // Makes the board: asks AI for goals/links, falls back to local text.
  async function generate() {
    var t0 = Date.now();
    st.slide = 1;
    st.step = 98;
    st.err = "";
    render();
    var a = st.a,
      res = null;
    try {
      var s = await claude.use("sample");
      if (s) {
        var j = await s.json(
          'For each goal below, first distill its subject into a short noun phrase (for example "My body feels strong and rested every morning." becomes "a strong, rested body"). Then choose search links about that subject, never the goal\'s own sentence. Always include an images link (site images) whose q describes a picture of the subject, like "sunrise yoga stretch", plus a pinterest link when it fits. Also lead with firsthand voices: people who already live this goal sharing their real experience (Reddit threads, personal blogs, Substack, Medium, YouTube). Use linkedin_posts or linkedin_people ONLY when the goal is about career, work, or professional skills, never otherwise. Include a reddit link and a blogs link where they fit, plus one general Google search (site web). Add courses, maps, or flights only if the goal calls for them. Each link is {"site":one of images|pinterest|linkedin_posts|linkedin_people|medium|substack|blogs|reddit|youtube|courses|maps|flights|web,"q":a short specific search query like "day in the life product designer","label":under 8 words saying what they will find}. We build the real URLs from site and q, so q is never a URL. Return ONLY a JSON array with one entry per goal, in order: [{"topic":string,"links":[4 to 6 links]}]. Goals:\n' +
            a.picks
              .map(function (p, i) {
                return i + 1 + ". " + p;
              })
              .join("\n") +
            "\nContext: " +
            when() +
            " Life areas: " +
            areaList().join(", "),
          { modelTier: "default", cache: false },
        );
        if (Array.isArray(j)) res = j;
      }
    } catch (e) {
      res = null;
    }
    st.goals = a.picks.map(function (p, i) {
      var ls =
        res && res[i] && Array.isArray(res[i].links)
          ? res[i].links
              .filter(function (l) {
                return (
                  l &&
                  typeof l.q === "string" &&
                  l.q &&
                  (!/^linkedin/.test(l.site) || CAREER.test(p))
                );
              })
              .slice(0, 6)
              .map(function (l) {
                return {
                  site: SITES[l.site] ? l.site : "web",
                  q: l.q,
                  label: String(l.label || "Explore"),
                };
              })
          : [];
      return { id: uid(), text: p, links: ls.length ? ls : fbLinks(p) };
    });
    var old = st.board;
    st.board = {
      dear: nm(),
      dated: dateStr(),
      title: nm() + "’s Vision Board",
      subtitle: fy() ? "Your life in " + fy() : "Your future, whenever it arrives",
      tiles: (old && old.tiles) || [],
      bg: old && old.bg,
      bgImg: old && old.bgImg,
      dates: old ? old.dates : true,
    };
    a.custom
      .filter(function (c) {
        return a.picks.indexOf(c) > -1;
      })
      .forEach(function (c) {
        addTile(st.board, c);
      });
    st.open = {};
    st.sel = null;
    save();
    var wt = 900 - (Date.now() - t0);
    if (wt > 0)
      await new Promise(function (r) {
        setTimeout(r, wt);
      });
    var ll = document.querySelector(".lscroll");
    if (ll) {
      ll.className = "lscroll exit-up";
      whoosh(innerWidth / 2, innerHeight + 30, innerWidth / 2, -60, {
        n: 13,
        spread: Math.min(innerWidth, 560),
        dur: 750,
      });
      await new Promise(function (r) {
        setTimeout(r, 650);
      });
    }
    st.slide = 1;
    st.step = 99;
    render();
  }

  // ========================================================================
  // 7. BOARD HELPERS
  // Card layout, adding cards, reading photos, captions, paste/upload.
  // ========================================================================
  // Current width of the board in pixels.
  function bwid() {
    var vw = Math.min(980, window.innerWidth),
      pd = window.innerWidth > 760 ? 44 : 16;
    return Math.min(880, Math.max(300, vw - pd * 2));
  }
  // Places every card in rows so none overlap.
  function layout(b) {
    var W = bwid(),
      x = 10,
      y = 10,
      rh = 0,
      g = 12;
    b.tiles.forEach(function (t) {
      var d = dm(t),
        w = Math.min(d.w, W - 20);
      if (x + w > W - 10) {
        x = 10;
        y += rh + g;
        rh = 0;
      }
      t.x = x;
      t.y = y;
      x += w + g;
      rh = Math.max(rh, d.h);
    });
  }
  // Adds a new card to board b and returns it.
  function addTile(b, text, force) {
    var W = bwid(),
      n = text.length,
      t = {
        id: uid(),
        text: text,
        ci: b.tiles.length % 5,
        size: force || (n > 110 ? "l" : n > 40 ? "m" : "s"),
        x: 10,
        y: 10,
        date: iso(),
      },
      s = dm(t);
    if (b.tiles.length) {
      var last = b.tiles[b.tiles.length - 1],
        nx = last.x + dm(last).w + 12,
        mb = 0;
      b.tiles.forEach(function (q) {
        mb = Math.max(mb, q.y + dm(q).h);
      });
      if (nx + s.w <= W - 10) {
        t.x = nx;
        t.y = last.y;
      } else {
        t.x = 10;
        t.y = mb + 12;
      }
    }
    b.tiles.push(t);
    return t;
  }
  // Reads an image file, shrinks it, returns {url} (a data URL).
  function readImg(file, max, q) {
    return new Promise(function (res, rej) {
      var rd = new FileReader();
      rd.onerror = rej;
      rd.onload = function () {
        var im = new Image();
        im.onerror = rej;
        im.onload = function () {
          var s = Math.min(1, max / Math.max(im.width, im.height)),
            cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(im.width * s));
          cv.height = Math.max(1, Math.round(im.height * s));
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(
            function (bl) {
              res({ blob: bl, url: cv.toDataURL("image/jpeg", q) });
            },
            "image/jpeg",
            q,
          );
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }
  function clean(t) {
    return String(t || "")
      .trim()
      .replace(/^["“]+|["”]+$/g, "")
      .slice(0, 90);
  }
  function capMsg(e) {
    var c = e && e.code;
    if (c === "not_granted" || c === "session_expired")
      return "Captions need your OK to use Claude here. You can also type one in the Words box.";
    if (c === "rate_limited")
      return "Claude is busy right now. You can type a caption in the Words box.";
    return "Couldn’t write a caption. You can type one in the Words box.";
  }
  function dataBlob(u) {
    var p = u.split(","),
      m = /data:([^;]+)/.exec(p[0]),
      bin = atob(p[1]),
      a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: m ? m[1] : "image/jpeg" });
  }
  // Asks the AI helper for a caption. Throws if AI is not available.
  async function aiCap(prompt, blob) {
    var s = await claude.use("sample");
    if (!s) {
      var e = new Error("unavailable");
      e.code = "unavailable";
      throw e;
    }
    if (blob) {
      var lim = await s.limits().catch(function () {
        return null;
      });
      if (!lim || !lim.images) {
        var e2 = new Error("noimg");
        e2.code = "images_unavailable";
        throw e2;
      }
    }
    var o = await s(
        prompt,
        blob
          ? { images: [blob], modelTier: "quick", cache: false }
          : { modelTier: "quick", cache: false },
      ),
      c = clean(o.text);
    if (!c) {
      var e3 = new Error("empty");
      e3.code = "empty";
      throw e3;
    }
    return c;
  }
  // Writes a caption for a card from its photo or link.
  async function autoCap(t, note) {
    try {
      var blob = hasPh(t) ? dataBlob(t.photo) : null,
        g = t.goal ? ' for the goal "' + t.goal + '"' : "";
      t.text = await aiCap(
        blob
          ? "This picture is on a vision board" +
              g +
              ". Write a short caption (under 10 words), hopeful and in the present tense. Reply with only the caption."
          : "Write a short vision board caption (under 10 words) for a card that links to this page: " +
              t.url +
              " . You cannot open it, so use only the words in the address" +
              g +
              ". If the address says little, write a caption about the topic. Reply with only the caption.",
        blob,
      );
      return true;
    } catch (e) {
      if (note) note(capMsg(e));
      return false;
    }
  }
  // Adds a photo card for goal g.
  async function addImage(file, g) {
    var r = await readImg(file, 480, 0.75),
      t = addTile(st.board, "", "m");
    t.photo = r.url;
    t.goal = g.text;
    st.sel = t.id;
    save();
    return t;
  }
  function capLater(t) {
    autoCap(t, function (m) {
      st.err = m;
    })
      .then(function () {
        save();
        var a = document.activeElement;
        if (
          st.step === 99 &&
          document.getElementById("board") &&
          !(a && /^(INPUT|TEXTAREA)$/.test(a.tagName))
        )
          renderBoard();
      })
      .catch(function () {});
  }
  // Opens the file picker and calls cb with the chosen image.
  function chooseFile(cb) {
    var f = document.createElement("input");
    f.type = "file";
    f.accept = "image/*";
    f.onchange = function () {
      if (f.files[0]) cb(f.files[0]);
    };
    f.click();
  }
  async function clipFiles() {
    var items = await navigator.clipboard.read(),
      out = [];
    for (var i = 0; i < items.length; i++) {
      var ty = items[i].types.filter(function (x) {
        return /^image\//.test(x);
      })[0];
      if (ty) {
        var bl = await items[i].getType(ty);
        out.push(new File([bl], "pasted." + ty.split("/")[1].replace("jpeg", "jpg"), { type: ty }));
      }
    }
    return out;
  }
  var armed = null,
    armT = 0;
  function armPaste(cb) {
    armed = cb;
    clearTimeout(armT);
    armT = setTimeout(function () {
      armed = null;
    }, 30000);
  }
  document.addEventListener("paste", function (e) {
    if (!armed) return;
    var f = e.clipboardData && e.clipboardData.files;
    if (f && f.length) {
      e.preventDefault();
      var cb = armed;
      armed = null;
      cb(Array.prototype.slice.call(f));
    }
  });
  // Pastes an image from the clipboard (or waits for Ctrl/Cmd+V).
  function pasteImage(cb, note) {
    var go = function () {
      armPaste(cb);
      note("Press Ctrl+V (Cmd+V on Mac) now to paste your image.");
    };
    if (!navigator.clipboard || !navigator.clipboard.read) {
      go();
      return;
    }
    clipFiles()
      .then(function (f) {
        if (f.length) cb(f);
        else note("No image on your clipboard. Copy one first, then tap Paste.");
      })
      .catch(go);
  }
  // Applies the board color / background image.
  function applyBg(bd, b) {
    bd.style.backgroundColor = b.bg || "";
    if (b.bgImg && b.bgImg.indexOf("data:image/") === 0) {
      bd.style.backgroundImage = 'url("' + b.bgImg + '")';
      bd.style.backgroundSize = "cover";
      bd.style.backgroundPosition = "center";
    } else bd.style.backgroundImage = "";
  }

  // ========================================================================
  // 8. EXPORT
  // Draws the letter onto a canvas, makes PDF/PNG/JPG files,
  // and plays the envelope send-off animation.
  // ========================================================================
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function wrap(c, text, maxW) {
    var out = [];
    String(text)
      .split("\n")
      .forEach(function (p) {
        var line = "";
        p.split(/\s+/).forEach(function (w) {
          if (!w) return;
          var test = line ? line + " " + w : w;
          if (c.measureText(test).width <= maxW) {
            line = test;
            return;
          }
          if (line) {
            out.push(line);
            line = "";
          }
          while (c.measureText(w).width > maxW && w.length > 1) {
            var k = w.length;
            while (k > 1 && c.measureText(w.slice(0, k)).width > maxW) k--;
            out.push(w.slice(0, k));
            w = w.slice(k);
          }
          line = w;
        });
        out.push(line);
      });
    return out;
  }
  function loadImg(src) {
    return new Promise(function (res) {
      var i = new Image();
      i.onload = function () {
        res(i);
      };
      i.onerror = function () {
        res(null);
      };
      i.src = src;
    });
  }
  // Draws the whole letter (header, cards, sign-off) onto a canvas.
  async function exportBoard(b, bd) {
    try {
      await Promise.all(
        Object.keys(FONTS)
          .map(function (k) {
            return document.fonts.load("20px '" + FONTS[k].fam + "'");
          })
          .concat([document.fonts.load("italic 500 20px 'Cormorant Garamond'")]),
      );
    } catch (e) {}
    var S = 2,
      pad = 16,
      bw = bd.clientWidth,
      bh = bd.clientHeight,
      hh = 70,
      fh = 104,
      W = bw + pad * 2,
      H = hh + bh + fh,
      bgc = b.bg || "#f7f0e3",
      dark = ink(bgc) === "#ffffff",
      tc = b.paper && ink(b.paper) === "#ffffff" ? "#f7f0e3" : "#5b4636",
      sc = "#9a7352",
      hfc = (FONTS[b.hfont || "serif"] || FONTS.serif).css,
      hit = (b.hfont || "serif") === "serif" ? "italic " : "",
      showD = b.dates !== false;
    var cv = document.createElement("canvas");
    cv.width = W * S;
    cv.height = H * S;
    var c = cv.getContext("2d");
    c.scale(S, S);
    c.fillStyle = b.paper || "#f7f0e3";
    c.fillRect(0, 0, W, H);
    if (b.bg) {
      c.fillStyle = b.bg;
      c.fillRect(pad, hh, bw, bh);
    }
    var tx0 = null;
    if (tx0) {
      c.save();
      c.beginPath();
      c.rect(pad, hh, bw, bh);
      c.clip();
      c.globalCompositeOperation = "multiply";
      c.translate(pad, hh);
      c.fillStyle = c.createPattern(tx0, "repeat");
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }
    c.fillStyle = tc;
    c.textBaseline = "top";
    c.font = hit + "500 26px " + hfc;
    c.textAlign = "left";
    c.fillText("Dear " + (b.dear || "you") + " in " + (b.dated || dateStr()) + ",", pad + 4, 22);
    c.textAlign = "center";
    if (b.bgImg && b.bgImg.indexOf("data:image/") === 0) {
      var bi2 = await loadImg(b.bgImg);
      if (bi2) {
        var sc0 = Math.max(bw / bi2.width, bh / bi2.height),
          sw0 = bw / sc0,
          sh0 = bh / sc0;
        c.save();
        c.beginPath();
        c.rect(pad, hh, bw, bh);
        c.clip();
        c.drawImage(bi2, (bi2.width - sw0) / 2, (bi2.height - sh0) / 2, sw0, sh0, pad, hh, bw, bh);
        c.restore();
      }
    }
    for (var i = 0; i < b.tiles.length; i++) {
      var t = b.tiles[i],
        d = dm(t),
        x = pad + t.x,
        y = hh + t.y,
        bg = t.bg || PAL[t.ci % 5],
        f = FONTS[t.font] || FONTS[DEF],
        fg = t.fg || ink(bg),
        img = hasPh(t) ? await loadImg(t.photo) : null,
        ph = !!img,
        cap = d.c;
      c.save();
      c.translate(x + d.w / 2, y + d.h / 2);
      c.rotate((rot(t) * Math.PI) / 180);
      c.translate(-d.w / 2, -d.h / 2);
      c.shadowColor = "rgba(60,40,25,.28)";
      c.shadowBlur = 14;
      c.shadowOffsetY = 6;
      c.fillStyle = ph ? t.bg || "#fffdf8" : bg;
      c.fillRect(0, 0, d.w, d.h);
      c.shadowColor = "transparent";
      c.font = d.f + "px " + f.css;
      c.textBaseline = "top";
      c.textAlign = "center";
      var lh = d.f * 1.25;
      if (ph) {
        var iw = d.w - 20,
          ih = d.h - 10 - cap,
          sc1 = Math.max(iw / img.width, ih / img.height),
          sw = iw / sc1,
          sh = ih / sc1;
        c.save();
        c.beginPath();
        c.rect(10, 10, iw, ih);
        c.clip();
        c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 10, 10, iw, ih);
        c.restore();
        if (t.text) {
          c.fillStyle = t.fg || ink(t.bg || "#fffdf8");
          wrap(c, t.text, d.w - 24).forEach(function (l, k) {
            c.fillText(l, d.w / 2, 10 + ih + 8 + k * lh);
          });
        }
      } else if (t.text) {
        var L2 = wrap(c, t.text, d.w - 28),
          y0 = (d.h - 24 - L2.length * lh) / 2 + 4;
        c.fillStyle = fg;
        L2.forEach(function (l, k) {
          c.fillText(l, d.w / 2, y0 + k * lh);
        });
      }
      if (showD && t.date) {
        c.font = "500 10px Jost,Inter,system-ui,sans-serif";
        c.textAlign = "right";
        c.textBaseline = "alphabetic";
        c.fillStyle = ph ? "#9a7352" : fg;
        c.globalAlpha = 0.8;
        c.fillText(fmt(t.date), d.w - 10, d.h - 9);
      }
      if (t.url) {
        c.globalAlpha = 1;
        c.font = "500 10px Jost,Inter,system-ui,sans-serif";
        c.textAlign = "left";
        c.textBaseline = "middle";
        var hs = "↗ " + hostOf(t.url),
          tw2 = c.measureText(hs).width;
        c.fillStyle = "rgba(74,58,45,.8)";
        c.fillRect(d.w - tw2 - 16, 6, tw2 + 12, 16);
        c.fillStyle = "#fff";
        c.fillText(hs, d.w - tw2 - 10, 14);
      }
      c.restore();
      c.globalAlpha = 1;
    }
    c.globalAlpha = 1;
    c.fillStyle = tc;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.font = hit + "500 22px " + hfc;
    c.fillText("Sincerely,", pad, H - 72);
    c.fillText((b.dear || "you") + " in " + todayStr(), pad, H - 46);
    return new Promise(function (res) {
      cv.toBlob(function (bl) {
        res({ blob: bl, url: cv.toDataURL("image/png"), W: W, H: H, hh: hh, pad: pad });
      }, "image/png");
    });
  }
  // Builds a PDF with clickable links (loads jsPDF from a CDN).
  async function makePdf(r, b) {
    if (!window.jspdf)
      await new Promise(function (ok, no) {
        var sc = document.createElement("script");
        sc.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        sc.onload = ok;
        sc.onerror = no;
        document.head.appendChild(sc);
      });
    var J = window.jspdf.jsPDF,
      doc = new J({ unit: "px", format: [r.W, r.H], orientation: r.W > r.H ? "l" : "p" });
    doc.addImage(r.url, "PNG", 0, 0, r.W, r.H);
    b.tiles.forEach(function (t) {
      if (!t.url) return;
      var d = dm(t);
      doc.link(r.pad + t.x, r.hh + t.y, d.w, d.h, { url: t.url });
    });
    return doc.output("blob");
  }
  // Turns the canvas into a PNG or JPG blob.
  async function makeImg(r, kind) {
    var im = await new Promise(function (ok, no) {
      var i = new Image();
      i.onload = function () {
        ok(i);
      };
      i.onerror = no;
      i.src = r.url;
    });
    var c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    var x = c.getContext("2d");
    if (kind === "jpg") {
      x.fillStyle = "#f7f0e3";
      x.fillRect(0, 0, c.width, c.height);
    }
    x.drawImage(im, 0, 0);
    return await new Promise(function (ok) {
      c.toBlob(ok, kind === "jpg" ? "image/jpeg" : "image/png", 0.92);
    });
  }
  // Saves a file (the Claude downloads helper, or a normal browser download).
  async function saveFile(blob, fn) {
    var dl = null;
    try {
      dl = await claude.use("downloads");
    } catch (e) {}
    if (dl) {
      try {
        await dl.save({ filename: fn, data: blob });
        return true;
      } catch (e) {
        return e && e.code === "declined" ? "declined" : false;
      }
    }
    try {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fn;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        a.remove();
      }, 800);
      return true;
    } catch (e) {
      return false;
    }
  }
  // Prepares the export and opens the preview.
  async function exportPdf(b, bd, note) {
    note("Preparing your letter…");
    try {
      var r = await exportBoard(b, bd);
      note("");
      var jobs = {
        pdf: makePdf(r, b).catch(function () {
          return null;
        }),
        png: makeImg(r, "png").catch(function () {
          return null;
        }),
        jpg: makeImg(r, "jpg").catch(function () {
          return null;
        }),
      };
      openSave(r, jobs);
    } catch (e) {
      note("Couldn’t prepare your letter.");
    }
  }
  // The export preview: shows the letter and the Download button.
  function openSave(r, jobs) {
    var o = el("div", "ov"),
      x = el("button", "pill", "Close");
    x.onclick = function () {
      o.remove();
    };
    var a = el("button", "pill pri", "Download");
    a.onclick = function () {
      a.onclick = null;
      playSend(o, jobs);
    };
    var im = document.createElement("img");
    im.src = r.url;
    im.style.marginTop = "auto";
    o.appendChild(im);
    var rw = el("div", "btns");
    rw.style.cssText = "display:flex;justify-content:center;gap:12px;flex:none;margin:14px 0 auto";
    rw.appendChild(x);
    rw.appendChild(a);
    o.appendChild(rw);
    document.body.appendChild(o);
  }
  // The envelope animation: letter slides in, envelope closes, "Save As" choices.
  function playSend(o, jobs) {
    try {
      var vw = innerWidth,
        vh = innerHeight,
        RT = 1.5359,
        img = o && o.querySelector("img"),
        ir = img
          ? img.getBoundingClientRect()
          : { left: vw / 2 - 300, top: vh * 0.25, width: 600, height: 380 };
      var LW = ir.width,
        LH = ir.height,
        cx = ir.left + LW / 2,
        cy = ir.top + LH / 2,
        EW = Math.min(LW / 0.9, vw * 1.2),
        EH = Math.min(EW / RT, (vh - 24) / 1.53),
        LHt = Math.min(LH, EH * 0.88),
        kS = LHt / LH,
        yLo = cy + LHt / 2 + 0.04 * EH - EH,
        yHi = cy - LHt / 2 - 0.04 * EH,
        yE = Math.round(Math.max(yLo, Math.min(yHi, Math.max(cy - EH / 2, 12 + 0.53 * EH)))),
        oa = 180 - Math.acos(Math.min(1, Math.max(0, (yE - 12) / (0.53 * EH)))) * 57.2958,
        ov = el("div", "xov");
      var ew = el("div", "envw open xo"),
        ei = el("div", "envi"),
        ef = el("div", "envf"),
        eb = el("div", "envb"),
        bd = el("div", "ly bd"),
        fl = el("div", "fl"),
        fa = el("div", "a"),
        fc = el("div", "c");
      fl.appendChild(fa);
      fl.appendChild(fc);
      eb.appendChild(bd);
      eb.appendChild(fl);
      ei.appendChild(ef);
      ei.appendChild(eb);
      ew.appendChild(ei);
      ef.appendChild(star(70));
      ef.appendChild(el("div", "lbl", "A vision board studio"));
      ef.appendChild(el("div", "xt", "A Letter to " + (nm() || "you")));
      var d1 = el("div", "xd");
      d1.innerHTML = "Written on: <b></b>";
      d1.querySelector("b").textContent = todayStr();
      var d2 = el("div", "xd");
      d2.innerHTML = "To: <b></b>";
      d2.querySelector("b").textContent = dateStr();
      ef.appendChild(d1);
      ef.appendChild(d2);
      var cyF = 0,
        s1 = 1,
        sv = el("div", "xui"),
        row = el("div", "btns"),
        err = el("div", "xerr"),
        busy = 0;
      sv.appendChild(el("div", "xq", "Save As"));
      function whisk() {
        whoosh(ew.getBoundingClientRect().left, cyF + EH * s1 * 0.2, vw + 80, -80, {
          n: 14,
          spread: EH * 0.8,
          dur: 900,
        });
        ew.style.transition = "transform 1s cubic-bezier(.6,0,.9,.5),opacity .35s .7s";
        ew.style.transform =
          "translate(" + (vw * 0.5 + EW) + "px," + -(yE + EH) + "px) rotate(-14deg) scale(.3)";
        ew.style.opacity = "0";
        setTimeout(function () {
          ov.remove();
          if (o && o.parentNode) {
            o.style.transition = "opacity .5s";
            o.style.opacity = "0";
            setTimeout(function () {
              o.remove();
            }, 520);
          }
        }, 1250);
      }
      [
        ["PDF", "links stay clickable", "pdf"],
        ["PNG", "image", "png"],
        ["JPG", "image", "jpg"],
      ].forEach(function (f, i) {
        var p = el("button", "pill" + (i ? "" : " pri"));
        p.appendChild(document.createTextNode(f[0]));
        p.appendChild(el("em", "", f[1]));
        p.onclick = async function () {
          if (busy) return;
          busy = 1;
          err.textContent = "";
          p.style.opacity = ".6";
          var bl = null;
          try {
            bl = jobs && (await jobs[f[2]]);
          } catch (e) {}
          if (!bl) {
            err.textContent = "Couldn’t make that one — try another format.";
            busy = 0;
            p.style.opacity = "";
            return;
          }
          var ok = await saveFile(bl, "vision-board-" + iso() + "." + f[2]);
          if (ok === "declined" || !ok) {
            if (!ok) err.textContent = "Couldn’t save it here — try another format.";
            busy = 0;
            p.style.opacity = "";
            return;
          }
          ov.classList.remove("ready");
          setTimeout(whisk, 150);
        };
        row.appendChild(p);
      });
      sv.appendChild(row);
      sv.appendChild(err);
      ov.appendChild(sv);
      // the letter itself: same size, same place; it lives inside the envelope's 3D so it turns with it
      var lt = document.createElement("img");
      lt.src = img ? img.src : "";
      lt.style.cssText =
        "position:absolute;left:" +
        (EW - LW) / 2 +
        "px;top:" +
        (cy - LH / 2 - yE) +
        "px;width:" +
        LW +
        "px;height:" +
        LH +
        "px;border-radius:8px;backface-visibility:visible";
      eb.appendChild(lt);
      var pk = el("div", "ly pk");
      eb.appendChild(pk);
      var D0 = vh - yE + 80,
        Z = " translateZ(1px)";
      ew.style.setProperty("--fs", Math.min(1, Math.max(0.1, (yE - 12) / (0.53 * EH))).toFixed(3));
      ew.style.cssText =
        ew.style.cssText +
        ";aspect-ratio:" +
        EW +
        "/" +
        EH +
        ";width:" +
        EW +
        "px;left:" +
        (cx - EW / 2) +
        "px;top:" +
        yE +
        "px;transform:translateY(" +
        D0 +
        "px)";
      ei.style.transform = "rotateY(180deg)";
      lt.style.transform = "translateY(" + -D0 + "px)" + Z + " scaleY(1)";
      ov.appendChild(ew);
      document.body.appendChild(ov);
      if (o)
        [].forEach.call(o.children, function (n) {
          n.style.transition = "opacity .25s";
          n.style.opacity = "0";
        });
      void ew.offsetWidth;
      var E = "cubic-bezier(.3,0,.2,1)",
        T = function (f, t) {
          return setTimeout(f, t);
        };
      requestAnimationFrame(function () {
        var tr = "transform .9s " + E;
        ew.style.transition = tr;
        lt.style.transition = tr;
        ew.style.transform = "translateY(0px)";
        lt.style.transform = "translateY(0px)" + Z + " scaleY(" + kS + ")";
        whoosh(cx, vh + 40, cx, -60, { n: 14, spread: Math.min(EW, vw), dur: 800 });
      });
      T(function () {
        ei.style.transition = "transform 1.15s cubic-bezier(.45,.05,.3,1)";
        ei.style.transform = "rotateY(360deg)";
      }, 620);
      T(function () {
        var svh = sv.offsetHeight || 110;
        s1 = Math.min(0.94, (vh - 40 - 26 - svh) / EH);
        var sH = EH * s1,
          tT = Math.max(14, (vh - (sH + 26 + svh)) / 2 - 18);
        cyF = tT + sH / 2;
        sv.style.top = tT + sH + 26 + "px";
        ew.classList.remove("open");
        ew.style.transition = "transform .9s cubic-bezier(.4,0,.2,1)";
        ew.style.transform = "translateY(" + (cyF - (yE + EH / 2)) + "px) scale(" + s1 + ")";
      }, 1620);
      T(function () {
        ov.classList.add("ready");
      }, 2250);
    } catch (e) {
      var x = document.querySelector(".xov");
      if (x) x.remove();
    }
  }

  // ========================================================================
  // 9. SCREEN: THE VISION BOARD
  // Letter, toolbar, cards, side panel, and the Find Inspiration list.
  // ========================================================================
  // Draws the board screen. Inner functions: paint (one card), mkTile (make a card), panel (side panel).
  function renderBoard() {
    var b = st.board;
    shell(true);
    var dirty = false;
    b.tiles.forEach(function (t) {
      if (!t.date) {
        t.date = iso();
        dirty = true;
      }
    });
    if (dirty) save();
    var pp = el("div", "paper letter tall" + (st.sd ? " arrive" : "")),
      ls = el("div", "lscroll" + (st.sd ? " in-up" : ""));
    st.sd = 0;
    pp.appendChild(ls);
    var sgn = null,
      sgT = function () {
        return (b.dear || "you") + " in " + todayStr();
      },
      lh = el("div", "lhead"),
      dn = el("span", "dn", b.dear || "you");
    if (!b.dear && (st.a.name || "").trim())
      ((b.dear = st.a.name.trim()), (dn.textContent = b.dear));
    lh.appendChild(document.createTextNode("Dear "));
    try {
      dn.contentEditable = "plaintext-only";
    } catch (e) {}
    if (dn.contentEditable !== "plaintext-only") dn.contentEditable = "true";
    dn.spellcheck = false;
    dn.title = "Click to type your name";
    dn.oninput = function () {
      b.dear = dn.textContent.trim();
      if (sgn) sgn.textContent = sgT();
      save();
    };
    dn.onkeydown = function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        dn.blur();
      }
    };
    dn.onblur = function () {
      if (!dn.textContent.trim()) dn.textContent = "you";
    };
    lh.appendChild(dn);
    lh.appendChild(document.createTextNode(" in " + (b.dated || dateStr()) + ","));
    pp.appendChild(lh);
    if (st.err) {
      ls.appendChild(el("div", "hint", st.err));
      st.err = "";
    }
    var bd = el("div", "");
    bd.id = "board";
    applyBg(bd, b);
    var tb = el("div", "tb"),
      exs = el("div", "hint");
    function pill(l, f, cls) {
      var x = el("button", "pill sm " + (cls || ""), l);
      x.onclick = f;
      tb.appendChild(x);
      return x;
    }
    pill(
      "+ Add card",
      function () {
        var t = addTile(b, "");
        st.sel = t.id;
        save();
        renderBoard();
        if (tour.on && TS[tour.i].adds) tourStep(tour.i + 1);
      },
      "pri",
    );
    pill("Vision board", function () {
      st.sel = st.sel === "__board" ? null : "__board";
      renderBoard();
    });
    pill("Export", function () {
      exportPdf(b, bd, function (m) {
        exs.textContent = m;
      });
    });
    pill("Shuffle", function () {
      for (var i = b.tiles.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)),
          t = b.tiles[i];
        b.tiles[i] = b.tiles[j];
        b.tiles[j] = t;
      }
      layout(b);
      save();
      renderBoard();
    });
    pill("Dates " + (b.dates === false ? "off" : "on"), function () {
      b.dates = b.dates === false;
      save();
      renderBoard();
    });
    var armedS = false,
      so = pill("Start over", function () {
        if (!armedS) {
          armedS = true;
          so.textContent = "Tap again to erase";
          setTimeout(function () {
            armedS = false;
            so.textContent = "Start over";
          }, 3500);
          return;
        }
        st.a = { areas: [], picks: [], custom: [] };
        st.sugg = null;
        st.suggKey = "";
        st.board = null;
        st.goals = [];
        st.open = {};
        st.step = -1;
        st.err = "";
        render();
      });
    ls.appendChild(tb);
    ls.appendChild(exs);
    ls.appendChild(bd);
    var cb = el("div", "chbar", "↕");
    cb.title = "Drag up or down to resize the vision board";
    cb.setAttribute("aria-label", "Drag up or down to resize the vision board");
    cb.onpointerdown = function (ev) {
      ev.preventDefault();
      cb.setPointerCapture(ev.pointerId);
      var sy = ev.pageY,
        h0 = bd.clientHeight;
      cb.onpointermove = function (e) {
        b.ch = Math.round(Math.max(160, Math.min(4000, h0 + e.pageY - sy)));
        fit();
      };
      cb.onpointerup = function () {
        cb.onpointermove = null;
        cb.onpointerup = null;
        save();
      };
    };
    var sg = el("div", "lsign");
    function applyLetter() {
      var hf = FONTS[b.hfont || "serif"] || FONTS.serif,
        lt = b.paper && ink(b.paper) === "#ffffff" ? "#f7f0e3" : "";
      pp.style.backgroundColor = b.paper || "";
      [lh, sg].forEach(function (n) {
        n.style.fontFamily = hf.css;
        n.style.fontStyle = (b.hfont || "serif") === "serif" ? "italic" : "normal";
        n.style.color = lt;
      });
      [].forEach.call(sg.children, function (n) {
        n.style.color = lt;
      });
    }
    ["Sincerely,", sgT()].forEach(function (x, i) {
      var d = el("div", "", x);
      if (i === 1) sgn = d;
      sg.appendChild(d);
    });
    pp.appendChild(sg);
    pp.appendChild(cb);
    applyLetter();
    app.appendChild(pp);
    setTimeout(function () {
      ls.classList.remove("in-up");
    }, 1000);
    var tiles = {};
    function fit() {
      var m = 0;
      b.tiles.forEach(function (t) {
        m = Math.max(m, t.y + dm(t).h);
      });
      bd.style.height = Math.max(160, m + 20, b.ch || 0) + "px";
    }
    function paint(n, t) {
      var d = dm(t),
        bg = t.bg || PAL[t.ci % 5],
        ph = hasPh(t),
        f = FONTS[t.font] || FONTS[DEF];
      n.className = "tile" + (ph ? " ph" : "") + (st.sel === t.id ? " sel" : "");
      n.style.cssText =
        "left:" +
        t.x +
        "px;top:" +
        t.y +
        "px;width:" +
        d.w +
        "px;height:" +
        d.h +
        "px;font-family:" +
        f.css +
        ";color:" +
        (t.fg || ink(bg)) +
        ";background:" +
        (ph ? t.bg || "#fffdf8" : bg) +
        ";transform:rotate(" +
        rot(t) +
        "deg);";
      n._im.style.backgroundImage = ph ? 'url("' + t.photo + '")' : "";
      if (ph) n.style.paddingBottom = d.c + "px";
      n._tx.style.height = ph ? d.c + "px" : "";
      var tx = n._tx;
      tx.style.fontSize = d.f + "px";
      tx.textContent = t.text || (ph ? "" : "Tap to write…");
      tx.style.opacity = !t.text && !ph ? ".5" : "";
      tx.style.display = !t.text && ph ? "none" : "";
      n._dt.textContent = b.dates === false ? "" : fmt(t.date);
      n._dt.style.display = b.dates === false ? "none" : "";
      if (t.url) {
        n._va.href = t.url;
        n._va.textContent = "↗ " + (hostOf(t.url) || "Visit");
        n._va.style.display = "";
      } else n._va.style.display = "none";
    }
    if (!b.tiles.length)
      bd.appendChild(el("div", "empty", "Your vision board is blank. Add a card to begin."));
    function mkTile(t) {
      var n = el("div", "tile"),
        tx = el("div", "tx"),
        dt = el("div", "dt"),
        va = el("a", "vis"),
        rz = el("div", "rz"),
        rh = el("div", "rh", "↻");
      va.target = "_blank";
      va.rel = "noopener noreferrer";
      va.onpointerdown = function (e) {
        e.stopPropagation();
      };
      var im = el("div", "im");
      n.appendChild(im);
      n.appendChild(tx);
      n.appendChild(dt);
      n.appendChild(va);
      n.appendChild(rz);
      n.appendChild(rh);
      n._tx = tx;
      n._im = im;
      n._dt = dt;
      n._va = va;
      paint(n, t);
      n.onpointerdown = function (ev) {
        ev.preventDefault();
        var sx = ev.clientX,
          sy = ev.clientY,
          ox = t.x,
          oy = t.y,
          moved = false;
        n.setPointerCapture(ev.pointerId);
        if (st.sel !== t.id) {
          st.sel = t.id;
          Object.keys(tiles).forEach(function (k) {
            tiles[k].classList.toggle("sel", k === t.id);
          });
          panel();
        }
        n.style.zIndex = 60;
        n.onpointermove = function (e) {
          var dx = e.clientX - sx,
            dy = e.clientY - sy;
          if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
          t.x = Math.max(0, Math.min(bd.clientWidth - dm(t).w, ox + dx));
          t.y = Math.max(0, oy + dy);
          n.style.left = t.x + "px";
          n.style.top = t.y + "px";
          fit();
        };
        n.onpointerup = function () {
          n.onpointermove = null;
          n.onpointerup = null;
          n.style.zIndex = "";
          if (moved) save();
        };
      };
      rz.onpointerdown = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var sx = ev.clientX,
          sy = ev.clientY,
          d0 = dm(t);
        rz.setPointerCapture(ev.pointerId);
        rz.onpointermove = function (e) {
          t.w = Math.round(Math.max(90, Math.min(bd.clientWidth - t.x, d0.w + e.clientX - sx)));
          t.h = Math.round(Math.max(70, Math.min(900, d0.h + e.clientY - sy)));
          paint(n, t);
          fit();
        };
        rz.onpointerup = function () {
          rz.onpointermove = null;
          rz.onpointerup = null;
          save();
          panel();
        };
      };
      rh.onpointerdown = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        rh.setPointerCapture(ev.pointerId);
        var r = n.getBoundingClientRect(),
          cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        rh.onpointermove = function (e) {
          var a = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
          a = ((a + 540) % 360) - 180;
          if (Math.abs(a) < 4) a = 0;
          t.r = Math.round(a);
          paint(n, t);
        };
        rh.onpointerup = function () {
          rh.onpointermove = null;
          rh.onpointerup = null;
          save();
          panel();
        };
      };
      tiles[t.id] = n;
      bd.appendChild(n);
    }
    b.tiles.forEach(mkTile);
    fit();
    var pn = el("div", "");
    app.appendChild(pn);
    function panel() {
      var had = !!pn.firstChild;
      pn.innerHTML = "";
      document.body.classList.remove("pn");
      var wide = window.innerWidth >= 1000,
        isB = st.sel === "__board",
        t = isB
          ? null
          : b.tiles.filter(function (x) {
              return x.id === st.sel;
            })[0];
      if (!isB && !t) {
        if (wide) {
          isB = true;
        } else return;
      }
      document.body.classList.add("pn");
      var sl0 = !(had || st.pb);
      st.pb = true;
      var p = el("div", "panel" + (sl0 ? " slide" : "")),
        hd = el("div", "phd"),
        stt = el("div", "pst");
      stt.textContent = st.pmsg || "";
      if (sl0 && wide)
        whoosh(innerWidth - 130, innerHeight + 30, innerWidth - 130, -60, {
          n: 9,
          spread: 220,
          dur: 850,
        });
      st.pmsg = "";
      hd.appendChild(el("span", "", isB ? "Vision board" : "Edit card"));
      var cx = el("button", "", "×");
      cx.title = "Close";
      cx.onclick = function () {
        st.sel = null;
        renderBoard();
      };
      var hb = el("div", "");
      hb.style.cssText = "display:flex;gap:4px;align-items:center";
      if (!wide) hb.appendChild(cx);
      hd.appendChild(hb);
      p.appendChild(hd);
      function row(l) {
        p.appendChild(el("label", "", l));
        var r = el("div", "chips");
        p.appendChild(r);
        return r;
      }
      function pc(r, l, on, fn) {
        var c = el("button", "chip", l);
        c.setAttribute("aria-pressed", on);
        c.onclick = fn;
        r.appendChild(c);
        return c;
      }
      function swatches(r, cols, fn) {
        cols.forEach(function (c) {
          var x = el("button", "sw");
          x.style.background = c;
          x.onclick = function () {
            fn(c);
          };
          r.appendChild(x);
        });
      }
      function note(m) {
        stt.textContent = m;
      }
      function bad() {
        note("Couldn’t read that image.");
      }
      if (isB) {
        p.appendChild(el("label", "", "Vision board height"));
        var chs = el("input");
        chs.type = "range";
        chs.min = 160;
        chs.max = 2400;
        chs.step = 10;
        chs.value = Math.min(2400, bd.clientHeight);
        chs.style.width = "100%";
        chs.oninput = function () {
          b.ch = +chs.value;
          fit();
          save();
        };
        p.appendChild(chs);
        var chf = el("button", "pill sm soft", "Fit to cards");
        chf.style.marginTop = "6px";
        chf.onclick = function () {
          delete b.ch;
          fit();
          save();
          panel();
        };
        p.appendChild(chf);
        var bch = function () {
            applyBg(bd, b);
            save();
          },
          setB = function (f) {
            readImg(f, 1000, 0.8)
              .then(function (r) {
                b.bgImg = r.url;
                bch();
                panel();
              })
              .catch(bad);
          };
        var lc = row("Letter color");
        swatches(
          lc,
          ["#f7f0e3", "#fffdf8", "#efe3cf", "#e4d3b8", "#f1dcd6", "#dde5da", "#4a3a2d"],
          function (c) {
            b.paper = c;
            applyLetter();
            save();
            panel();
          },
        );
        if (b.paper)
          pc(lc, "Reset", false, function () {
            delete b.paper;
            applyLetter();
            save();
            panel();
          });
        var hr = row("Header typeface");
        Object.keys(FONTS).forEach(function (k) {
          var c = pc(hr, FONTS[k].name, (b.hfont || "serif") === k, function () {
            b.hfont = k;
            applyLetter();
            save();
            panel();
          });
          c.style.fontFamily = FONTS[k].css;
          c.style.fontSize = "16px";
          c.style.letterSpacing = "0";
        });
        var cr = row("Board color");
        swatches(cr, BGS, function (c) {
          b.bg = c;
          bch();
          panel();
        });
        var ci = el("input");
        ci.type = "color";
        ci.value = b.bg || "#ffffff";
        ci.oninput = function () {
          b.bg = ci.value;
          bch();
        };
        if (b.bg)
          pc(cr, "Reset", false, function () {
            delete b.bg;
            bch();
            panel();
          });
        var ir = row("Image");
        pc(ir, "Upload", false, function () {
          chooseFile(setB);
        });
        pc(ir, "Paste", false, function () {
          pasteImage(function (fl) {
            setB(fl[0]);
          }, note);
        });
        if (b.bgImg)
          pc(ir, "Remove", false, function () {
            delete b.bgImg;
            bch();
            panel();
          });
      } else {
        var n = tiles[t.id],
          chg = function () {
            paint(n, t);
            fit();
            save();
          },
          setPh = function (f) {
            readImg(f, 480, 0.75)
              .then(function (r) {
                t.photo = r.url;
                chg();
                if (!t.text) {
                  note("Writing a caption…");
                  autoCap(t, function (m) {
                    st.pmsg = m;
                  }).then(function () {
                    chg();
                    panel();
                  });
                } else panel();
              })
              .catch(bad);
          };
        p.appendChild(el("div", "hnt", "drag the corner to resize"));
        p.appendChild(el("label", "", "Words"));
        var ta = el("textarea");
        ta.value = t.text || "";
        ta.oninput = function () {
          t.text = ta.value;
          chg();
        };
        p.appendChild(ta);
        var fr = row("Typeface");
        Object.keys(FONTS).forEach(function (k) {
          var c = pc(fr, FONTS[k].name, (t.font || DEF) === k, function () {
            t.font = k;
            chg();
            panel();
          });
          c.style.fontFamily = FONTS[k].css;
          c.style.fontSize = "16px";
          c.style.letterSpacing = "0";
        });
        var cr2 = row("Card color");
        swatches(cr2, PAL, function (c) {
          t.bg = c;
          chg();
          panel();
        });
        var ci2 = el("input");
        ci2.type = "color";
        ci2.value = t.bg || PAL[t.ci % 5];
        ci2.oninput = function () {
          t.bg = ci2.value;
          chg();
        };
        pc(cr2, "Reset", false, function () {
          delete t.bg;
          chg();
          panel();
        });
        var xr = row("Text color");
        var xi = el("input");
        xi.type = "color";
        xi.value = t.fg || ink(t.bg || PAL[t.ci % 5]);
        xi.oninput = function () {
          t.fg = xi.value;
          chg();
        };
        swatches(xr, ["#4a3a2d", "#8a6a4b", "#f7f0e3", "#ffffff"], function (c) {
          t.fg = c;
          chg();
          panel();
        });
        pc(xr, "Auto", false, function () {
          delete t.fg;
          chg();
          panel();
        });
        var pr = row("Photo");
        pc(pr, "Upload", false, function () {
          chooseFile(setPh);
        });
        pc(pr, "Paste", false, function () {
          pasteImage(function (fl) {
            setPh(fl[0]);
          }, note);
        });
        if (t.photo)
          pc(pr, "Remove", false, function () {
            delete t.photo;
            chg();
            panel();
          });
        var sr = row("Size");
        [
          ["s", "S"],
          ["m", "M"],
          ["l", "L"],
        ].forEach(function (o) {
          pc(sr, o[1], t.size === o[0] && !t.w && !t.h, function () {
            t.size = o[0];
            delete t.w;
            delete t.h;
            delete t.fs;
            chg();
            panel();
          });
        });
        p.appendChild(el("label", "", "Rotate"));
        var rv = el("input");
        rv.type = "range";
        rv.min = -180;
        rv.max = 180;
        rv.value = Math.round(rot(t));
        rv.style.width = "100%";
        rv.oninput = function () {
          t.r = +rv.value;
          chg();
        };
        p.appendChild(rv);
        var rsb = el("button", "pill sm soft", "Reset rotation");
        rsb.style.marginTop = "6px";
        rsb.onclick = function () {
          delete t.r;
          chg();
          panel();
        };
        p.appendChild(rsb);
        p.appendChild(el("label", "", "Text size"));
        var rg = el("input");
        rg.type = "range";
        rg.min = 10;
        rg.max = 60;
        rg.value = dm(t).f;
        rg.style.width = "100%";
        rg.oninput = function () {
          t.fs = +rg.value;
          chg();
        };
        p.appendChild(rg);
        p.appendChild(el("label", "", "Link"));
        var li = el("input");
        li.type = "text";
        li.placeholder = "https://…";
        li.value = t.url || "";
        li.onchange = function () {
          var u = safeUrl(li.value);
          if (!li.value.trim()) delete t.url;
          else if (u) t.url = u;
          else {
            li.value = t.url || "";
            return;
          }
          chg();
          if (t.url && !t.text) {
            note("Writing a caption…");
            autoCap(t, function (m) {
              st.pmsg = m;
            }).then(function () {
              chg();
              panel();
            });
          }
        };
        p.appendChild(li);
      }
      p.appendChild(stt);
      var ar = el("div", "row"),
        dn = el("button", "pill pri", "Done");
      dn.onclick = function () {
        st.sel = null;
        renderBoard();
      };
      if (!isB) {
        var dl = el("button", "pill", "Delete");
        dl.onclick = function () {
          b.tiles = b.tiles.filter(function (x) {
            return x.id !== t.id;
          });
          st.sel = null;
          save();
          renderBoard();
        };
        ar.appendChild(dl);
      }
      if (!wide) ar.appendChild(dn);
      if (ar.childNodes.length) p.appendChild(ar);
      pn.appendChild(p);
    }
    panel();
    var gen = st.goals.length === 1 && st.goals[0].generic;
    var rs = el("div", "res");
    rs.appendChild(el("h2", "", gen ? "Add Inspiration" : "Find Inspiration"));
    st.goals.forEach(function (g) {
      var dt = el("details", "g");
      if (st.open[g.id] || gen) dt.open = true;
      dt.ontoggle = function () {
        st.open[g.id] = dt.open;
      };
      dt.appendChild(
        el(
          "summary",
          "",
          g.draft ? "New Inspiration" : gen || g.mine ? g.text : "“" + g.text + "”",
        ),
      );
      var gb = el("div", "gb"),
        stt = el("div", "stat");
      if (g.draft) {
        var di = el("input", "line sm"),
          dw = el("div", "addrow"),
          dbtn = el("button", "pill sm pri", "Search");
        di.type = "text";
        di.placeholder = "what do you want inspiration for?";
        var go2 = function () {
          var v = di.value.trim();
          if (!v) return;
          g.text = v;
          g.links = fbLinks(v);
          g.mine = true;
          delete g.draft;
          st.open[g.id] = true;
          save();
          renderBoard();
          var ds = document.querySelectorAll("details.g");
          if (ds.length) ds[ds.length - 1].scrollIntoView({ behavior: "smooth", block: "center" });
        };
        dbtn.onclick = go2;
        di.onkeydown = function (e) {
          if (e.key === "Enter") go2();
        };
        dw.appendChild(di);
        dw.appendChild(dbtn);
        gb.appendChild(dw);
        dt.appendChild(gb);
        rs.appendChild(dt);
        return;
      }
      var pl = el("div", "pills"),
        have = {};
      function mk(site, label) {
        var a = el("a", "", (SITES[site] || SITES.web)[0]);
        a.href = lurl({ site: site, q: g.text });
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.title = label;
        pl.appendChild(a);
      }
      g.links
        .filter(function (l) {
          return !(
            l.site === "medium" &&
            g.links.some(function (m) {
              return m.site === "blogs";
            })
          );
        })
        .forEach(function (l) {
          if (have[l.site]) return;
          have[l.site] = 1;
          mk(l.site, l.label);
        });
      ["pinterest", "unsplash", "tiktok", "pexels"].forEach(function (x) {
        if (!have[x]) {
          have[x] = 1;
          mk(x, "Search " + SITES[x][0]);
        }
      });
      gb.appendChild(pl);
      function placed(t) {
        var em = bd.querySelector(".empty");
        if (em) em.remove();
        mkTile(t);
        fit();
        save();
        stt.textContent = "Added to your board \u2191";
        setTimeout(function () {
          if (stt.textContent.indexOf("Added") === 0) stt.textContent = "";
        }, 3500);
      }
      var lr = el("div", "addrow"),
        li2 = el("input", "line sm"),
        lb = el("button", "pill sm pri", "Add link");
      li2.type = "text";
      li2.placeholder = "paste a link";
      li2.setAttribute("aria-label", "Paste a link to add as a card");
      var addL = function () {
        var u = safeUrl(li2.value);
        if (!u) {
          stt.textContent = "That doesn\u2019t look like a link. Try one that starts with https://";
          return;
        }
        var t = addTile(b, g.text + "-" + (siteOf(u) || hostOf(u)));
        t.url = u;
        t.goal = g.text;
        li2.value = "";
        placed(t);
      };
      lb.onclick = addL;
      li2.onkeydown = function (e) {
        if (e.key === "Enter") addL();
      };
      lr.appendChild(li2);
      lr.appendChild(lb);
      lr.style.marginTop = "12px";
      gb.appendChild(lr);
      var pr2 = el("div", "addrow"),
        addP = function (f) {
          stt.textContent = "Adding photo\u2026";
          readImg(f, 480, 0.75)
            .then(function (r) {
              var t = addTile(b, g.text);
              t.photo = r.url;
              t.goal = g.text;
              placed(t);
            })
            .catch(function () {
              stt.textContent = "Couldn\u2019t read that image.";
            });
        };
      pr2.style.marginTop = "10px";
      var ub = el("button", "pill sm", "Upload photo"),
        pb = el("button", "pill sm", "Paste photo");
      ub.onclick = function () {
        chooseFile(addP);
      };
      pb.onclick = function () {
        pasteImage(
          function (fl) {
            addP(fl[0]);
          },
          function (m) {
            stt.textContent = m;
          },
        );
      };
      pr2.appendChild(ub);
      pr2.appendChild(pb);
      gb.appendChild(pr2);
      gb.appendChild(stt);
      dt.appendChild(gb);
      rs.appendChild(dt);
    });
    var ab = el("button", "pill sm pri", "+ Add");
    ab.style.cssText = "display:block;margin:20px auto 0";
    ab.onclick = function () {
      var id = uid();
      st.goals = st.goals.filter(function (x) {
        return !x.generic;
      });
      st.goals.push({ id: id, text: "", links: [], draft: true });
      st.open[id] = true;
      save();
      renderBoard();
      var ds = document.querySelectorAll("details.g"),
        l = ds[ds.length - 1];
      if (l) {
        l.scrollIntoView({ behavior: "smooth", block: "center" });
        var i = l.querySelector("input.line");
        if (i) i.focus();
      }
    };
    rs.appendChild(ab);

    app.appendChild(rs);
    tourBoot();
  }

  // ========================================================================
  // 10. GUIDED TOUR
  // The step-by-step pop-ups that appear when the board opens.
  // ========================================================================
  var tour = { on: false, i: 0, box: null, asked: false };
  // Finds a toolbar button by the start of its text.
  function pillBy(t) {
    return (
      [].filter.call(document.querySelectorAll(".tb .pill"), function (x) {
        return x.textContent.indexOf(t) === 0;
      })[0] || null
    );
  }
  function firstTile() {
    var b = st.board;
    return b && b.tiles.length ? b.tiles[0] : null;
  }
  function openGoal() {
    var ds = [].filter.call(document.querySelectorAll("details.g"), function (d) {
      return d.querySelector(".pills");
    });
    if (ds[0]) {
      ds[0].open = true;
      var g =
        st.goals.filter(function (x) {
          return !x.draft && !x.generic;
        })[0] || st.goals[0];
      if (g) st.open[g.id] = true;
    }
    return ds[0] || null;
  }
  var DEMOS = {
    board: '<div class="dpaper"><b>Dear you,</b><i></i><i></i></div>',
    add: '<div class="dm pop2">Tap to write…</div>',
    card: '<div class="dc cyc">calm mornings</div>',
    resize: '<div class="dc resize">calm mornings<i class="dh"></i><i class="dr">↻</i></div>',
    link: '<div class="dc link">calm mornings<span class="dv">↗ pinterest.com</span></div>',
    tall: '<div class="dcol"><div class="dl"><b>Dear you,</b></div><span class="dpl">↕</span></div>',
    find: '<div class="dfi"><div class="dty"><span>pinterest.com/calm</span></div><b>→</b><div class="dm pop3">calm-pinterest</div></div>',
    shuf: '<div class="dsh"><div class="dm a">calm</div><div class="dm b">home</div><div class="dm c">joy</div></div>',
    dates:
      '<div class="dcol"><div class="dm big">calm<em>Dec 7, 2026</em></div><span class="dpl dt2"><u>Dates on</u><u>Dates off</u></span></div>',
    send: '<div class="den"><div class="dbk"></div><div class="dlet"><i></i><i></i><i></i></div><div class="dfr"></div><div class="dfl"></div><u class="dst"></u><u class="dst s2"></u></div>',
    over: '<div class="dcol"><div class="dsh o"><div class="dm a">calm</div><div class="dm b">home</div><div class="dm c">joy</div></div><span class="dpl dt2"><u>Start over</u><u>Tap again to erase</u></span></div>',
  };
  var TS = [
    {
      t: "Welcome to your board",
      b: "Your letter is ready. Here’s a quick look at how to make it yours.",
      big: 1,
      q: function () {
        return null;
      },
    },
    {
      t: "Edit the vision board",
      b: "The side panel changes the whole board: its height, the letter color, the header typeface, and the board’s color or background image.",
      demo: "board",
      pre: function () {
        if (st.sel !== "__board") {
          st.sel = "__board";
          renderBoard();
        }
      },
      q: function () {
        return document.querySelector(".panel");
      },
    },
    {
      t: "Add a card",
      b: "Click “+ Add card” to make one now. Write a wish, a goal or a feeling, or attach a photo that speaks to you.",
      adds: 1,
      q: function () {
        return pillBy("+ Add card");
      },
    },
    {
      t: "Edit a card",
      b: "Tap any card to edit it here. Change its words, add or paste a photo, pick colors and fonts, rotate it, or attach a link.",
      demo: "card",
      pre: function () {
        var t = firstTile();
        if (
          t &&
          !st.board.tiles.some(function (x) {
            return x.id === st.sel;
          })
        ) {
          st.sel = t.id;
          renderBoard();
        }
      },
      q: function () {
        return document.querySelector(".panel") || document.querySelector(".tile");
      },
    },
    {
      t: "Move, resize and rotate",
      b: "Drag a card to move it. Pull its bottom-right corner to resize. To rotate, tap the ↻ button above the card, then drag.",
      demo: "resize",
      q: function () {
        return (
          document.querySelector(".tile.sel") ||
          document.querySelector(".tile") ||
          document.getElementById("board")
        );
      },
    },
    {
      t: "Links",
      b: "A card with a link shows ↗ like this. Tap it to visit. Add one in a card’s panel, or paste one under Find Inspiration.",
      demo: "link",
      q: function () {
        var a = [].filter.call(document.querySelectorAll(".tile .vis"), function (x) {
          return x.style.display !== "none";
        })[0];
        return a || document.querySelector(".tile") || document.getElementById("board");
      },
    },
    {
      t: "Make it taller",
      b: "Drag the ↕ button at the bottom of the letter to give your board more room.",
      demo: "tall",
      q: function () {
        return document.querySelector(".chbar");
      },
    },
    {
      t: "Find inspiration",
      b: "Tap a site to search for ideas, then paste a link or image, or upload a photo to add it as a card.",
      demo: "find",
      pre: function () {
        openGoal();
      },
      q: function () {
        var d = openGoal();
        return d ? [].slice.call(d.querySelectorAll(".addrow")) : document.querySelector(".res>h2");
      },
    },
    {
      t: "Shuffle",
      b: "Not feeling the layout? Shuffle mixes up where your cards sit.",
      demo: "shuf",
      q: function () {
        return pillBy("Shuffle");
      },
    },
    {
      t: "Dates on or off",
      b: "Each card shows the day you added it. Turn the dates off if you’d like a cleaner board.",
      demo: "dates",
      q: function () {
        return pillBy("Dates");
      },
    },
    {
      t: "Start over",
      b: "Want a fresh start? Tap it twice to erase this board and begin again.",
      demo: "over",
      q: function () {
        return pillBy("Start over") || pillBy("Tap again to erase");
      },
    },
    {
      t: "Save to the future",
      b: "When it feels right, tap Export to seal your letter and save it as a PDF, PNG or JPG.",
      q: function () {
        return pillBy("Export");
      },
    },
    {
      t: "That’s all for now.",
      b: "Have fun!",
      q: function () {
        return null;
      },
    },
  ];
  function tourEls() {
    var e = TS[tour.i].q();
    return (Array.isArray(e) ? e : [e]).filter(Boolean);
  }
  function tourHl(scroll) {
    [].forEach.call(document.querySelectorAll(".thl"), function (x) {
      x.classList.remove("thl");
    });
    if (!tour.on) return;
    var es = tourEls();
    es.forEach(function (e) {
      e.classList.add("thl");
    });
    var e = es[0];
    if (e && scroll && !e.closest(".panel"))
      try {
        e.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (x) {}
  }
  function tourAvail() {
    return window.innerWidth - (window.innerWidth >= 1000 ? 274 : 0);
  }
  function tourCx() {
    var b = tour.box;
    if (b) {
      var r = b.getBoundingClientRect();
      return r.left + r.width / 2;
    }
    return tourAvail() / 2;
  }
  // Positions the tour pop-up beside its target and points the arrow.
  function tourPlace() {
    var w = tour.box;
    if (!w) return;
    var c = w.firstChild,
      es = tourEls(),
      A = tourAvail(),
      W = Math.min(TS[tour.i].big ? 460 : 340, A - 24),
      V = innerHeight,
      m = 12,
      x,
      y,
      side = "";
    w.style.width = W + "px";
    [].forEach.call(c.querySelectorAll(".tar"), function (a) {
      a.remove();
    });
    var H = c.offsetHeight;
    if (!es.length) {
      x = (A - W) / 2;
      y = (V - H) / 2;
    } else {
      var rs = es.map(function (e) {
        var q = e.getBoundingClientRect(),
          t = Math.max(q.top, m),
          b = Math.min(q.bottom, V - m);
        return { top: t, bottom: Math.max(b, t + 20), left: q.left, right: q.right };
      });
      var r = {
        top: Math.min.apply(
          0,
          rs.map(function (q) {
            return q.top;
          }),
        ),
        bottom: Math.max.apply(
          0,
          rs.map(function (q) {
            return q.bottom;
          }),
        ),
        left: Math.min.apply(
          0,
          rs.map(function (q) {
            return q.left;
          }),
        ),
        right: Math.max.apply(
          0,
          rs.map(function (q) {
            return q.right;
          }),
        ),
      };
      var g = 18,
        cy = (r.top + r.bottom) / 2 - H / 2,
        cx = (r.left + r.right) / 2 - W / 2;
      var C = [
        ["r", r.right + g, cy],
        ["l", r.left - g - W, cy],
        ["b", cx, r.bottom + g],
        ["t", cx, r.top - g - H],
      ];
      var ok = function (q) {
          return q[1] >= m && q[1] + W <= A - m + 24 && q[2] >= m && q[2] + H <= V - m;
        },
        p = C.filter(ok)[0];
      if (!p) {
        p = C[2];
        if (p[2] + H > V - m) p = C[3];
      }
      side = p[0];
      x = Math.max(m, Math.min(A - W - m, p[1]));
      y = Math.max(m, Math.min(V - H - m, p[2]));
      var tall = (side === "r" || side === "l") && r.bottom - r.top > H * 1.5;
      if (tall) y = Math.max(m, (V - H) / 2);
      rs.forEach(function (q, qi) {
        var off = (qi - (rs.length - 1) / 2) * 70,
          a = document.createElement("span");
        a.className = "tar " + side;
        if (side === "r" || side === "l")
          a.style.top =
            (tall ? H / 2 - 8 : Math.max(18, Math.min(H - 34, (q.top + q.bottom) / 2 - y - 8))) +
            "px";
        else
          a.style.left =
            Math.max(18, Math.min(W - 34, (q.left + q.right) / 2 + off - x - 8)) + "px";
        c.appendChild(a);
      });
    }
    w.style.left = Math.round(x) + "px";
    w.style.top = Math.round(y) + "px";
  }
  function tourLoop() {
    if (!tour.box) return;
    tourPlace();
    requestAnimationFrame(tourLoop);
  }
  // Shows tour step i (animates the old one out first).
  function tourStep(i) {
    var old = tour.box;
    function build() {
      tour.i = i;
      var s = TS[i];
      if (s.pre) s.pre();
      var w = document.createElement("div");
      w.className = "tw";
      w.style.visibility = "hidden";
      var c = document.createElement("div");
      c.className = "tcard" + (s.big ? " big" : "");
      c.setAttribute("role", "dialog");
      c.setAttribute("aria-live", "polite");
      var h = document.createElement("div");
      h.className = "tt";
      h.textContent = s.t;
      var p = document.createElement("div");
      p.className = "tb2";
      p.textContent = s.b;
      c.appendChild(h);
      c.appendChild(p);
      if (s.demo) {
        var dm = document.createElement("div");
        dm.className = "tdemo" + (s.demo === "resize" ? " tall" : "");
        dm.innerHTML = DEMOS[s.demo];
        c.appendChild(dm);
      }
      var dots = document.createElement("div");
      dots.className = "td";
      TS.forEach(function (_, k) {
        var d = document.createElement("span");
        if (k === i) d.className = "on";
        dots.appendChild(d);
      });
      var bt = document.createElement("div");
      bt.className = "tbt";
      var last = i === TS.length - 1;
      var ok = el("button", "pill sm pri", "Got it!");
      ok.onclick = function () {
        last ? tourEnd() : tourStep(i + 1);
      };
      if (s.adds) {
        ok.disabled = true;
        ok.title = "Add a card to continue";
      }
      if (!last) {
        var sk = el("button", "pill sm", "Skip");
        sk.className += " sp";
        sk.onclick = tourEnd;
        bt.appendChild(sk);
      } else {
        var sp = document.createElement("span");
        sp.className = "sp";
        bt.appendChild(sp);
      }
      if (i > 0) {
        var bk = el("button", "pill sm", "Back");
        bk.onclick = function () {
          tourStep(i - 1);
        };
        bt.appendChild(bk);
      }
      bt.appendChild(ok);
      c.appendChild(dots);
      c.appendChild(bt);
      w.appendChild(c);
      document.body.appendChild(w);
      tour.box = w;
      tourHl(true);
      tourPlace();
      w.style.visibility = "";
      var cx = tourCx();
      whoosh(cx, innerHeight + 30, cx, innerHeight - 140, { n: 8, spread: 200, dur: 800 });
      ok.focus({ preventScroll: true });
      requestAnimationFrame(tourLoop);
    }
    if (old) {
      old.classList.add("tgo");
      var cx0 = tourCx();
      whoosh(cx0, innerHeight - 90, cx0, -60, { n: 8, spread: 220, dur: 750 });
      tour.box = null;
      setTimeout(function () {
        old.remove();
        build();
      }, 380);
    } else build();
  }
  function tourEnd() {
    var o = tour.box;
    tour.on = false;
    tour.box = null;
    tourHl();
    if (o) {
      o.classList.add("tgo");
      var cx = o.getBoundingClientRect();
      whoosh(cx.left + cx.width / 2, innerHeight - 90, cx.left + cx.width / 2, -60, {
        n: 8,
        spread: 220,
        dur: 750,
      });
      setTimeout(function () {
        o.remove();
      }, 380);
    }
  }
  function tourStart() {
    if (st.step !== 99) return;
    if (tour.box) {
      tour.box.remove();
      tour.box = null;
    }
    tour.on = true;
    tourStep(0);
  }
  // Called every time the board is drawn; starts the tour once per visit.
  function tourBoot() {
    if (tour.on) {
      tourHl();
      return;
    }
    if (tour.asked) return;
    tour.asked = true;
    setTimeout(function () {
      if (st.step === 99 && !tour.on) tourStart();
    }, 1050);
  }

  // ========================================================================
  // 11. ROUTER
  // render() looks at st.step and draws the right screen. The app starts here.
  // ========================================================================
  function render() {
    if (st.step !== 99) {
      st.pb = false;
      tour.asked = false;
      if (tour.on) tourEnd();
    }
    var sl = st.slide,
      fi = st.fi;
    st.slide = 0;
    st.fi = 0;
    st.sd = sl;
    st.sdf = fi;
    app.className = st.step >= 98 || sl || fi ? "" : "anim";
    if (st.step === -1) renderIntro();
    else if (st.step === 98) {
      shell(true);
      var pp = el("div", "paper letter"),
        c = el("div", "lscroll" + (st.sd ? " in-up" : ""));
      st.sd = 0;
      c.appendChild(loading("Writing your letter…"));
      pp.appendChild(c);
      pp.appendChild(el("div", "lhead", "Dear " + nm() + " in " + dateStr() + ","));
      app.appendChild(pp);
    } else if (st.step === 99) renderBoard();
    else renderQ();
    window.scrollTo(0, 0);
  }
  render();
})();
