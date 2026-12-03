
/* ==========================================================
   FARANO — INTERACTIVE SCIENCE ENGINE
   Version 2.0
   Persian / RTL / Responsive / Educational
   ========================================================== */

(() => {
  "use strict";

  /* --------------------------------------------------------
     01. CORE CONFIGURATION
  -------------------------------------------------------- */

  const FARANO = {
    name: "فرانو",
    version: "2.0",
    storageKey: "farano-learning-progress-v2",
    reducedMotion: window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  };

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const numberFa = value =>
    Number(value).toLocaleString("fa-IR", {
      maximumFractionDigits: 4
    });

  const clamp = (value, min, max) =>
    Math.min(max, Math.max(min, value));

  const safeNumber = (value, fallback = 0) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  };

  /* --------------------------------------------------------
     02. LOCAL LEARNING DATA
  -------------------------------------------------------- */

  const defaultProgress = {
    completedLessons: [],
    quizAttempts: 0,
    correctAnswers: 0,
    visitedSections: [],
    lastVisit: null
  };

  function loadProgress() {
    try {
      const saved = localStorage.getItem(FARANO.storageKey);

      if (!saved) return { ...defaultProgress };

      const parsed = JSON.parse(saved);

      return {
        ...defaultProgress,
        ...parsed
      };
    } catch (error) {
      console.warn("FARANO: progress could not be loaded.", error);
      return { ...defaultProgress };
    }
  }

  let progress = loadProgress();

  function saveProgress() {
    progress.lastVisit = new Date().toISOString();

    try {
      localStorage.setItem(
        FARANO.storageKey,
        JSON.stringify(progress)
      );
    } catch (error) {
      console.warn("FARANO: progress could not be saved.", error);
    }

    updateProgressInterface();
  }

  /* --------------------------------------------------------
     03. NOTIFICATION SYSTEM
  -------------------------------------------------------- */

  let toastTimer;

  function showToast(message, type = "info") {
    let toast = $("#farano-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "farano-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");

      Object.assign(toast.style, {
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translate(-50%, 20px)",
        zIndex: "9999",
        padding: "12px 20px",
        borderRadius: "13px",
        background: "#102124",
        color: "#eaf5f4",
        border: "1px solid rgba(0,201,183,.35)",
        boxShadow: "0 15px 50px rgba(0,0,0,.4)",
        fontSize: "13px",
        opacity: "0",
        transition: "all .3s ease",
        maxWidth: "90%",
        textAlign: "center"
      });

      document.body.appendChild(toast);
    }

    const borderColors = {
      success: "#36c98b",
      warning: "#e9b949",
      error: "#e87979",
      info: "#00c9b7"
    };

    toast.textContent = message;
    toast.style.borderColor = borderColors[type] || borderColors.info;
    toast.style.opacity = "1";
    toast.style.transform = "translate(-50%, 0)";

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translate(-50%, 20px)";
    }, 3000);
  }

  /* --------------------------------------------------------
     04. NAVIGATION ENGINE
  -------------------------------------------------------- */

  function initNavigation() {
    const nav = $("#nav");
    const menuButton = $("#menuBtn");

    if (menuButton && nav) {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-controls", "nav");

      menuButton.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("open");

        menuButton.setAttribute(
          "aria-expanded",
          String(isOpen)
        );

        menuButton.textContent = isOpen ? "✕" : "☰";
      });

      $$("#nav a").forEach(link => {
        link.addEventListener("click", () => {
          nav.classList.remove("open");
          menuButton.setAttribute("aria-expanded", "false");
          menuButton.textContent = "☰";
        });
      });

      document.addEventListener("click", event => {
        if (
          nav.classList.contains("open") &&
          !nav.contains(event.target) &&
          !menuButton.contains(event.target)
        ) {
          nav.classList.remove("open");
          menuButton.setAttribute("aria-expanded", "false");
          menuButton.textContent = "☰";
        }
      });
    }

    // Smooth navigation for internal links
    $$('a[href^="#"]').forEach(link => {
      link.addEventListener("click", event => {
        const targetId = link.getAttribute("href");

        if (!targetId || targetId === "#") return;

        const target = $(targetId);

        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({
          behavior: FARANO.reducedMotion ? "auto" : "smooth",
          block: "start"
        });
      });
    });
  }

  /* --------------------------------------------------------
     05. SECTION VISIBILITY
  -------------------------------------------------------- */

  function initSectionTracking() {
    const sections = $$("main section[id]");

    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          const id = entry.target.id;

          if (!progress.visitedSections.includes(id)) {
            progress.visitedSections.push(id);
            saveProgress();
          }

          $$("#nav a").forEach(link => {
            const active =
              link.getAttribute("href") === `#${id}`;

            link.classList.toggle("active", active);
          });
        });
      },
      {
        threshold: 0.35
      }
    );

    sections.forEach(section => observer.observe(section));
  }

  /* --------------------------------------------------------
     06. HALF-LIFE EDUCATIONAL SIMULATOR
  -------------------------------------------------------- */

  const simulator = {
    initial: $("#initial"),
    halfLife: $("#half"),
    elapsed: $("#elapsed"),
    timeLabel: $("#timeLabel"),
    remaining: $("#remaining"),
    percent: $("#percent"),
    bar: $("#bar")
  };

  function halfLifeCalculation(initial, halfLife, time) {
    if (
      !Number.isFinite(initial) ||
      !Number.isFinite(halfLife) ||
      !Number.isFinite(time) ||
      initial < 0 ||
      halfLife <= 0 ||
      time < 0
    ) {
      return null;
    }

    const remaining =
      initial * Math.pow(0.5, time / halfLife);

    const percentage =
      initial === 0 ? 0 : (remaining / initial) * 100;

    return {
      initial,
      remaining,
      percentage,
      elapsed: time,
      halfLife
    };
  }

  function updateSimulator() {
    const {
      initial,
      halfLife,
      elapsed,
      timeLabel,
      remaining,
      percent,
      bar
    } = simulator;

    if (!initial || !halfLife || !elapsed) return;

    const n0 = clamp(
      safeNumber(initial.value, 100),
      0,
      1000000
    );

    const T = clamp(
      safeNumber(halfLife.value, 10),
      0.000001,
      1000000
    );

    const t = clamp(
      safeNumber(elapsed.value, 0),
      0,
      1000000
    );

    const result = halfLifeCalculation(n0, T, t);

    if (!result) return;

    if (timeLabel) {
      timeLabel.textContent = numberFa(t);
    }

    if (remaining) {
      remaining.textContent = numberFa(result.remaining);
    }

    if (percent) {
      percent.textContent =
        numberFa(result.percentage) +
        "٪ از مقدار اولیه";
    }

    if (bar) {
      bar.style.width =
        clamp(result.percentage, 0, 100) + "%";
    }

    return result;
  }

  function initSimulator() {
    const controls = [
      simulator.initial,
      simulator.halfLife,
      simulator.elapsed
    ];

    controls.forEach(control => {
      if (!control) return;

      control.addEventListener("input", updateSimulator);
      control.addEventListener("change", updateSimulator);
    });

    updateSimulator();
  }

  /* --------------------------------------------------------
     07. KNOWLEDGE QUIZ ENGINE
  -------------------------------------------------------- */

  const quizQuestions = [
    {
      id: "atom-01",
      category: "ساختار اتم",
      question: "کدام ذرات در هسته اتم قرار دارند؟",
      options: [
        "فقط الکترون‌ها",
        "پروتون‌ها و نوترون‌ها",
        "فقط فوتون‌ها"
      ],
      answer: 1,
      explanation:
        "هسته اتم از پروتون‌ها و نوترون‌ها تشکیل شده است. الکترون‌ها در ناحیه پیرامون هسته حضور دارند."
    },
    {
      id: "half-01",
      category: "نیمه‌عمر",
      question: "نیمه‌عمر در فیزیک هسته‌ای به چه معناست؟",
      options: [
        "زمان لازم برای دو برابر شدن تعداد هسته‌ها",
        "زمانی که در آن نیمی از هسته‌های ناپایدار واپاشی می‌کنند",
        "زمان تشکیل یک عنصر جدید"
      ],
      answer: 1,
      explanation:
        "نیمه‌عمر مدت زمانی است که در آن، در یک مجموعه بزرگ از هسته‌های ناپایدار، به طور متوسط نیمی از هسته‌ها واپاشی می‌کنند."
    },
    {
      id: "application-01",
      category: "کاربردهای صلح‌آمیز",
      question: "کدام مورد از کاربردهای فناوری هسته‌ای در پزشکی است؟",
      options: [
        "تصویربرداری پزشکی هسته‌ای",
        "تولید سوخت خودرو",
        "ساخت قطعات مکانیکی معمولی"
      ],
      answer: 0,
      explanation:
        "پزشکی هسته‌ای از مواد رادیودارویی و روش‌های تصویربرداری برای بررسی عملکرد اندام‌ها و برخی درمان‌ها استفاده می‌کند."
    },
    {
      id: "isotope-01",
      category: "ایزوتوپ‌ها",
      question: "اتم‌های یک عنصر در چه چیزی عدد یکسانی دارند؟",
      options: [
        "تعداد نوترون‌ها",
        "تعداد پروتون‌ها",
        "جرم اتمی"
      ],
      answer: 1,
      explanation:
        "عدد اتمی برابر تعداد پروتون‌هاست و هویت یک عنصر را تعیین می‌کند."
    },
    {
      id: "energy-01",
      category: "انرژی",
      question: "انرژی هسته‌ای در نیروگاه‌ها از چه فرایند فیزیکی به دست می‌آید؟",
      options: [
        "تغییرات شیمیایی معمولی",
        "فرایندهای هسته‌ای کنترل‌شده",
        "احتراق چوب"
      ],
      answer: 1,
      explanation:
        "در نیروگاه‌های هسته‌ای، انرژی حاصل از فرایندهای هسته‌ای کنترل‌شده به گرما و سپس برق تبدیل می‌شود."
    }
  ];

  const quizState = {
    index: 0,
    score: 0,
    answered: false,
    selected: null,
    finished: false
  };

  function renderQuiz() {
    const questionNumber = $("#question-number");
    const questionTitle = $("#question");
    const optionsBox = $("#options");
    const feedback = $("#quiz-feedback");
    const nextButton = $("#nextQuestion");
    const scoreLabel = $("#score");

    if (
      !questionTitle ||
      !optionsBox ||
      !nextButton
    ) return;

    const question = quizQuestions[quizState.index];

    if (!question) return;

    quizState.answered = false;
    quizState.selected = null;
    quizState.finished = false;

    if (questionNumber) {
      questionNumber.textContent =
        `پرسش ${numberFa(quizState.index + 1)} از ${numberFa(quizQuestions.length)}`;
    }

    questionTitle.textContent = question.question;

    if (feedback) feedback.textContent = "";

    if (scoreLabel) {
      scoreLabel.textContent =
        `امتیاز: ${numberFa(quizState.score)}`;
    }

    nextButton.style.display = "none";
    optionsBox.innerHTML = "";

    question.options.forEach((option, index) => {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = option;
      button.dataset.answer = String(index);

      button.addEventListener("click", () => {
        answerQuiz(index);
      });

      optionsBox.appendChild(button);
    });
  }

  function answerQuiz(selectedIndex) {
    if (quizState.answered || quizState.finished) return;

    const question = quizQuestions[quizState.index];

    if (!question) return;

    quizState.answered = true;
    quizState.selected = selectedIndex;

    const buttons = $$("#options button");
    const correct = selectedIndex === question.answer;

    buttons.forEach((button, index) => {
      button.disabled = true;

      if (index === question.answer) {
        button.classList.add("correct");
      }

      if (
        index === selectedIndex &&
        !correct
      ) {
        button.classList.add("wrong");
      }
    });

    if (correct) {
      quizState.score++;
      progress.correctAnswers++;
      showToast("پاسخ درست بود!", "success");
    } else {
      showToast("پاسخ درست مشخص شد؛ یادگیری ادامه دارد.", "warning");
    }

    progress.quizAttempts++;
    saveProgress();

    const feedback = $("#quiz-feedback");

    if (feedback) {
      feedback.textContent =
        question.explanation;
    }

    const scoreLabel = $("#score");

    if (scoreLabel) {
      scoreLabel.textContent =
        `امتیاز: ${numberFa(quizState.score)}`;
    }

    const nextButton = $("#nextQuestion");

    if (nextButton) {
      nextButton.style.display = "inline-flex";

      nextButton.textContent =
        quizState.index === quizQuestions.length - 1
          ? "نمایش نتیجه"
          : "پرسش بعدی ←";
    }
  }

  function finishQuiz() {
    quizState.finished = true;

    const questionNumber = $("#question-number");
    const questionTitle = $("#question");
    const optionsBox = $("#options");
    const feedback = $("#quiz-feedback");
    const nextButton = $("#nextQuestion");

    if (questionNumber) {
      questionNumber.textContent = "پایان چالش دانایی";
    }

    if (questionTitle) {
      questionTitle.textContent =
        `امتیاز تو: ${numberFa(quizState.score)} از ${numberFa(quizQuestions.length)}`;
    }

    if (optionsBox) optionsBox.innerHTML = "";

    if (feedback) {
      const ratio =
        quizState.score / quizQuestions.length;

      feedback.textContent =
        ratio === 1
          ? "فوق‌العاده! تمام پاسخ‌ها درست بودند."
          : ratio >= 0.6
            ? "عملکرد خوبی داشتی؛ با مرور مطالب بهتر هم می‌شوی."
            : "این یک فرصت عالی برای یادگیری دوباره است.";
    }

    if (nextButton) {
      nextButton.textContent = "شروع دوباره";
    }

    const scoreLabel = $("#score");

    if (scoreLabel) {
      scoreLabel.textContent = "آزمون به پایان رسید.";
    }
  }

  function initQuiz() {
    const nextButton = $("#nextQuestion");

    if (!nextButton) return;

    nextButton.addEventListener("click", () => {
      if (quizState.finished) {
        quizState.index = 0;
        quizState.score = 0;
        quizState.answered = false;
        quizState.selected = null;

        renderQuiz();
        return;
      }

      if (!quizState.answered) return;

      if (quizState.index < quizQuestions.length - 1) {
        quizState.index++;
        renderQuiz();
      } else {
        finishQuiz();
      }
    });

    renderQuiz();
  }

  /* --------------------------------------------------------
     08. PROGRESS INTERFACE
  -------------------------------------------------------- */

  function updateProgressInterface() {
    const completed = progress.completedLessons.length;
    const visited = progress.visitedSections.length;

    const completedElement = $("#completedLessons");
    const visitedElement = $("#visitedSections");
    const scoreElement = $("#totalCorrectAnswers");

    if (completedElement) {
      completedElement.textContent = numberFa(completed);
    }

    if (visitedElement) {
      visitedElement.textContent = numberFa(visited);
    }

    if (scoreElement) {
      scoreElement.textContent =
        numberFa(progress.correctAnswers);
    }

    $$("[data-progress-count]").forEach(element => {
      const type = element.dataset.progressCount;

      if (type === "lessons") {
        element.textContent = numberFa(completed);
      }

      if (type === "sections") {
        element.textContent = numberFa(visited);
      }

      if (type === "answers") {
        element.textContent =
          numberFa(progress.correctAnswers);
      }
    });
  }

  /* --------------------------------------------------------
     09. LESSON COMPLETION
  -------------------------------------------------------- */

  function markLessonCompleted(lessonId) {
    if (!lessonId) return;

    if (!progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
      saveProgress();

      showToast(
        "درس با موفقیت به پیشرفت علمی تو اضافه شد.",
        "success"
      );
    }
  }

  function initLessonButtons() {
    $$("[data-complete-lesson]").forEach(button => {
      button.addEventListener("click", () => {
        const lessonId =
          button.dataset.completeLesson;

        markLessonCompleted(lessonId);

        button.textContent = "✓ تکمیل شد";
        button.disabled = true;
      });
    });
  }

  /* --------------------------------------------------------
     10. CONTENT SEARCH
  -------------------------------------------------------- */

  function initSearch() {
    const searchInput = $("#faranoSearch");

    if (!searchInput) return;

    const searchable = $$("[data-searchable]");

    searchInput.addEventListener("input", () => {
      const query = searchInput.value
        .trim()
        .toLocaleLowerCase("fa");

      searchable.forEach(item => {
        const text = item.textContent
          .toLocaleLowerCase("fa");

        const matches = text.includes(query);

        item.hidden = !matches;
      });
    });
  }

  /* --------------------------------------------------------
     11. REVEAL ANIMATIONS
  -------------------------------------------------------- */

  function initRevealAnimations() {
    if (FARANO.reducedMotion) return;

    const targets = $$(".card, .sim-panel, .section-head");

    if (!("IntersectionObserver" in window)) return;

    targets.forEach(target => {
      target.style.opacity = "0";
      target.style.transform = "translateY(22px)";
      target.style.transition =
        "opacity .7s ease, transform .7s ease";
    });

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";

          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12
      }
    );

    targets.forEach(target => observer.observe(target));
  }

  /* --------------------------------------------------------
     12. BACK TO TOP CONTROL
  -------------------------------------------------------- */

  function initBackToTop() {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = "↑";
    button.setAttribute("aria-label", "بازگشت به بالای صفحه");

    Object.assign(button.style, {
      position: "fixed",
      bottom: "22px",
      right: "20px",
      zIndex: "90",
      width: "43px",
      height: "43px",
      borderRadius: "13px",
      border: "1px solid rgba(0,201,183,.3)",
      color: "#00c9b7",
      background: "rgba(11,23,25,.92)",
      fontSize: "22px",
      opacity: "0",
      pointerEvents: "none",
      transform: "translateY(10px)",
      transition: "all .25s ease"
    });

    document.body.appendChild(button);

    button.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: FARANO.reducedMotion ? "auto" : "smooth"
      });
    });

    window.addEventListener(
      "scroll",
      () => {
        const visible = window.scrollY > 500;

        button.style.opacity = visible ? "1" : "0";
        button.style.pointerEvents =
          visible ? "auto" : "none";

        button.style.transform = visible
          ? "translateY(0)"
          : "translateY(10px)";
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------
     13. SCIENTIFIC DATA VALIDATION
  -------------------------------------------------------- */

  function validateHalfLifeInputs() {
    const initial = simulator.initial;
    const halfLife = simulator.halfLife;

    if (!initial || !halfLife) return true;

    const n0 = safeNumber(initial.value, NaN);
    const T = safeNumber(halfLife.value, NaN);

    const valid =
      Number.isFinite(n0) &&
      Number.isFinite(T) &&
      n0 >= 0 &&
      T > 0;

    initial.setAttribute("aria-invalid", String(!valid));
    halfLife.setAttribute("aria-invalid", String(!valid));

    return valid;
  }

  /* --------------------------------------------------------
     14. APPLICATION INITIALIZATION
  -------------------------------------------------------- */

  function initialize() {
    progress.lastVisit = new Date().toISOString();

    initNavigation();
    initSectionTracking();
    initSimulator();
    initQuiz();
    initLessonButtons();
    initSearch();
    initRevealAnimations();
    initBackToTop();

    updateProgressInterface();
    saveProgress();

    console.info(
      `%c FARANO ${FARANO.version} `,
      "background:#0b1719;color:#00c9b7;padding:8px;font-weight:bold"
    );

    console.info(
      "سامانه تعاملی فرانو با موفقیت راه‌اندازی شد."
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize,
      { once: true }
    );
  } else {
    initialize();
  }

  /* --------------------------------------------------------
     15. PUBLIC EDUCATIONAL API
  -------------------------------------------------------- */

  window.FARANO = Object.freeze({
    version: FARANO.version,

    calculateHalfLife: halfLifeCalculation,

    getProgress() {
      return JSON.parse(JSON.stringify(progress));
    },

    markLessonCompleted,

    resetProgress() {
      progress = { ...defaultProgress };
      saveProgress();
      showToast("پیشرفت آموزشی پاک‌سازی شد.", "success");
    },

    showNotification: showToast
  });

})();
