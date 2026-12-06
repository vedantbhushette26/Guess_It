# Retro Style --- Vintage Web Elements

## UI name

**Retro Style --- Vintage Web Elements**\
A warm, nostalgic, early-web-inspired interface using muted sepia
colors, textured surfaces, ribbon headings, beveled buttons, and
decorative social icons.

## Design direction

Recreate the reference as a **retro/vintage website UI kit**. The page
should feel like a polished 2000s-era web template with a restrained
sepia palette and ornamental details. Keep the layout structured and
readable rather than making the texture overpower the content.

### Visual characteristics

-   Warm ivory page background.
-   Muted beige and taupe panels with a subtle paper/grain texture.
-   Dark brown typography, ribbons, buttons, and icon details.
-   Cream or off-white text on dark controls.
-   Slightly distressed, printed, or aged appearance.
-   Decorative stars, dotted inset borders, scalloped/gear-like social
    badges, and ribbon ends.
-   Soft shadows and subtle gradients to give panels and controls a
    tactile, vintage finish.

## Color palette

The following are **approximate starting colors sampled by visual
interpretation**, not exact source design tokens.

  Role              Suggested color   Hex
  ----------------- ----------------- -----------
  Page background   Warm ivory        `#F5F0E8`
  Main panel        Sand beige        `#C8B79E`
  Secondary panel   Light taupe       `#B6A58F`
  Dark brown        Deep espresso     `#403631`
  Mid brown         Muted cocoa       `#6B5B50`
  Light border      Pale cream        `#E7DDCE`
  Main text         Dark warm gray    `#403A36`
  Inverse text      Warm white        `#F8F3EA`

## Page structure

### 1. Header / brand area

-   Center the page title near the top.
-   Use a large cursive or script-style display font for **"Retro
    Style"**.
-   Place a dark horizontal ribbon beneath it.
-   Put the uppercase site label **"WEB ELEMENTS"** in the center of the
    ribbon.
-   Add small star ornaments on both sides of the label and folded
    ribbon tails.

### 2. Primary navigation

-   Use one full-width rounded beige navigation bar.
-   Include five evenly spaced links:
    -   Home
    -   News
    -   Services
    -   Gallery
    -   About Us
-   Use bold uppercase sans-serif labels.
-   Separate items with subtle vertical dividers.
-   Show the active item with a darker inset treatment and a dotted
    outline.

### 3. Main content area

Use a two-column layout with a wider left column and a narrower right
column.

#### Left column

-   Search field at the top, inside a beige horizontal panel.
-   Search input: white/ivory fill, thin muted border, italic
    placeholder.
-   Search action: dark circular button with a magnifying-glass icon.
-   A centered **"SPECIAL OFFER"** ribbon below the first search bar.
-   Two side-by-side beveled buttons below the ribbon:
    -   Primary: dark brown fill with light text.
    -   Secondary: pale beige fill with dark text.
-   A second search bar beneath the buttons, matching the first.

#### Right column

-   Beige framed media panel.
-   Centered uppercase heading: **"SPECIAL VIDEOS"**, with small star
    ornaments.
-   Large dark video-preview rectangle.
-   Centered circular play control over the preview.
-   Two small circular previous/next controls beneath the preview.

### 4. Footer controls

-   Place a dark **Back** button at the left.
-   Center a row of circular or scalloped social-media badges.
-   Place a dark **Next** button at the right.
-   Use consistent button height, dotted inset borders, and uppercase
    labels.
-   Keep social icons visually secondary to the navigation buttons.

### 5. Copyright strip

-   Add a full-width rounded beige strip below the footer controls.
-   Include a small copyright statement, website name, rights notice,
    and help link.
-   Use compact uppercase text with sufficient contrast.

## Typography

Use a pairing of:

-   **Display font:** a vintage script or calligraphic font for the page
    title.
-   **Headings and controls:** a bold geometric or humanist sans-serif,
    preferably uppercase.
-   **Body and utility text:** a highly readable sans-serif.
-   **Search placeholder:** a restrained italic serif or sans-serif.

Suggested font directions: `Lobster`, `Pacifico`, or `Great Vibes` for
the display title; `Montserrat`, `Roboto Condensed`, or `Open Sans` for
navigation and controls. Use locally hosted or properly licensed fonts
where possible, with sensible fallbacks.

## Components and styling

  -----------------------------------------------------------------------
  Component               Appearance              Interaction
  ----------------------- ----------------------- -----------------------
  Brand ribbon            Dark brown banner with  Static brand element
                          folded ends and star    
                          details                 

  Navigation item         Uppercase label in a    Hover, focus, and
                          segmented beige bar     active states

  Search field            Ivory input inside a    Accept query and submit
                          beige panel             on Enter or button
                                                  click

  Search button           Dark circular icon      Submit search; provide
                          button                  accessible name

  Offer ribbon            Centered taupe ribbon   Static section label
                          with decorative stars   

  Primary button          Dark beveled/outlined   Hover, pressed, and
                          button                  focus states

  Secondary button        Light beige beveled     Hover, pressed, and
                          button                  focus states

  Video panel             Framed dark preview     Play/open video
                          with play icon          

  Carousel controls       Small circular          Change featured video
                          previous/next buttons   

  Social badges           Scalloped beige/dark    Open the relevant
                          circular badges         social destination

  Back / Next             Dark rectangular        Navigate to
                          buttons with dotted     previous/next item or
                          inset border            page
  -----------------------------------------------------------------------

## Layout and responsive behavior

-   **Desktop:** centered page container; horizontal navigation;
    two-column main content.
-   **Tablet:** retain the two-column layout only while both columns
    remain comfortably readable; reduce gaps and padding.
-   **Mobile:** stack the main content into one column; allow navigation
    to wrap or become a compact menu; keep search controls full width;
    wrap footer controls and social badges without horizontal overflow.
-   Preserve the centered title and ribbon treatment at all sizes.
-   Avoid fixed widths for the overall page. Use a fluid container with
    a reasonable maximum width.

## Interaction and accessibility requirements

-   Use semantic landmarks: `header`, `nav`, `main`, `section`, and
    `footer`.
-   Use real links for navigation and buttons for actions.
-   Provide visible keyboard-focus styles that fit the retro theme.
-   Give icon-only controls accessible names (for example, "Search",
    "Play video", "Previous video", and "Next video").
-   Ensure text and controls have sufficient contrast; do not rely on
    texture or color alone to communicate state.
-   Support keyboard operation for navigation, search, video controls,
    and social links.
-   Respect reduced-motion preferences if decorative transitions are
    added.
-   Use descriptive alternative text for meaningful imagery; mark purely
    decorative stars and ribbon flourishes as decorative.

## Implementation notes

-   Build reusable components for ribbons, navigation items, search
    bars, beveled buttons, media panels, social badges, and footer
    navigation.
-   Use CSS gradients, borders, pseudo-elements, and subtle texture
    assets to create the vintage finish.
-   Keep textures lightweight and low contrast so text remains legible.
-   Prefer CSS or SVG for simple decorative shapes and icons.
-   Do not reproduce the screenshot's external editor/"Ask AI" overlay;
    it is not part of the website design.
-   Treat the screenshot's exact dimensions and colors as visual
    references only. Confirm final spacing, font sizes, and color values
    during implementation.

## Suggested page title

**Retro Style --- Vintage Web Elements**

## Acceptance checklist

-   [ ] Warm ivory background and muted sepia palette.
-   [ ] Script-style centered title and dark brand ribbon.
-   [ ] Five-item segmented navigation with a clear active state.
-   [ ] Two-column content area on desktop.
-   [ ] Two search bars, offer ribbon, and two contrasting buttons.
-   [ ] Special video panel with play and carousel controls.
-   [ ] Back/Next controls and centered social badges.
-   [ ] Copyright/help strip at the bottom.
-   [ ] Responsive single-column layout on small screens.
-   [ ] Keyboard-accessible controls and visible focus states.