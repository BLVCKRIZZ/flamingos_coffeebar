document.querySelectorAll("[data-year]").forEach((year) => {
  year.textContent = String(new Date().getFullYear());
});

document.querySelectorAll("[data-menu-book]").forEach((book) => {
  const pages = Array.from(book.querySelectorAll("[data-menu-page]"));
  const pageStack = book.querySelector(".menu-book-page-stack");
  const pageJump = book.querySelector("[data-menu-jump]");

  if (!pages.length || !pageStack || !pageJump) {
    throw new Error("The menu flipbook is missing its pages or navigation.");
  }

  book.classList.add("is-enhanced");
  pages.forEach((page) => {
    page.tabIndex = 0;
  });
  let currentIndex = Math.max(0, pages.findIndex((page) => !page.hidden));

  const navigateTo = (nextIndex, animate = true) => {
    if (nextIndex < 0 || nextIndex >= pages.length || (animate && nextIndex === currentIndex)) {
      return;
    }

    const previousIndex = currentIndex;
    const nextPage = pages[nextIndex];
    const pageHadFocus = pages.includes(document.activeElement) || pageStack === document.activeElement;

    pages.forEach((page, index) => {
      page.hidden = index !== nextIndex;
    });

    currentIndex = nextIndex;
    pageJump.value = nextPage.id;

    nextPage.classList.remove("is-turning-forward", "is-turning-back");
    if (animate && previousIndex !== currentIndex) {
      void nextPage.offsetWidth;
      nextPage.classList.add(previousIndex < currentIndex ? "is-turning-forward" : "is-turning-back");
    }
    if (pageHadFocus) {
      nextPage.focus();
    }
  };

  const changePage = (direction) => {
    navigateTo(currentIndex + direction);
  };

  pageJump.addEventListener("change", () => {
    const nextIndex = pages.findIndex((page) => page.id === pageJump.value);
    if (nextIndex === -1) {
      throw new Error(`No flipbook page matches "${pageJump.value}".`);
    }
    navigateTo(nextIndex);
  });

  let swipeStart = null;
  let suppressClickUntil = 0;
  pageStack.addEventListener("pointerdown", (event) => {
    if (event.isPrimary && (event.pointerType === "touch" || event.pointerType === "pen")) {
      swipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
      pageStack.setPointerCapture(event.pointerId);
    }
  });
  pageStack.addEventListener("pointerup", (event) => {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) {
      return;
    }
    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;
    swipeStart = null;
    suppressClickUntil = performance.now() + 500;
    if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      changePage(deltaX < 0 ? 1 : -1);
    }
  });
  pageStack.addEventListener("pointercancel", (event) => {
    if (swipeStart?.pointerId === event.pointerId) {
      swipeStart = null;
    }
  });
  pageStack.addEventListener("click", (event) => {
    if (event.detail === 0 || event.pointerType === "touch" || window.matchMedia("(pointer: coarse)").matches || performance.now() < suppressClickUntil) {
      return;
    }
    const bounds = pageStack.getBoundingClientRect();
    const position = (event.clientX - bounds.left) / bounds.width;
    if (position <= 0.2) {
      changePage(-1);
    } else if (position >= 0.8) {
      changePage(1);
    }
  });

  book.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLElement && event.target.closest("button, select, a, input")) {
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      changePage(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      changePage(-1);
    }
  });

  navigateTo(currentIndex, false);
});
