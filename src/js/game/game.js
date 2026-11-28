"use strict";

function getComputerChoice() {
    const choices = ["rock", "paper", "scissors"];
    return choices[Math.floor(Math.random() * choices.length)];
}

function createGame() {
    const winsAgainst = {
        rock: "scissors",
        paper: "rock",
        scissors: "paper"
    };
    const roundsPerMatch = 5;
    let round = 0;
    let playerScore = 0;
    let computerScore = 0;

    function getRoundWinner(playerChoice, computerChoice) {
        if (playerChoice === computerChoice) return "draw";
        return winsAgainst[playerChoice] === computerChoice ? "player" : "computer";
    }

    function getMatchWinner() {
        if (playerScore === computerScore) return "draw";
        return playerScore > computerScore ? "player" : "computer";
    }

    return {
        playRound(playerChoice) {
            if (round === roundsPerMatch) return null;

            const computerChoice = getComputerChoice();
            const roundWinner = getRoundWinner(playerChoice, computerChoice);

            if (roundWinner === "player") playerScore++;
            if (roundWinner === "computer") computerScore++;
            round++;

            return {
                round,
                computerChoice,
                roundWinner,
                playerScore,
                computerScore,
                matchWinner: round === roundsPerMatch ? getMatchWinner() : null
            };
        }
    };
}
