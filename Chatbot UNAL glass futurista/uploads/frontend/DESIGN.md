# DESIGN.md — Apple Design System (adapted for Chatbot UNAL)

This project uses an adaptation of the Apple design system tokens.
The full reference is in `.kiro/specs/frontend-react/` — this is the quick reference.

## Key Design Tokens Applied

### Colors
- Primary (Action Blue): `#0066cc` — single interactive color
- Canvas: `#ffffff` (white), `#f5f5f7` (parchment)
- Dark surfaces: `#272729`, `#2a2a2c`, `#252527`
- Ink (text): `#1d1d1f`

### Typography
- Font: SF Pro Display/Text → system-ui, -apple-system
- Body: 17px / 400 / 1.47 / -0.374px
- Headlines: 40px / 600 / 1.1

### Shapes
- Buttons & inputs: `rounded-pill` (9999px)
- Cards: `rounded-lg` (18px)
- Full-bleed sections: no radius

### Interactions
- Active/press: `transform: scale(0.97)`
- Focus: 2px solid `#0071e3`
- No shadows on UI elements (only product imagery)

### Principles
- Photography-first: UI recedes
- Single accent color: Action Blue only
- No gradients, no decorative shadows
- Edge-to-edge tile alternation as rhythm
- Body at 17px, not 16px
- Weight ladder: 300/400/600/700 (500 absent)
