import { escape } from "../model.js";
import { addTranslations, t, language } from "../i18n.js";

import { languageAttribute } from "./object-content.js";
import { cropOf, sameCrop } from "../image-crop.js";

// Alternative text for images and drawings: read by screen readers through the board
// outline and object list, searchable, and kept in exports that support it.
export function createAltText({
  board,
  view = board,
  modal,
  mutate,
  toast,

  canEdit,
}) {
  return {
    open(image) {
      if (!image || !["image", "pen"].includes(image.type)) return;
      if (!canEdit(new Set([image.id]))) return;
      const openedBoard = board(),
        openedType = image.type,
        openedSource = image.src,
        openedCrop = structuredClone(cropOf(image)),
        drawing = image.type === "pen";

      // The character count describes the field without being part of its
      // name or announced on every keystroke.
      modal(
        "Alternative text",
        `<form id="alt-form"><p class="dialog-copy">${t(drawing ? "Describe what the drawing shows and why it matters on this board. Leave it empty for purely decorative drawings." : "Describe what the image shows and why it matters on this board. Leave it empty for purely decorative images.")}</p><label class="field">${t("Alternative text")}<textarea id="alt-text"${languageAttribute(image.lang)} rows="4" maxlength="1000" aria-describedby="alt-count">${escape(image.alt || "")}</textarea><small id="alt-count" aria-hidden="true"></small></label><p id="alt-status" role="status"></p><div class="dialog-footer"><button class="primary">${t("Save alternative text")}</button></div></form>`,
        (d) => {
          const field = d.querySelector("#alt-text"),
            opened = image.alt || "";
          // A description belongs to the visible content, not its position or
          // label. Keep the draft when a collaborator replaces or crops it.
          const contentChanged = (target) => {
            if (!view()?.items.some((i) => i.id === image.id)) {
              d.querySelector("#alt-status").textContent = t(
                "This object is no longer shown to you.",
              );
              return true;
            }
            const changed =
              board() !== openedBoard ||
              target?.type !== openedType ||
              (!drawing &&
                (target.src !== openedSource ||
                  !sameCrop(cropOf(target), openedCrop)));
            if (changed)
              d.querySelector("#alt-status").textContent = t(
                "This object changed. Open it again to edit it.",
              );
            return changed;
          };
          const current = () => board()?.items.find((i) => i.id === image.id);

          const count = () =>
            (d.querySelector("#alt-count").textContent =
              `${field.value.length} / 1000`);
          field.oninput = () => {

            count();
          };
          count();
          field.focus();

          d.querySelector("#alt-form").onsubmit = (e) => {
            e.preventDefault();
            const value = field.value.trim();
            // The image may have been removed or locked, or access changed,
            // while the dialog was open.
            const target = current();
            if (!target) {
              d.close();
              return toast(
                drawing
                  ? "This drawing is no longer on the board."
                  : "This image is no longer on the board.",
              );
            }
            if (!canEdit(new Set([target.id]))) return;
            // Nothing changed here: someone else's newer text stays.
            if (value === opened.trim()) return d.close();
            if (contentChanged(target)) return;
            if ((target.alt || "") !== opened)
              return toast("This object changed. Open it again to edit it.");
            mutate(() => {
              if (value) target.alt = value;
              else delete target.alt;
            });
            d.close();
            toast(value ? "Alternative text saved." : "Marked as decorative.");
          };
        },
      );
    },
  };
}

addTranslations({
  "Alternative text": "Texte de remplacement",
  "Describe what the image shows and why it matters on this board. Leave it empty for purely decorative images.":
    "Décrivez ce que montre l’image et pourquoi elle est utile sur ce tableau. Laissez vide pour une image purement décorative.",
  "Describe what the drawing shows and why it matters on this board. Leave it empty for purely decorative drawings.":
    "Décrivez ce que montre le dessin et pourquoi il est utile sur ce tableau. Laissez vide pour un dessin purement décoratif.",
  "This drawing is no longer on the board.":
    "Ce dessin n’est plus sur le tableau.",
  "Select one image or drawing first.":
    "Sélectionnez d’abord une image ou un dessin.",

  "Save alternative text": "Enregistrer le texte de remplacement",

  "Alternative text saved.": "Texte de remplacement enregistré.",
  "This image is no longer on the board.":
    "Cette image n’est plus sur le tableau.",
  "This object is no longer shown to you.":
    "Cet objet ne vous est plus affiché.",
  "Marked as decorative.": "Marquée comme décorative.",
  "Invalid alternative text.": "Texte de remplacement non valide.",
  Accessibility: "Accessibilité",
  "Show to participants": "Afficher aux participants",
  "Hide from participants": "Masquer aux participants",
  Workshop: "Atelier",
  "Only facilitators can hide objects.":
    "Seuls les animateurs peuvent masquer des objets.",
  "Up to 500 objects can be hidden.":
    "Jusqu’à 500 objets peuvent être masqués.",
  "Hidden from participants. You still see these objects.":
    "Masqués aux participants. Vous voyez toujours ces objets.",
  "Shown to participants.": "Affichés aux participants.",
  "Objects in a hidden frame stay hidden until the frame is shown.":
    "Les objets d’un cadre masqué restent masqués jusqu’à ce que le cadre soit affiché.",

  "Select one image first.": "Sélectionnez d’abord une image.",
});
