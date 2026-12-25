---
summary: Two ideas for charts under a Glow up - groups that read in black and white, and the value on each bar; waits for the owner's yes
status: planned
---

# Charts that read in black and white, with their numbers

## What it does

This is a proposal. The owner asked on December 24, 2026 to look at [iris](https://github.com/JLSteenwyk/iris), a set of
instructions for scientific figures, and to "use abstract approaches of how they did data visualization as part of the
glow up". Building starts after the owner's yes.

1. **Groups that read without color.** In a chart with two groups, the first keeps its full color. The second becomes pale
   with a strong edge, in the legend too. On line charts, every measured point gets a shape: circles for one group,
   diamonds for the other.
2. **The number on each bar.** Every bar shows its value in figures that people read from 3 meters.

Each is a piece of Glow up with its own switch in the Pieces tab. The data, the axes and the size of the chart stay.

**Why the first one matters.** Today the two chart colors of a topic differ in hue and are about equally dark. Printed in
black and white, or seen by a visitor who sees few colors, both groups look nearly the same. MEASURED on December 25,
2026, by the measure of Postr's own rule for chart palettes (relative luminance, 0 for black to 1 for white,
`charts/__tests__/seriesPalettes.test.ts`): the rule asks for a difference of 0.15. The two colors differ by 0.002 to
0.065 in 16 topics and by 0.107 in Genes. In 2,040 sets made with "New colors" they differ by 0.10 to 0.18, half of them
by less than 0.13. With a pale second color, the contrast between the groups grows from 1.0–1.9 : 1 to 3.4–5.8 : 1 in the
topics' own colors.

## How it works

1. The look's colors reach a chart in `glowup/blockColors.ts`. Two new fields say whether the second group is pale and
   whether the bars carry numbers.
2. `charts/plotOptions.ts` gives the second group its pale fill. A new file draws the edges, shapes and numbers in one
   extra group after the legend, placed by the chart's own scales, so every bar keeps its exact height.
3. The paid PDF and every PowerPoint file copy the chart from the sheet, so on a poster with a Glow up they get both. The
   free PDF of such a poster draws its charts anew in the poster's own colors and stays as it is.

## Edge cases

| Situation | Expected result | Test |
| --- | --- | --- |
| A poster that was dressed before this change | It stays as it was: both switches start off there | |
| A number that is wider than its bar, or a bar that is too short | The number stands above the bar; where that has no room either, the whole chart goes without numbers | |
| Two values that differ only behind the first decimal | The chart shows as many decimals as it takes to tell them apart | |
| Three or more groups | Full color, pale, and white with an edge; from the fourth group on, the chart stays as it is | |
| A chart whose colors somebody picked by hand | Its colors stay | |
| A line chart with many dates | Shapes stand at the points only while they have room between them | |
| The first point of a line, right at the axis | The shape stays clear of the axis numbers | |
| Bars that show a mean | The legend or the caption says "mean", or the numbers stay off | |

## Decisions

| Choice | Reason | Decided by |
| --- | --- | --- |
| Build the first idea, then the second | The first repairs a weakness of the look itself; the second gives most to a reader at 3 meters | proposed |
| Numbers start switched off | The rule in `charts/plotOptions.ts` keeps numbers off every point, against clutter | the owner's choice |

Three more ideas, for later: every measurement as a dot over its box plot; one bar in color and the rest gray, chosen by
the person; a small picture of the topic beside the axis title.

## Results

## Still open

- On all posters, two lines that end on the same value print their names over each other (MEASURED on December 24, 2026
  with a made-up chart).
