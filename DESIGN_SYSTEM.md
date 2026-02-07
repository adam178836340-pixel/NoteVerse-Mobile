# NoteVerse Design System (v1.0)

## 🎨 Core Aesthetic: "Ethereal Intellect" (空灵智性)

NoteVerse is not just a tool; it is a mental space. The design must feel expansive, fluid, and focused.

### 1. Visual Language
- **Vibe**: **Futuristic yet Organic**. Think "Minority Report" meets "Zen Garden".
- **Depth**: Heavy use of **Layering** and **Depth**. The 3D Universe is the "background" of the mind; notes are floating "thoughts" in the foreground.
- **Material**: **Glassmorphism** (毛玻璃). Panels should be translucent (`rgba(255, 255, 255, 0.8)` in light, `rgba(20, 20, 30, 0.7)` in dark) to hint at the complexity behind them.
- **Shape**: Soft corners (`borderRadius: 16-24`). No sharp edges. Thoughts are fluid.

### 2. Color Palette
- **Primary**: `Deep Nebula` (#0F172A) - The void of potential.
- **Accent**: `Neural Blue` (#6366F1) - The spark of connection.
- **Surface**: `Stardust` (#F8FAFC) - Clean slate for writing.
- **Semantic**:
  - Success: `#10B981` (Emerald)
  - Warning: `#F59E0B` (Amber)
  - Error: `#EF4444` (Rose)

### 3. Typography
- **Headings**: Bold, tight tracking. High contrast.
- **Body**: Relaxed tracking, high readability. Serif-like elegance if possible, or clean Sans.
- **Code/Data**: Monospace with syntax highlighting colors.

### 4. Motion & Interaction
- **Transition**: **Physics-based springs**. No linear tweens. Things should have "weight".
- **Feedback**: **Haptic Feedback** on *every* significant interaction (link created, node selected).
- **Loading**: No spinners. Use **Skeleton Screens** or **Breathing Gradients**.

### 5. Mobile Specifics (Expo/RN)
- **Navigation**: Custom Tab Bar (floating, detached from bottom).
- **Gestures**: Swipe to link, pinch to zoom universe.
- **Safe Area**: Handled gracefully with whitespace, not hard lines.

---

## 🚀 Implementation Priority
1. **Refine Login**: Make it an "Entry Sequence", not just a form.
2. **Note List**: Card-based, masonry or clean list with subtle shadows.
3. **Universe View**: Seamless integration, not a separate "mode".
