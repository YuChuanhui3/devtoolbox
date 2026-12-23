import { getScope as __getScope } from "../../runtime.js";
const { document, window } = __getScope("whiteboard");
import { escape } from "../model.js";
import { fold, searchTerms } from "../search-fold.js";
import { addTranslations, plural, t, language } from "../i18n.js";
import {
  createAuthoredField,
  trimmedFieldContent,
} from "../facilitation/authored-field.js";

// Role-based guides available offline in English and French. Each entry is
// [English, French]; the interface language chooses which one is shown.
export const GUIDES = [
  {
    role: "start",
    title: ["Create your first board", "Créer votre premier tableau"],
    body: [
      "Choose New board or a template from the library. Add sticky notes (N), text (T), shapes (S), arrows (A), and frames (F) from the toolbar, or drop images and files onto the board. Everything saves automatically; the status next to the board name shows when changes are saved.",
      "Choisissez Nouveau tableau ou un modèle de la bibliothèque. Ajoutez des notes adhésives (N), du texte (T), des formes (S), des flèches (A) et des cadres (F) à partir de la barre d’outils, ou déposez des images et des fichiers sur le tableau. Tout est enregistré automatiquement; l’état à côté du nom du tableau indique quand les modifications sont enregistrées.",
    ],
  },
  {
    role: "start",
    title: ["Move around large boards", "Se déplacer dans un grand tableau"],
    body: [
      "Pan with Space and drag, the Pan tool (H), or two fingers. Zoom with Ctrl/Cmd and the wheel, pinch, or the zoom controls. Frames and navigation works like a table of contents, the minimap (M) shows the whole board, and Find on board (Ctrl/Cmd F) searches text, tables, links, and files.",
      "Déplacez la vue avec Espace et un glisser, l’outil Déplacer la vue (H) ou deux doigts. Zoomez avec Ctrl/Cmd et la molette, un pincement ou les commandes de zoom. Cadres et navigation fonctionne comme une table des matières, la mini-carte (M) montre tout le tableau et Rechercher dans le tableau (Ctrl/Cmd F) cherche dans le texte, les tableaux de données, les liens et les fichiers.",
    ],
  },
  {
    role: "start",
    title: ["Use the keyboard", "Utiliser le clavier"],
    body: [
      "Every tool has a shortcut, and Ctrl/Cmd K opens the command palette. Board objects lists every object so you can select and edit without a mouse. Tab moves between controls; Enter edits the selected object; arrow keys nudge it; Escape cancels.",
      "Chaque outil a un raccourci, et Ctrl/Cmd K ouvre la palette de commandes. Objets du tableau énumère chaque objet pour le sélectionner et le modifier sans souris. Tab passe d’une commande à l’autre; Entrée modifie l’objet sélectionné; les flèches le déplacent; Échap annule.",
    ],
  },

  {
    role: "participant",
    title: ["Recover earlier work", "Récupérer un travail antérieur"],
    body: [
      "Open More tools, then Version history. Restore a whole version, open it as a copy, restore selected objects or one frame, or recover objects deleted since. Restoring saves a new version, so nothing is lost.",
      "Ouvrez Autres outils, puis Historique des versions. Restaurez une version entière, ouvrez-en une copie, restaurez les objets sélectionnés ou un cadre, ou récupérez les objets supprimés depuis. La restauration enregistre une nouvelle version; rien n’est perdu.",
    ],
  },

  {
    role: "start",
    title: ["Accessibility features", "Fonctions d’accessibilité"],
    body: [
      "The interface works with a keyboard and screen readers, supports light, dark, and high-contrast system themes, respects reduced motion, and is available in English and French. Board objects gives a text list of the canvas, Find on board reads object text, and frames give large boards a navigable structure.",
      "L’interface fonctionne avec un clavier et des lecteurs d’écran, prend en charge les thèmes clair, sombre et à contraste élevé du système, respecte la réduction des animations et est offerte en français et en anglais. Objets du tableau donne une liste textuelle du canevas, Rechercher dans le tableau lit le texte des objets et les cadres donnent une structure navigable aux grands tableaux.",
    ],
  },
];
const ROLES = [
  ["all", "All guides"],
  ["start", "Getting started"],
  ["participant", "Participants"],

];
// Guides are found by the language they are shown in, so every guide found
// shows what was typed: "table" does not bring up guides that only say
// "tableau" in French. Case, accents, and the kind of apostrophe typed do
// not matter.
export function searchGuides(query = "", role = "all", lang = language) {
  const l = lang === "fr" ? 1 : 0;
  const words = searchTerms(query);
  return GUIDES.filter((g) => role === "all" || g.role === role)
    .filter((g) => {
      const hay = fold(`${g.title[l]} ${g.body[l]}`);
      return words.every((w) => hay.includes(w));
    })
    .map((g) => ({ role: g.role, title: g.title[l], body: g.body[l] }));
}
export function createHelpCenter({
  modal,
  icon,
  tour,
  shortcuts,
  refresh = () => {},
  org = null,
  toast = () => {},
  feedback = null,
}) {
  return {
    open(role = "all") {
      modal(
        "Help and training",
        `<div class="help-top"><label class="search">${icon("search")}<input id="help-search" type="search" aria-label="${t("Search help")}" placeholder="${t("Search help")}"></label><label class="field">${t("Guides for")}<select id="help-role">${ROLES.map(([v, l]) => `<option value="${v}" ${v === role ? "selected" : ""}>${t(l)}</option>`).join("")}</select></label></div><div class="dialog-footer help-actions"><button class="secondary" id="help-tour">${icon("map")}${t("Take the tour")}</button><button class="secondary" id="help-keys">${icon("keyboard")}${t("Keyboard shortcuts")}</button>${feedback?.available() ? `<button class="secondary" id="help-app-feedback" title="${t("Tell the people who make Whiteboard what to improve")}">${icon("message-square-heart")}${t("Send feedback")}</button>` : ""}</div><p id="help-count" class="sr-only" role="status"></p><div id="help-results" class="help-results"></div>${org?.info?.role ? `<form id="help-feedback" class="policy-form"><fieldset><legend>${t("Rate your experience")}</legend><div class="rating" role="radiogroup" aria-label="${t("How easy is Whiteboard to use?")}">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="help-ease" value="${n}" required> ${n}</label>`).join("")}</div><small>${t("1 is very hard, 5 is very easy. Ratings are anonymous.")}</small><div class="field"><span id="help-comment-label">${t("What would make it better? (optional)")}</span><div id="help-comment"></div></div><div class="dialog-footer"><button class="primary">${t("Send rating")}</button></div></fieldset></form>` : ""}`,
        (d) => {
          d.classList.add("help-dialog");
          const placeholder = d.querySelector("#help-comment");
          const comment =
            placeholder &&
            createAuthoredField(
              placeholder,
              { text: "", lang: language },
              { maxLength: 1000 },
            );
          if (comment) {
            comment.style.minHeight = "3em";
            d.addEventListener("close", () => comment.destroy(), {
              once: true,
            });
          }
          const render = () => {
            const results = searchGuides(
              d.querySelector("#help-search").value,
              d.querySelector("#help-role").value,
            );
            d.querySelector("#help-results").innerHTML = results.length
              ? results
                  .map(
                    (g) =>
                      `<details class="help-guide"><summary>${escape(g.title)}</summary><p data-user-content>${escape(g.body)}</p></details>`,
                  )
                  .join("")
              : `<p>${t("No guides match your search.")}</p>`;
            // The count is announced, not every guide in the list.
            d.querySelector("#help-count").textContent = results.length
              ? plural(results.length, "{count} guide", "{count} guides")
              : t("No guides match your search.");
            refresh();
          };
          d.querySelector("#help-search").oninput = render;
          d.querySelector("#help-role").onchange = render;
          d.querySelector("#help-tour").onclick = () => {
            d.close();
            tour();
          };
          d.querySelector("#help-keys").onclick = () => {
            d.close();
            shortcuts();
          };
          d.querySelector("#help-app-feedback")?.addEventListener(
            "click",
            () => {
              d.close();
              feedback.send();
            },
          );
          d.querySelector("#help-feedback")?.addEventListener(
            "submit",
            async (e) => {
              e.preventDefault();
              // A second press while sending would store the rating twice.
              if (e.target.dataset.busy) return;
              e.target.dataset.busy = "true";
              try {
                const content = trimmedFieldContent(comment);
                await org.request("feedback.submit", {
                  ease: Number(
                    d.querySelector('[name="help-ease"]:checked')?.value,
                  ),
                  comment: content.text,
                  ...(content.text && content.lang
                    ? { lang: content.lang }
                    : {}),
                  ...(content.textRuns?.length
                    ? { textRuns: content.textRuns }
                    : {}),
                  context: "help",
                });
                // The form gives way to a thank-you that keeps focus.
                const thanks = document.createElement("p");
                thanks.className = "dialog-copy";
                thanks.tabIndex = -1;
                thanks.textContent = t("Thank you for your feedback.");
                comment.destroy();
                e.target.replaceWith(thanks);
                thanks.focus();
                toast("Thank you for your feedback.");
              } catch (error) {
                toast(error.message);
              } finally {
                delete e.target.dataset.busy;
              }
            },
          );
          render();
        },
      );
    },
  };
}

addTranslations({
  "Help and training": "Aide et formation",
  "Rate your experience": "Évaluez votre expérience",
  "How easy is Whiteboard to use?": "Whiteboard est-il facile à utiliser?",
  "1 is very hard, 5 is very easy. Ratings are anonymous.":
    "1 signifie très difficile, 5 très facile. Les évaluations sont anonymes.",
  "What would make it better? (optional)":
    "Qu’est-ce qui l’améliorerait? (facultatif)",
  "Send feedback": "Envoyer la rétroaction",
  "Send rating": "Envoyer l’évaluation",
  "Tell the people who make Whiteboard what to improve":
    "Dites aux créateurs de Whiteboard ce qu’ils pourraient améliorer",
  "Invalid feedback language.": "Langue de rétroaction invalide.",
  "Thank you for your feedback.": "Merci de votre rétroaction.",
  "Search help": "Chercher dans l’aide",
  guide: "guide",
  guides: "guides",
  "Guides for": "Guides pour",
  "All guides": "Tous les guides",
  "Getting started": "Premiers pas",
  Participants: "Participants",
  Facilitators: "Animateurs",
  Administrators: "Administrateurs",
  "Take the tour": "Faire la visite",
  "Keyboard shortcuts": "Raccourcis clavier",
  "No guides match your search.":
    "Aucun guide ne correspond à votre recherche.",
});
