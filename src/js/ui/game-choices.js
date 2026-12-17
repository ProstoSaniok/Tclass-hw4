"use strict";

function initChoices() {
    const outcomeMessages = {
        player: "Ты выиграл!",
        computer: "Ты проиграл",
        draw: "Ничья!"
    };
    const matchMessages = {
        player: "Ты выиграл в матче!",
        computer: "Ты проиграл в матче!",
        draw: "Ничья в матче!"
    };
    const matchResultDelay = 1500;
    const computerThinkingDuration = 2000;
    const roundOutcomeStartFontSize = 50;

    const choices = Array.from(document.querySelectorAll(".game-choice"));
    const choicePanel = document.querySelector(".game-choices");
    const resultLayer = document.querySelector(".game-results");
    const result = document.querySelector(".game-result");
    const gameArea = result.closest(".game");
    const drawLayer = gameArea.querySelector(".game-draw");
    const resultPlayer = result.querySelector('[data-result="player"]');
    const resultComputer = result.querySelector('[data-result="computer"]');
    const computerIcon = resultComputer.querySelector(".game-result-icon");
    const computerLabel = resultComputer.querySelector(".game-result-label");
    const computerName = computerLabel.querySelector(".game-result-name");
    const computerAvatar = computerLabel.querySelector(".game-result-avatar");
    const computerThinking = computerIcon.querySelector(".game-result-thinking");
    const computerDots = Array.from(computerThinking.children);
    const roundOutcome = result.querySelector(".round-outcome");
    const matchResult = document.querySelector(".match-result");
    const matchOutcome = matchResult.querySelector(".match-outcome");
    const roundNumber = document.querySelector("[data-round-number]");
    const roundBanner = gameArea.querySelector(".round-banner");
    const playerPoints = document.querySelector('[data-score="player"]');
    const computerPoints = document.querySelector('[data-score="computer"]');
    const newGameButton = document.querySelector(".new-game");
    const [newGameLabel, nextRoundLabel, backLabel] = newGameButton.children;
    const rulesButton = document.querySelector(".game-rules");
    const gameContent = gameArea.querySelector(".game-content");
    const rulesScreen = gameArea.querySelector(".game-rules-screen");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let game = createGame();
    let lastRound;
    let isChoosing = false;
    let gameActionLabel = newGameLabel;
    let gameActionDisabled = false;

    const matchDrawBounds = new Map();
    const matchDrawSigns = Array.from({ length: 8 }, () => {
        const sign = document.createElement("span");
        sign.className = "game-draw-match";
        return sign;
    });
    drawLayer.append(...matchDrawSigns);

    choices.forEach(choice => {
        choice.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) choice.click();
        });

        choice.addEventListener("click", async event => {
            if (isChoosing || choicePanel.hidden || gameContent.inert) return;
            isChoosing = true;
            setGameAction(nextRoundLabel, true);
            renderChoice(resultPlayer, choice);

            if (!reducedMotion.matches) await animateChoice(choice, event);

            const moveFocus = choicePanel.contains(document.activeElement)
                || document.activeElement === document.body;
            roundOutcome.textContent = "";
            computerName.textContent = "";
            computerIcon.replaceChildren(computerThinking);
            switchPanels(choicePanel, result);
            await animateComputerThinking();

            lastRound = game.playRound(choice.dataset.choice);
            const computerCard = choices.find(
                card => card.dataset.choice === lastRound.computerChoice
            );

            renderChoice(resultComputer, computerCard);
            if (!reducedMotion.matches) {
                await Promise.allSettled([
                    slideInFromRight(computerIcon).finished,
                    slideInFromRight(computerName).finished
                ]);
            }

            updateScore(lastRound.playerScore, lastRound.computerScore);
            roundOutcome.textContent = outcomeMessages[lastRound.roundWinner];
            const gameBottom = gameArea.getBoundingClientRect().bottom;
            const outcomeTop = roundOutcome.getBoundingClientRect().top;
            const outcomeFontSize = Number.parseFloat(getComputedStyle(roundOutcome).fontSize);
            roundOutcome.style.setProperty("--outcome-start-y", `${gameBottom - outcomeTop + 1}px`);
            roundOutcome.style.setProperty("--outcome-start-scale", String(roundOutcomeStartFontSize / outcomeFontSize));
            gameArea.dataset.roundWinner = lastRound.roundWinner;

            const matchFinished = lastRound.matchWinner !== null;
            if (matchFinished) setGameAction(newGameLabel, true);

            if (moveFocus && (document.activeElement === document.body
                || choicePanel.contains(document.activeElement))) {
                roundOutcome.focus({ preventScroll: true });
            }

            if (matchFinished) {
                await new Promise(resolve => setTimeout(resolve, matchResultDelay));
                await showMatchResult(lastRound.matchWinner);
            }
            setGameAction(gameActionLabel, false);
        });
    });

    newGameButton.addEventListener("click", () => {
        if (!rulesScreen.inert) setRulesOpen(false);
        else if (!lastRound || lastRound.matchWinner) startNewGame();
        else showChoices(lastRound.round + 1);
    });
    rulesButton.addEventListener("click", () => setRulesOpen(true));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !rulesScreen.inert) setRulesOpen(false);
    });

    drawLayer.addEventListener("animationiteration", event => {
        if (gameArea.dataset.matchWinner === "draw"
            && event.animationName === "draw-equal-sign" && event.pseudoElement === "::before") {
            positionMatchDrawSign(event.target);
        }
    });
    window.addEventListener("resize", () => {
        if (gameArea.dataset.matchWinner === "draw") layoutMatchDrawSigns();
    });

    function setGameAction(label, disabled) {
        gameActionLabel = label;
        gameActionDisabled = disabled;
        renderGameButton();
    }

    function renderGameButton() {
        const activeLabel = rulesScreen.inert ? gameActionLabel : backLabel;
        newGameButton.disabled = rulesScreen.inert && gameActionDisabled;
        for (const label of newGameButton.children) {
            label.setAttribute("aria-hidden", String(label !== activeLabel));
        }
    }

    function setRulesOpen(open) {
        const incoming = open ? rulesScreen : gameContent;
        const outgoing = open ? gameContent : rulesScreen;
        outgoing.inert = true;
        incoming.inert = false;
        rulesButton.disabled = open;
        rulesButton.setAttribute("aria-expanded", String(open));
        renderGameButton();

        if (!reducedMotion.matches) {
            const timing = { duration: 500, easing: "ease" };
            outgoing.animate({
                translate: ["0", "-100%"],
                visibility: ["visible", "visible"]
            }, timing);
            incoming.animate({ translate: ["100%", "0"] }, timing);
        }
        const focusTarget = open ? newGameButton : rulesButton;
        focusTarget.focus({ preventScroll: true });
    }

    async function animateComputerThinking() {
        if (reducedMotion.matches) {
            await new Promise(resolve => setTimeout(resolve, computerThinkingDuration));
            return;
        }

        const labelRect = computerLabel.getBoundingClientRect();
        const avatarOffset = labelRect.bottom - computerAvatar.getBoundingClientRect().top;
        slideElement(computerLabel, labelRect.width);
        slideElement(computerAvatar, 0, avatarOffset);

        const shrinkDuration = 300;
        await new Promise(resolve => setTimeout(resolve, computerThinkingDuration - shrinkDuration));
        computerThinking.classList.add("is-shrinking");
        await Promise.allSettled(computerDots.map(dot => dot.animate([
            { scale: "1" },
            { scale: "0" }
        ], { duration: shrinkDuration, easing: "ease-in-out" }).finished));
        computerThinking.classList.remove("is-shrinking");
    }

    async function slideResultsOut(panel) {
        panel.inert = true;
        resultLayer.classList.add("is-leaving");
        const slide = resultLayer.getAnimations().find(animation => animation.animationName === "results-leave");
        if (slide) await Promise.allSettled([slide.finished]);
        hidePanel(panel);
        delete gameArea.dataset.roundWinner;
        delete gameArea.dataset.matchWinner;
        resultLayer.classList.remove("is-leaving");
    }

    async function showMatchResult(winner) {
        await slideResultsOut(result);

        const moveFocus = result.contains(document.activeElement)
            || document.activeElement === document.body;
        matchOutcome.textContent = matchMessages[winner];
        showPanel(matchResult);
        const startScale = 1.35;
        const gameLeft = gameContent.getBoundingClientRect().left;
        const { right, width } = matchOutcome.getBoundingClientRect();
        const scaledRight = right + (startScale - 1) * width / 2;
        matchResult.style.setProperty("--match-outcome-start-x", `${gameLeft - scaledRight - 1}px`);
        matchResult.style.setProperty("--match-outcome-start-scale", String(startScale));
        if (winner === "draw") {
            matchDrawSigns.forEach((sign, index) => {
                const delay = index * 125 + Math.round(Math.random() * 100);
                const duration = 1700 + Math.round(Math.random() * 850);
                sign.style.setProperty("--draw-delay", `${delay}ms`);
                sign.style.setProperty("--draw-duration", `${duration}ms`);
            });
            layoutMatchDrawSigns();
        }
        gameArea.dataset.matchWinner = winner;
        if (moveFocus) matchOutcome.focus({ preventScroll: true });
    }

    function layoutMatchDrawSigns() {
        matchDrawBounds.clear();
        matchDrawSigns.forEach(positionMatchDrawSign);
    }

    function positionMatchDrawSign(sign) {
        const area = gameArea.getBoundingClientRect();
        const baseWidth = Number.parseFloat(getComputedStyle(drawLayer).getPropertyValue("--match-draw-width"));
        const scale = 0.8 + Math.random() * 0.5;
        const width = baseWidth * scale;
        const height = width * 3 / 8;
        const gap = 10;
        const availableWidth = area.width - width - 2 * gap;
        const availableBandHeight = area.height * 0.19 - height;
        const otherBounds = Array.from(matchDrawBounds)
            .filter(([other]) => other !== sign)
            .map(([, bounds]) => bounds);

        if (availableWidth >= 0 && availableBandHeight >= 0) {
            for (let attempt = 0; attempt < 24; attempt++) {
                const left = gap + Math.random() * availableWidth;
                const bandTop = area.height * (Math.random() < 0.5 ? 0.2 : 0.61);
                const top = bandTop + Math.random() * availableBandHeight;
                const right = left + width;
                const bottom = top + height;
                const overlaps = otherBounds.some(bounds =>
                    left < bounds.right + gap && right + gap > bounds.left
                    && top < bounds.bottom + gap && bottom + gap > bounds.top
                );
                if (overlaps) continue;

                matchDrawBounds.set(sign, { left, top, right, bottom });
                sign.style.setProperty("--draw-x", `${left + width / 2}px`);
                sign.style.setProperty("--draw-y", `${top + height / 2}px`);
                sign.style.setProperty("--draw-scale", String(scale));
                sign.style.visibility = "";
                return;
            }
        }

        if (!matchDrawBounds.has(sign)) sign.style.visibility = "hidden";
    }

    async function animateChoice(choice, event) {
        if (event.detail === 0) drawChoiceCircle(choice);
        else drawChoiceCircle(choice, event.clientX, event.clientY);

        const entering = choices.flatMap(card => card.getAnimations())
            .filter(animation => animation.animationName === "choice-enter");
        if (entering.length) await Promise.allSettled(entering.map(animation => animation.finished));

        const otherChoices = choices.filter(card => card !== choice);
        otherChoices.forEach(card => card.classList.add("is-lowered"));
        await Promise.all(otherChoices.map(waitForTransition));

        const beforeLeft = choice.getBoundingClientRect().left;
        choice.classList.add("is-selected");
        const distanceX = beforeLeft - choice.getBoundingClientRect().left;
        if (distanceX !== 0) await slideElement(choice, distanceX).finished;

        const label = choice.querySelector(".game-choice-label");
        const labelRect = label.getBoundingClientRect();
        const labelFontSize = Number.parseFloat(getComputedStyle(label).fontSize);
        const animatedLabel = resultPlayer.querySelector(".game-result-label").cloneNode(true);
        label.replaceWith(animatedLabel);

        const name = animatedLabel.querySelector(".game-result-name");
        const nameRect = name.getBoundingClientRect();
        const nameOffset = (labelRect.left + labelRect.width / 2) - (nameRect.left + nameRect.width / 2);
        const nameFontSize = Number.parseFloat(getComputedStyle(name).fontSize);
        const nameScale = labelFontSize / nameFontSize;
        const avatar = animatedLabel.querySelector(".game-result-avatar");
        const avatarOffset = labelRect.bottom - avatar.getBoundingClientRect().top;

        await Promise.allSettled([
            slideElement(name, nameOffset, 0, nameScale).finished,
            slideElement(avatar, 0, avatarOffset).finished
        ]);
        animatedLabel.replaceWith(label);
    }

    function slideInFromRight(element) {
        return slideElement(element, element.getBoundingClientRect().width);
    }

    function slideElement(element, offsetX, offsetY = 0, startScale = 1) {
        return element.animate([
            { transform: `translate(${offsetX}px, ${offsetY}px) scale(${startScale})` },
            { transform: "translate(0, 0) scale(1)" }
        ], {
            duration: 500,
            easing: "ease"
        });
    }

    function startNewGame() {
        game = createGame();
        lastRound = undefined;
        updateScore(0, 0);
        showChoices(1);
    }

    async function showRoundBanner(round) {
        if (reducedMotion.matches) return;

        roundBanner.textContent = `Раунд ${round}`;
        roundBanner.hidden = false;
        await Promise.allSettled(roundBanner.getAnimations().map(animation => animation.finished));
        roundBanner.hidden = true;
    }

    async function showChoices(round) {
        setGameAction(nextRoundLabel, true);
        updateCounter(roundNumber, round);
        choices.forEach(choice => {
            choice.classList.remove("is-lowered", "is-selected");
        });
        if (choicePanel.hidden) {
            await Promise.all([
                slideResultsOut(matchResult.hidden ? result : matchResult),
                showRoundBanner(round)
            ]);
            showPanel(choicePanel);
        }
        matchDrawBounds.clear();
        resetChoiceCircle();
        isChoosing = false;
        if (document.activeElement === document.body || document.activeElement === newGameButton) {
            choices[0].focus({ preventScroll: true });
        }
    }

    function updateScore(playerScore, computerScore) {
        updateCounter(playerPoints, playerScore);
        updateCounter(computerPoints, computerScore);
    }

    async function updateCounter(counter, value) {
        const previousValue = counter.textContent;
        if (previousValue === String(value)) return;

        counter.textContent = value;
        if (reducedMotion.matches) return;

        const previous = document.createElement("span");
        previous.textContent = previousValue;
        previous.setAttribute("aria-hidden", "true");
        counter.before(previous);

        const timing = { duration: 500, easing: "ease" };
        await Promise.allSettled([
            previous.animate({ transform: ["translateY(0)", "translateY(-100%)"] }, timing).finished,
            counter.animate({ transform: ["translateY(100%)", "translateY(0)"] }, timing).finished
        ]);
        previous.remove();
    }

    function switchPanels(previous, next) {
        hidePanel(previous);
        showPanel(next);
    }

    function hidePanel(panel) {
        panel.inert = true;
        panel.hidden = true;
    }

    function showPanel(panel) {
        panel.hidden = false;
        panel.inert = false;
    }

    function waitForTransition(card) {
        return new Promise(resolve => {
            const timeout = setTimeout(finish, 550);
            card.addEventListener("transitionend", onTransitionEnd);

            function onTransitionEnd(event) {
                if (event.target === card && event.propertyName === "transform") finish();
            }

            function finish() {
                clearTimeout(timeout);
                card.removeEventListener("transitionend", onTransitionEnd);
                resolve();
            }
        });
    }

    function renderChoice(target, choice) {
        const icon = choice.querySelector(".game-choice-icon img").cloneNode();
        icon.alt = "";
        target.querySelector(".game-result-icon").replaceChildren(icon);
        target.querySelector(".game-result-name").textContent =
            choice.querySelector(".game-choice-label").textContent;
    }
}
