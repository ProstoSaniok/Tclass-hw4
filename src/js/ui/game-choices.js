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

    const choices = Array.from(document.querySelectorAll(".game-choice"));
    const choicePanel = document.querySelector(".game-choices");
    const result = document.querySelector(".game-result");
    const resultPlayer = result.querySelector('[data-result="player"]');
    const resultComputer = result.querySelector('[data-result="computer"]');
    const roundOutcome = result.querySelector(".round-outcome");
    const matchResult = document.querySelector(".match-result");
    const matchOutcome = matchResult.querySelector(".match-outcome");
    const roundNumber = document.querySelector("[data-round-number]");
    const playerPoints = document.querySelector('[data-score="player"]');
    const computerPoints = document.querySelector('[data-score="computer"]');
    const newGameButton = document.querySelector(".new-game");
    const [newGameLabel, nextRoundLabel] = newGameButton.children;
    const rulesButton = document.querySelector(".game-rules");
    const rulesDialog = document.querySelector(".game-rules-dialog");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let game = createGame();
    let lastRound;
    let isChoosing = false;

    choices.forEach(choice => {
        choice.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) choice.click();
        });

        choice.addEventListener("click", async event => {
            if (isChoosing || choicePanel.hidden) return;
            isChoosing = true;
            newGameButton.disabled = true;
            showNextRoundLabel(true);

            if (!reducedMotion.matches) await animateChoice(choice, event);

            lastRound = game.playRound(choice.dataset.choice);
            const computerCard = choices.find(
                card => card.dataset.choice === lastRound.computerChoice
            );

            renderChoice(resultPlayer, choice);
            renderChoice(resultComputer, computerCard);
            updateScore(lastRound.playerScore, lastRound.computerScore);
            roundOutcome.textContent = outcomeMessages[lastRound.roundWinner];

            const matchFinished = lastRound.matchWinner !== null;
            showNextRoundLabel(!matchFinished);

            const moveFocus = choicePanel.contains(document.activeElement)
                || document.activeElement === document.body;
            switchPanels(choicePanel, result);
            if (moveFocus) roundOutcome.focus({ preventScroll: true });

            if (matchFinished) {
                await new Promise(resolve => setTimeout(resolve, matchResultDelay));
                await showMatchResult(lastRound.matchWinner);
            }
            newGameButton.disabled = false;
        });
    });

    newGameButton.addEventListener("click", () => {
        if (!lastRound || lastRound.matchWinner) startNewGame();
        else showChoices(lastRound.round + 1);
    });
    rulesButton.addEventListener("click", () => rulesDialog.showModal());

    function showNextRoundLabel(show) {
        newGameLabel.setAttribute("aria-hidden", String(show));
        nextRoundLabel.setAttribute("aria-hidden", String(!show));
    }

    async function showMatchResult(winner) {
        result.classList.add("is-leaving");
        hidePanel(result);
        await Promise.allSettled(result.getAnimations().map(animation => animation.finished));
        result.classList.remove("is-leaving");

        const moveFocus = result.contains(document.activeElement)
            || document.activeElement === document.body;
        matchOutcome.textContent = matchMessages[winner];
        showPanel(matchResult);
        if (moveFocus) matchOutcome.focus({ preventScroll: true });
    }

    async function animateChoice(choice, event) {
        if (event.detail === 0) drawChoiceCircle(choice);
        else drawChoiceCircle(choice, event.clientX, event.clientY);

        const otherChoices = choices.filter(card => card !== choice);
        otherChoices.forEach(card => card.classList.add("is-lowered"));
        await Promise.all(otherChoices.map(waitForTransition));

        const beforeLeft = choice.getBoundingClientRect().left;
        choice.classList.add("is-selected");
        const distanceX = beforeLeft - choice.getBoundingClientRect().left;
        if (distanceX === 0) return;

        await choice.animate([
            { transform: `translateX(${distanceX}px)` },
            { transform: "translateX(0)" }
        ], {
            duration: 500,
            easing: "ease"
        }).finished;
    }

    function startNewGame() {
        game = createGame();
        lastRound = undefined;
        updateScore(0, 0);
        showChoices(1);
    }

    function showChoices(round) {
        choices.forEach(choice => {
            choice.classList.remove("is-lowered", "is-selected");
        });
        resetChoiceCircle();
        roundNumber.textContent = round;
        switchPanels(matchResult.hidden ? result : matchResult, choicePanel);
        showNextRoundLabel(true);
        newGameButton.disabled = true;
        isChoosing = false;
        choices[0].focus({ preventScroll: true });
    }

    function updateScore(playerScore, computerScore) {
        playerPoints.textContent = playerScore;
        computerPoints.textContent = computerScore;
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
