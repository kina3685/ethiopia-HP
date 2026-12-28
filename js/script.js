(function () {
  const heroTrack = document.getElementById("heroTrack");
  if (heroTrack) {
    heroTrack.querySelectorAll("img").forEach((img) => {
      const clone = img.cloneNode(true);
      clone.removeAttribute("alt");
      clone.setAttribute("aria-hidden", "true");
      heroTrack.appendChild(clone);
    });

    // Edge等のChromium系ブラウザでは、タブが非表示→再表示されると
    // CSSアニメーションが固まって再生されないことがあるため、
    // 再表示時にアニメーションを強制的に再起動する。
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      const elements = [heroTrack, ...heroTrack.querySelectorAll("img")];
      elements.forEach((el) => {
        el.style.animation = "none";
      });
      void heroTrack.offsetHeight;
      elements.forEach((el) => {
        el.style.animation = "";
      });
    });
  }

  // 観光名所カード：画面に入ったらフェードイン
  const fadeGroups = [
    document.querySelectorAll("#spots .spot-card"),
  ];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduceMotion) {
    const fadeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // 画面に入ったら表示、画面から出たら再び隠す（入るたびにアニメーション）
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      // threshold 0：スライダーで左右に少しだけ見えているカードも表示する
      // 下に40px広げて判定：PCでは隠れている間カードが90px下にずれているため、出遅れないようにする
      { threshold: 0, rootMargin: "0px 0px 40px 0px" }
    );

    fadeGroups.forEach((cards) => {
      cards.forEach((card, index) => {
        // PCの3列表示では、同じ段のカードが左から順に少しずつ遅れて出る
        card.style.setProperty("--fade-index", index % 3);
        card.classList.add("fade-in");
        fadeObserver.observe(card);
      });
    });
  }

  // 観光名所カード：900px以下のときだけ Swiper でスライダーにする
  const spotsSwiperEl = document.getElementById("spotsSwiper");
  if (spotsSwiperEl && typeof Swiper !== "undefined") {
    const spotsMedia = window.matchMedia("(max-width: 900px)");
    let spotsSwiper = null;

    function toggleSpotsSwiper() {
      if (spotsMedia.matches && !spotsSwiper) {
        spotsSwiper = new Swiper(spotsSwiperEl, {
          wrapperClass: "spots-grid",
          slideClass: "spot-card",
          // スマホ：表示中のカードを中央に置き、左右に前後のカードを同じ幅だけ見せる
          slidesPerView: 1.15,
          spaceBetween: 16,
          centeredSlides: true,
          grabCursor: true,
          a11y: false,
          pagination: {
            el: spotsSwiperEl.querySelector(".spots-pagination"),
            clickable: true,
          },
          navigation: {
            prevEl: spotsSwiperEl.querySelector(".spots-nav--prev"),
            nextEl: spotsSwiperEl.querySelector(".spots-nav--next"),
          },
          breakpoints: {
            // タブレット：2枚ちょうどを左右の端にそろえて表示
            601: { slidesPerView: 2, spaceBetween: 24, centeredSlides: false },
          },
        });
      } else if (!spotsMedia.matches && spotsSwiper) {
        spotsSwiper.destroy(true, true);
        spotsSwiper = null;
      }
    }

    // Tab キーで画面外のカードにフォーカスしたら、そのカードまでスライドする
    spotsSwiperEl.addEventListener("focusin", (event) => {
      if (!spotsSwiper) return;
      const card = event.target.closest(".spot-card");
      if (!card) return;
      const index = spotsSwiper.slides.indexOf(card);
      if (index >= 0) spotsSwiper.slideTo(index);
    });

    spotsMedia.addEventListener("change", toggleSpotsSwiper);
    toggleSpotsSwiper();
  }

  // ツアー料金表：スマホ（700px以下）では横スライドになるので、矢印とページ送りの点で操作できるようにする
  const tourTrack = document.querySelector("#pricing .tour-table tbody");
  const tourPrev = document.querySelector("#pricing .tour-nav--prev");
  const tourNext = document.querySelector("#pricing .tour-nav--next");
  const tourPagination = document.querySelector("#pricing .tour-pagination");
  if (tourTrack && tourPrev && tourNext && tourPagination) {
    const tourSlides = Array.from(tourTrack.rows);
    const tourDots = tourSlides.map((row, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "tour-pagination__dot";
      const name = row.querySelector(".tour-table__name");
      dot.setAttribute("aria-label", name ? name.textContent : `${index + 1}番目のツアー`);
      dot.addEventListener("click", () => scrollToTour(index));
      tourPagination.appendChild(dot);
      return dot;
    });
    let tourIndex = 0;

    // 指定したカードが中央に来るまで横にスクロールする
    function scrollToTour(index) {
      const target = tourSlides[Math.max(0, Math.min(index, tourSlides.length - 1))];
      const trackRect = tourTrack.getBoundingClientRect();
      const slideRect = target.getBoundingClientRect();
      const left =
        tourTrack.scrollLeft + (slideRect.left - trackRect.left) - (trackRect.width - slideRect.width) / 2;
      tourTrack.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    }

    // 中央にいちばん近いカードを「表示中」として、点と矢印を更新する
    function updateTourNav() {
      const trackRect = tourTrack.getBoundingClientRect();
      const center = trackRect.left + trackRect.width / 2;
      let nearest = 0;
      let nearestDistance = Infinity;
      tourSlides.forEach((row, index) => {
        const rect = row.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - center);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = index;
        }
      });
      tourIndex = nearest;
      tourDots.forEach((dot, index) => dot.setAttribute("aria-current", index === nearest ? "true" : "false"));
      tourPrev.classList.toggle("is-disabled", nearest === 0);
      tourNext.classList.toggle("is-disabled", nearest === tourSlides.length - 1);
    }

    tourPrev.addEventListener("click", () => scrollToTour(tourIndex - 1));
    tourNext.addEventListener("click", () => scrollToTour(tourIndex + 1));

    let tourScrollFrame = 0;
    tourTrack.addEventListener("scroll", () => {
      cancelAnimationFrame(tourScrollFrame);
      tourScrollFrame = requestAnimationFrame(updateTourNav);
    }, { passive: true });
    window.addEventListener("resize", updateTourNav);
    updateTourNav();
  }

  // 利用者のコメント：長い文章は「続きを読む」で開閉する
  // JavaScript が動かない環境では、閉じずに全文がそのまま表示される
  const commentText = document.getElementById("agencyCommentText");
  const commentMore = document.getElementById("agencyCommentMore");
  if (commentText && commentMore) {
    commentText.classList.add("is-collapsed");
    // 閉じても隠れる部分がないほど短い文章なら、ボタンは出さない
    if (commentText.scrollHeight > commentText.clientHeight) {
      commentMore.hidden = false;
      commentMore.addEventListener("click", () => {
        const isCollapsed = commentText.classList.toggle("is-collapsed");
        commentMore.setAttribute("aria-expanded", String(!isCollapsed));
        commentMore.textContent = isCollapsed ? "続きを読む" : "閉じる";
        if (isCollapsed) {
          commentText.closest(".agency-comment").scrollIntoView({ block: "nearest" });
        }
      });
    } else {
      commentText.classList.remove("is-collapsed");
    }
  }

  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");

  function closeNav() {
    siteNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        siteNav.classList.contains("is-open") &&
        !siteNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeNav();
      }
    });
  }

  // 現在表示中のセクションに対応するメニューを強調
  if (siteNav) {
    const navLinks = Array.from(siteNav.querySelectorAll('a[href^="#"]'));
    const navTargets = navLinks
      .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
      .filter((item) => item.section);

    let ticking = false;

    function updateActiveNav() {
      ticking = false;
      const threshold = window.innerHeight * 0.4;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = null;

      if (atBottom) {
        current = navTargets[navTargets.length - 1];
      } else {
        navTargets.forEach((item) => {
          if (item.section.getBoundingClientRect().top <= threshold) {
            current = item;
          }
        });
      }

      navTargets.forEach((item) => {
        const isActive = item === current;
        item.link.classList.toggle("is-active", isActive);
        if (isActive) {
          item.link.setAttribute("aria-current", "true");
        } else {
          item.link.removeAttribute("aria-current");
        }
      });
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateActiveNav);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", updateActiveNav);
    updateActiveNav();
  }

  function createModalController(overlay, closeButton, { onOpen, onClose } = {}) {
    let lastFocusedElement = null;

    function open(trigger) {
      lastFocusedElement = trigger;
      if (onOpen) onOpen(trigger);
      overlay.hidden = false;
      document.body.classList.add("modal-open");
      closeButton.focus();
    }

    function close() {
      overlay.hidden = true;
      document.body.classList.remove("modal-open");
      if (onClose) onClose();
      if (lastFocusedElement) {
        lastFocusedElement.focus();
      }
    }

    closeButton.addEventListener("click", close);

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        close();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !overlay.hidden) {
        close();
      }
    });

    return { open, close };
  }

  function bindTrigger(trigger, open) {
    trigger.addEventListener("click", () => open(trigger));
    trigger.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(trigger);
      }
    });
  }

  const modal = document.getElementById("spotModal");
  const modalImage = document.getElementById("modalImage");
  const modalTitle = document.getElementById("modalTitle");
  const modalDescription = document.getElementById("modalDescription");
  const modalMapWrap = document.getElementById("modalMapWrap");
  const modalMap = document.getElementById("modalMap");
  const closeButton = document.getElementById("modalClose");
  const cards = document.querySelectorAll(".spot-card");

  const SAFETY_LINK_TEXT = "「海外安全ホームページ」";
  const SAFETY_LINK_URL = "https://www.anzen.mofa.go.jp/info/pcinfectionspothazardinfo_095.html#ad-image-0";

  function appendTextWithLinks(parent, text) {
    const parts = text.split(SAFETY_LINK_TEXT);
    parts.forEach((part, index) => {
      if (part) {
        parent.appendChild(document.createTextNode(part));
      }
      if (index < parts.length - 1) {
        const link = document.createElement("a");
        link.href = SAFETY_LINK_URL;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = SAFETY_LINK_TEXT;
        parent.appendChild(link);
      }
    });
  }

  function renderModalDescription(container, text) {
    container.innerHTML = "";
    const blocks = (text || "").split(/\n\s*\n/).filter((block) => block.trim() !== "");

    blocks.forEach((block) => {
      const lines = block.split("\n");
      const hasHeading = lines.length > 1;
      const heading = hasHeading ? lines[0].trim() : null;
      const body = (hasHeading ? lines.slice(1) : lines).join("\n").trim();

      if (heading) {
        const headingEl = document.createElement("span");
        headingEl.className = "modal-subheading";
        headingEl.textContent = heading;
        container.appendChild(headingEl);
      }

      if (body) {
        const bodyEl = document.createElement("p");
        appendTextWithLinks(bodyEl, body);
        container.appendChild(bodyEl);
      }
    });
  }

  const spotModalController = createModalController(modal, closeButton, {
    onOpen(card) {
      modalImage.src = card.dataset.image;
      modalImage.alt = card.dataset.title;
      modalTitle.textContent = card.dataset.title;
      renderModalDescription(modalDescription, card.dataset.description);

      if (card.dataset.map) {
        modalMap.src = `https://www.google.com/maps?q=${encodeURIComponent(card.dataset.map)}&output=embed`;
        modalMapWrap.hidden = false;
      } else {
        modalMap.src = "";
        modalMapWrap.hidden = true;
      }
    },
    onClose() {
      modalMap.src = "";
    },
  });

  cards.forEach((card) => bindTrigger(card, spotModalController.open));

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(textarea);
      }
    });
  }

  function formatYearMonth(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}${month}`;
  }

  function formatMonthEndLabel(date) {
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return `${lastDay.getFullYear()}年${lastDay.getMonth() + 1}月${lastDay.getDate()}日`;
  }

  const now = new Date();
  const currentYearMonth = formatYearMonth(now);
  const currentMonthEndLabel = formatMonthEndLabel(now);

  const couponButtons = document.querySelectorAll(".coupon-card__code");
  couponButtons.forEach((button) => {
    const textEl = button.querySelector(".coupon-card__code-text");

    const baseCode = button.dataset.code;
    const monthlyCode = `${baseCode}-${currentYearMonth}`;
    button.dataset.code = monthlyCode;
    textEl.textContent = `CODE: ${monthlyCode}`;

    const card = button.closest(".coupon-card");
    const expiryEl = card ? card.querySelector(".coupon-card__expiry") : null;
    if (expiryEl) {
      expiryEl.textContent = `有効期限：${currentMonthEndLabel}まで`;
    }

    const originalLabel = textEl.textContent;
    let resetTimer = null;

    button.addEventListener("click", () => {
      copyText(button.dataset.code).then(
        () => {
          window.clearTimeout(resetTimer);
          button.classList.add("is-copied");
          textEl.textContent = "コピーしました";
          resetTimer = window.setTimeout(() => {
            button.classList.remove("is-copied");
            textEl.textContent = originalLabel;
          }, 1500);
        },
        () => {
          textEl.textContent = "コピーに失敗しました";
          resetTimer = window.setTimeout(() => {
            textEl.textContent = originalLabel;
          }, 1500);
        }
      );
    });
  });
})();
