/* =========================================================
   FARANO — INTERACTIVE SCIENCE PLATFORM
   Core JavaScript Engine
   Version 3.0
========================================================= */

"use strict";

/* =========================================================
   01. CONFIGURATION
========================================================= */

const FARANO_CONFIG = {
  storageKey: "farano-learning-progress-v3",
  animationThreshold: 0.12,
  toastDuration: 3200,
  quizPassScore: 70
};

/* =========================================================
   02. DOM HELPERS
========================================================= */

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

const byId = (id) => document.getElementById(id);

const exists = (element) => element !== null && element !== undefined;

const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max);

const formatNumber = (value, digits = 2) =>
  Number(value).toLocaleString("fa-IR", {
    maximumFractionDigits: digits
  });

/* =========================================================
   03. APPLICATION STATE
========================================================= */

const FARANO_STATE = {
  progress: {
    completedLessons: [],
    quizBestScore: 0,
    quizAttempts: 0,
    lastVisited: null,
    totalVisits: 0
  },

  quiz: {
    currentIndex: 0,
    score: 0,
    answered: false,
    questions: []
  },

  simulator: {
    initial: 100,
    halfLife: 10,
    elapsed: 20
  },

  search: {
    query: ""
  }
};

/* =========================================================
   04. STORAGE ENGINE
========================================================= */

const StorageEngine = {

  load() {
    try {
      const saved = localStorage.getItem(
        FARANO_CONFIG.storageKey
      );

      if (!saved) return;

      const parsed = JSON.parse(saved);

      if (parsed && typeof parsed === "object") {
        FARANO_STATE.progress = {
          ...FARANO_STATE.progress,
          ...parsed
        };
      }

    } catch (error) {
      console.warn("FARANO: Storage could not be loaded.", error);
    }
  },

  save() {
    try {
      localStorage.setItem(
        FARANO_CONFIG.storageKey,
        JSON.stringify(FARANO_STATE.progress)
      );

    } catch (error) {
      console.warn("FARANO: Storage could not be saved.", error);
    }
  },

  reset() {
    FARANO_STATE.progress = {
      completedLessons: [],
      quizBestScore: 0,
      quizAttempts: 0,
      lastVisited: null,
      totalVisits: 0
    };

    this.save();
    updateProgressUI();
    showToast("پیشرفت آموزشی بازنشانی شد.");
  }

};

/* =========================================================
   05. TOAST NOTIFICATION SYSTEM
========================================================= */

let toastTimer = null;

function showToast(message, type = "info") {

  let toast = byId("farano-toast");

  if (!toast) {
    toast = document.createElement("div");

    toast.id = "farano-toast";

    Object.assign(toast.style, {
      position: "fixed",
      bottom: "24px",
      right: "24px",
      zIndex: "9999",
      maxWidth: "min(90vw,360px)",
      padding: "13px 19px",
      borderRadius: "12px",
      background: "#102124",
      color: "#eaf5f4",
      border: "1px solid rgba(0,201,183,.35)",
      boxShadow: "0 10px 35px rgba(0,0,0,.35)",
      fontSize: "13px",
      opacity: "0",
      transform: "translateY(12px)",
      transition: "all .25s ease"
    });

    document.body.appendChild(toast);
  }

  const colors = {
    info: "#00c9b7",
    success: "#36c98b",
    warning: "#e9b949",
    error: "#e87979"
  };

  toast.style.borderColor = colors[type] || colors.info;
  toast.textContent = message;

  clearTimeout(toastTimer);

  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  toastTimer = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(12px)";
  }, FARANO_CONFIG.toastDuration);
}

/* =========================================================
   06. MOBILE NAVIGATION
========================================================= */

function initNavigation() {

  const menuButton = byId("menuBtn");
  const navigation = byId("nav");

  if (!menuButton || !navigation) return;

  function closeMenu() {
    navigation.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }

  menuButton.addEventListener("click", () => {

    const isOpen = navigation.classList.toggle("open");

    menuButton.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

  });

  $$("a", navigation).forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", event => {

    if (
      !navigation.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      closeMenu();
    }

  });

}

/* =========================================================
   07. SMOOTH INTERNAL NAVIGATION
========================================================= */

function initSmoothNavigation() {

  $$('a[href^="#"]').forEach(link => {

    link.addEventListener("click", event => {

      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") return;

      const target = $(targetId);

      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      history.replaceState(null, "", targetId);

    });

  });

}

/* =========================================================
   08. SECTION REVEAL ANIMATIONS
========================================================= */

function initRevealAnimations() {

  const elements = $$(
    ".card, .section-head, .sim-panel, .application"
  );

  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => {
      element.style.opacity = "1";
    });
    return;
  }

  elements.forEach(element => {
    element.style.opacity = "0";
    element.style.transform = "translateY(18px)";
    element.style.transition =
      "opacity .65s ease, transform .65s ease";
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
      threshold: FARANO_CONFIG.animationThreshold
    }
  );

  elements.forEach(element => observer.observe(element));

}

/* =========================================================
   09. ACTIVE SECTION TRACKER
========================================================= */

function initSectionTracker() {

  const sections = $$("main section[id]");

  if (!sections.length) return;

  const observer = new IntersectionObserver(
    entries => {

      entries.forEach(entry => {

        if (!entry.isIntersecting) return;

        const id = entry.target.id;

        $$("nav a").forEach(link => {

          const active =
            link.getAttribute("href") === `#${id}`;

          link.classList.toggle("active", active);

        });

      });

    },
    {
      rootMargin: "-30% 0px -60% 0px"
    }
  );

  sections.forEach(section => observer.observe(section));

}

/* =========================================================
   10. HALF-LIFE SCIENCE ENGINE
========================================================= */

const HalfLifeEngine = {

  calculate(initial, halfLife, elapsed) {

    if (
      !Number.isFinite(initial) ||
      !Number.isFinite(halfLife) ||
      !Number.isFinite(elapsed) ||
      initial < 0 ||
      halfLife <= 0 ||
      elapsed < 0
    ) {
      return null;
    }

    const remaining =
      initial * Math.pow(0.5, elapsed / halfLife);

    const decayed = initial - remaining;

    const percentage =
      initial === 0 ? 0 : (remaining / initial) * 100;

    return {
      initial,
      remaining,
      decayed,
      percentage,
      elapsed,
      halfLife
    };

  },

  render() {

    const initialInput = byId("initial");
    const halfInput = byId("half");
    const elapsedInput = byId("elapsed");

    if (!initialInput || !halfInput || !elapsedInput) return;

    const initial = Number(initialInput.value);
    const halfLife = Number(halfInput.value);
    const elapsed = Number(elapsedInput.value);

    const result = this.calculate(
      initial,
      halfLife,
      elapsed
    );

    const remaining = byId("remaining");
    const percentage = byId("percent");
    const bar = byId("bar");
    const timeLabel = byId("timeLabel");

    if (!result) {

      if (remaining) remaining.textContent = "—";
      if (percentage) percentage.textContent = "—";
      if (bar) bar.style.width = "0%";

      return;
    }

    if (remaining) {
      remaining.textContent =
        formatNumber(result.remaining, 4);
    }

    if (percentage) {
      percentage.textContent =
        formatNumber(result.percentage, 2) + "٪";
    }

    if (bar) {
      bar.style.width =
        clamp(result.percentage, 0, 100) + "%";
    }

    if (timeLabel) {
      timeLabel.textContent =
        formatNumber(elapsed) + " واحد زمان";
    }

  },

  init() {

    ["initial", "half", "elapsed"].forEach(id => {

      const input = byId(id);

      if (!input) return;

      input.addEventListener("input", () => {
        this.render();
      });

      input.addEventListener("change", () => {
        this.render();
      });

    });

    this.render();

  }

};

/* =========================================================
   11. QUIZ QUESTION DATABASE
========================================================= */

const QUESTION_BANK = [

  {
    question: "هسته اتم از چه ذراتی تشکیل شده است؟",

    options: [
      "الکترون و فوتون",
      "پروتون و نوترون",
      "مولکول و یون",
      "فقط پروتون"
    ],

    answer: 1,

    explanation:
      "هسته بیشتر اتم‌ها از پروتون‌ها و نوترون‌ها تشکیل شده است."
  },

  {
    question: "عدد اتمی یک عنصر نشان‌دهنده چیست؟",

    options: [
      "تعداد پروتون‌ها",
      "تعداد نوترون‌ها",
      "تعداد لایه‌ها",
      "جرم مولکولی"
    ],

    answer: 0,

    explanation:
      "عدد اتمی برابر تعداد پروتون‌های هسته است."
  },

  {
    question: "نیمه‌عمر در فیزیک هسته‌ای به چه معناست؟",

    options: [
      "زمان تشکیل یک اتم",
      "زمان دو برابر شدن جرم",
      "زمان کاهش مقدار ماده پرتوزا به نصف",
      "زمان توقف کامل همه تغییرات"
    ],

    answer: 2,

    explanation:
      "نیمه‌عمر مدت زمانی است که طی آن تعداد هسته‌های واپاشی‌نیافته به نصف می‌رسد."
  },

  {
    question: "کدام مورد از کاربردهای صلح‌آمیز فناوری هسته‌ای است؟",

    options: [
      "تصویربرداری پزشکی",
      "آسیب‌رسانی",
      "تخریب محیط‌زیست",
      "افزایش آلودگی"
    ],

    answer: 0,

    explanation:
      "فناوری هسته‌ای در روش‌های تشخیصی و درمانی پزشکی کاربرد دارد."
  },

  {
    question: "کدام ذره بار الکتریکی منفی دارد؟",

    options: [
      "پروتون",
      "نوترون",
      "الکترون",
      "هسته"
    ],

    answer: 2,

    explanation:
      "الکترون دارای بار منفی است."
  },

  {
    question: "کدام گزینه درباره نوترون درست است؟",

    options: [
      "بار مثبت دارد",
      "بار الکتریکی ندارد",
      "بار منفی دارد",
      "فقط در بیرون هسته قرار دارد"
    ],

    answer: 1,

    explanation:
      "نوترون ذره‌ای بدون بار الکتریکی است که در هسته قرار دارد."
  },

  {
    question: "کدام حوزه از فناوری هسته‌ای در کشاورزی کاربرد دارد؟",

    options: [
      "بررسی و بهبود برخی ویژگی‌های محصولات",
      "ساخت فلزات سنگین",
      "تولید آلودگی",
      "حذف کامل نیاز به آب"
    ],

    answer: 0,

    explanation:
      "برخی روش‌های پرتویی در پژوهش‌های کشاورزی و بهبود محصولات کاربرد دارند."
  },

  {
    question: "کدام نهاد بین‌المللی در زمینه استفاده ایمن و صلح‌آمیز از فناوری هسته‌ای فعالیت می‌کند؟",

    options: [
      "سازمان جهانی هواشناسی",
      "آژانس بین‌المللی انرژی اتمی",
      "سازمان جهانی گردشگری",
      "اتحادیه پستی جهانی"
    ],

    answer: 1,

    explanation:
      "آژانس بین‌المللی انرژی اتمی در زمینه همکاری‌های هسته‌ای و ایمنی فعالیت می‌کند."
  }

];

/* =========================================================
   12. QUIZ ENGINE
========================================================= */

const QuizEngine = {

  elements: {},

  init() {

    this.elements = {
      number: byId("question-number"),
      question: byId("question"),
      options: byId("options"),
      feedback: byId("quiz-feedback"),
      next: byId("nextQuestion"),
      score: byId("score")
    };

    if (
      !this.elements.question ||
      !this.elements.options
    ) return;

    FARANO_STATE.quiz.questions = [...QUESTION_BANK];

    if (this.elements.next) {
      this.elements.next.addEventListener("click", () => {
        this.next();
      });
    }

    this.render();

  },

  render() {

    const quiz = FARANO_STATE.quiz;
    const elements = this.elements;

    const question =
      quiz.questions[quiz.currentIndex];

    if (!question) {
      this.finish();
      return;
    }

    quiz.answered = false;

    if (elements.number) {
      elements.number.textContent =
        `سؤال ${formatNumber(quiz.currentIndex + 1, 0)} از ${formatNumber(quiz.questions.length, 0)}`;
    }

    elements.question.textContent = question.question;

    elements.options.innerHTML = "";

    if (elements.feedback) {
      elements.feedback.textContent = "";
    }

    if (elements.next) {
      elements.next.style.display = "none";
    }

    question.options.forEach((option, index) => {

      const button = document.createElement("button");

      button.type = "button";
      button.textContent = option;

      button.addEventListener("click", () => {
        this.answer(index, button);
      });

      elements.options.appendChild(button);

    });

    this.updateScore();

  },

  answer(selectedIndex, selectedButton) {

    const quiz = FARANO_STATE.quiz;

    if (quiz.answered) return;

    quiz.answered = true;

    const question =
      quiz.questions[quiz.currentIndex];

    const buttons = $$(
      "button",
      this.elements.options
    );

    buttons.forEach((button, index) => {

      button.disabled = true;

      if (index === question.answer) {
        button.classList.add("correct");
      }

    });

    const isCorrect =
      selectedIndex === question.answer;

    if (isCorrect) {

      quiz.score++;

      selectedButton.classList.add("correct");

      if (this.elements.feedback) {
        this.elements.feedback.textContent =
          "آفرین! پاسخ درست است. " + question.explanation;
      }

      showToast("پاسخ درست بود!", "success");

    } else {

      selectedButton.classList.add("wrong");

      if (this.elements.feedback) {
        this.elements.feedback.textContent =
          "این پاسخ درست نیست. " + question.explanation;
      }

      showToast("پاسخ صحیح را بررسی کن.", "warning");

    }

    this.updateScore();

    if (this.elements.next) {
      this.elements.next.style.display = "inline-flex";

      this.elements.next.textContent =
        quiz.currentIndex === quiz.questions.length - 1
          ? "مشاهده نتیجه"
          : "سؤال بعدی";
    }

  },

  next() {

    const quiz = FARANO_STATE.quiz;

    if (!quiz.answered) return;

    quiz.currentIndex++;

    if (quiz.currentIndex >= quiz.questions.length) {
      this.finish();
      return;
    }

    this.render();

  },

  updateScore() {

    if (this.elements.score) {
      this.elements.score.textContent =
        formatNumber(FARANO_STATE.quiz.score, 0);
    }

  },

  finish() {

    const quiz = FARANO_STATE.quiz;

    const total = quiz.questions.length;

    const percentage =
      total ? Math.round((quiz.score / total) * 100) : 0;

    FARANO_STATE.progress.quizAttempts++;

    FARANO_STATE.progress.quizBestScore = Math.max(
      FARANO_STATE.progress.quizBestScore,
      percentage
    );

    StorageEngine.save();

    const elements = this.elements;

    if (elements.number) {
      elements.number.textContent = "آزمون به پایان رسید";
    }

    if (elements.question) {
      elements.question.textContent =
        `امتیاز شما: ${formatNumber(quiz.score, 0)} از ${formatNumber(total, 0)}`;
    }

    if (elements.options) {
      elements.options.innerHTML = "";
    }

    if (elements.feedback) {
      elements.feedback.textContent =
        percentage >= FARANO_CONFIG.quizPassScore
          ? "عملکرد عالی! دانش علمی خود را ادامه بده."
          : "با مرور درس‌ها می‌توانی نتیجه بهتری بگیری.";
    }

    if (elements.next) {
      elements.next.style.display = "none";
    }

    showToast(
      `نتیجه آزمون: ${formatNumber(percentage, 0)}٪`,
      percentage >= FARANO_CONFIG.quizPassScore
        ? "success"
        : "info"
    );

    updateProgressUI();

  },

  restart() {

    FARANO_STATE.quiz.currentIndex = 0;
    FARANO_STATE.quiz.score = 0;
    FARANO_STATE.quiz.answered = false;
    FARANO_STATE.quiz.questions = [...QUESTION_BANK];

    this.render();

  }

};

/* =========================================================
   13. LEARNING PROGRESS
========================================================= */

function updateProgressUI() {

  const progress = FARANO_STATE.progress;

  const completed = progress.completedLessons.length;

  const lessonCount = $$(".lesson-card").length;

  const percent = lessonCount
    ? Math.round((completed / lessonCount) * 100)
    : 0;

  const progressBar = byId("learning-progress-bar");
  const progressText = byId("learning-progress-text");
  const completedText = byId("completed-lessons");
  const bestScore = byId("best-score");

  if (progressBar) {
    progressBar.style.width = percent + "%";
  }

  if (progressText) {
    progressText.textContent = percent + "٪";
  }

  if (completedText) {
    completedText.textContent =
      formatNumber(completed, 0);
  }

  if (bestScore) {
    bestScore.textContent =
      formatNumber(progress.quizBestScore, 0) + "٪";
  }

  $$(".lesson-card").forEach(card => {

    const id = card.dataset.lesson;

    if (!id) return;

    const completed =
      progress.completedLessons.includes(id);

    card.classList.toggle("completed", completed);

  });

}

/* =========================================================
   14. LESSON COMPLETION
========================================================= */

function initLessonCompletion() {

  $$("[data-complete-lesson]").forEach(button => {

    button.addEventListener("click", () => {

      const lessonId =
        button.dataset.completeLesson;

      if (!lessonId) return;

      const completed =
        FARANO_STATE.progress.completedLessons;

      if (completed.includes(lessonId)) {

        showToast("این درس قبلاً تکمیل شده است.");

        return;
      }

      completed.push(lessonId);

      StorageEngine.save();
      updateProgressUI();

      showToast("درس با موفقیت تکمیل شد!", "success");

    });

  });

}

/* =========================================================
   15. SEARCH ENGINE
========================================================= */

function initSearch() {

  const searchInput = byId("search");

  if (!searchInput) return;

  searchInput.addEventListener("input", event => {

    const query =
      event.target.value.trim().toLocaleLowerCase();

    FARANO_STATE.search.query = query;

    const searchable = $$(
      "[data-searchable], .card, .lesson-card"
    );

    searchable.forEach(element => {

      const text =
        element.textContent.toLocaleLowerCase();

      const matches =
        !query || text.includes(query);

      element.style.display =
        matches ? "" : "none";

    });

  });

}

/* =========================================================
   16. VISIT TRACKING
========================================================= */

function trackVisit() {

  const progress = FARANO_STATE.progress;

  progress.totalVisits++;

  progress.lastVisited = new Date().toISOString();

  StorageEngine.save();

}

/* =========================================================
   17. BACK TO TOP
========================================================= */

function initBackToTop() {

  let button = byId("backToTop");

  if (!button) {

    button = document.createElement("button");

    button.id = "backToTop";
    button.type = "button";
    button.textContent = "↑";
    button.setAttribute("aria-label", "بازگشت به بالا");

    Object.assign(button.style, {
      position: "fixed",
      left: "22px",
      bottom: "22px",
      width: "43px",
      height: "43px",
      borderRadius: "13px",
      border: "1px solid rgba(0,201,183,.35)",
      background: "#0b1719",
      color: "#00c9b7",
      fontSize: "22px",
      zIndex: "100",
      opacity: "0",
      visibility: "hidden",
      transition: "all .25s ease"
    });

    document.body.appendChild(button);

  }

  window.addEventListener("scroll", () => {

    const visible = window.scrollY > 450;

    button.style.opacity = visible ? "1" : "0";

    button.style.visibility =
      visible ? "visible" : "hidden";

  }, { passive: true });

  button.addEventListener("click", () => {

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  });

}

/* =========================================================
   18. EXTERNAL LINKS SECURITY
========================================================= */

function secureExternalLinks() {

  $$('a[target="_blank"]').forEach(link => {

    link.setAttribute("rel", "noopener noreferrer");

  });

}

/* =========================================================
   19. DOCUMENT READY
========================================================= */

function initFARANO() {

  StorageEngine.load();

  trackVisit();

  initNavigation();
  initSmoothNavigation();

  initRevealAnimations();
  initSectionTracker();

  HalfLifeEngine.init();
  QuizEngine.init();

  initLessonCompletion();
  initSearch();

  initBackToTop();
  secureExternalLinks();

  updateProgressUI();

  console.info(
    "%c FARANO SCIENCE PLATFORM ",
    "background:#0b1719;color:#e9b949;padding:8px 14px;font-weight:bold;"
  );

  console.info(
    "FARANO engine initialized successfully."
  );

}

/* =========================================================
   20. PUBLIC API
========================================================= */

window.FARANO = {

  version: "3.0.0",

  state: FARANO_STATE,

  calculateHalfLife: (initial, halfLife, elapsed) =>
    HalfLifeEngine.calculate(initial, halfLife, elapsed),

  restartQuiz: () =>
    QuizEngine.restart(),

  resetProgress: () =>
    StorageEngine.reset(),

  completeLesson: (lessonId) => {

    if (!lessonId) return false;

    const lessons =
      FARANO_STATE.progress.completedLessons;

    if (!lessons.includes(lessonId)) {
      lessons.push(lessonId);
    }

    StorageEngine.save();
    updateProgressUI();

    return true;

  },

  notify: (message, type = "info") =>
    showToast(message, type),

  getProgress: () => ({
    ...FARANO_STATE.progress
  })

};

/* =========================================================
   21. START APPLICATION
========================================================= */

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initFARANO,
    { once: true }
  );

} else {

  initFARANO();

}
