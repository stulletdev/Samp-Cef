---
name: Samp Cef
description: A neon-sunset Windows launcher with magenta skies, cream display type and five distinct tabs.
colors:
  accent: "#ff2f86"
  accent-hover: "#ff5da1"
  accent-deep: "#c2135f"
  orange: "#ff9a4d"
  bg: "#1b0719"
  panel: "rgba(34,9,31,.86)"
  panel-light: "#451239"
  cream: "#f8ecd9"
  text: "#fff3e7"
  muted: "#e3b6c8"
  line: "rgba(255,176,208,.16)"
  green: "#7ee0b0"
  focus: "#ffa8ca"
  secondary: "rgba(59,18,50,.92)"
  secondary-hover: "rgba(78,23,64,.96)"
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
  logo-wordmark:
    fontFamily: "Arial Black, Segoe Script, sans-serif"
    fontSize: "25px"
    fontWeight: 900
    letterSpacing: "-0.075em"
rounded:
  tag: "4px"
  control: "7px"
  icon: "8px"
  inset: "9px"
  action-card: "10px"
  panel: "14px"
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
    backgroundColor: "linear-gradient(180deg, #ff4191, #ee1c73)"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "linear-gradient(180deg, #ff5da1, #ff2f86)"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "#ffe8f1"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.secondary-hover}"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "20px"
  page-head:
    backgroundColor: "linear-gradient(140deg, rgba(48,12,41,.94), rgba(28,7,27,.95))"
    rounded: "{rounded.panel}"
    padding: "24px 26px"
  tag:
    backgroundColor: "rgba(255,47,134,.17)"
    textColor: "#ffb9d2"
    rounded: "{rounded.tag}"
    padding: "3px 8px"
  status-dot:
    backgroundColor: "{colors.green}"
    rounded: "{rounded.circle}"
    width: "6px"
    height: "6px"
---

# Design System: Samp Cef

## Overview

**Creative North Star: "Sunset de neon"**

A magenta sunset over a palm-lined skyline sits behind translucent plum panels, with hot-pink actions, orange horizon light and cream display type. The visual reference is the supplied sunset illustration and the SAMP CEF badge logo; Samp Cef keeps its own name and independent identity rather than copying another platform's mark.

This is an operational Windows Electron interface, not a promotional landing page. Photography supplies atmosphere; quiet surfaces, readable labels and a clear action hierarchy keep the player in control. The interface uses tonal layering and one full-bleed scene rather than blur on everyday panels.

**Key Characteristics:**
- Full-bleed neon sunset artwork: magenta sky, orange horizon, palms, skyline, pier and water.
- Dark plum glass surfaces with a thin pink border and a pink-to-orange accent line.
- Hot-pink primary actions, orange secondary emphasis, cream display headings.
- Logo lockup: a tilted sunset postcard, cream block "SAMP" letters and a pink script "CEF".
- Five distinct launcher tabs: Início, Jogar, Servidores, Favoritos and Histórico.
- Compact Barlow interface type with condensed Barlow headings.
- Portuguese interface copy with explicit development and installation states.

Captured from `PC/Windows/launcher/src/styles.css`, `PC/Windows/launcher/src/index.html`, the CEF shared styles and the desktop/mobile review images.

## Colors

The palette comes from the supplied sunset scene: magenta sky, orange horizon, deep plum water and cream signage. Frontmatter values are normative.

### Primary
- **Hot pink** (`accent`): primary fills, active tab underline, logo script and selected states.
- **Pink hover** (`accent-hover`): primary-button pointer feedback.
- **Deep rose** (`accent-deep`): pressed states and dense gradient ends.
- **Sunset orange** (`orange`): top-of-card accent lines, history emphasis and warm icons.
- **Cream** (`cream`): display headings and the SAMP wordmark, never body copy.

### Neutral
- **Night plum** (`bg`): shell fallback behind the sunset artwork.
- **Plum glass** (`panel`): sidebar and card surfaces with enough opacity to keep text readable.
- **Lifted plum** (`panel-light`): raised surfaces and hover states.
- **Warm white** (`text`) and **rose mist** (`muted`): principal and supporting interface text.
- **Pink divider** (`line`): quiet separators and borders, not a glow around every card.
- **Status green** (`green`): completed checks and online dots; always paired with text.

**The Readable Sunset Rule.** The artwork supplies atmosphere, not competition. Keep dark plum overlays on every text-bearing area; do not raise image brightness or remove gradients for a more colorful screen.

## Typography

**Display Font:** Barlow Condensed, bold, locally bundled.

**Body Font:** Barlow, regular and semibold, locally bundled.

**Logo Wordmark:** Arial Black for "SAMP" and Segoe Script for "CEF", with a hard dark offset shadow. This is a logo exception, not a heading style.

**Character:** Tall condensed headings carry the nightlife-poster voice; ordinary-width interface type keeps controls, installation information and addresses legible. The logo is blocky and retro; the operational UI stays quiet.

### Hierarchy
- **Display:** the frontmatter display role controls featured and play-hero headings. Preserve the compact line-height and the two-line composition.
- **Play:** the large condensed "Jogar" action heading.
- **Page heading:** tab pages use 34–50px Barlow Condensed on `page-head`; 36px on narrow screens.
- **Headline:** dialog headings use 30px Barlow Condensed.
- **Title:** section titles, news headings and hub-card titles.
- **Body/supporting:** inherited root baseline and 12px supporting copy.
- **Metadata:** footer, address, setup checks, version labels and server metadata at 11px.

**The Readable Density Rule.** Keep functional metadata at 11px and supporting explanatory copy at 12px or larger. Decorative labels and legal notes may stay at 10px.

## Layout

The desktop shell has 38px horizontal padding, a 108px titlebar and a main/footer maximum width of 1700px. The main area is a flexible content column plus a 310px sidebar, separated by 26px. The persistent quick-access strip pairs a wide play tile with a 210px stack of shortcuts. Each tab owns its own page body:

- **Início:** featured server followed by paired action cards and the setup note.
- **Jogar:** sunset hero with the local connect action and three hub cards (Favoritos, Histórico, Servidores).
- **Servidores:** page head, search, add action and the server list.
- **Favoritos:** collection page head with a live count and the favorite servers.
- **Histórico:** session page head with a visit count and the recent servers.

Each tab has its own empty state, so tabs never reuse the home content or a shared "updated" list.

- **At least 1600px:** sidebar grows to 350px, column gap to 30px and panel padding to 24px.
- **1250px and below:** shell padding 26px, titlebar 95px, sidebar 275px; navigation gap tightens and the development badge hides.
- **900px and below:** main layout becomes one column, sidebar becomes a two-column grid, profile details hide, and the play-hero postcard shrinks.
- **700px and below:** hub cards stack; the hero postcard hides.
- **560px and below:** shell padding 16px, navigation wraps to multiple rows, play and shortcuts stack, page heads wrap, and dialogs tighten their padding.

## Elevation & Depth

Depth comes from the sunset artwork, dark plum gradients, opaque/translucent panels and selective dividers. The fixed landscape uses a vertical plum overlay and a vignette; the featured image adds a strong left readability gradient and a dark lower edge. Everyday cards have no backdrop blur. Shadows are reserved for dialogs, the toast, the play-hero postcard and primary buttons.

### Shadow Vocabulary
- **Modal lift** (`0 30px 100px rgba(0,0,0,.55)`): dialogs.
- **Panel lift** (`0 16px 42px rgba(0,0,0,.22)`): sidebar and page-head panels.
- **Postcard lift** (`7px 9px 0 rgba(20,3,18,.65)`): the tilted logo/sunset card plus a pink ambient glow.
- **Action lift** (`0 7px 20px rgba(255,47,134,.28)`): primary buttons only.

**The Landscape Underlay Rule.** Keep the artwork subordinate to readable text through the observed overlays and panel opacity; do not replace routine surface separation with blanket blur or neon outlines.

## Shapes

Panels use 14px corners; action cards and hub cards use 10px, controls 7–9px, and tags 4px. Only status dots, the play-icon disc and the hub icon squares are compact circles/rounded squares. Ordinary buttons are not pills. The logo is a tilted rounded postcard with a cream frame.

Most surfaces carry a hairline pink border. Accent lines are thin gradients, not glowing borders. Icons are outline drawings with rounded caps and joins, normally 22px with 1.6px strokes; compact icons are 17px. The play symbol is filled.

## Components

### Logo Lockup

`brand-card` is a 58x45px sunset crop with a cream gradient frame, tilted -3deg, with a hard offset shadow. The wordmark follows: "SAMP" in cream Arial Black at 25px with tight tracking, and "CEF" in hot-pink script at 20px, rotated -7deg. A 10px tagline sits below. The same lockup scales down in the pause and welcome CEF screens; `mini-logo` reuses the postcard crop at 28px.

### Buttons

Compact and confident, with action importance carried by fill rather than size inflation.

- **Primary:** pink gradient, white label, semibold 13px type, 7px corners, 9px by 16px padding, minimum height 39px, soft pink lift.
- **Secondary:** deep plum fill, pale text, thin pink border.
- **Icon:** 36px square with 7px corners and muted outline icon; hover adds a translucent pink fill.
- **Focus:** 2px pale-pink outline with 4px offset. Disabled buttons have 0.5 opacity.
- **Motion:** background, border and text color only, over 160ms. Reduced-motion preference removes transitions.

### Navigation and Tabs

Top navigation is Início, Jogar, Servidores, Favoritos, Histórico and Documentação. Muted defaults become cream-white when active; a 22px pink-to-orange underline marks selection. On narrow screens the nav wraps to additional rows rather than becoming a hamburger menu.

The play tile and the two quick links are shortcuts into the same tabs, not alternate states of the home page. Each tab switches its entire body and its active navigation underline.

### Page Heads and Hub Cards

Tab pages open with a `page-head`: an eyebrow label, a Barlow Condensed title, one supporting sentence and, for Favoritos/Histórico, a large count. Servers adds a refresh action. The Jogar tab instead uses a photographic hero with a tilted postcard and three hub cards; hub cards show a count and arrow to their tab.

### Cards / Containers

- **Feature:** clipped sunset image, dark readability overlays, condensed heading, primary/favorite controls and a low status strip.
- **Action cards:** translucent plum, 20px by 21px padding, short title/description pair, left outline icon and right arrow.
- **Sidebar panels:** plum glass fill, 20px padding, 14px corners and a subtle pink radial glow.
- **Server row:** dark plum fill, 20px padding, 10px corners, square monogram, flexible text area, favorite and connect actions.

### Inputs / Fields

Dark wine inset fields use a restrained pink-gray 1px border, cream text, 7px corners and 11px by 12px padding. Inputs use the shared pale-pink focus outline. Placeholder and caret are muted rose and pink.

### State and Feedback

Status dots are 6px circles beside explicit text; green marks online/completed and muted rose marks offline. Development, installation and demo states must remain honest. Feedback below fields is pale pink with live-region semantics. Empty states have their own icon, heading, explanation and exit action.

### Dialogs and Toast

Native dialogs use the modal shadow, a thin pink border, a separated heading row, 28px horizontal padding and a 560px maximum width. Maximum height is viewport minus 60px. The toast is centered 60px above the viewport bottom, with plum fill, 9px corners and 13px text; errors use a deeper rose.

## Do's and Don'ts

### Do:
- **Do** preserve the magenta/orange sunset identity, plum glass surfaces and hot-pink action fills.
- **Do** keep the sunset postcard + SAMP CEF wordmark as the identity anchor.
- **Do** keep each tab a separate page with its own heading, content and empty state.
- **Do** keep functional metadata at least 11px and supporting descriptions at least 12px.
- **Do** retain keyboard focus, reduced-motion support, text-labelled status and accessible icon-button names.
- **Do** identify development/demo states and keep project independence visible.

### Don't:
- **Don't** copy FiveM branding or imply affiliation with another game, platform or community.
- **Don't** turn the operational launcher into a marketing landing page.
- **Don't** reuse the home layout as the body of Favoritos, Histórico or Jogar.
- **Don't** add blanket glow, backdrop blur on everyday panels, pill controls or motion the system does not use.
- **Don't** invent player counts, external news, successful installation or in-game validation.
