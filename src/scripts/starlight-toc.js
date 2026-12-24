// 目录高亮（Starlight TableOfContents 的本地副本）。
// 与上游的差别：观察集合不用 :has() 选择器（Chrome 103 的 querySelectorAll 遇到 :has() 会抛 SyntaxError），
// 改成先取候选节点、再在 JS 里过滤掉「内部含标题」的节点。

const PAGE_TITLE_ID = '_top';

export class StarlightTOC extends HTMLElement {
  _current = this.querySelector('a[aria-current="true"]');
  minH = parseInt(this.dataset.minH || '2', 10);
  maxH = parseInt(this.dataset.maxH || '3', 10);
  tocHeadingSelector = `h1#${PAGE_TITLE_ID},:where(${[...Array.from({ length: 1 + this.maxH - this.minH }).map((_, index) => `h${this.minH + index}`)].join()})[id]`;

  set current(link) {
    if (link === this._current) return;
    if (this._current) this._current.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    this._current = link;
  }

  onIdle = (cb) => (window.requestIdleCallback || ((cb) => setTimeout(cb, 1)))(cb);

  constructor() {
    super();
    this.onIdle(() => this.init());
  }

  init = () => {
    /** All the links in the table of contents. */
    const links = [...this.querySelectorAll('a')];
    /** Test if an element is a table-of-contents heading. */
    const isHeading = (el) => el.matches(this.tocHeadingSelector);
    /** Walk up the DOM to find the nearest heading. */
    const getElementHeading = (el) => {
      while (el) {
        if (el.matches('.sl-markdown-content, main > *')) {
          return document.getElementById(PAGE_TITLE_ID);
        }
        if (isHeading(el)) return el;
        const childHeading = el.querySelector(this.tocHeadingSelector);
        if (childHeading) return childHeading;
        let prev = el.previousElementSibling;
        while (prev?.lastElementChild) prev = prev.lastElementChild;
        el = prev ?? el.parentElement;
      }
      return null;
    };
    /** Handle intersections and set the current link to the heading for the current intersection. */
    const setCurrent = (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const heading = getElementHeading(target);
        if (!heading) continue;
        const link = links.find((link) => link.hash === '#' + encodeURIComponent(heading.id));
        if (link) {
          this.current = link;
          break;
        }
      }
    };

    const containsHeading = (el) =>
      el.matches(this.tocHeadingSelector) || !!el.querySelector(this.tocHeadingSelector);
    const toObserve = new Set();
    for (const el of document.querySelectorAll(`main :where(${this.tocHeadingSelector})`)) {
      toObserve.add(el);
    }
    for (const el of document.querySelectorAll(
      `main :where(${this.tocHeadingSelector}, .sl-heading-wrapper)`,
    )) {
      for (let sibling = el.nextElementSibling; sibling; sibling = sibling.nextElementSibling) {
        if (!containsHeading(sibling)) toObserve.add(sibling);
      }
    }
    for (const el of document.querySelectorAll('main .sl-markdown-content > *, main > *')) {
      if (!containsHeading(el)) toObserve.add(el);
    }

    let observer;
    const observe = () => {
      if (observer) return;
      observer = new IntersectionObserver(setCurrent, { rootMargin: this.getRootMargin() });
      toObserve.forEach((h) => observer.observe(h));
    };
    observe();
    let timeout;
    window.addEventListener('resize', () => {
      if (observer) {
        observer.disconnect();
        observer = undefined;
      }
      clearTimeout(timeout);
      timeout = setTimeout(() => this.onIdle(observe), 200);
    });
  };

  getRootMargin() {
    /** Start intersections at nav height + 2rem padding. */
    const top =
      (document.querySelector('header')?.getBoundingClientRect().height || 0) +
      (this.querySelector('summary')?.getBoundingClientRect().height || 0) +
      32;
    return `-${top}px 0% ${top + 53 - document.documentElement.clientHeight}px`;
  }
}
