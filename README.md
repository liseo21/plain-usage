# plain-usage

A Claude Code mod that says your usage allowance in plain words, made for people who use a
screen reader such as NVDA.

Claude's own usage meter reads like "Usage: Weekly · all models: 90%, Resets Tue 2:00 AM": a
row of labels, a middle dot and a short day name. This mod says the same figures as
sentences instead:

    You have used 90 percent of this week's allowance, for all models. It resets on Tuesday
    at 2 AM. Of the five-hour allowance, you have used 34 percent. It resets today at 5:40 PM.

## What it adds

- **/left** answers with those sentences, as an ordinary message your screen reader reads.
- **The status line** shows the same words, kept up to date as the figures change.

Times are given in your computer's own time, with the day in full, or "today" and
"tomorrow". Before Claude has answered once in a session there are no figures yet, and
/left says so.

## Install

At the prompt of a Claude Code terminal session:

    /plugin install plain-usage --marketplace liseo21/plain-usage

Answer y to add the marketplace, then press Enter to choose the scope.

From a shell:

    claude plugin install plain-usage --marketplace liseo21/plain-usage

In the Claude desktop app, where /plugin does not run: choose + next to the prompt box, then
Plugins, Add marketplace with liseo21/plain-usage, then Add plugin.

## Licence

MIT. See LICENSE.
