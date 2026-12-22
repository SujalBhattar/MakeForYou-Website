(() => {
  const title = document.querySelector(".hero-title");
  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!title || !finePointer.matches || reducedMotion.matches) return;

  const wrapper = document.createElement("div");
  wrapper.className = "mfy-blackhole-wrap";
  title.parentNode.insertBefore(wrapper, title);
  wrapper.append(title);

  const lensText = title.cloneNode(true);
  lensText.classList.remove("reveal", "is-visible");
  lensText.classList.add("mfy-blackhole-lens");
  lensText.removeAttribute("id");
  lensText.setAttribute("aria-hidden", "true");
  lensText.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  wrapper.append(lensText);

  const styles = document.createElement("style");
  styles.textContent = `
    .mfy-blackhole-wrap {
      position: relative;
      isolation: isolate;
      margin: 32px 0 26px;
    }
    .mfy-blackhole-wrap > .hero-title {
      position: relative;
      z-index: 1;
      margin: 0;
    }
    .mfy-blackhole-wrap.is-active > .hero-title {
      -webkit-mask-image: radial-gradient(circle var(--mfy-lens-radius, 88px) at var(--mfy-lens-x, 0px) var(--mfy-lens-y, 0px), transparent 98%, #000 101%);
      mask-image: radial-gradient(circle var(--mfy-lens-radius, 88px) at var(--mfy-lens-x, 0px) var(--mfy-lens-y, 0px), transparent 98%, #000 101%);
    }
    .mfy-blackhole-lens {
      position: absolute !important;
      inset: 0;
      z-index: 2;
      width: 100%;
      height: 100%;
      margin: 0 !important;
      pointer-events: none;
      opacity: 0;
      clip-path: circle(0 at var(--mfy-lens-x, 0px) var(--mfy-lens-y, 0px));
      filter: url(#mfy-blackhole-filter);
      will-change: clip-path, opacity;
    }
    .mfy-blackhole-wrap.is-active > .mfy-blackhole-lens {
      opacity: 1;
    }
    @media (max-width: 700px) {
      .mfy-blackhole-wrap { margin: 25px 0 20px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .mfy-blackhole-lens { display: none !important; }
    }
  `;
  document.head.append(styles);

  const filterSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  filterSvg.setAttribute("aria-hidden", "true");
  filterSvg.setAttribute("width", "0");
  filterSvg.setAttribute("height", "0");
  filterSvg.style.cssText = "position:absolute;overflow:hidden;pointer-events:none";
  filterSvg.innerHTML = `
    <filter id="mfy-blackhole-filter" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.028" numOctaves="2" seed="8" result="space-warp" />
      <feDisplacementMap in="SourceGraphic" in2="space-warp" scale="30" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  `;
  document.body.append(filterSvg);

  const radius = window.matchMedia("(max-width: 700px)").matches ? 66 : 88;
  wrapper.style.setProperty("--mfy-lens-radius", radius + "px");
  let active = false;
  let latestPointer = null;
  let frame = 0;

  const paint = () => {
    frame = 0;
    if (!latestPointer) return;

    const bounds = wrapper.getBoundingClientRect();
    const x = latestPointer.clientX - bounds.left;
    const y = latestPointer.clientY - bounds.top;

    wrapper.style.setProperty("--mfy-lens-x", x + "px");
    wrapper.style.setProperty("--mfy-lens-y", y + "px");
    lensText.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`;
  };

  wrapper.addEventListener("pointerenter", (event) => {
    if (!finePointer.matches || reducedMotion.matches) return;
    active = true;
    latestPointer = event;
    wrapper.classList.add("is-active");
    paint();
  });

  wrapper.addEventListener("pointermove", (event) => {
    if (!active) return;
    latestPointer = event;
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });

  wrapper.addEventListener("pointerleave", () => {
    active = false;
    latestPointer = null;
    wrapper.classList.remove("is-active");
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lensText.style.clipPath = "circle(0 at 0 0)";
  });

  window.addEventListener("resize", () => {
    if (!active || !latestPointer) return;
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
})();
