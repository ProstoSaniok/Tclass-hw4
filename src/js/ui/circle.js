/* Круг помогла мне написать нейронка */

"use strict";

const { drawChoiceCircle, resetChoiceCircle, initChoiceCircle } = (() => {
    const circleLabels = document.querySelectorAll(
        ".game-choice-label, .game-choice-icon"
    );

    let pointerX = 0;
    let pointerY = 0;
    let frameId = null;
    let circlesVisible = false;
    let hasPointerPosition = false;
    let initialized = false;
    let choiceCircleLocked = false;

    const pointerStorageKey = "game-circle-pointer";

    function savePointerPosition() {
        if (!hasPointerPosition) return;

        try {
            sessionStorage.setItem(pointerStorageKey, JSON.stringify({
                x: pointerX,
                y: pointerY
            }));
        } catch {}
    }

    function updateCircles() {
        frameId = null;
        const rects = Array.from(circleLabels, label => label.getBoundingClientRect());

        circleLabels.forEach((label, index) => {
            label.style.setProperty("--mouse-x", `${pointerX - rects[index].left}px`);
            label.style.setProperty("--mouse-y", `${pointerY - rects[index].top}px`);
        });

        if (!circlesVisible) {
            circleLabels.forEach(label => {
                const circle = label.querySelector(".icon-effect") || label;
                getComputedStyle(circle, "::before").transform;
            });
            circleLabels.forEach(label => label.classList.add("has-pointer"));
            circlesVisible = true;
        }
    }

    function hideCircles() {
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
        circlesVisible = false;
        circleLabels.forEach(label => label.classList.remove("has-pointer"));
    }

    function drawChoiceCircle(choice, clientX, clientY) {
        if (choiceCircleLocked) return;

        const rect = choice.getBoundingClientRect();
        const x = Number.isFinite(clientX) ? clientX : rect.left + rect.width / 2;
        const y = Number.isFinite(clientY) ? clientY : rect.top + rect.height / 2;

        choiceCircleLocked = true;
        hideCircles();

        choice.querySelectorAll(".game-choice-label, .game-choice-icon").forEach(label => {
            const labelRect = label.getBoundingClientRect();
            label.style.setProperty("--mouse-x", `${x - labelRect.left}px`);
            label.style.setProperty("--mouse-y", `${y - labelRect.top}px`);
            label.classList.add("is-rippling");
        });
    }

    function resetChoiceCircle() {
        choiceCircleLocked = false;
        hideCircles();
        circleLabels.forEach(label => {
            label.classList.remove("is-rippling");
        });
    }

    function initChoiceCircle() {
        if (initialized) return;
        initialized = true;

        document.addEventListener("pointermove", event => {
            if (event.pointerType === "touch") return;

            pointerX = event.clientX;
            pointerY = event.clientY;
            hasPointerPosition = true;
            if (!choiceCircleLocked && frameId === null) {
                frameId = requestAnimationFrame(updateCircles);
            }
        });

        const choicePanel = document.querySelector(".game-choices");
        choicePanel.addEventListener("animationend", event => {
            if (event.animationName !== "choice-enter" || !circlesVisible) return;
            hideCircles();
            updateCircles();
        });

        circleLabels.forEach(label => {
            label.addEventListener("animationend", event => {
                if (event.animationName === "choice-circle-shrink") {
                    label.classList.remove("is-rippling");
                }
            });
        });

        document.documentElement.addEventListener("pointerleave", hideCircles);
        document.addEventListener("pointercancel", hideCircles);
        window.addEventListener("blur", hideCircles);
        window.addEventListener("resize", hideCircles);
        document.addEventListener("scroll", hideCircles, true);
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) savePointerPosition();
            hideCircles();
        });
        window.addEventListener("pagehide", savePointerPosition);

        try {
            const savedPointer = JSON.parse(sessionStorage.getItem(pointerStorageKey));
            if (savedPointer && Number.isFinite(savedPointer.x) && Number.isFinite(savedPointer.y)) {
                pointerX = savedPointer.x;
                pointerY = savedPointer.y;
                hasPointerPosition = true;
                updateCircles();
            }
        } catch {}

        window.addEventListener("load", () => {
            if (!circlesVisible) return;
            hideCircles();
            updateCircles();
        });
    }

    return { drawChoiceCircle, resetChoiceCircle, initChoiceCircle };
})();
