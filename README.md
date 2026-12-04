# Console-Quest-
# Console Quest: 50 Years of Game Consoles

Console Quest is a web game that tells the story of video game consoles from 1972 to 2025. Players travel through nine console eras, collect the consoles from each one, and watch four D3 charts fill in as they go. To unlock the next era, players answer questions using what the charts show.

**Play the game:** https://YOUR-USERNAME.github.io/console-quest/game/
**See the charts:** https://YOUR-USERNAME.github.io/console-quest/charts/

## What is in this repository

| Folder | What it contains |
| --- | --- |
| `game/` | The Console Quest game (HTML, JavaScript, React pop-ups, quiz questions, and the C++ question writer) |
| `charts/` | The standalone charts page with all four visualizations |
| `data/` | The raw spreadsheet with every source link, the cleaned CSV, and the CPI inflation data |
| `report/` | The final report (PDF) |

## How to run it on your computer

The pages load data files, so they need a local server instead of a double-click.

1. Open the `game/` or `charts/` folder in a terminal.
2. Run `python -m http.server 8000`
3. Go to http://localhost:8000 in your browser.

## How to rebuild the quiz questions

The quiz questions are written by a C++ program that reads `console_data.csv`. To rebuild `questions.json`, run these commands from the `game/` folder:

```
g++ -std=c++17 question_writer.cpp -o process -static
./process
```

## Built with

- [D3.js v7](https://d3js.org) for the charts (ISC license)
- [React 18](https://react.dev) for the animated pop-ups (MIT license)
- C++17 for the quiz question writer
- GitHub Pages for hosting

Data comes from the Video Game Console Library, Wikipedia, Nintendo and Sony's official sales pages, museum sites, and the US Bureau of Labor Statistics. The full list of sources is in the report and in the data file.

Made by Sarah Fieg, December 2026.
