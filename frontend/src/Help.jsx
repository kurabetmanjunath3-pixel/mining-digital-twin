import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HELP_GROUPS, getHelp } from "./helpText";

const SHOW_DELAY_MS = 350;
const GAP = 8;
const TIP_ID = "help-tip";


// One tooltip for the whole page. It serves every element with a
// data-help attribute, on mouse hover and on keyboard focus.
// Touch screens have no hover; they use the Help list.
export function HelpTip() {
  const [target, setTarget] = useState(null);
  const tipRef = useRef(null);

  useEffect(() => {
    let timer = null;
    let current = null;

    const show = (element, delay) => {
      if (element === current) {
        return;
      }
      clearTimeout(timer);
      current = element;
      setTarget(null);

      if (element) {
        timer = setTimeout(() => setTarget(element), delay);
      }
    };

    const hide = () => show(null);

    // pointermove, so that a tip hidden by scrolling can come back
    const onPointerMove = (event) => {
      if (event.pointerType === "mouse") {
        show(event.target.closest?.("[data-help]") ?? null, SHOW_DELAY_MS);
      }
    };

    const onFocusIn = (event) => {
      if (event.target.matches?.(":focus-visible")) {
        show(event.target.closest("[data-help]"), 0);
      }
    };

    // Keeps the tip away until the mouse moves to another element
    const dismiss = () => {
      clearTimeout(timer);
      setTarget(null);
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        dismiss();
      }
    };

    // Moving focus with the keyboard can scroll the panel: show the tip
    // again at the new place. With the mouse, the next move does that.
    const onScroll = () => {
      const focused = document.activeElement;
      const byKeyboard =
        current?.contains(focused) && focused.matches(":focus-visible");
      const element = byKeyboard ? current : null;

      hide();
      show(element, 100);
    };

    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("scroll", onScroll, true);
    document.documentElement.addEventListener("pointerleave", hide);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("scroll", onScroll, true);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  const help = getHelp(target?.dataset.help);

  // Below the element when there is room, otherwise above it, and
  // always inside the window
  useLayoutEffect(() => {
    const tip = tipRef.current;

    if (!tip || !target) {
      return undefined;
    }

    const box = target.getBoundingClientRect();
    const below = box.bottom + GAP;
    const fitsBelow =
      below + tip.offsetHeight + GAP <= window.innerHeight;

    const left = Math.min(
      box.left,
      window.innerWidth - tip.offsetWidth - GAP
    );

    tip.style.left = `${Math.max(GAP, left)}px`;
    tip.style.top = `${
      fitsBelow
        ? below
        : Math.max(GAP, box.top - GAP - tip.offsetHeight)
    }px`;

    // Screen readers read the text with the control itself
    const control =
      target.matches("label")
        ? target.querySelector("input") ?? target
        : target;

    control.setAttribute("aria-describedby", TIP_ID);

    return () => control.removeAttribute("aria-describedby");
  }, [target]);

  if (!help) {
    return null;
  }

  return (
    <div ref={tipRef} id={TIP_ID} className="help-tip" role="tooltip">
      {help.text}
    </div>
  );
}


// The list of all tools and layers with their explanations
export function HelpDialog({ onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="help-dialog"
      aria-labelledby="help-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // The dialog itself is hit only outside its content
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="help-dialog-content">

        <div className="help-dialog-header">
          <h2 id="help-dialog-title">Tools and layers</h2>

          <button type="button" aria-label="Close help" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="help-dialog-body">
          {HELP_GROUPS.map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>

              <dl>
                {group.items.map((item) => (
                  <div key={item.id}>
                    <dt>{item.label}</dt>
                    <dd>{item.text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

      </div>
    </dialog>
  );
}
