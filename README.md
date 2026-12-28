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
- **/left short** gives a quick one: "Week 90 percent, five-hour 34 percent."
- **The status line** shows the same words, kept up to date as the figures change.

Times are given in your computer's own time, with the day in full, or "today" and
"tomorrow". Before Claude has answered once in a session there are no figures yet, and
/left says so.

## Settings

Each is off, or as before, until you change it. In a terminal session, /plugin opens them.

- **Warn me at** 80, 90 or 95 percent: a notification, which NVDA reads, when an allowance
  passes that level, once each time it resets. Off at first.
- **Say how long until it resets**: adds, for example, "in 1 day and 11 hours".
- **Clock**: 12-hour times (2 AM) or 24-hour times (02:00).
- **Include the five-hour allowance**: untick to hear only the weekly one.
- **Show a line above the typing box**: the same words above where you type, for where the
  status line is not shown, such as the desktop app.
- **Save the figures for other programs**: keeps the percentages and reset times in the file
  .plain-usage.json in your user folder, up to date while Claude Code runs. The Simple IRC
  Client reads it, so you can let people on IRC ask for your usage. Nothing else is in it.
- **Save the figures only from the Claude app**: for when the Claude desktop app and Claude Code
  in a terminal use different plans, so that the file always has the app's figures. Sessions in a
  terminal then leave it as it is. It needs the setting above.
- **Hide the auto and manual mode words**: leaves "auto mode on" and "manual mode on" out of
  the line under the typing box, so your screen reader does not read them. Shift+Tab still
  changes the mode. Plan, accept edits and bypass are still shown. With
  Claude Code's screen reader mode on, Claude Code always says the mode's name itself, so only
  "(shift+tab to cycle)" goes.

With the line above the typing box on, it also has a button, "Say usage", that shows the
sentences as a notification, which NVDA reads. In Claude Code in a terminal, press Ctrl+X
then Tab to move to the line, then U to press the button. That is the nearest to a hotkey:
a mod cannot give a single key to a command, and the desktop app does not read Claude
Code's keybindings file.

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
