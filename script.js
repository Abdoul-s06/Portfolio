document.addEventListener("DOMContentLoaded", function () {
  playIntro();
  trackActiveSection();
  showReadingProgress();
  waveHeadline();
  setUpProjects();
  setUpSkillTips();
  revealAbout();
});

// The "AS" mark shrinks into its place in the nav while the cover slides away
function playIntro() {
  var root = document.documentElement;
  var intro = document.querySelector(".intro");

  if (!root.classList.contains("play-intro")) {
    return;
  }

  var panel = intro.querySelector(".intro-panel");
  var mark = intro.querySelector(".intro-mark");
  var logo = document.querySelector(".nav-logo");

  if (!panel.animate) {
    intro.remove();
    return;
  }

  logo.style.opacity = "0";

  // Wait for both letters to finish rising before moving the mark
  var letters = mark.getAnimations({ subtree: true }).map(function (animation) {
    return animation.finished;
  });

  Promise.all(letters).then(function () {
    var from = mark.getBoundingClientRect();
    var to = logo.getBoundingClientRect();
    var scale =
      parseFloat(getComputedStyle(logo).fontSize) / parseFloat(getComputedStyle(mark).fontSize);
    var x = to.left + to.width / 2 - (from.left + from.width / 2);
    var y = to.top + to.height / 2 - (from.top + from.height / 2);
    var timing = { delay: 160, duration: 750, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" };
    var accent = getComputedStyle(root).getPropertyValue("--accent").trim();

    panel.animate([{ transform: "none" }, { transform: "translateY(100%)" }], timing);
    mark.animate(
      [
        { transform: "translate(-50%, -50%)", color: "#fff" },
        { color: "#fff", offset: 0.35 },
        { color: accent, offset: 0.6 },
        {
          transform:
            "translate(calc(-50% + " + x + "px), calc(-50% + " + y + "px)) scale(" + scale + ")",
          color: accent
        }
      ],
      timing
    ).onfinish = function () {
      logo.style.opacity = "";
      intro.remove();
    };
  });
}

// Underline the nav link for the section on screen
function trackActiveSection() {
  var links = Array.from(document.querySelectorAll(".nav-links a"));
  var sections = links.map(function (link) {
    return document.querySelector(link.getAttribute("href"));
  });

  function update() {
    var current = -1;
    var atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    sections.forEach(function (section, i) {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) {
        current = i;
      }
    });

    if (atBottom) {
      current = sections.length - 1;
    }

    links.forEach(function (link, i) {
      link.classList.toggle("is-active", i === current);
    });
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

// Thin line under the nav that fills as you scroll
function showReadingProgress() {
  var line = document.querySelector(".nav-progress");

  function update() {
    var range = document.documentElement.scrollHeight - window.innerHeight;
    line.style.setProperty("--progress", range > 0 ? Math.min(window.scrollY / range, 1) : 0);
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

// Every few seconds a small wave runs through the headline
function waveHeadline() {
  var letters = document.querySelectorAll(".hero-greeting .letter");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  letters.forEach(function (letter) {
    letter.addEventListener("animationend", function () {
      // Swap out the entrance animation so it can't replay after a wave
      letter.style.animation = "none";
      letter.classList.remove("letter-wave");
    });
  });

  setInterval(function () {
    if (document.hidden || window.scrollY > window.innerHeight * 0.6) {
      return;
    }

    letters.forEach(function (letter) {
      letter.style.animation = "";
      letter.classList.add("letter-wave");
    });
  }, 7000);
}

// Project list: click to open one, point at a name to peek at its screenshot
function setUpProjects() {
  var list = document.querySelector(".projects");
  var projects = Array.from(list.querySelectorAll(".project"));

  function showShot(project) {
    projects.forEach(function (other) {
      other.querySelector(".project-shot").classList.toggle("is-showing", other === project);
    });
  }

  function open(project) {
    projects.forEach(function (other) {
      var isOpen = other === project;
      other.classList.toggle("is-open", isOpen);
      other.querySelector(".project-toggle").setAttribute("aria-expanded", isOpen);
    });
    showShot(project);
  }

  projects.forEach(function (project) {
    var toggle = project.querySelector(".project-toggle");

    toggle.addEventListener("click", function () {
      open(project);
    });
    toggle.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") {
        showShot(project);
      }
    });
    toggle.addEventListener("pointerleave", function () {
      showShot(list.querySelector(".project.is-open"));
    });
  });

  open(projects[0]);
  list.classList.add("is-ready");
}

// One tooltip shared by every skill; works with a mouse, keyboard, or tap
function setUpSkillTips() {
  var chips = document.querySelectorAll(".skill-chip[data-used]");
  var tip = document.createElement("div");

  tip.className = "skill-tip";
  tip.id = "skill-tip";
  tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);

  function show(chip) {
    var box = chip.getBoundingClientRect();
    var pageWidth = document.documentElement.clientWidth;

    tip.textContent = chip.dataset.used;
    tip.style.left = "0px";

    var left = box.left + box.width / 2 - tip.offsetWidth / 2;
    left = Math.max(16, Math.min(left, pageWidth - tip.offsetWidth - 16));

    tip.style.left = left + "px";
    tip.style.top = box.top + window.scrollY - tip.offsetHeight - 8 + "px";
    tip.classList.add("is-visible");
    chip.setAttribute("aria-describedby", "skill-tip");
  }

  function hide() {
    tip.classList.remove("is-visible");
  }

  chips.forEach(function (chip) {
    chip.tabIndex = 0;
    chip.addEventListener("pointerenter", function () {
      show(chip);
    });
    chip.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "mouse") {
        hide();
      }
    });
    chip.addEventListener("focus", function () {
      show(chip);
    });
    chip.addEventListener("blur", hide);
  });
}

// Draw the About underlines the first time the section is seen
function revealAbout() {
  var about = document.querySelector(".about-box");

  if (!("IntersectionObserver" in window)) {
    return;
  }

  about.classList.add("is-waiting");

  var observer = new IntersectionObserver(
    function (entries) {
      if (entries[0].isIntersecting) {
        about.classList.remove("is-waiting");
        observer.disconnect();
      }
    },
    { threshold: 0.5 }
  );

  observer.observe(about);
}
