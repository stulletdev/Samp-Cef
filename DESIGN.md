---
name: Samp Cef
description: A dark, landscape-led Windows launcher with graphite panels and raspberry actions.
colors:
  accent: "#c82b5f"
  accent-hover: "#d32e64"
  bg: "#171c26"
  panel: "rgba(23,28,39,.91)"
  panel-light: "#2a303e"
  text: "#f4f3f7"
  muted: "#b1b5c3"
  line: "rgba(220,225,240,.12)"
  green: "#89c7a6"
  focus: "#ff9cbe"
  secondary: "#353b49"
  secondary-hover: "#444b5c"
  white: "#fff"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(42px, 4.8vw, 70px)"
    fontWeight: 700
    lineHeight: 0.99
    letterSpacing: "-0.02em"
  play:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "35px"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Barlow, sans-serif"
    fontSize: "23px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Barlow, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Barlow, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  supporting:
    fontFamily: "Barlow, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  metadata:
    fontFamily: "Barlow, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Barlow, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  tag: "4px"
  control: "6px"
  icon: "7px"
  inset: "8px"
  action-card: "9px"
  row: "10px"
  panel: "12px"
  dialog: "14px"
  circle: "50%"
spacing:
  icon-gap: "9px"
  compact-gap: "10px"
  gap: "12px"
  control-inline: "16px"
  sidebar-gap: "18px"
  panel: "20px"
  section: "24px"
  column-gap: "26px"
  dialog-inline: "28px"
  shell-inline: "38px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "#e5e7ed"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.secondary-hover}"
  button-icon:
    textColor: "#bfc3d0"
    rounded: "{rounded.icon}"
    width: "36px"
    height: "36px"
  input:
    backgroundColor: "#151c28"
    textColor: "#f0f3fa"
    rounded: "{rounded.control}"
    padding: "11px 12px"
  navigation:
    textColor: "{colors.muted}"
    padding: "11px 0"
  navigation-active:
    textColor: "{colors.white}"
  tag:
    backgroundColor: "rgba(235,78,131,.13)"
    textColor: "#ffadc8"
    rounded: "{rounded.tag}"
    padding: "3px 8px"
  action-card:
    backgroundColor: "rgba(27,33,45,.82)"
    rounded: "{rounded.action-card}"
    padding: "20px 21px"
  play-tile:
    backgroundColor: "rgba(24,28,40,.92)"
    rounded: "{rounded.panel}"
    padding: "24px 28px"
  status-dot:
    backgroundColor: "{colors.green}"
    rounded: "{rounded.circle}"
    width: "6px"
    height: "6px"
---

# Design System: Samp Cef

## Overview

**Creative North Star: "Asfalto azulado"**

A cool-blue urban landscape sits behind graphite glass-like panels, with raspberry-pink actions and a compact sans-serif interface. The user-approved FiveM-like launcher reference establishes a familiar game-entry atmosphere; Samp Cef keeps its own name, mark, and independent identity rather than copying a logo or implying affiliation.

This is an operational Windows Electron interface, not a promotional landing page. Photography supplies atmosphere; quiet surfaces, readable labels, and clear action hierarchy keep the player in control. The implemented system uses tonal layering rather than blur on its everyday panels.

**Key Characteristics:**
- Cool-blue city photography beneath dark graphite surfaces.
- Raspberry actions and soft pink emphasis; green reserved for status.
- Condensed Barlow display type paired with compact Barlow interface text.
- Rounded, mostly borderless panels with restrained state transitions.
- Portuguese interface copy with explicit development and installation states.

Captured from `PC/Windows/launcher/src/styles.css`, `PC/Windows/launcher/src/index.html`, and the desktop/mobile review images. The final density overrides in the stylesheet take precedence over its earlier declarations. This is a code-led capture of the pinned reference, not a new design proposal; no catalog world was seeded.

## Colors

The palette feels like blue asphalt after dark: cool neutral structure, pale type, raspberry controls, and a small amount of status green. Frontmatter values are normative; CSS custom-property names are preserved where available.

### Primary
- **Raspberry action** (`accent`): connection buttons, the active navigation underline, and the project monogram background. Use the final override, not the earlier brighter pink declaration.
- **Raspberry hover** (`accent-hover`): primary-button pointer feedback.
- **Soft pink emphasis**: the play heading, play icon, favorite selection, tags, and text links use their observed lighter pink treatments. These are not substitutes for the solid action fill.
- **Rose focus** (`focus`): visible keyboard outlines on buttons, links, and inputs.

### Neutral
- **Blue asphalt** (`bg`): the shell foundation and fallback behind photography.
- **Graphite glass** (`panel`): sidebar surfaces with enough opacity to separate text from the landscape.
- **Lifted graphite** (`panel-light`): declared supporting surface token; do not confuse it with the secondary-button fill.
- **Frosted text** (`text`) and **cool mist** (`muted`): principal text and supporting interface information.
- **Quiet divider** (`line`): subtle separators and search boundaries, not a border around every card.
- **Slate control** (`secondary`) and **slate hover** (`secondary-hover`): setup and other supporting actions.
- **White** (`white`): primary-button labels and selected navigation.

Status green (`green`) identifies completed checks and status dots, not a second action palette. Offline/unavailable status must retain accompanying text rather than communicate through color alone.

**The Final Cascade Rule.** The trailing density and accent overrides are authoritative; do not restore superseded bright-pink fills or tiny functional labels from earlier CSS.

## Typography

**Display Font:** Barlow Condensed, sans-serif fallback, locally bundled bold face.

**Body Font:** Barlow, Segoe UI, sans-serif fallback, locally bundled regular and semibold faces. The semibold file is declared for weights 600–800; this is the observed asset mapping, not evidence of separate bold files.

**Character:** Tall condensed headings provide the game-launcher voice; ordinary-width interface type keeps controls, installation information, and addresses legible. There is no imposed mathematical type scale.

### Hierarchy
- **Display:** the frontmatter display role controls the featured heading. It becomes fixed at 85px at widths of at least 1600px, 59px at 1250px and below, 70px at 900px and below, then 59px at 560px and below. Preserve the compact line-height and two-line composition.
- **Play:** the large condensed action heading; 34px on the narrow layout.
- **Headline:** dialog headings. The brand is separately 25px, semibold, with tight tracking; 24px on narrow screens.
- **Title:** section titles and news headings. Ordinary navigation and most action labels remain in the 12–13px range, not display type.
- **Body:** the inherited root baseline; actual compact supporting copy uses the supporting role. Featured copy uses 1.7 line-height and news copy 1.65.
- **Supporting:** descriptions, setup guidance, news paragraphs, field help, and dialog descriptions. Do not recover the earlier 9–10px declarations for these roles.
- **Metadata:** footer controls, server addresses and row metadata, setup checks, version labels, author labels, and featured metadata.
- **Exceptions:** decorative language labels, emblem subtext, and the independence note remain 10px. The narrow tag is also 10px. These are observed exceptions, not a license to shrink functional copy.

**The Readable Density Rule.** Keep functional metadata at 11px and supporting explanatory copy at 12px or larger; preserve the explicitly documented decorative/legal exceptions rather than shrinking the whole interface.

Inputs in dialogs are 13px on desktop and 16px at the narrow breakpoint. Technical inline code uses Consolas with a monospace fallback; it is not the general label font.

## Layout

The desktop shell has 38px horizontal padding, a 108px titlebar, and a main/footer maximum width of 1700px. The main area is a flexible content column plus a 310px sidebar, separated by 26px. Quick access pairs a wide play tile with a 210px stack of shortcuts; the featured photographic panel and paired action cards sit below. This documents the launcher surface, not a mandatory composition for every future screen.

Spacing is compact but sectional: 9–12px inside controls and small groups, 18–26px between panels/columns, and roughly 29–30px before major sections. The shell uses `100dvh`; body minimum width is 360px.

- **At least 1600px:** sidebar grows to 350px, column gap to 30px, panel padding to 24px, and the feature minimum height to 440px.
- **1250px and below:** shell padding becomes 26px, titlebar 95px, sidebar 275px, gap 18px; development badge and feature address are hidden. Quick access and panel padding compress.
- **900px and below:** the main layout becomes one column; sidebar panels become a two-column grid. Profile details disappear, the titlebar becomes 85px, and secondary news/independence content is temporarily hidden.
- **560px and below:** shell padding becomes 16px; navigation wraps below the brand. Play and shortcuts stack, shortcuts sit side by side, action cards and sidebar become single-column. Window controls and the client sidebar panel hide; the setup action remains in the main flow. Secondary news and the independence note return. Server rows and dialog input rows wrap; footer content wraps instead of shrinking. The featured technology footer text is explicitly hidden.

The mobile screenshot records responsive resilience of this web UI, not a claim that a native mobile launcher ships. Keep settings and connection actions reachable when secondary chrome disappears.

## Elevation & Depth

Depth comes primarily from city photography, cool dark gradients, opaque/translucent graphite panels, and selective dividers. The fixed landscape uses a vertical dark-blue overlay; the featured image adds a strong left-side readability gradient, a dark lower edge, and reduced saturation (0.65). Everyday cards have no box shadow and no backdrop blur.

### Shadow Vocabulary
- **Modal lift** (`0 22px 90px rgba(0,0,0,.4)`): dialogs only, above a dark backdrop with 7px blur.
- **Toast lift** (`0 8px 30px rgba(0,0,0,.3)`): the fixed status toast above the footer.
- **Display separation** (`0 3px 20px rgba(0,0,0,.1)`): text shadow on the featured display heading, not a panel elevation.

**The Landscape Underlay Rule.** Keep photography subordinate to readable text through the observed gradients and panel opacity; do not replace routine surface separation with glows or blanket backdrop blur.

## Shapes

Panels use gently rounded 12px corners, with 9–10px action cards and rows, 6px action controls, and a slightly larger 14px dialog. Tags are compact rectangles with 4px corners. Only status dots and the play-icon disc are circular; ordinary buttons are not pills.

Most surfaces are borderless. Thin lines belong to dividers, search/field boundaries, and the featured emblem. Icons are outline drawings with rounded caps and joins, normally 22px with 1.6px strokes; compact icons are 17px. The play symbol is filled. The independent lightning mark is an identity asset, not an imported FiveM logo.

## Components

### Buttons

Compact and confident, with action importance carried by fill rather than size inflation.

- **Primary:** raspberry fill, white label, semibold 13px type, 6px corners, 9px by 16px padding, minimum height 39px. Hover uses the raspberry hover token.
- **Secondary:** slate fill and pale text with the same base silhouette; base type is 12px. Client-panel actions use 11px, and the main setup action has a 34px minimum height and 12px text.
- **Icon:** 36px square with 7px corners and muted outline icon; hover adds a translucent white fill. Featured favorite is a 39px variant. A selected favorite fills the heart and turns it pink; retain `aria-pressed`.
- **Focus:** 2px rose outline with 4px offset. Disabled buttons have 0.5 opacity and a not-allowed cursor.
- **Motion:** only background and text color transition, over 160ms with the CSS default ease. Reduced-motion preference removes transitions. There is no incumbent entrance animation or hover translation.

### Chips

The development tag is an informational label, not an interactive filter. Its translucent pink background and pale pink text sit over the feature image; corners and padding use the frontmatter tag definition. Do not invent a selected/unselected control model for it.

### Cards / Containers

- **Feature:** clipped city image, dark readability overlays, condensed heading, primary/favorite controls, and a low dark status strip. Minimum height is 365px before responsive overrides.
- **Action cards:** borderless, translucent graphite, 20px by 21px desktop padding, short title/description pair, left outline icon, and right arrow. Hover changes the surface to slate; these are actual buttons.
- **Sidebar panels:** graphite glass fill, 20px base padding, and 12px corners; the notes panel omits bottom padding and uses internal dividers.
- **Server row:** dark blue-graphite fill, 20px padding, 10px corners, compact square monogram, flexible text area, favorite and connect actions. Long server titles may wrap anywhere.

### Inputs / Fields

Dark inset fields use a restrained blue-gray 1px border, pale text, 6px corners, and 11px by 12px padding. The shared keyboard outline is the focus treatment; placeholder and caret are muted blue and pink respectively. Search wraps an icon and borderless input in its own bordered 7px container. Paths and technical content wrap instead of overflowing.

Feedback below fields is pale rose, 12px, with reserved minimum height; statuses have live-region semantics. No separate red-bordered invalid-input system is currently implemented.

### Navigation

Quiet Barlow labels sit in the draggable Electron header, with buttons/links excluded from the drag region. Muted defaults become white when active; a short raspberry underline (17px wide, 2px high) marks selection. Navigation stays textual and wraps to its own row on the narrow layout rather than becoming an invented hamburger menu.

### Play Tile and Status

The play tile is a broad dark panel with a pale-pink condensed “Jogar” heading, a circular pink-tinted play disc, supporting copy, and an optional right arrow. Its fill lightens on hover; it is not an all-pink banner.

Status dots are tiny green circles beside explicit text; setup completion also uses green text. Local/offline, development, and installation states must remain honest. Notes are project notes, not invented external news or community statistics.

### Dialogs and Toast

Native dialogs use the modal shadow, a separated heading row, 28px horizontal desktop padding, and a maximum width of 560px constrained to viewport minus 32px. Maximum height is viewport minus 60px. Narrow horizontal padding becomes 21px. The toast is centered 60px above the viewport bottom, with slate fill, 9px corners, and 13px text; an error variant uses muted burgundy.

## Do's and Don'ts

### Do:
- **Do** preserve the cool-blue landscape, graphite surface hierarchy, and raspberry action identity.
- **Do** use the final CSS overrides as the token authority.
- **Do** keep functional metadata at least 11px and supporting descriptions at least 12px, with only the documented exceptions.
- **Do** retain keyboard focus, reduced-motion support, text-labelled status, and accessible icon-button names.
- **Do** identify development/demo states and keep project independence visible where the responsive layout includes it.

### Don't:
- **Don't** copy FiveM branding or imply affiliation with another game, platform, or community.
- **Don't** turn the operational launcher into a marketing landing page.
- **Don't** add glow, blanket panel blur, pill-shaped controls, or motion that the captured system does not use.
- **Don't** invent player counts, external news, successful installation, or in-game validation.
- **Don't** treat the narrow screenshot as evidence of a shipped native mobile product.
