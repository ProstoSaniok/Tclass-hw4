"use strict";

function initScrollbar() {
    if (!CSS.supports("selector(::-webkit-scrollbar)")) return;

    const root = document.documentElement;
    let pointerY = null;

    function updateHover() {
        if (pointerY === null) return;

        // Без стрелок вся высота окна доступна для движения ползунка.
        const scale = root.clientHeight / root.scrollHeight;
        const top = root.scrollTop * scale;
        const bottom = top + root.clientHeight * scale;
        root.classList.toggle("is-thumb-hovered", pointerY >= top && pointerY < bottom);
    }

    function clearHover() {
        if (pointerY === null) return;
        pointerY = null;
        root.classList.remove("is-thumb-hovered");
    }

    root.addEventListener("pointermove", event => {
        if (event.target !== root || event.clientX < root.clientWidth) {
            clearHover();
            return;
        }
        pointerY = event.clientY;
        updateHover();
    });
    root.addEventListener("pointerleave", clearHover);
    window.addEventListener("blur", clearHover);
    window.addEventListener("resize", clearHover);
    document.addEventListener("scroll", updateHover);
}
