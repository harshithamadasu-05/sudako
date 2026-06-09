# Sudoku Clone

A responsive Sudoku game built with HTML, CSS, and JavaScript.

## Features

- Procedural puzzle generator with difficulty levels: Easy, Medium, Hard
- Timer and best-time tracking saved in localStorage
- Real-time validation for duplicates in rows, columns, and 3x3 boxes
- Hint support to reveal one cell at a time
- Reset board while preserving the current puzzle
- Save completed games in history for review
- Solve button for instant solution reveal

## Usage

1. Open `index.html` in your browser.
2. Choose a difficulty level.
3. Click **New Game** to generate a fresh puzzle.
4. Enter numbers between 1 and 9.
5. Click **Validate** to highlight any rule violations.
6. Click **Hint** to reveal a single correct value.
7. Click **Solve** to reveal the full solution.
8. Click **Reset** to clear your entries and try the same puzzle again.

## Notes

- Best times are stored by difficulty in your browser.
- The generator attempts to create puzzles with a unique solution.
