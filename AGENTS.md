# Project conventions

## Shared control API

Use `Dialog` with a title, children and optional footer for standard overlays. Reserve `DialogRoot` and its parts for custom layouts. Keep the scrolling area in `DialogBody` so actions remain visible. Use `Select` with an options array for ordinary single choice. Reserve `SelectRoot` for custom composition such as grouped options.
