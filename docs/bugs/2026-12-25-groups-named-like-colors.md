---
summary: A chart whose groups are all named like colors, such as Red and Blue, paints the names themselves, against its legend; a group named White is invisible
status: open
---

# Groups named like colors get other colors than their legend says

## What happens

Somebody pastes a table about plants under red and blue light, and makes grouped bars. The legend shows Red with a blue
square and Blue with an orange one, while the bars are plain red and plain blue. With groups named White and Black, the
white bars are invisible. On a line chart, the line and its name are white on white. As soon as one group has
another name, such as Red and Control, everything is right.

**To see it:** in Postr, Figure › Make a figure, paste

```
Plant	Light	Height
Pea	White	9
Pea	Black	5
Bean	White	10
Bean	Black	7
```

and choose grouped bars. MEASURED on December 25, 2026 with the app's own chart code in Chromium, for grouped bars, stacked
bars and lines: groups Red and Blue are painted `Red` and `Blue`, and White and Black `White` and `Black`, while the legend
says `#1a80bb` and `#ea801c`; Red and Control are painted `#1a80bb` and `#ea801c`, as the legend says.

## Attempts

The fix waits for the owner's yes.

## Cause

INSPECTED, to be tested with the fix: `apps/web/src/charts/plotOptions.ts` hands the group's name to the drawing library as
`fill` or `stroke`. When every value of such a column is the name of a color, the library takes the values as colors and
leaves the poster's own colors aside.

**Same cause elsewhere:** the same file does it in six places: lines and the names at their ends, grouped bars, stacked bars,
shares, and answers on a scale.

## Fix

Proposed: say in each of these places that the values are groups (`{ value: e.series, scale: 'color' }`).

## Still open

Everything.
