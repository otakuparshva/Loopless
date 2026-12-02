# Loopless Design System

**Status:** Product design specification  
**Audience:** Product design, frontend engineering, accessibility and QA  
**Purpose:** Define a distinctive, usable and accessible interface for Loopless.

---

## 1. Design intent

Loopless is a business execution workspace for non-technical professionals. It should feel like a clear, dependable AI work environment—not a developer console, generic chatbot clone, corporate marketing site or generic SaaS template.

The primary interface is a **one-page AI application** with a persistent sidebar and a prominent “Create new task” entry point. The browser is the primary workspace. A desktop companion connects the product to approved local files and applications.

The visual identity may carry a subtle Frankenstein/Halloween influence, but the product must remain credible and usable for business work. The theme must never obscure task status, permissions, warnings, data or controls.

## 2. Audience and usability principles

Design for business owners and professionals in finance, accounting, business analysis, data analysis, operations and sales.

Assume users may not know:
- What an agent or MCP is.
- How APIs, terminals or developer tools work.
- Which model should perform a task.
- How to configure technical integrations.

Translate technical concepts into clear business language. Advanced technical detail may be available progressively, but must not be required for ordinary use.

Core principles:
- Clarity before decoration.
- User control and transparency.
- Predictable actions and visible consequences.
- Calm, trustworthy feedback.
- Minimal cognitive load.
- No fake functionality or misleading success states.

## 3. Information architecture

### 3.1 Main application

Use a single primary application shell rather than a corporate landing page as the main product experience.

Suggested structure:
- **Sidebar:** Create new task, task history, saved workflows/agents, connected tools, settings and help.
- **Main workspace:** Natural-language task composer, file attachment area, task plan, execution progress and results.
- **Task activity:** Visible plan, current step, agents/tools involved, approval requests and outcomes.
- **Settings:** Account, organisation, privacy, memory, consent, connected tools, desktop companion, permissions, billing/usage and security.

Do not force all of these into one crowded screen. Show relevant controls contextually.

### 3.2 Task experience

A task should make these states understandable:
1. Ready for instruction.
2. Understanding or clarification needed.
3. Plan ready for review.
4. Waiting for permission.
5. Running.
6. Paused.
7. Stop requested / stopping.
8. Completed.
9. Completed with warnings or partial results.
10. Failed or cancelled.

The STOP control must be prominent while work is active. Never style a destructive or safety-critical control as a subtle decorative icon.

### 3.3 Desktop companion

Explain the connection status and local permission scope in plain language. Show when the companion is connected, what local resources are authorised, and how to pause, stop or revoke access.

## 4. Visual identity

Use a cohesive, intentional visual system with one primary accent colour and restrained supporting colours. Establish dark mode and the light theme called **Ashes World**. Include a developer-controlled theme setting without making developer styling the default for ordinary users.

The Frankenstein/Halloween influence should be subtle and purposeful:
- Distinctive low-poly, full-body creature artwork may be used as a brand motif.
- Avoid frightening imagery in error, security, billing or consent flows.
- Use character animation only when it communicates state or adds a deliberate moment of delight.
- Loading animation must not distract, delay work or conceal progress.
- Provide reduced-motion behaviour and a static alternative.

Do not use generic purple-gradient AI styling by default. Gradients, radial glows, gradient text, glass effects or heavy shadows require a clear design reason.

## 5. Typography and fonts

- Do not depend on Google Fonts or other unnecessary third-party font requests.
- Prefer self-hosted, appropriately licensed font files or system font stacks.
- Establish a readable type scale with clear hierarchy for page title, section title, body, labels, helper text and metadata.
- Use readable sizes, weights and line heights.
- Avoid tiny grey text for important instructions, permission explanations or error messages.
- Keep line lengths comfortable for business documents and data-heavy content.

## 6. Spacing and layout

Use a 4-point spacing system:
- 4, 8, 12, 16, 24, 32, 40, 48 and 64 px.

Maintain consistent alignment, spacing and density. Use responsive layouts for mobile, tablet, laptop and desktop. Prevent horizontal overflow, clipped dialogs and broken tables.

Use cards only when they establish a meaningful grouping or interaction. Do not put every element in a rounded card. Keep corner radii consistent and purposeful; do not make every control pill-shaped.

## 7. Component behaviour

Every interactive component must have deliberate:
- Default state.
- Hover state.
- Focus-visible state.
- Active/pressed state.
- Disabled state.
- Selected/checked state.
- Loading state where relevant.
- Success and error feedback.

Buttons must use meaningful action labels. Avoid ambiguous labels such as “OK” or “Continue” when the consequence is important. Provide confirmation and consequence details for destructive actions.

Forms must have:
- Persistent labels.
- Clear required/optional indicators.
- Helpful validation and error text.
- Success confirmation.
- Keyboard-accessible operation.
- No preselected optional consent choices.

## 8. Consent, privacy and trust UI

Consent interfaces must be understandable and purpose-specific:
- Present a concise, accessible notice before collecting consent.
- Separate optional purposes such as marketing, analytics, advertising or third-party sharing where applicable.
- Leave optional consent unchecked by default.
- Do not bundle unrelated optional purposes into one blanket checkbox.
- Make withdrawal and preference changes easy to find.
- Keep the privacy notice independently understandable and distinct from Terms of Service.
- Explain local file and computer permissions before access is granted.
- Show what a permission allows, its scope and how to revoke it.

Do not use dark patterns, forced consent, misleading button hierarchy or pre-ticked optional boxes.

## 9. Accessibility

Target WCAG 2.2 AA as the design and testing baseline, subject to applicable legal requirements.

Requirements:
- Semantic HTML and correct heading hierarchy.
- Sufficient text and interface contrast.
- Full keyboard navigation.
- Visible focus indicators.
- Accessible names and labels for controls.
- Useful alt text for meaningful images; decorative images should be ignored by assistive technology.
- Screen-reader announcements for task state changes, errors and approval requests.
- No colour-only communication of status.
- Accessible dialogs, menus, tables and charts.
- Respect reduced-motion preferences.
- Do not use inaccessible custom controls where native controls are appropriate.

## 10. Copy and content

Use natural, specific, benefit-oriented language. Prefer business language over technical jargon.

Examples:
- “Choose which files Loopless can use” rather than “Configure local filesystem scopes.”
- “Waiting for your approval” rather than “Permission gate pending.”
- “Loopless couldn't verify this result” rather than a generic “Error.”

Never invent:
- Testimonials.
- Customer logos.
- Usage statistics.
- Security certifications.
- Integrations that do not exist.
- Successful actions or completed workflows.

## 11. Responsive and performance expectations

Test real layouts at mobile, tablet, laptop and desktop widths. Ensure:
- Sidebar has an appropriate mobile navigation pattern.
- Task composer remains usable on small screens.
- Tables and result views have usable responsive behaviour.
- Dialogs fit within the viewport.
- Important controls remain reachable.
- Images and animations are appropriately compressed.
- UI remains responsive during long-running agent work.

## 12. Design anti-patterns

Avoid unless there is a specific, documented reason:
- Generic AI chatbot clones.
- Generic SaaS landing-page layouts.
- Oversized hero sections in the working application.
- Repetitive three-column layouts.
- Purple gradients and gradient text by default.
- Excessive glassmorphism.
- Rounded-card overload.
- Decorative blobs, floating elements and unnecessary shadows.
- Excessive badges, pills, emojis and decorative labels.
- Fake progress bars or misleading activity.
- Placeholder content and non-functional controls.

## 13. Quality assurance

Before release, inspect every screen and state:
- Visual hierarchy, typography, spacing and alignment.
- Responsive behaviour and overflow.
- Keyboard operation and visible focus.
- Contrast and screen-reader labels.
- Loading, empty, success and error states.
- Consent and permission clarity.
- STOP, pause, revoke and destructive-action affordances.
- Broken assets, console errors and performance issues.
- Copy accuracy and consistency.

Fix defects rather than merely listing them. Do not redesign functioning features or remove functionality without a clear reason.

## 14. Acceptance criteria

The design is ready when:
- A non-technical business user can create and understand a task without learning agent terminology.
- The user can see task progress and control active execution.
- Permission requests explain what access is being granted.
- Consent choices are clear and optional choices are off by default.
- All controls work and have complete interaction states.
- Core flows work on mobile, tablet and desktop.
- Accessibility checks meet the agreed baseline.
- No placeholder content, fake controls or misleading states remain.
